import pg from "pg";

const { Pool } = pg;

export type UserStatisticsEvent = {
  sessionId: string;
  eventName: string;
  eventCategory: string;
  eventAction?: string | null;
  eventLabel?: string | null;
  jobId?: string | null;
  routePath?: string | null;
  elementId?: string | null;
  elementText?: string | null;
  durationMs?: number | null;
  viewportWidth?: number | null;
  viewportHeight?: number | null;
  deviceType?: "mobile" | "tablet" | "desktop" | "unknown";
  userAgent?: string | null;
  clickX?: number | null;
  clickY?: number | null;
  metadata?: Record<string, unknown>;
};

const createPool = () => {
  const connectionString = process.env.DATABASE_URL;
  if (connectionString) {
    return new Pool({ connectionString });
  }

  const host = process.env.POSTGRES_HOST;
  const database = process.env.POSTGRES_DB;
  const user = process.env.POSTGRES_USER;
  const password = process.env.POSTGRES_PASSWORD;
  const port = process.env.POSTGRES_PORT ? Number(process.env.POSTGRES_PORT) : 5432;

  if (!host || !database || !user || !password) return null;
  return new Pool({ host, database, user, password, port });
};

const normalizeText = (value: unknown, fallback = "") => {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  return trimmed.length === 0 ? fallback : trimmed.slice(0, 500);
};

const normalizeNullableText = (value: unknown) => {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed.slice(0, 1000);
};

const normalizeNumber = (value: unknown) => {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return null;
  return Math.round(value);
};

const normalizeDevice = (value: unknown) => {
  if (value === "mobile" || value === "tablet" || value === "desktop" || value === "unknown") return value;
  return "unknown";
};

const normalizeMetadata = (value: unknown) => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
  return value as Record<string, unknown>;
};

