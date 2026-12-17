import { access } from "node:fs/promises";
import { constants } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import pg from "pg";
import neo4j from "neo4j-driver";
import { S3Client, HeadBucketCommand } from "@aws-sdk/client-s3";
import { readDcatProfileSources } from "@sodpub/core";
import { createServiceStatusStore } from "./serviceStatusStore.js";

export type ServiceState = "up" | "down" | "degraded" | "disabled" | "unknown";
export type ProbeResult = { status: ServiceState; message: string; httpStatus?: number };
export type ServiceProbe = { id: string; method: string; run: (signal: AbortSignal) => Promise<ProbeResult> };
export type ServiceObservation = ProbeResult & { id: string; method: string; checkedAt: string; durationMs: number };
export type StatusEvent = { id: string; instanceId: string; at: string; serviceId: string; level: "info" | "warning" | "error"; message: string; status?: ServiceState; httpStatus?: number };
export type ServiceAlert = { id: string; serviceId: string; status: "down" | "degraded"; message: string; httpStatus?: number; openedAt: string; lastSeenAt: string };
const result = (status: ServiceState, message: string): ProbeResult => ({ status, message });

// Publish fixed codes, never driver errors, endpoints, response bodies or credentials.
const failure = (error: unknown, signal: AbortSignal): ProbeResult => {
  if (signal.aborted) return result("down", "timeout");
  const code = (error as { code?: string; cause?: { code?: string } })?.code ?? (error as { cause?: { code?: string } })?.cause?.code;
  if (code === "28P01" || code === "Neo.ClientError.Security.Unauthorized") return result("degraded", "access_denied");
  const status = (error as { $metadata?: { httpStatusCode?: number } })?.$metadata?.httpStatusCode;
  if (status === 401 || status === 403) return result("degraded", "access_denied");
  if (status === 404) return result("degraded", "resource_missing");
  return result("down", "connection_failed");
};

export const httpHealthProbe = (id: string, endpoint: string, ckan = false): ServiceProbe => ({
  id, method: ckan ? "ckan_status" : "http_health",
  async run(signal) {
    let url: URL;
    try {
      url = new URL(endpoint);
      if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.hash) throw new Error();
    } catch { return result("unknown", "invalid_configuration"); }
    const response = await fetch(url, { signal, redirect: "error", headers: { Accept: "application/json" } });
    if (!response.ok) {
      await response.body?.cancel();
      return { status: response.status >= 500 ? "down" : "degraded", message: "http_error", httpStatus: response.status };
    }
    if (ckan) {
      // A CKAN action can fail with HTTP 200. Cap its read to avoid unbounded bodies.
      const reader = response.body?.getReader();
      const chunks: Uint8Array[] = [];
      let length = 0;
      try {
        if (!reader) return result("degraded", "invalid_response");
        while (true) {
          const chunk = await reader.read();
          if (chunk.done) break;
          length += chunk.value.length;
          if (length > 64 * 1024) return result("degraded", "invalid_response");
          chunks.push(chunk.value);
        }
        const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
        return body?.success === true && body.result && typeof body.result === "object"
          ? result("up", "ckan_responded") : result("degraded", "invalid_response");
      } catch (error) {
        if (signal.aborted) throw error;
        return result("degraded", "invalid_response");
      } finally { await reader?.cancel().catch(() => undefined); }
    }
    await response.body?.cancel();
    return result("up", "http_responded");
  }
});

