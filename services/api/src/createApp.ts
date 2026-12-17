import express from "express";
import cors from "cors";
import multer from "multer";
import path from "node:path";
import { unlink } from 'node:fs/promises';
import { ensureDir, API_DATA_OWNERSHIP_LIMITS, JOB_UPLOAD_LIMITS } from "@sodpub/core";
import { createAuditLogger } from "./audit.js";
import { createAuthentication, getAuthenticatedActor, getAuthStatus, getRequestRoles, requireAuth, requireMinimumRole } from "./auth.js";
import { registerApiRoutes } from "./routes/registerApiRoutes.js";
import { createServiceMonitor, createServiceProbes } from "./serviceStatus.js";
import { createPortalStatusMonitor } from './portalStatus.js';
import { createJobExecutor } from "./jobExecution.js";
import { readExecutionEngine } from "./zeebeExecution.js";
import { registerZeebeExecutionRoutes } from "./routes/zeebeExecutionRouter.js";
import { createLocalOperations } from './localOperations.js';
import { registerLocalOperationRoutes } from './routes/localOperationsRouter.js';
import { acquireApiDataOwnership } from './dataOwnership.js';
import { trackApiActivity } from './apiActivity.js';
import { semanticComputationSnapshot } from './semanticComputation.js';

export type SodpubApiAppOptions = {
  dataDir?: string;
  autoApprove?: boolean;
};

