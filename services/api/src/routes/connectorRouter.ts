import { sendSemanticComputationAdmissionFailure } from '../semanticComputationAdmission.js';
import type { Express } from "express";
import { PublicationNotReadyError } from "../signoff.js";
import path from "node:path";
import { existsSync } from "node:fs";
import {
  createPipelinePaths,
  loadManifest,
  readJson,
  safeJsonWrite
} from "@sodpub/core";
import { requireAnyRole } from "../auth.js";
import { publishToCkan, readCkanPreview } from "../ckan.js";
import { readObjectStorageHistory } from '../objectStorageHistory.js';
import { readPiveauHistory } from '../piveauHistory.js';
import { checkPiveauStatus } from '../piveauStatus.js';
import { readCkanHistory } from '../ckanHistory.js';
import { readPiveauPreview, publishToPiveau } from '../piveau.js';
import { MetadataRevisionConflict } from '../metadataMutation.js';
import { importCypherFile, isNeo4jConfigured, runCypherSmokeQueries } from "../neo4j.js";
import { exportDirectoryToObjectStorage, readObjectStoragePreview } from "../objectStorage.js";
import { recordOperatorAction } from "../operatorActionHistory.js";
import { markPackageStale } from "../packageRefresh.js";
import { exportToRdfStore } from "../rdfStore.js";
import { readPublicDistributionPreview, PublicDistributionBusy } from '../publicDistribution.js';
import { readPublicRdfDistributionPreview, PublicRdfDistributionBusy } from '../publicRdfDistribution.js';
import { isPublicRdfSelection } from '@sodpub/core';
import { readCkanObservation, CkanObservationBusy } from '../ckanObservation.js';
import { readPublicDistributionObservation, PublicDistributionObservationBusy } from '../publicDistributionObservation.js';

type AuditLike = {
  recordEvent(event: { jobId: string; eventType: string; payload?: Record<string, unknown> }): Promise<unknown>;
};

