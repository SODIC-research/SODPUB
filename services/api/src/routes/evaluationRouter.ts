import type { Express } from "express";
import path from "node:path";
import { mkdir, writeFile } from "node:fs/promises";
import {
  createBatchEvaluationAggregationPlan,
  createComparativeBaselineProtocol,
  createConditionComparisonTemplate,
  createDescriptiveStatisticsTemplate,
  createDissertationEvaluationAggregation,
  createDissertationEvaluationApiContract,
  createDissertationStudyProtocol,
  createEvaluationAnalysisNotebookPlan,
  createEvaluationCsvExportSchema,
  createEvaluationDashboardSpec,
  createEvaluationDataManagementPlan,
  createEvaluationExportApiContract,
  createEvaluationMeasurementModel,
  createEvaluationMetricCatalog,
  createEvaluationParticipantTaskProtocol,
  createEvaluationRunRecordSchema,
  createPipelinePaths,
  createValidityThreatRegister,
  ensureDir,
  listManifests,
  readJson,
  safeJsonWrite,
  serializeEvaluationRunsCsv,
  validateEvidencePackage,
  type DissertationEvaluationRunRecord,
  type QualityReport
} from "@sodpub/core";
import { requireAnyRole } from "../auth.js";

type AuditLike = {
  recordEvent(event: { jobId: string; eventType: string; payload?: Record<string, unknown> }): Promise<unknown>;
};

