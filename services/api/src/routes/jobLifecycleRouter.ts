import type { Express, RequestHandler } from "express";
import path from "node:path";
import { v4 as uuidv4 } from "uuid";
import { CsvInputError, ReviewValidationError, validateCsvDelimiter, copyOriginalCsv, createPipelinePaths, listManifests, loadManifest, prepareJobDirectories, readJson, type ChangeSuggestion, type SodpubJobManifest } from "@sodpub/core";
import { unlink } from "node:fs/promises";
import { JobExecutionError, writeExecutionJson, type JobExecutor, type ExecutionAudit } from "../jobExecution.js";
import { getAuthenticatedActor, requireAnyRole, requireMinimumRole } from "../auth.js";
import { InitialExecutionMonitorError } from '../initialExecutionMonitor.js';
import { createJobUploads, JobUploadError } from '../jobUploads.js';
import { createJobInventory, JobInventoryError } from '../jobInventory.js';
import { registerCsvReviewWorkspaceRoutes } from './csvReviewWorkspaceRouter.js';
import { registerCsvOriginalSourceRoutes } from './csvOriginalSourceRouter.js';

type UploadLike = {
  single(fieldName: string): RequestHandler;
  boundedSingle?(fieldName: string): RequestHandler;
};

const asyncPreferred = (req: { get(name: string): string | undefined }) => /(?:^|,)\s*respond-async\s*(?:,|$)/i.test(req.get("Prefer") ?? "");
const errorStatus = (error: unknown) => error instanceof JobExecutionError ? error.status : error instanceof CsvInputError ? 422 : error instanceof ReviewValidationError ? 400 : (error as NodeJS.ErrnoException).code === "ENOENT" ? 404 : 500;