export const createSodpubApiApp = async (options: SodpubApiAppOptions = {}) => {
  const serverApp = express(), activity = trackApiActivity(serverApp), app = activity.routes;
  const dataDir = path.resolve(options.dataDir ?? process.env.SODPUB_DATA_DIR ?? "./data");
  const autoApprove = options.autoApprove ?? process.env.SODPUB_AUTO_APPROVE === "true";
  const engine = readExecutionEngine();
  const workerToken = process.env.SODPUB_WORKER_TOKEN || undefined;
  if ((workerToken !== undefined && (workerToken.length < 32 || workerToken.length > 512 || workerToken.trim() !== workerToken)) ||
    (engine === "zeebe" && !workerToken)) throw new Error("Zeebe execution requires SODPUB_WORKER_TOKEN with 32 to 512 characters, without outer whitespace.");
  const monitorIntervalMs = Number(process.env.SODPUB_MONITOR_INTERVAL_MS ?? 15000);
  if (process.env.SODPUB_PORTAL_MONITOR_ENABLED !== undefined && !['true', 'false'].includes(process.env.SODPUB_PORTAL_MONITOR_ENABLED)) {
    throw new Error('SODPUB_PORTAL_MONITOR_ENABLED must be true or false');
  }
  if (!Number.isInteger(monitorIntervalMs) || (monitorIntervalMs !== 0 && (monitorIntervalMs < 5000 || monitorIntervalMs > 300000))) {
    throw new Error("SODPUB_MONITOR_INTERVAL_MS must be 0 or an integer from 5000 to 300000");
  }
  const uploadDir = path.join(dataDir, "uploads");
  const multipart = multer({ dest: uploadDir });
  let boundedParsers = 0;
  const uploadParser = (parse: express.RequestHandler, bounded: boolean) => {
    return async (req: express.Request, res: express.Response, next: express.NextFunction) => {
      if (bounded && boundedParsers >= JOB_UPLOAD_LIMITS.active) { res.status(429).json({ error: 'job-upload-busy' }); return; }
      if (bounded) boundedParsers++;
      // Retain the parser/cleanup lifetime even after a client disconnect or shutdown admission stop.
      try {
      await new Promise<void>((resolve, reject) => parse(req, res, error => {
        void (async () => {
          if (ownership.snapshot().state !== 'held') {
            if (req.file && path.dirname(path.resolve(req.file.path)) === uploadDir) await unlink(req.file.path).catch(() => undefined);
            if (!res.headersSent && !res.destroyed) res.status(503).json({ error: 'data-owner-unavailable' });
          } else if (bounded && error instanceof multer.MulterError && error.code.startsWith('LIMIT_')) {
            if (!res.headersSent && !res.destroyed) res.status(413).json({ error: 'job-upload-limit-exceeded' });
          } else next(error);
        })().then(resolve, reject);
      }));
      } finally { if (bounded) boundedParsers--; }
    };
  };
  const upload = { single: (field: string) => uploadParser(multipart.single(field), false),
    boundedSingle: (field: string) => uploadParser(multer({ dest: uploadDir, limits: { fileSize: JOB_UPLOAD_LIMITS.sourceBytes,
      fieldSize: JOB_UPLOAD_LIMITS.requestBytes, fieldNameSize: 64, fields: 2, files: 1, parts: 4 } }).single(field), true) };

  const ownership = await acquireApiDataOwnership(dataDir);
  const producers: Array<() => Promise<unknown>> = [], consumers: Array<() => Promise<unknown>> = [];
  let ownerTimer: ReturnType<typeof setInterval> | undefined, closePromise: Promise<void> | undefined, ownershipLossReported = false;
  const close = () => {
    if (!closePromise) closePromise = (async () => {
      ownership.closing(); activity.stop(); clearInterval(ownerTimer);
      const first = await Promise.allSettled([...producers.map(stop => Promise.resolve().then(stop)), activity.drain()]);
      const last: PromiseSettledResult<unknown>[] = [];
      for (const stop of [...consumers].reverse()) last.push(...await Promise.allSettled([Promise.resolve().then(stop)]));
      const failures = [...first, ...last].filter(result => result.status === 'rejected');
      if (failures.length) throw new Error('API shutdown is unconfirmed; data ownership is retained for inspection.');
      await ownership.release();
    })();
    return closePromise;
  };
  const checkOwnership = async () => {
    const held = await ownership.check();
    if (!held && ownership.snapshot().state === 'lost' && !ownershipLossReported) {
      ownershipLossReported = true;
      console.error('Data directory ownership is unconfirmed. New domain work is stopped; inspect ownership before restarting.');
      void close().catch(() => undefined);
    }
    return held && ownership.snapshot().state === 'held';
  };

  try {

    app.use(cors());
    app.use(express.json({ limit: "10mb" }));
    const authentication = await createAuthentication(dataDir);
    app.locals.sodpubAuthentication = authentication;
    app.get("/api/auth/config", (_req, res) => res.set("Cache-Control", "no-store").json(getAuthStatus()));
    app.use("/api", requireAuth);
    app.get("/api/auth/session", (req, res) => res.set("Cache-Control", "no-store").json({ schemaVersion: "sodpub-auth-session-1", ...getAuthStatus(), principal: getAuthenticatedActor(req) ?? null, roles: getRequestRoles(req) }));
    app.get('/api/ops/data-ownership', requireMinimumRole('auditor'), async (_req, res) => {
      await checkOwnership(); res.set('Cache-Control', 'no-store').json(ownership.snapshot());
    });
    app.use(async (req, res, next) => {
      if (req.path === '/health') { await checkOwnership(); next(); return; }
      if (!(await checkOwnership())) { res.set('Cache-Control', 'no-store').status(503).json({ error: 'data-owner-unavailable' }); return; }
      next();
    });

    await ensureDir(dataDir);
    await ensureDir(uploadDir);

    const audit = createAuditLogger({ dataDir });
    consumers.push(() => audit.close());
    await audit.init();
    const executor = createJobExecutor({ dataDir, audit, engine, workerEnabled: Boolean(workerToken) });
    producers.push(() => executor.close());
    const operations = await createLocalOperations({ dataDir, audit });
    producers.push(() => operations.close());
    await executor.init();
    registerLocalOperationRoutes(app, operations);
    registerZeebeExecutionRoutes(app, executor, workerToken);

    const probes = createServiceProbes({ dataDir, auditEnabled: audit.enabled });
    probes.push({ id: 'ownership', method: 'api_data_ownership', async run() {
      return await checkOwnership() ? { status: 'up', message: 'ownership_held' }
        : { status: 'down', message: ownership.snapshot().state === 'closing' ? 'ownership_closing' : 'ownership_lost' };
    } });
    probes.push({ id: 'operations', method: 'local_operations', async run() {
      const state = operations.summary();
      return !state.healthy ? { status: 'down', message: 'operations_storage_error' }
        : state.inspectionRequired ? { status: 'degraded', message: 'operations_publication_inspection' }
        : state.interrupted ? { status: 'degraded', message: 'operations_interrupted' }
        : !state.accepting ? { status: 'degraded', message: 'operations_stopping' }
        : { status: 'up', message: 'operations_ready' };
    } });
    probes.push({ id: "identity", method: "authentication_configuration", run: authentication.probe });
    probes.push({ id: "audit", method: "retained_audit", async run() {
      const state = audit.summary();
      if (!state.local.healthy || state.local.error) return { status: "down", message: "audit_storage_error" };
      if (!state.enabled) return { status: "up", message: "audit_local_only" };
      if (!state.delivery.targetMatches) return { status: "degraded", message: "audit_destination_required" };
      if (state.delivery.error) return { status: "degraded", message: "audit_delivery_failed" };
      if (state.local.oldestPendingAt && Date.now() - Date.parse(state.local.oldestPendingAt) > 30000) return { status: "degraded", message: "audit_backlog" };
      return { status: "up", message: "audit_ready" };
    } });
    probes.push({ id: "execution", method: "local_queue", async run() {
      const state = executor.overview();
      return !state.accepting ? { status: "degraded", message: "execution_stopping" }
        : state.recoveryIssues.length ? { status: "degraded", message: "execution_recovery_required" }
        : (state.newJobEngine === "zeebe" || state.zeebePendingJobs > 0) && (!state.worker.configured || !state.worker.fresh || state.worker.broker !== "up" || state.worker.control !== "ready")
          ? { status: "degraded", message: "execution_worker_unavailable" }
        : { status: "up", message: "execution_ready" };
    } });
    probes.push({ id: 'computation', method: 'owned_computation_queue', async run() {
      const state = semanticComputationSnapshot();
      return state.queued >= state.limits.waiting ? { status: 'degraded', message: 'computation_saturated' }
        : { status: 'up', message: state.active ? 'computation_working' : 'computation_ready' };
    } });
    const serviceMonitor = createServiceMonitor(probes, {
      historyFile: path.join(dataDir, ".monitoring", "service-status.json"), intervalMs: monitorIntervalMs
    });
    producers.push(() => serviceMonitor.close());
    await serviceMonitor.init();
    const portalMonitor = process.env.SODPUB_PORTAL_MONITOR_ENABLED === 'true' ? createPortalStatusMonitor(dataDir) : undefined;
    if (portalMonitor) { producers.push(() => portalMonitor.close()); await portalMonitor.init(); }
    app.use((_req, res, next) => {
      res.on("finish", () => serviceMonitor.recordHttpError(res.statusCode));
      next();
    });

    const routes = registerApiRoutes(app, { dataDir, upload, autoApprove, audit, serviceMonitor, portalMonitor, executor, ownership, operations });
    consumers.push(() => routes.close());

    ownerTimer = setInterval(() => { void checkOwnership().catch(() => undefined); }, API_DATA_OWNERSHIP_LIMITS.checkIntervalMs);
    ownerTimer.unref();
    return { app: serverApp, dataDir, uploadDir, audit, serviceMonitor, portalMonitor, executor, operations, ownership, close };
  } catch (error) {
    try { await close(); }
    catch { throw new AggregateError([error], 'API startup failed; cleanup/ownership release is unconfirmed. Inspect data ownership before restarting.'); }
    throw error;
  }
};