export const createServiceProbes = (options: { dataDir: string; auditEnabled: boolean; env?: NodeJS.ProcessEnv }): ServiceProbe[] => {
  const env = { ...(options.env ?? process.env) };
  const fixed = (id: string, status: ServiceState, message: string): ServiceProbe => ({ id, method: "configuration", run: async () => result(status, message) });
  const explicitHttp = (id: string, key: string, configured = false) => env[key]
    ? httpHealthProbe(id, env[key]!) : fixed(id, configured ? "unknown" : "disabled", configured ? "no_probe" : "not_configured");
  const probes: ServiceProbe[] = [
    { id: "api", method: "process", run: async () => result("up", "api_responded") },
    explicitHttp("frontend", "SODPUB_FRONTEND_HEALTH_URL", true),
    { id: "data", method: "filesystem_access", async run() {
      try { await access(options.dataDir, constants.R_OK | constants.W_OK); return result("up", "data_accessible"); }
      catch { return result("down", "data_inaccessible"); }
    } },
    { id: "profile", method: "profile_source_integrity", async run() {
      const root = fileURLToPath(new URL("../../../", import.meta.url));
      try { await readDcatProfileSources(path.resolve(root, env.SODPUB_DCAT_PROFILE_CACHE ?? "data/shacl-profiles/dcat-ap-de-3.0")); return result("up", "profile_sources_verified"); }
      catch { return result("degraded", "profile_unavailable"); }
    } }
  ];
  probes.push(options.auditEnabled ? { id: "postgres", method: "sql", async run(signal) {
    const client = new pg.Client({
      ...(env.DATABASE_URL ? { connectionString: env.DATABASE_URL } : { host: env.POSTGRES_HOST, port: Number(env.POSTGRES_PORT ?? 5432), database: env.POSTGRES_DB, user: env.POSTGRES_USER, password: env.POSTGRES_PASSWORD }),
      connectionTimeoutMillis: 3000, query_timeout: 3000, statement_timeout: 3000
    });
    // Dedicated short-lived connection: a failed probe never consumes the audit pool.
    client.on("error", () => undefined);
    const abort = () => { void client.end().catch(() => undefined); };
    signal.addEventListener("abort", abort, { once: true });
    try { await client.connect(); await client.query("SELECT 1"); return result("up", "sql_responded"); }
    finally { signal.removeEventListener("abort", abort); await client.end().catch(() => undefined); }
  } } : fixed("postgres", "disabled", "not_configured"));
  const s3 = [env.S3_ENDPOINT, env.S3_ACCESS_KEY_ID, env.S3_SECRET_ACCESS_KEY, env.S3_BUCKET];
  probes.push(s3.every(Boolean) ? { id: "storage", method: "s3_head_bucket", async run(signal) {
    const client = new S3Client({ endpoint: env.S3_ENDPOINT, region: env.S3_REGION ?? "us-east-1", forcePathStyle: env.S3_FORCE_PATH_STYLE !== "false", maxAttempts: 1, credentials: { accessKeyId: env.S3_ACCESS_KEY_ID!, secretAccessKey: env.S3_SECRET_ACCESS_KEY! } });
    try { await client.send(new HeadBucketCommand({ Bucket: env.S3_BUCKET }), { abortSignal: signal }); return result("up", "bucket_accessible"); }
    finally { client.destroy(); }
  } } : fixed("storage", s3.some(Boolean) ? "unknown" : "disabled", s3.some(Boolean) ? "incomplete_configuration" : "not_configured"));
  const graph = [env.NEO4J_URI, env.NEO4J_USER, env.NEO4J_PASSWORD];
  probes.push(graph.every(Boolean) ? { id: "neo4j", method: "neo4j_connectivity", async run(signal) {
    const driver = neo4j.driver(env.NEO4J_URI!, neo4j.auth.basic(env.NEO4J_USER!, env.NEO4J_PASSWORD!), { connectionTimeout: 3000, connectionAcquisitionTimeout: 3000, maxTransactionRetryTime: 0 });
    const abort = () => { void driver.close().catch(() => undefined); };
    signal.addEventListener("abort", abort, { once: true });
    try { await driver.verifyConnectivity(); return result("up", "neo4j_responded"); }
    finally { signal.removeEventListener("abort", abort); await driver.close(); }
  } } : fixed("neo4j", graph.some(Boolean) ? "unknown" : "disabled", graph.some(Boolean) ? "incomplete_configuration" : "not_configured"));
  probes.push(env.CKAN_BASE_URL ? httpHealthProbe("ckan", env.CKAN_BASE_URL.replace(/\/+$/, "") + "/api/3/action/status_show", true) : fixed("ckan", "disabled", "not_configured"));
  const piveau = [env.PIVEAU_BASE_URL, env.PIVEAU_API_KEY, env.PIVEAU_CATALOGUE_ID].map(value => value?.trim() ?? '');
  probes.push(piveau.every(Boolean) ? { id: 'piveau', method: 'piveau_catalogue', async run(signal) {
    const [base, key, catalogue] = piveau;
    let url: URL;
    try {
      url = new URL(base);
      if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash
        || !/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}$/.test(catalogue)) throw new Error();
    } catch { return result('unknown', 'invalid_configuration'); }
    const response = await fetch(base.replace(/\/+$/, '') + '/catalogues/' + encodeURIComponent(catalogue), {
      method: 'HEAD', signal, redirect: 'error', headers: { Accept: 'text/turtle', 'X-API-Key': key }
    });
    await response.body?.cancel();
    if ([401, 403].includes(response.status)) return { ...result('degraded', 'access_denied'), httpStatus: response.status };
    if (response.status === 404) return { ...result('degraded', 'resource_missing'), httpStatus: 404 };
    if (response.status !== 200) return { ...result(response.status >= 500 ? 'down' : 'degraded', 'http_error'), httpStatus: response.status };
    if (response.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'text/turtle') return result('degraded', 'invalid_response');
    return result('up', 'piveau_catalogue_responded');
  } } : fixed('piveau', piveau.some(Boolean) ? 'unknown' : 'disabled', piveau.some(Boolean) ? 'incomplete_configuration' : 'not_configured'));
  probes.push(explicitHttp("rdf", "SODPUB_RDF_HEALTH_URL", Boolean(env.RDF_STORE_GRAPH_STORE_ENDPOINT)));
  probes.push(explicitHttp("zeebe", "SODPUB_ZEEBE_HEALTH_URL", Boolean(env.ZEEBE_ADDRESS)));
  probes.push(explicitHttp("worker", "SODPUB_WORKER_HEALTH_URL", true));
  return probes;
};