export const registerJobLifecycleRoutes = (app: Express, deps: { dataDir: string; upload: UploadLike; autoApprove: boolean; audit: ExecutionAudit; executor: JobExecutor }) => {
  const boundUploads = createJobUploads(deps);
  registerCsvReviewWorkspaceRoutes(app, deps);
  registerCsvOriginalSourceRoutes(app, deps.dataDir);
  const inventory = createJobInventory(deps.dataDir);
  app.get('/api/job-inventory/:jobId', async (req, res) => {
    res.set('Cache-Control', 'no-store').vary('Authorization');
    if (Object.keys(req.query).length) { res.status(400).json({ error: 'job-inventory-query-invalid' }); return; }
    const controller = new AbortController(), stop = () => { if (!res.writableEnded) controller.abort(); };
    req.once('aborted', stop); res.once('close', stop); if (req.aborted || res.destroyed) controller.abort();
    try { const value = await inventory.readJob(req.params.jobId, controller.signal); if (!res.destroyed) res.json(value); }
    catch (error) { if (!res.destroyed) res.status(error instanceof JobInventoryError ? error.status : 503).json({ error: error instanceof JobInventoryError ? error.code : 'job-inventory-job-unavailable' }); }
    finally { req.off('aborted', stop); res.off('close', stop); }
  });
  app.get('/api/job-inventory', async (req, res) => {
    res.set('Cache-Control', 'no-store').vary('Authorization');
    const controller = new AbortController(), stop = () => { if (!res.writableEnded) controller.abort(); };
    req.once('aborted', stop); res.once('close', stop); if (req.aborted || res.destroyed) controller.abort();
    try { const value = await inventory.read(req.query, controller.signal); if (!res.destroyed) res.json(value); }
    catch (error) { if (!res.destroyed) res.status(error instanceof JobInventoryError ? error.status : 503).json({ error: error instanceof JobInventoryError ? error.code : 'job-inventory-unavailable' }); }
    finally { req.off('aborted', stop); res.off('close', stop); }
  });
  app.get('/api/job-uploads/:requestId', requireAnyRole(['operator', 'data-steward', 'auditor']), async (req, res) => {
    res.set('Cache-Control', 'no-store').vary('Authorization');
    if (Object.keys(req.query).length !== 1 || typeof req.query.requestSha256 !== 'string') { res.status(400).json({ error: 'job-upload-pin-invalid' }); return; }
    const controller = new AbortController(), stop = () => { if (!res.writableEnded) controller.abort(); }; req.once('aborted', stop); res.once('close', stop);
    if (req.aborted || res.destroyed) controller.abort();
    try { const value = await boundUploads.inspect(req.params.requestId, req.query.requestSha256, getAuthenticatedActor(req) ?? null, controller.signal); if (!res.destroyed) res.json(value); }
    catch (error) { if (!res.destroyed) res.status(error instanceof JobUploadError ? error.status : 503).json({ error: error instanceof JobUploadError ? error.code : 'job-upload-observation-unavailable' }); }
    finally { req.off('aborted', stop); res.off('close', stop); }
  });
  app.post('/api/job-uploads/:requestId', requireAnyRole(['operator', 'data-steward']),
    deps.upload.boundedSingle?.('file') ?? ((_req, res) => { res.status(503).json({ error: 'job-upload-bounded-parser-unavailable' }); }), async (req, res) => {
      res.set('Cache-Control', 'no-store').vary('Authorization');
      try {
        if (!req.file || !req.body || Object.keys(req.body).length !== 2 || typeof req.body.request !== 'string' || typeof req.body.requestSha256 !== 'string') {
          res.status(400).json({ error: 'job-upload-request-invalid' }); return;
        }
        // After intake begins, finish/retain its actual outcome even when the HTTP client disconnects.
        const value = await boundUploads.accept(req.params.requestId, req.body.request, req.body.requestSha256, req.file.path, getAuthenticatedActor(req) ?? null);
        if (!res.destroyed) res.location(`/api/jobs/${req.params.requestId}/execution`).status(value.state === 'accepted' ? 201 : 409).json(value);
      } catch (error) { if (!res.destroyed) res.status(error instanceof JobUploadError ? error.status : 503).json({ error: error instanceof JobUploadError ? error.code : 'job-upload-intake-unconfirmed' }); }
      finally { if (req.file) await unlink(req.file.path).catch(() => undefined); }
    });
  app.get("/api/execution", requireAnyRole(["operator", "auditor"]), (_req, res) => {
    res.set("Cache-Control", "no-store").json(deps.executor.overview());
  });
  app.get('/api/execution/jobs', requireMinimumRole('auditor'), (req, res) => {
    res.set('Cache-Control', 'no-store');
    try { res.json(deps.executor.executionJobs({ filter: req.query.filter, before: req.query.before, jobId: req.query.jobId })); }
    catch (error) { res.status(error instanceof InitialExecutionMonitorError ? error.status : 503).json({ error: error instanceof InitialExecutionMonitorError ? error.message : 'Initial execution monitoring is unavailable.' }); }
  });
  app.post("/api/jobs", requireAnyRole(["operator", "data-steward"]), deps.upload.single("file"), async (req, res) => {
    try {
      if (!req.file) { res.status(400).json({ error: "Missing file field" }); return; }
      const jobId = uuidv4();
      const delimiter = req.body.delimiter === undefined || req.body.delimiter === "auto" ? undefined : validateCsvDelimiter(req.body.delimiter);
      const now = new Date().toISOString();
      const paths = createPipelinePaths(deps.dataDir, jobId);
      await prepareJobDirectories(paths);
      await copyOriginalCsv(req.file.path, paths);
      const manifest: SodpubJobManifest = { jobId, status: "preparing", createdAt: now, updatedAt: now,
        originalFileName: req.file.originalname, title: String(req.body.title ?? req.file.originalname ?? "Untitled dataset"),
        description: String(req.body.description ?? "Dataset processed by SODPUB"), outputDir: paths.jobDir };
      await writeExecutionJson(path.join(deps.dataDir, jobId, "manifest.json"), manifest);
      await deps.executor.enqueueInitial(manifest, delimiter, deps.autoApprove);
      const submittedBy = getAuthenticatedActor(req);
      if (submittedBy) await deps.audit.recordEvent({ jobId, eventType: "upload.authenticated_submission", payload: { verifiedActor: submittedBy } }).catch(() => undefined);
      res.location(`/api/jobs/${jobId}/execution`);
      if (asyncPreferred(req) || deps.executor.usesZeebe(jobId)) {
        res.set("Preference-Applied", "respond-async").status(201).json(manifest);
      } else { res.status(201).json(await deps.executor.wait(jobId)); }
    } catch (error) {
      res.status(errorStatus(error)).json({ error: error instanceof Error ? error.message : "Upload failed." });
    } finally {
      // Multer owns this temporary upload path; the durable source has been copied.
      if (req.file) await unlink(req.file.path).catch(() => undefined);
    }
  });

  app.get("/api/jobs", async (_req, res) => {
    res.json(await listManifests(deps.dataDir));
  });

  app.get("/api/jobs/:jobId", async (req, res) => {
    try {
      res.json(await loadManifest(deps.dataDir, req.params.jobId));
    } catch {
      res.status(404).json({ error: "Job not found" });
    }
  });

  app.get("/api/jobs/:jobId/suggestions", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const suggestionsPath = path.join(paths.provenanceDir, "suggestions.json");
      const suggestions = await readJson<ChangeSuggestion[]>(suggestionsPath);
      res.json(suggestions);
    } catch {
      res.status(404).json({ error: "Suggestions not found" });
    }
  });

  app.post("/api/jobs/:jobId/review", requireAnyRole(["data-steward"]), async (req, res) => {
    try {
      const jobId = req.params.jobId;
      await deps.executor.submitReview(jobId, req.body);
      const reviewedBy = getAuthenticatedActor(req);
      if (reviewedBy) await deps.audit.recordEvent({ jobId, eventType: "review.authenticated_submission", payload: { verifiedActor: reviewedBy } }).catch(() => undefined);
      res.location(`/api/jobs/${jobId}/execution`);
      const currentManifest = await loadManifest(deps.dataDir, jobId);
      if (asyncPreferred(req) || deps.executor.usesZeebe(jobId) || ["paused", "cancelled"].includes(currentManifest.status)) {
        const manifest = currentManifest;
        res.set("Preference-Applied", "respond-async").status(202).json(manifest);
      } else {
        const manifest = await deps.executor.wait(jobId);
        if (manifest.status !== "completed") { res.status(202).json(manifest); return; }
        const qualityAfter = await readJson(path.join(createPipelinePaths(deps.dataDir, jobId).validationDir, "quality-after.json"));
        res.json({ ...manifest, qualityAfter });
      }
    } catch (error) {
      res.status(errorStatus(error)).json({ error: error instanceof Error ? error.message : "Review submission failed." });
    }
  });

  app.get("/api/jobs/:jobId/execution", async (req, res) => {
    try { res.set("Cache-Control", "no-store").json(await deps.executor.inspect(req.params.jobId)); }
    catch (error) { res.status(errorStatus(error)).json({ error: error instanceof Error ? error.message : "Execution unavailable." }); }
  });
  app.get('/api/jobs/:jobId/execution/preparation', requireAnyRole(['operator', 'data-steward', 'auditor']), async (req, res) => {
    try { res.set('Cache-Control', 'no-store').json(await deps.executor.inspectPreparation(req.params.jobId)); }
    catch (error) { res.status(errorStatus(error)).json({ error: error instanceof Error ? error.message : 'Preparation verification unavailable.' }); }
  });
  app.get('/api/jobs/:jobId/execution/completion', requireAnyRole(['operator', 'data-steward', 'auditor']), async (req, res) => {
    try { res.set('Cache-Control', 'no-store').json(await deps.executor.inspectCompletion(req.params.jobId)); }
    catch (error) { res.status(errorStatus(error)).json({ error: error instanceof JobExecutionError ? error.message : 'Completion verification unavailable.' }); }
  });
  app.get('/api/jobs/:jobId/execution/finalization', requireAnyRole(['operator', 'data-steward', 'auditor']), async (req, res) => {
    res.set('Cache-Control', 'no-store');
    try { res.json(await deps.executor.inspectFinalization(req.params.jobId)); }
    catch (error) { res.status(errorStatus(error)).json({ error: error instanceof JobExecutionError ? error.message : 'Finalization verification unavailable.' }); }
  });
  app.get('/api/jobs/:jobId/execution/writers', requireAnyRole(['operator', 'data-steward', 'auditor']), async (req, res) => {
    res.set('Cache-Control', 'no-store');
    try { res.json(await deps.executor.inspectWriters(req.params.jobId)); }
    catch (error) { res.status(errorStatus(error)).json({ error: error instanceof JobExecutionError ? error.message : 'Writer checkpoint verification unavailable.' }); }
  });
  app.get('/api/jobs/:jobId/execution/initial-package', requireAnyRole(['operator', 'data-steward', 'auditor']), async (req, res) => {
    res.set('Cache-Control', 'no-store');
    try {
      await deps.executor.downloadInitialPackage(req.params.jobId, req.query.sha256, async archive => {
        res.set('X-SODPUB-SHA256', archive.sha256).set('Content-Length', String(archive.bytes));
        await new Promise<void>((resolve, reject) => res.download(archive.path, `sodpub-initial-${req.params.jobId}.zip`,
          { acceptRanges: false, cacheControl: false, lastModified: false }, error => error ? reject(error) : resolve()));
      });
    } catch (error) {
      if (res.headersSent || res.destroyed) res.destroy();
      else res.status(errorStatus(error)).json({ error: error instanceof JobExecutionError ? error.message : 'Initial archive download unavailable.' });
    }
  });
  app.post("/api/jobs/:jobId/execution/retry", requireAnyRole(["operator", "data-steward"]), async (req, res) => {
    try {
      await deps.executor.retry(req.params.jobId, req.body?.revision, req.body?.confirmed);
      res.location(`/api/jobs/${req.params.jobId}/execution`).status(202).json(await loadManifest(deps.dataDir, req.params.jobId));
    } catch (error) { res.status(errorStatus(error)).json({ error: error instanceof Error ? error.message : "Retry failed." }); }
  });
  for (const action of ["pause", "cancel", "resume"] as const) {
    app.post(`/api/jobs/:jobId/execution/${action}`, requireAnyRole(["operator", "data-steward"]), async (req, res) => {
      try {
        if (action === "resume") await deps.executor.resume(req.params.jobId, req.body);
        else await deps.executor.requestControl(req.params.jobId, action, req.body);
        res.location(`/api/jobs/${req.params.jobId}/execution`).status(202).json(await deps.executor.inspect(req.params.jobId));
      } catch (error) { res.status(errorStatus(error)).json({ error: error instanceof JobExecutionError ? error.message : "Execution control could not be saved." }); }
    });
  }

  app.get("/api/jobs/:jobId/manifest", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      res.json(await readJson(path.join(paths.jobDir, "manifest.json")));
    } catch {
      res.status(404).json({ error: "Evidence manifest not found" });
    }
  });
};
