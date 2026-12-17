import { sendSemanticComputationAdmissionFailure } from '../semanticComputationAdmission.js';
import type { Express } from "express";
import { authEnabled, getRequestRoles, requireMinimumRole, requireAnyRole } from "../auth.js";
import { readPublicationWorkflow } from "../publicationWorkflow.js";
import type { LocalOperations } from '../localOperations.js';
import { readSemanticWorkflow, SemanticWorkflowBusy } from '../semanticWorkflow.js';
import { readPublicationHandoff, PublicationHandoffBusy } from '../publicationHandoff.js';

export function registerPublicationWorkflowRoutes(app: Express, deps: { dataDir: string; operations?: LocalOperations }) {
  app.get('/api/jobs/:jobId/workflow/publication', requireAnyRole(['data-steward', 'admin']), async (req, res) => {
    res.set('Cache-Control', 'no-store').vary('Authorization');
    if (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(req.params.jobId) || Object.keys(req.query).length) { res.status(400).json({ error: 'publication-handoff-request-invalid' }); return; }
    const controller = new AbortController(), stop = () => { if (!res.writableEnded) controller.abort(); };
    req.once('aborted', stop); res.once('close', stop); if (req.aborted || res.destroyed) controller.abort();
    try {
      const value = await readPublicationHandoff({ dataDir: deps.dataDir, jobId: req.params.jobId, signal: controller.signal,
        observeOperations: deps.operations ? () => deps.operations!.summary(req.params.jobId) : undefined });
      if (!res.destroyed) res.json(value);
    } catch (error) { if (sendSemanticComputationAdmissionFailure(error, res)) return; if (!res.destroyed) res.status(error instanceof PublicationHandoffBusy ? 429 : (error as NodeJS.ErrnoException).code === 'ENOENT' ? 404 : 503)
      .json({ error: error instanceof PublicationHandoffBusy ? 'publication-handoff-busy' : 'publication-handoff-unavailable' }); }
    finally { req.off('aborted', stop); res.off('close', stop); }
  });
  app.get('/api/jobs/:jobId/workflow/semantic', requireAnyRole(['data-steward', 'admin']), async (req, res) => {
    res.set('Cache-Control', 'no-store');
    if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(req.params.jobId) || Object.keys(req.query).length) { res.status(400).json({ error: 'semantic-workflow-request-invalid' }); return; }
    const controller = new AbortController(), stop = () => { if (!res.writableEnded) controller.abort(); };
    req.once('aborted', stop); res.once('close', stop);
    if (req.aborted || res.destroyed) controller.abort();
    try {
      const value = await readSemanticWorkflow({ dataDir: deps.dataDir, jobId: req.params.jobId, signal: controller.signal,
        observeOperations: deps.operations ? () => deps.operations!.summary(req.params.jobId) : undefined });
      if (!res.destroyed) res.json(value);
    } catch (error) {
      if (sendSemanticComputationAdmissionFailure(error, res)) return;
      if (!res.destroyed) res.status(error instanceof SemanticWorkflowBusy ? 429 : (error as NodeJS.ErrnoException).code === 'ENOENT' ? 404 : 503)
        .json({ error: error instanceof SemanticWorkflowBusy ? 'semantic-workflow-busy' : 'semantic-workflow-unavailable' });
    } finally { req.off('aborted', stop); res.off('close', stop); }
  });
  app.get("/api/jobs/:jobId/workflow", requireMinimumRole("auditor"), async (req, res) => {
    res.set("Cache-Control", "no-store");
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(req.params.jobId)) {
      res.status(400).json({ error: "Invalid job UUID" }); return;
    }
    const enforced = authEnabled(), roles = getRequestRoles(req);
    try {
      res.json(await readPublicationWorkflow(deps.dataDir, req.params.jobId, { enforced, roles, signoffRoles: [],
        refreshPackage: !enforced || roles.includes("data-steward") || roles.includes("admin"),
        publishTargets: !enforced || roles.includes("data-steward") || roles.includes("admin") }, deps.operations ? () => deps.operations!.summary(req.params.jobId) : undefined));
    } catch (error) {
      if (sendSemanticComputationAdmissionFailure(error, res)) return;
      res.status((error as NodeJS.ErrnoException).code === "ENOENT" ? 404 : 503).json({ error: "Current workflow observation unavailable" });
    }
  });
}