export const createServiceMonitor = (probes: ServiceProbe[], options: { cacheMs?: number; timeoutMs?: number; now?: () => number; historyFile?: string; intervalMs?: number;
  preserveInvalidHistory?: boolean; historyMessageCodes?: readonly string[]; concurrency?: number; drainTimedOutProbes?: boolean } = {}) => {
  const now = options.now ?? Date.now;
  const startedAt = new Date(now()).toISOString();
  const instanceId = randomUUID();
  const events: StatusEvent[] = [];
  const alerts = new Map<string, ServiceAlert>();
  const failures = new Map<string, { count: number; since: string }>();
  const store = options.historyFile ? createServiceStatusStore(options.historyFile, () => probes.map((probe) => probe.id), { preserveInvalid: options.preserveInvalidHistory, messageCodes: options.historyMessageCodes }) : undefined;
  const intervalMs = options.intervalMs ?? 15000;
  let revision = 0, savedRevision = 0;
  let writing: Promise<void> | undefined;
  let saveTimer: ReturnType<typeof setTimeout> | undefined;
  let backgroundTimer: ReturnType<typeof setTimeout> | undefined;
  let background = false;
  let stopping = false;
  const ready = (async () => {
    if (!store) return;
    const history = await store.load();
    events.push(...history.events);
    for (const alert of history.alerts) alerts.set(alert.serviceId, alert);
  })();
  let observations: ServiceObservation[] = [];
  let checkedAt = "";
  let completedAt = -Infinity;
  let inFlight: Promise<void> | undefined;
  const flush = async (): Promise<void> => {
    await ready;
    if (!store) return;
    if (writing) return writing;
    writing = (async () => {
      while (savedRevision < revision) {
        const saving = revision;
        const ok = await store.save({ schemaVersion: 1, events: events.map((entry) => ({ ...entry })), alerts: [...alerts.values()].map((entry) => ({ ...entry })) });
        if (!ok) break;
        savedRevision = saving;
      }
    })().finally(() => { writing = undefined; });
    return writing;
  };
  const addEvent = (event: Omit<StatusEvent, "id" | "at" | "instanceId">) => {
    events.unshift({ ...event, instanceId, id: randomUUID(), at: new Date(now()).toISOString() });
    events.splice(100);
    revision++;
  };
  const run = async () => {
    const selected = [...probes];
    const observe = async (probe: ServiceProbe): Promise<ServiceObservation> => {
      const start = now();
      const controller = new AbortController();
      let timer: ReturnType<typeof setTimeout> | undefined;
      const timeout = new Promise<ProbeResult>((resolve) => { timer = setTimeout(() => { controller.abort(); resolve(result("down", "timeout")); }, options.timeoutMs ?? 4000); });
      let outcome: ProbeResult;
      const request = Promise.resolve().then(() => probe.run(controller.signal)).catch((error) => failure(error, controller.signal));
      try {
        outcome = await Promise.race([request, timeout]);
        // Opt-in readers must settle their actual transport before another check or ownership release.
        if (options.drainTimedOutProbes) await request;
      }
      finally { clearTimeout(timer); }
      const observed = { ...outcome, id: probe.id, method: probe.method, checkedAt: new Date(now()).toISOString(), durationMs: Math.max(0, now() - start) };
      const previous = observations.find((entry) => entry.id === probe.id);
      if (!previous || previous.status !== observed.status || previous.message !== observed.message || previous.httpStatus !== observed.httpStatus) {
        addEvent({ serviceId: probe.id, status: observed.status, message: observed.message, httpStatus: observed.httpStatus, level: observed.status === "down" ? "error" : ["degraded", "unknown"].includes(observed.status) ? "warning" : "info" });
      }
      if (observed.status === "down" || observed.status === "degraded") {
        const failed = failures.get(probe.id) ?? { count: 0, since: observed.checkedAt };
        failed.count++; failures.set(probe.id, failed);
        const alert = alerts.get(probe.id);
        if (alert || failed.count >= 2) {
          alerts.set(probe.id, { id: alert?.id ?? randomUUID(), serviceId: probe.id, openedAt: alert?.openedAt ?? failed.since, lastSeenAt: observed.checkedAt, status: observed.status, message: observed.message, httpStatus: observed.httpStatus });
          revision++;
        }
      } else {
        failures.delete(probe.id);
        // A disabled/unknown probe cannot establish recovery. Keep its last alert
        // until a positive check, with lastSeenAt showing when it was confirmed.
        if (observed.status === "up" && alerts.delete(probe.id)) revision++;
      }
      return observed;
    };
    const next: ServiceObservation[] = new Array(selected.length);
    let cursor = 0;
    await Promise.all(Array.from({ length: Math.min(selected.length, Math.max(1, options.concurrency ?? selected.length)) }, async () => {
      for (;;) { const index = cursor++; if (index >= selected.length) return; next[index] = await observe(selected[index]); }
    }));
    observations = next;
    completedAt = now();
    checkedAt = new Date(completedAt).toISOString();
    await flush();
  };
  const check = async () => {
    await ready;
    if (!stopping && !inFlight && now() - completedAt >= (options.cacheMs ?? 5000)) {
      inFlight = run().finally(() => { inFlight = undefined; });
    }
    await inFlight;
  };
  const tick = async () => {
    try { await check(); }
    finally {
      if (background && !stopping) { backgroundTimer = setTimeout(() => { void tick(); }, intervalMs); backgroundTimer.unref(); }
    }
  };
  const readSnapshot = async () => {
    await ready;
    return { schemaVersion: 1, instanceId, startedAt, checkedAt, serverTime: new Date(now()).toISOString(), staleAfterMs: 30000, refreshAfterMs: 15000, historyLimit: 100, services: observations.map((entry) => ({ ...entry })), events: events.map((entry) => ({ ...entry })), activeAlerts: [...alerts.values()].map((entry) => ({ ...entry })), monitoring: { backgroundEnabled: background, intervalMs, alertAfterFailures: 2, persistence: store ? { ...store.state } : { status: "memory" as const, recovered: false } } };
  };
  return {
    init: () => ready,
    flush,
    readSnapshot,
    async start() {
      await ready;
      if (background || stopping || intervalMs === 0) return;
      background = true;
      await tick();
    },
    async close() {
      stopping = true; background = false;
      clearTimeout(backgroundTimer); clearTimeout(saveTimer);
      await ready; await inFlight; await flush();
    },
    recordHttpError(status: number) {
      if (!stopping && status >= 500 && status <= 599) {
        addEvent({ serviceId: "api", level: "error", message: "api_request_failed", httpStatus: status });
        if (!saveTimer) { saveTimer = setTimeout(() => { saveTimer = undefined; void flush(); }, 250); saveTimer.unref(); }
      }
    },
    async snapshot() {
      await check(); await flush();
      return readSnapshot();
    }
  };
};