export const registerEvaluationRoutes = (app: Express, deps: { dataDir: string; audit: AuditLike }) => {
  app.get("/api/evaluation/measurement-model", (_req, res) => {
    res.json(createEvaluationMeasurementModel());
  });

  app.get("/api/evaluation/comparative-baseline-protocol", (_req, res) => {
    res.json(createComparativeBaselineProtocol());
  });

  app.get("/api/evaluation/dissertation", (_req, res) => {
    res.json({
      studyProtocol: createDissertationStudyProtocol(),
      runRecordSchema: createEvaluationRunRecordSchema(),
      conditionComparisonTemplate: createConditionComparisonTemplate(),
      aggregationPlan: createBatchEvaluationAggregationPlan(),
      descriptiveStatisticsTemplate: createDescriptiveStatisticsTemplate(),
      validityThreatRegister: createValidityThreatRegister(),
      apiContract: createDissertationEvaluationApiContract()
    });
  });

  app.get("/api/evaluation/dashboard", (_req, res) => {
    res.json({
      dashboardSpec: createEvaluationDashboardSpec(),
      metricCatalog: createEvaluationMetricCatalog(),
      csvExportSchema: createEvaluationCsvExportSchema(),
      participantTaskProtocol: createEvaluationParticipantTaskProtocol(),
      dataManagementPlan: createEvaluationDataManagementPlan(),
      analysisNotebookPlan: createEvaluationAnalysisNotebookPlan(),
      exportApiContract: createEvaluationExportApiContract()
    });
  });

  app.get("/api/evaluation/export/aggregation.json", async (_req, res) => {
    try {
      const aggregation = await readJson(path.join(deps.dataDir, "evaluation", "dissertation-evaluation-aggregation.json"));
      res.json(aggregation);
    } catch {
      res.status(404).json({ error: "Evaluation aggregation not found. Run POST /api/evaluation/aggregate first." });
    }
  });

  app.get("/api/evaluation/export/runs.csv", async (_req, res) => {
    try {
      const aggregation = await readJson<{ runs?: DissertationEvaluationRunRecord[] }>(path.join(deps.dataDir, "evaluation", "dissertation-evaluation-aggregation.json"));
      const csv = serializeEvaluationRunsCsv(aggregation.runs ?? []);
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", "attachment; filename=dissertation-evaluation-runs.csv");
      res.send(csv);
    } catch {
      res.status(404).json({ error: "Evaluation aggregation not found. Run POST /api/evaluation/aggregate first." });
    }
  });

  app.post("/api/evaluation/aggregate", requireAnyRole(["data-steward", "admin"]), async (req, res) => {
    try {
      const requestedJobIds = Array.isArray(req.body.jobIds) ? req.body.jobIds.map((item: unknown) => String(item)) : null;
      const condition = ["ad-hoc", "portal-native", "sodpub"].includes(String(req.body.condition)) ? String(req.body.condition) as DissertationEvaluationRunRecord["condition"] : "sodpub";
      const manifests = (await listManifests(deps.dataDir)).filter((manifest) => manifest.status === "completed" && (!requestedJobIds || requestedJobIds.includes(manifest.jobId)));
      const runs: DissertationEvaluationRunRecord[] = [];

      for (const manifest of manifests) {
        const paths = createPipelinePaths(deps.dataDir, manifest.jobId);
        const qualityBefore = await readJson<QualityReport>(path.join(paths.validationDir, "quality-before.json"));
        const qualityAfter = await readJson<QualityReport>(path.join(paths.validationDir, "quality-after.json"));
        const qualityMethodologyVersion = qualityBefore.measurement?.version ?? "legacy-unversioned";
        if (qualityMethodologyVersion !== (qualityAfter.measurement?.version ?? "legacy-unversioned")) {
          throw new Error(`Job ${manifest.jobId} has different before/after quality methodology versions. Re-evaluate the input.`);
        }
        const validationAfter = await readJson<{ issues: Array<{ severity?: string }> }>(path.join(paths.validationDir, "validation-result-after.json"));
        const reviewSummary = await readJson<{ accepted: number; rejected: number }>(path.join(paths.provenanceDir, "review-summary.json"));
        const schemaProfile = await readJson<{ rowCount?: number; columnCount?: number; columns?: unknown[] }>(path.join(paths.metadataDir, "schema-profile.json"));
        const evidenceValidation = await validateEvidencePackage(paths.jobDir);
        const createdAt = new Date(manifest.createdAt).getTime();
        const updatedAt = new Date(manifest.updatedAt).getTime();

        runs.push({
          jobId: manifest.jobId,
          datasetTitle: manifest.title,
          condition,
          rows: Number(schemaProfile.rowCount ?? 0),
          columns: Number(schemaProfile.columnCount ?? schemaProfile.columns?.length ?? 0),
          qualityBefore: Number(qualityBefore.overall),
          qualityAfter: Number(qualityAfter.overall),
          qualityMethodologyVersion,
          dataQualityBefore: qualityBefore.metrics.dataQuality,
          dataQualityAfter: qualityAfter.metrics.dataQuality,
          qualityDelta: Number((Number(qualityAfter.overall) - Number(qualityBefore.overall)).toFixed(3)),
          metadataBefore: Number(qualityBefore.metadata ?? 0),
          metadataAfter: Number(qualityAfter.metadata ?? 0),
          metadataDelta: Number((Number(qualityAfter.metadata ?? 0) - Number(qualityBefore.metadata ?? 0)).toFixed(3)),
          acceptedChanges: Number(reviewSummary.accepted ?? 0),
          rejectedChanges: Number(reviewSummary.rejected ?? 0),
          validationIssuesAfter: validationAfter.issues.length,
          validationViolationsAfter: validationAfter.issues.filter((issue) => issue.severity === "violation").length,
          evidenceArtifactCount: evidenceValidation.checkedArtifacts,
          verifiedChecksums: evidenceValidation.verifiedChecksums,
          timeToPublicationSeconds: Number.isFinite(createdAt) && Number.isFinite(updatedAt) ? Math.max(0, Math.round((updatedAt - createdAt) / 1000)) : null
        });
      }

      const aggregation = createDissertationEvaluationAggregation(runs);
      const evaluationDir = path.join(deps.dataDir, "evaluation");
      await ensureDir(evaluationDir);
      await safeJsonWrite(path.join(evaluationDir, "dissertation-evaluation-aggregation.json"), aggregation);
      await mkdir(evaluationDir, { recursive: true });
      const csv = serializeEvaluationRunsCsv(runs);
      await safeJsonWrite(path.join(evaluationDir, "dissertation-evaluation-export-metadata.json"), { generatedAt: new Date().toISOString(), csvFile: "dissertation-evaluation-runs.csv", runCount: runs.length });
      await writeFile(path.join(evaluationDir, "dissertation-evaluation-runs.csv"), csv, "utf-8");
      await deps.audit.recordEvent({ jobId: "evaluation", eventType: "evaluation.aggregated", payload: { runCount: runs.length, condition } });
      res.json(aggregation);
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : "Evaluation aggregation failed" });
    }
  });
};