export const registerConnectorRoutes = (app: Express, deps: { dataDir: string; audit: AuditLike }) => {
  app.get('/api/jobs/:jobId/distribution/status', requireAnyRole(['data-steward', 'admin']), async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
    if (!uuid.test(req.params.jobId) || Object.keys(req.query).some(key => key !== 'distributionId')
      || req.query.distributionId !== undefined && (typeof req.query.distributionId !== 'string' || !uuid.test(req.query.distributionId))) {
      res.status(400).json({ error: 'distribution-observation-request-invalid' }); return;
    }
    const controller = new AbortController(), stop = () => { if (!res.writableEnded) controller.abort(); };
    req.once('aborted', stop); res.once('close', stop); if (req.aborted || res.destroyed) controller.abort();
    try {
      const manifest = await loadManifest(deps.dataDir, req.params.jobId);
      if (manifest.status !== 'completed') { res.status(409).json({ error: 'distribution-job-not-completed' }); return; }
      const value = await readPublicDistributionObservation(createPipelinePaths(deps.dataDir, req.params.jobId).jobDir,
        req.params.jobId, typeof req.query.distributionId === 'string' ? req.query.distributionId : null, controller.signal);
      if (!res.destroyed) res.json(value);
    } catch (failure) {
      if (sendSemanticComputationAdmissionFailure(failure, res)) return;
      if (!res.destroyed) res.status(failure instanceof PublicDistributionObservationBusy ? 429 : (failure as NodeJS.ErrnoException).code === 'ENOENT' ? 404 : 503)
        .json({ error: failure instanceof PublicDistributionObservationBusy ? 'distribution-observation-busy' : 'distribution-observation-unavailable' });
    } finally { req.off('aborted', stop); res.off('close', stop); }
  });
  app.get('/api/jobs/:jobId/distribution/rdf/preview', requireAnyRole(['data-steward', 'admin']), async (req, res) => {
    res.set('Cache-Control', 'no-store');
    let selection: unknown;
    try {
      if (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(req.params.jobId)
        || Object.keys(req.query).some(k => k !== 'selection') || typeof req.query.selection !== 'string' || req.query.selection.length > 1024) throw new Error();
      selection = JSON.parse(req.query.selection);
      if (!isPublicRdfSelection(selection)) throw new Error();
    } catch (caughtAdmissionError) { if (sendSemanticComputationAdmissionFailure(caughtAdmissionError, res)) return; res.status(400).json({ error: 'rdf-distribution-request-invalid' }); return; }
    const controller = new AbortController(), stop = () => { if (!res.writableEnded) controller.abort(); };
    req.once('aborted', stop); res.once('close', stop); if (req.aborted || res.destroyed) controller.abort();
    try {
      const manifest = await loadManifest(deps.dataDir, req.params.jobId);
      if (manifest.status !== 'completed') { res.status(409).json({ error: 'distribution-job-not-completed' }); return; }
      const value = await readPublicRdfDistributionPreview(createPipelinePaths(deps.dataDir, req.params.jobId).jobDir, req.params.jobId, selection, controller.signal);
      if (!res.destroyed) res.json(value);
    } catch (failure) {
      if (sendSemanticComputationAdmissionFailure(failure, res)) return;
      if (!res.destroyed) res.status(failure instanceof PublicRdfDistributionBusy ? 429 : failure instanceof MetadataRevisionConflict ? 409 : (failure as NodeJS.ErrnoException).code === 'ENOENT' ? 404 : 503)
        .json({ error: failure instanceof PublicRdfDistributionBusy ? 'rdf-distribution-preview-busy' : 'rdf-distribution-preview-unavailable' });
    } finally { req.off('aborted', stop); res.off('close', stop); }
  });
  app.get('/api/jobs/:jobId/ckan/status', requireAnyRole(['data-steward', 'admin']), async (req, res) => {
    res.set('Cache-Control', 'no-store');
    if (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(req.params.jobId)
      || Object.keys(req.query).some(k => k !== 'verifyCsv') || req.query.verifyCsv !== undefined && !['true', 'false'].includes(req.query.verifyCsv as string)) {
      res.status(400).json({ error: 'ckan-observation-request-invalid' }); return;
    }
    const controller = new AbortController(), stop = () => { if (!res.writableEnded) controller.abort(); };
    req.once('aborted', stop); res.once('close', stop); if (req.aborted || res.destroyed) controller.abort();
    try {
      const manifest = await loadManifest(deps.dataDir, req.params.jobId);
      if (manifest.status !== 'completed') { res.status(409).json({ error: 'ckan-observation-job-not-completed' }); return; }
      const value = await readCkanObservation({ jobDir: createPipelinePaths(deps.dataDir, req.params.jobId).jobDir, jobId: req.params.jobId,
        verifyCsv: req.query.verifyCsv === 'true', signal: controller.signal });
      if (!res.destroyed) res.json(value);
    } catch (error) {
      if (sendSemanticComputationAdmissionFailure(error, res)) return;
      if (!res.destroyed) res.status(error instanceof CkanObservationBusy ? 429 : (error as NodeJS.ErrnoException).code === 'ENOENT' ? 404 : 503)
        .json({ error: error instanceof CkanObservationBusy ? 'ckan-observation-busy' : 'ckan-observation-unavailable' });
    } finally { req.off('aborted', stop); res.off('close', stop); }
  });
  app.get('/api/jobs/:jobId/distribution/preview', requireAnyRole(['data-steward', 'admin']), async (req, res) => {
    res.set('Cache-Control', 'no-store');
    if (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(req.params.jobId) || Object.keys(req.query).length) {
      res.status(400).json({ error: 'distribution-request-invalid' }); return;
    }
    try {
      const manifest = await loadManifest(deps.dataDir, req.params.jobId);
      if (manifest.status !== 'completed') { res.status(409).json({ error: 'distribution-job-not-completed' }); return; }
      const value = await readPublicDistributionPreview(createPipelinePaths(deps.dataDir, req.params.jobId).jobDir, req.params.jobId);
      if (!res.destroyed) res.json(value);
    } catch (failure) {
      if (sendSemanticComputationAdmissionFailure(failure, res)) return;
      if (!res.destroyed) res.status(failure instanceof PublicDistributionBusy ? 429 : (failure as NodeJS.ErrnoException).code === 'ENOENT' ? 404 : 503)
        .json({ error: failure instanceof PublicDistributionBusy ? 'distribution-preview-busy' : 'distribution-preview-unavailable' });
    }
  });
  app.get('/api/jobs/:jobId/piveau/status', requireAnyRole(['data-steward', 'admin']), async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      if (!/^[0-9a-f-]{36}$/i.test(req.params.jobId)) { res.status(400).json({ error: 'Invalid job ID' }); return; }
      await loadManifest(deps.dataDir, req.params.jobId);
      res.json(await checkPiveauStatus(req.params.jobId, createPipelinePaths(deps.dataDir, req.params.jobId).jobDir));
    } catch (caughtAdmissionError) { if (sendSemanticComputationAdmissionFailure(caughtAdmissionError, res)) return; res.status(400).json({ error: 'piveau status check unavailable. Check server configuration and job.' }); }
  });
  app.get('/api/jobs/:jobId/piveau/preview', requireAnyRole(['data-steward', 'admin']), async (req, res) => {
    try {
      if (!/^[0-9a-f-]{36}$/i.test(req.params.jobId)) { res.status(400).json({ error: 'Invalid job ID' }); return; }
      const manifest = await loadManifest(deps.dataDir, req.params.jobId);
      if (manifest.status !== 'completed') { res.status(409).json({ error: 'Complete CSV review first.' }); return; }
      res.setHeader('Cache-Control', 'no-store');
      res.json(await readPiveauPreview(createPipelinePaths(deps.dataDir, req.params.jobId).jobDir));
    } catch (caughtAdmissionError) { if (sendSemanticComputationAdmissionFailure(caughtAdmissionError, res)) return; res.status(400).json({ error: 'piveau preview unavailable.' }); }
  });
  app.post('/api/jobs/:jobId/piveau/publish', requireAnyRole(['data-steward', 'admin']), async (req, res) => {
    try {
      if (!/^[0-9a-f-]{36}$/i.test(req.params.jobId)) { res.status(400).json({ error: 'Invalid job ID' }); return; }
      if (req.query.dryRun !== undefined && req.query.dryRun !== 'true' && req.query.dryRun !== 'false') { res.status(400).json({ error: 'Invalid dryRun value' }); return; }
      const manifest = await loadManifest(deps.dataDir, req.params.jobId);
      if (manifest.status !== 'completed') { res.status(409).json({ error: 'Complete CSV review first.' }); return; }
      const result = await publishToPiveau(createPipelinePaths(deps.dataDir, req.params.jobId).jobDir,
        { dryRun: req.query.dryRun !== 'false', revision: req.body?.revision, actor: req.body?.actor, confirmed: req.body?.confirmed });
      if (!result.dryRun) await deps.audit.recordEvent({ jobId: req.params.jobId, eventType: 'piveau.publication', payload: result });
      res.json(result);
    } catch (error) {
      if (sendSemanticComputationAdmissionFailure(error, res)) return;
      res.status(error instanceof PublicationNotReadyError || error instanceof MetadataRevisionConflict ? 409 : 400)
        .json({ error: error instanceof MetadataRevisionConflict ? 'piveau preview changed. Refresh before publishing.' : 'piveau publication unavailable. Check prerequisites and retained attempt evidence.' });
    }
  });
  app.get("/api/jobs/:jobId/neo4j", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const graphModel = await readJson(path.join(paths.graphDir, "neo4j-graph-model.json"));
      const importPlan = await readJson(path.join(paths.graphDir, "neo4j-import-plan.json"));
      const readiness = await readJson(path.join(paths.graphDir, "neo4j-readiness.json"));
      const smokeQuerySuite = await readJson(path.join(paths.graphDir, "neo4j-smoke-query-suite.json"));
      const importResult = await readJson(path.join(paths.graphDir, "neo4j-import-result.json"));
      const apiContract = await readJson(path.join(paths.graphDir, "neo4j-api-contract.json"));
      res.json({ graphModel, importPlan, readiness, smokeQuerySuite, importResult, apiContract, configured: isNeo4jConfigured() });
    } catch (caughtAdmissionError) {
      if (sendSemanticComputationAdmissionFailure(caughtAdmissionError, res)) return;
      res.status(404).json({ error: "Neo4j graph artifacts not found" });
    }
  });

  app.post("/api/jobs/:jobId/neo4j/import", requireAnyRole(["data-steward"]), async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const cypherPath = path.join(paths.graphDir, "neo4j-import.cypher");
      if (!existsSync(cypherPath)) {
        res.status(404).json({ error: "Neo4j import script not found" });
        return;
      }
      const result = await importCypherFile(cypherPath);
      if (!result.configured) {
        res.status(409).json({
          error: "Neo4j is not configured. Set NEO4J_URI, NEO4J_USER, and NEO4J_PASSWORD.",
          ...result
        });
        return;
      }
      await safeJsonWrite(path.join(paths.graphDir, "neo4j-import-result.json"), {
        schemaVersion: "sodpub-neo4j-import-result-1.36.0",
        generatedAt: new Date().toISOString(),
        executionState: "imported",
        configured: result.configured,
        executedStatements: result.executedStatements,
        skippedStatements: result.skippedStatements,
        smokeQueriesPassed: null,
        statementResults: result.statementResults ?? []
      });
      await markPackageStale(paths.jobDir, "neo4j import result written");
      await deps.audit.recordEvent({ jobId: req.params.jobId, eventType: "neo4j.import.executed", payload: result as Record<string, unknown> });
      res.json(result);
    } catch (error) {
      if (sendSemanticComputationAdmissionFailure(error, res)) return;
      res.status(500).json({ error: error instanceof Error ? error.message : "Neo4j import failed" });
    }
  });

  app.post("/api/jobs/:jobId/neo4j/smoke", requireAnyRole(["data-steward"]), async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const cypherPath = path.join(paths.graphDir, "neo4j-smoke-queries.cypher");
      if (!existsSync(cypherPath)) {
        res.status(404).json({ error: "Neo4j smoke query script not found" });
        return;
      }
      const result = await runCypherSmokeQueries(cypherPath);
      if (!result.configured) {
        res.status(409).json({
          error: "Neo4j is not configured. Set NEO4J_URI, NEO4J_USER, and NEO4J_PASSWORD.",
          ...result
        });
        return;
      }
      const existing = await readJson<Record<string, unknown>>(path.join(paths.graphDir, "neo4j-import-result.json"));
      await safeJsonWrite(path.join(paths.graphDir, "neo4j-import-result.json"), {
        ...existing,
        generatedAt: new Date().toISOString(),
        executionState: "smoke-tested",
        smokeQueriesPassed: result.passed,
        smokeQueryResult: result
      });
      await markPackageStale(paths.jobDir, "neo4j smoke query result written");
      await recordOperatorAction(paths.jobDir, {
        actionId: "neo4j-smoke",
        label: "Neo4j smoke test",
        endpoint: `/api/jobs/${req.params.jobId}/neo4j/smoke`,
        method: "POST",
        result: "completed",
        actor: typeof req.body.actor === "string" ? req.body.actor : null,
        evidenceEffect: "updated graph/neo4j-import-result.json",
        requiresRefreshAfterwards: true,
        error: null
      });
      await deps.audit.recordEvent({ jobId: req.params.jobId, eventType: "neo4j.smoke.executed", payload: { passed: result.passed, executedQueries: result.executedQueries } });
      res.json(result);
    } catch (error) {
      if (sendSemanticComputationAdmissionFailure(error, res)) return;
      res.status(500).json({ error: error instanceof Error ? error.message : "Neo4j smoke queries failed" });
    }
  });

  app.post("/api/jobs/:jobId/rdf-store/export", requireAnyRole(["data-steward"]), async (req, res) => {
    try {
      const manifest = await loadManifest(deps.dataDir, req.params.jobId);
      if (manifest.status !== "completed") {
        res.status(409).json({ error: "Job must be completed before RDF store export" });
        return;
      }
      const dryRun = req.query.dryRun !== "false";
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const result = await exportToRdfStore(paths.jobDir, { dryRun });
      if (!result.configured) {
        res.status(409).json({
          error: "RDF store is not configured. Set RDF_STORE_GRAPH_STORE_ENDPOINT.",
          ...result
        });
        return;
      }
      await recordOperatorAction(paths.jobDir, {
        actionId: dryRun ? "rdf-store-dry-run" : "rdf-store-export",
        label: dryRun ? "RDF store dry-run" : "RDF store export",
        endpoint: `/api/jobs/${req.params.jobId}/rdf-store/export?dryRun=${String(dryRun)}`,
        method: "POST",
        result: "completed",
        actor: typeof req.body.actor === "string" ? req.body.actor : null,
        evidenceEffect: dryRun ? "validated RDF store export request" : "executed RDF store export",
        requiresRefreshAfterwards: false,
        error: null
      });
      await deps.audit.recordEvent({ jobId: req.params.jobId, eventType: dryRun ? "rdf_store.export.dry_run" : "rdf_store.export.executed", payload: result as Record<string, unknown> });
      res.json(result);
    } catch (error) {
      if (sendSemanticComputationAdmissionFailure(error, res)) return;
      res.status(500).json({ error: error instanceof Error ? error.message : "RDF store export failed" });
    }
  });

  app.get('/api/jobs/:jobId/object-storage/history', requireAnyRole(['data-steward']), async (req, res) => {
    try {
      if (!/^[0-9a-f-]{36}$/i.test(req.params.jobId)) { res.status(400).json({ error: 'Invalid job ID' }); return; }
      await loadManifest(deps.dataDir, req.params.jobId);
      res.setHeader('Cache-Control', 'no-store');
      res.json(await readObjectStorageHistory(createPipelinePaths(deps.dataDir, req.params.jobId).jobDir));
    } catch (caughtAdmissionError) { if (sendSemanticComputationAdmissionFailure(caughtAdmissionError, res)) return; res.status(400).json({ error: 'Object storage export history unavailable.' }); }
  });

  app.get('/api/jobs/:jobId/piveau/history', requireAnyRole(['data-steward', 'admin']), async (req, res) => {
    try {
      if (!/^[0-9a-f-]{36}$/i.test(req.params.jobId)) { res.status(400).json({ error: 'Invalid job ID' }); return; }
      await loadManifest(deps.dataDir, req.params.jobId);
      res.setHeader('Cache-Control', 'no-store');
      res.json(await readPiveauHistory(createPipelinePaths(deps.dataDir, req.params.jobId).jobDir));
    } catch (caughtAdmissionError) { if (sendSemanticComputationAdmissionFailure(caughtAdmissionError, res)) return; res.status(400).json({ error: 'piveau publication history unavailable.' }); }
  });

  app.get('/api/jobs/:jobId/ckan/history', requireAnyRole(['data-steward', 'admin']), async (req, res) => {
    try {
      if (!/^[0-9a-f-]{36}$/i.test(req.params.jobId)) { res.status(400).json({ error: 'Invalid job ID' }); return; }
      await loadManifest(deps.dataDir, req.params.jobId);
      res.setHeader('Cache-Control', 'no-store');
      res.json(await readCkanHistory(createPipelinePaths(deps.dataDir, req.params.jobId).jobDir));
    } catch (caughtAdmissionError) { if (sendSemanticComputationAdmissionFailure(caughtAdmissionError, res)) return; res.status(400).json({ error: 'CKAN publication history unavailable.' }); }
  });

  app.get('/api/jobs/:jobId/ckan/preview', requireAnyRole(['data-steward', 'admin']), async (req, res) => {
    try {
      if (!/^[0-9a-f-]{36}$/i.test(req.params.jobId)) { res.status(400).json({ error: 'Invalid job ID' }); return; }
      const manifest = await loadManifest(deps.dataDir, req.params.jobId);
      if (manifest.status !== 'completed') { res.status(409).json({ error: 'Complete the CSV review before preparing CKAN publication.' }); return; }
      res.json(await readCkanPreview(createPipelinePaths(deps.dataDir, req.params.jobId).jobDir));
    } catch (error) { if (sendSemanticComputationAdmissionFailure(error, res)) return; res.status(400).json({ error: error instanceof Error ? error.message : 'CKAN preview unavailable.' }); }
  });

  app.post("/api/jobs/:jobId/ckan/publish", requireAnyRole(["data-steward"]), async (req, res) => {
    try {
      if (!/^[0-9a-f-]{36}$/i.test(req.params.jobId)) { res.status(400).json({ error: 'Invalid job ID' }); return; }
      const manifest = await loadManifest(deps.dataDir, req.params.jobId);
      if (manifest.status !== "completed") {
        res.status(409).json({ error: "Job must be completed before CKAN publication" });
        return;
      }
      const dryRun = req.query.dryRun !== "false";
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const result = await publishToCkan(paths.jobDir, { dryRun, revision: req.body?.revision, actor: req.body?.actor });
      if (!result.configured) {
        res.status(409).json({
          error: "CKAN is not configured. Set CKAN_BASE_URL and CKAN_API_KEY.",
          ...result
        });
        return;
      }
      await recordOperatorAction(paths.jobDir, {
        actionId: dryRun ? "ckan-dry-run" : "ckan-publish",
        label: dryRun ? "CKAN dry-run" : "CKAN publish",
        endpoint: `/api/jobs/${req.params.jobId}/ckan/publish?dryRun=${String(dryRun)}`,
        method: "POST",
        result: "completed",
        actor: typeof req.body?.actor === "string" ? req.body.actor : null,
        evidenceEffect: dryRun ? "validated CKAN action payload" : "executed CKAN publication",
        requiresRefreshAfterwards: !dryRun,
        error: null
      });
      await deps.audit.recordEvent({ jobId: req.params.jobId, eventType: dryRun ? "ckan.publish.dry_run" : "ckan.publish.executed", payload: result as Record<string, unknown> });
      res.json(result);
    } catch (error) {
      if (sendSemanticComputationAdmissionFailure(error, res)) return;
      res.status(error instanceof PublicationNotReadyError || error instanceof MetadataRevisionConflict ? 409 : 500).json({ error: error instanceof Error ? error.message : "CKAN publication failed" });
    }
  });

  app.get('/api/jobs/:jobId/object-storage/preview', requireAnyRole(['data-steward']), async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      if (!/^[0-9a-f-]{36}$/i.test(req.params.jobId)) { res.status(400).json({ error: 'Invalid job ID' }); return; }
      const manifest = await loadManifest(deps.dataDir, req.params.jobId);
      if (manifest.status !== 'completed') { res.status(409).json({ error: 'Complete CSV review first' }); return; }
      res.json(await readObjectStoragePreview(req.params.jobId, createPipelinePaths(deps.dataDir, req.params.jobId).jobDir));
    } catch (caughtAdmissionError) { if (sendSemanticComputationAdmissionFailure(caughtAdmissionError, res)) return; res.status(400).json({ error: 'Export preview unavailable. Check configuration and local files.' }); }
  });
  app.post(["/api/jobs/:jobId/object-storage/export", "/api/jobs/:jobId/object-storage/export-reviewed"], requireAnyRole(["data-steward"]), async (req, res) => {
    try {
      const manifest = await loadManifest(deps.dataDir, req.params.jobId);
      if (manifest.status !== "completed") {
        res.status(409).json({ error: "Job must be completed before object storage export" });
        return;
      }
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const review = req.path.endsWith('/export-reviewed') ? { revision: req.body?.revision, actor: req.body?.actor, confirmed: req.body?.confirmed } : undefined;
      if (review && (review.confirmed !== true || typeof review.actor !== 'string' || !review.actor.trim() || review.actor.length > 200
        || typeof review.revision !== 'string' || !/^[a-f0-9]{64}$/.test(review.revision))) {
        res.status(400).json({ error: 'Current revision, reviewer name and explicit confirmation are required.' }); return;
      }
      const result = await exportDirectoryToObjectStorage(req.params.jobId, paths.jobDir, review);
      if (!result.configured) {
        res.status(409).json({
          error: "Object storage is not configured. Set S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID, and S3_SECRET_ACCESS_KEY.",
          ...result
        });
        return;
      }
      await deps.audit.recordEvent({ jobId: req.params.jobId, eventType: result.status === 'completed' ? "object_storage.exported" : "object_storage.export_uncertain", payload: result as Record<string, unknown> });
      res.status(result.status === 'completed' ? 200 : 502).json(result);
    } catch (error) {
      if (sendSemanticComputationAdmissionFailure(error, res)) return;
      res.status(error instanceof MetadataRevisionConflict ? 409 : 500).json({ error: "Object storage export failed. Refresh preview and check local attempt evidence before retrying." });
    }
  });
};