export const createUserStatisticsStore = () => {
  const pool = createPool();
  pool?.on("error", () => console.warn("SODPUB statistics database connection lost; subsequent operations will reconnect."));
  pool?.on("error", () => console.warn("SODPUB statistics database connection lost; subsequent operations will reconnect."));

  const init = async () => {
    if (!pool) return { enabled: false };
    await pool.query("CREATE EXTENSION IF NOT EXISTS pgcrypto;");
    await pool.query(`
      CREATE TABLE IF NOT EXISTS sodpub_frontend_user_statistics (
        event_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        session_id TEXT NOT NULL,
        event_name TEXT NOT NULL,
        event_category TEXT NOT NULL,
        event_action TEXT,
        event_label TEXT,
        job_id TEXT,
        route_path TEXT,
        element_id TEXT,
        element_text TEXT,
        duration_ms INTEGER CHECK (duration_ms IS NULL OR duration_ms >= 0),
        viewport_width INTEGER CHECK (viewport_width IS NULL OR viewport_width >= 0),
        viewport_height INTEGER CHECK (viewport_height IS NULL OR viewport_height >= 0),
        device_type TEXT NOT NULL DEFAULT 'unknown' CHECK (device_type IN ('mobile', 'tablet', 'desktop', 'unknown')),
        user_agent TEXT,
        click_x INTEGER,
        click_y INTEGER,
        metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `);
    await pool.query("CREATE INDEX IF NOT EXISTS idx_sodpub_frontend_user_statistics_session_id ON sodpub_frontend_user_statistics(session_id);");
    await pool.query("CREATE INDEX IF NOT EXISTS idx_sodpub_frontend_user_statistics_event_name ON sodpub_frontend_user_statistics(event_name);");
    await pool.query("CREATE INDEX IF NOT EXISTS idx_sodpub_frontend_user_statistics_device_type ON sodpub_frontend_user_statistics(device_type);");
    await pool.query("CREATE INDEX IF NOT EXISTS idx_sodpub_frontend_user_statistics_job_id ON sodpub_frontend_user_statistics(job_id);");
    await pool.query("CREATE INDEX IF NOT EXISTS idx_sodpub_frontend_user_statistics_created_at ON sodpub_frontend_user_statistics(created_at);");
    return { enabled: true };
  };

  const record = async (input: Record<string, unknown>) => {
    if (!pool) return { enabled: false, stored: false };
    const event: UserStatisticsEvent = {
      sessionId: normalizeText(input.sessionId, "anonymous-session"),
      eventName: normalizeText(input.eventName, "unknown_event"),
      eventCategory: normalizeText(input.eventCategory, "unknown"),
      eventAction: normalizeNullableText(input.eventAction),
      eventLabel: normalizeNullableText(input.eventLabel),
      jobId: normalizeNullableText(input.jobId),
      routePath: normalizeNullableText(input.routePath),
      elementId: normalizeNullableText(input.elementId),
      elementText: normalizeNullableText(input.elementText),
      durationMs: normalizeNumber(input.durationMs),
      viewportWidth: normalizeNumber(input.viewportWidth),
      viewportHeight: normalizeNumber(input.viewportHeight),
      deviceType: normalizeDevice(input.deviceType),
      userAgent: normalizeNullableText(input.userAgent),
      clickX: normalizeNumber(input.clickX),
      clickY: normalizeNumber(input.clickY),
      metadata: normalizeMetadata(input.metadata)
    };

    await pool.query(`
      INSERT INTO sodpub_frontend_user_statistics (
        session_id,
        event_name,
        event_category,
        event_action,
        event_label,
        job_id,
        route_path,
        element_id,
        element_text,
        duration_ms,
        viewport_width,
        viewport_height,
        device_type,
        user_agent,
        click_x,
        click_y,
        metadata
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17::jsonb);
    `, [
      event.sessionId,
      event.eventName,
      event.eventCategory,
      event.eventAction ?? null,
      event.eventLabel ?? null,
      event.jobId ?? null,
      event.routePath ?? null,
      event.elementId ?? null,
      event.elementText ?? null,
      event.durationMs ?? null,
      event.viewportWidth ?? null,
      event.viewportHeight ?? null,
      event.deviceType ?? "unknown",
      event.userAgent ?? null,
      event.clickX ?? null,
      event.clickY ?? null,
      JSON.stringify(event.metadata ?? {})
    ]);

    return { enabled: true, stored: true };
  };

  const close = async () => {
    await pool?.end();
  };

  return { enabled: Boolean(pool), init, record, close };
};

export const createUserStatisticsSchema = () => ({
  schemaVersion: "sodpub-user-statistics-schema-1.141.0",
  table: "sodpub_frontend_user_statistics",
  purpose: "Stores frontend interaction events for UX and process analytics.",
  fields: [
    { name: "event_id", type: "UUID", role: "primary key" },
    { name: "session_id", type: "TEXT", role: "anonymous session identifier" },
    { name: "event_name", type: "TEXT", role: "specific event name" },
    { name: "event_category", type: "TEXT", role: "interaction category" },
    { name: "event_action", type: "TEXT", role: "action group" },
    { name: "event_label", type: "TEXT", role: "human-readable label" },
    { name: "job_id", type: "TEXT", role: "optional SODPUB job reference" },
    { name: "route_path", type: "TEXT", role: "frontend route or view path" },
    { name: "element_id", type: "TEXT", role: "clicked or focused UI element id" },
    { name: "element_text", type: "TEXT", role: "short visible UI text" },
    { name: "duration_ms", type: "INTEGER", role: "time spent on action or view" },
    { name: "viewport_width", type: "INTEGER", role: "browser viewport width" },
    { name: "viewport_height", type: "INTEGER", role: "browser viewport height" },
    { name: "device_type", type: "TEXT", role: "mobile, tablet, desktop, or unknown" },
    { name: "user_agent", type: "TEXT", role: "browser user agent string" },
    { name: "click_x", type: "INTEGER", role: "click x coordinate" },
    { name: "click_y", type: "INTEGER", role: "click y coordinate" },
    { name: "metadata", type: "JSONB", role: "additional event context" },
    { name: "created_at", type: "TIMESTAMPTZ", role: "server timestamp" }
  ]
});
