import { createHash } from "node:crypto";
import pg from "pg";
import { auditUuid, type AuditRecord, type AuditTarget } from "./auditLedger.js";
export class AuditDeliveryConflict extends Error {}

const schema = `
  CREATE TABLE IF NOT EXISTS sodpub_jobs (
    job_id uuid PRIMARY KEY, status text NOT NULL, title text NOT NULL, description text NOT NULL,
    original_file_name text NOT NULL, output_dir text NOT NULL, package_path text,
    created_at timestamptz NOT NULL, updated_at timestamptz NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sodpub_audit_events (
    event_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), job_id uuid, scope_id text,
    event_type text NOT NULL, event_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_at timestamptz NOT NULL DEFAULT now()
  );
  ALTER TABLE sodpub_audit_events ADD COLUMN IF NOT EXISTS scope_id text;
  CREATE INDEX IF NOT EXISTS sodpub_audit_events_job_id_idx ON sodpub_audit_events (job_id, created_at);
  CREATE TABLE IF NOT EXISTS sodpub_review_decisions (
    job_id uuid NOT NULL, suggestion_id text NOT NULL, accepted boolean NOT NULL,
    rationale text, new_value text, decision_origin text, created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (job_id, suggestion_id)
  );
  ALTER TABLE sodpub_review_decisions ADD COLUMN IF NOT EXISTS decision_origin text;
  CREATE TABLE IF NOT EXISTS sodpub_audit_deliveries (
    delivery_id uuid PRIMARY KEY, store_id uuid NOT NULL, source_sequence bigint NOT NULL,
    content_sha256 char(64) NOT NULL, record_kind text NOT NULL,
    recorded_at timestamptz NOT NULL, delivered_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (store_id, source_sequence)
  );`;

export const createAuditPostgres = () => {
  const env = process.env;
  const configured = Boolean(env.DATABASE_URL || (env.POSTGRES_HOST && env.POSTGRES_DB && env.POSTGRES_USER && env.POSTGRES_PASSWORD));
  const options: pg.PoolConfig = { max: 2, connectionTimeoutMillis: 3000, statement_timeout: 5000, query_timeout: 8000, idleTimeoutMillis: 10000,
    ...(env.DATABASE_URL ? { connectionString: env.DATABASE_URL } : { host: env.POSTGRES_HOST, port: Number(env.POSTGRES_PORT ?? 5432), database: env.POSTGRES_DB, user: env.POSTGRES_USER, password: env.POSTGRES_PASSWORD }) };
  const pool = configured ? new pg.Pool(options) : null;
  pool?.on("error", () => console.warn("PostgreSQL audit connection lost; retained records await delivery."));
  let target: AuditTarget | undefined;
  if (configured) {
    // pg resolves connection strings/query overrides before this projection. Never
    // retain the DSN, password, SSL keys or driver error text in status/history.
    const client = new pg.Client(options);
    const endpoint = (client as unknown as { connectionParameters: { host: string; port: number; database: string; user: string } }).connectionParameters;
    const identity = { host: endpoint.host, port: endpoint.port, database: endpoint.database, user: endpoint.user };
    target = { fingerprint: createHash("sha256").update(JSON.stringify(identity)).digest("hex"),
      label: `${identity.host}:${identity.port}/${identity.database} (${identity.user})`.slice(0, 2000) };
  }
  const init = async () => { if (pool) await pool.query(schema); };
  const deliver = async (record: AuditRecord, sha256: string) => {
    if (!pool) throw new Error("PostgreSQL audit is not configured.");
    const client = await pool.connect();
    let discard = false;
    try {
      await client.query("BEGIN");
      const inserted = await client.query(`INSERT INTO sodpub_audit_deliveries
        (delivery_id, store_id, source_sequence, content_sha256, record_kind, recorded_at)
        VALUES ($1,$2,$3,$4,$5,$6::timestamptz) ON CONFLICT DO NOTHING RETURNING delivery_id`,
      [record.id, record.storeId, record.sequence, sha256, record.body.kind, record.recordedAt]);
      if (!inserted.rowCount) {
        const existing = await client.query(`SELECT store_id, source_sequence, content_sha256 FROM sodpub_audit_deliveries WHERE delivery_id=$1`, [record.id]);
        const receipt = existing.rows[0];
        if (!receipt || receipt.store_id !== record.storeId || String(receipt.source_sequence) !== String(record.sequence) || receipt.content_sha256 !== sha256) throw new AuditDeliveryConflict("Audit delivery identity conflict.");
      } else if (record.body.kind === "job") {
        const m = record.body.manifest;
        await client.query(`INSERT INTO sodpub_jobs (job_id,status,title,description,original_file_name,output_dir,package_path,created_at,updated_at)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8::timestamptz,$9::timestamptz)
          ON CONFLICT(job_id) DO UPDATE SET status=EXCLUDED.status,title=EXCLUDED.title,description=EXCLUDED.description,
            original_file_name=EXCLUDED.original_file_name,output_dir=EXCLUDED.output_dir,package_path=EXCLUDED.package_path,updated_at=EXCLUDED.updated_at
          WHERE sodpub_jobs.updated_at <= EXCLUDED.updated_at`,
        [m.jobId, m.status, m.title, m.description, m.originalFileName, m.outputDir, m.packagePath ?? null, m.createdAt, m.updatedAt]);
      } else if (record.body.kind === "event") {
        const e = record.body.event;
        const jobId = auditUuid(e.jobId) ? e.jobId : null;
        await client.query(`INSERT INTO sodpub_audit_events (event_id,job_id,scope_id,event_type,event_payload,created_at)
          VALUES($1,$2,$3,$4,$5::jsonb,$6::timestamptz) ON CONFLICT(event_id) DO NOTHING`,
        [record.id, jobId, jobId ? null : e.jobId ?? null, e.eventType, JSON.stringify(e.payload ?? {}), record.recordedAt]);
      } else {
        await client.query(`INSERT INTO sodpub_review_decisions (job_id,suggestion_id,accepted,rationale,new_value,created_at,decision_origin)
          SELECT $1::uuid,d."suggestionId",d.accepted,d.rationale,d."newValue",$3::timestamptz,$4::text
          FROM jsonb_to_recordset($2::jsonb) AS d("suggestionId" text,accepted boolean,rationale text,"newValue" text)
          ON CONFLICT(job_id,suggestion_id) DO UPDATE SET accepted=EXCLUDED.accepted,rationale=EXCLUDED.rationale,
            new_value=EXCLUDED.new_value,created_at=EXCLUDED.created_at,decision_origin=EXCLUDED.decision_origin
          WHERE sodpub_review_decisions.created_at <= EXCLUDED.created_at`,
        [record.body.jobId, JSON.stringify(record.body.decisions), record.recordedAt, record.body.decisionOrigin ?? "unspecified"]);
      }
      await client.query("COMMIT");
    } catch (error) {
      discard = true;
      await client.query("ROLLBACK").catch(() => undefined);
      throw error;
    } finally { client.release(discard); }
  };
  const listEvents = async (jobId: string) => {
    if (!pool || !auditUuid(jobId)) return [];
    const result = await pool.query(`SELECT event_id,job_id,event_type,event_payload,created_at
      FROM sodpub_audit_events WHERE job_id=$1 ORDER BY created_at DESC,event_id DESC LIMIT 501`, [jobId]);
    return result.rows;
  };
  const close = async () => { await pool?.end(); };
  return { enabled: configured, target, init, deliver, listEvents, close };
};
