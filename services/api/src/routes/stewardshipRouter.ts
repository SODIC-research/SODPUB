import type { Express } from "express";
import path from "node:path";
import {
  createPipelinePaths,
  loadManifest,
  readJson,
} from "@sodpub/core";
import { readDataDictionaryState, updateDataDictionaryEntry } from "../dataDictionary.js";
import { markPackageStale } from "../packageRefresh.js";
import { updatePublicationMetadata } from "../publicationMetadata.js";
import { refreshStewardWorkbenchState } from "../stewardWorkbench.js";
import { authEnabled, getRequestRoles, requireAnyRole } from "../auth.js";
import { readPublicationMetadataState } from "../officialMetadataValidation.js";
import { MetadataRevisionConflict, withMetadataLock } from "../metadataMutation.js";

type AuditLike = {
  recordEvent(event: { jobId: string; eventType: string; payload?: Record<string, unknown> }): Promise<unknown>;
};

export const registerStewardshipRoutes = (app: Express, deps: { dataDir: string; audit: AuditLike }) => {
  app.get("/api/jobs/:jobId/steward-workbench", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const state = await readJson(path.join(paths.jobDir, "stewardship", "steward-workbench-state.json"));
      const dictionaryEditFormSchema = await readJson(path.join(paths.jobDir, "stewardship", "dictionary-edit-form-schema.json"));
      const publicationMetadataEditFormSchema = await readJson(path.join(paths.jobDir, "stewardship", "publication-metadata-edit-form-schema.json"));
      const validationRules = await readJson(path.join(paths.jobDir, "stewardship", "steward-edit-validation-rules.json"));
      const sessionTemplate = await readJson(path.join(paths.jobDir, "stewardship", "steward-edit-session-template.json"));
      const readiness = await readJson(path.join(paths.jobDir, "stewardship", "steward-workbench-readiness.json"));
      const apiContract = await readJson(path.join(paths.jobDir, "stewardship", "steward-workbench-api-contract.json"));
      const auditTemplate = await readJson(path.join(paths.jobDir, "stewardship", "steward-workbench-audit-template.json"));
      const interactiveEditPlan = await readJson(path.join(paths.jobDir, "stewardship", "steward-interactive-edit-plan.json"));
      const formDefaultValues = await readJson(path.join(paths.jobDir, "stewardship", "steward-form-default-values.json"));
      const formSubmissionContract = await readJson(path.join(paths.jobDir, "stewardship", "steward-form-submission-contract.json"));
      const editImpactPreview = await readJson(path.join(paths.jobDir, "stewardship", "steward-edit-impact-preview.json"));
      const inlineValidationReport = await readJson(path.join(paths.jobDir, "stewardship", "steward-inline-validation-report.json"));
      const interactiveUiState = await readJson(path.join(paths.jobDir, "stewardship", "steward-interactive-ui-state.json"));
      const interactiveApiContract = await readJson(path.join(paths.jobDir, "stewardship", "steward-interactive-api-contract.json"));
      const dataDictionary = {
        draft: await readJson(path.join(paths.jobDir, "preview", "data-dictionary-draft.json")),
        completenessReport: await readJson(path.join(paths.jobDir, "dictionary", "data-dictionary-completeness-report.json")),
        approvalState: await readJson(path.join(paths.jobDir, "dictionary", "data-dictionary-approval-state.json"))
      };
      const publicationMetadata = await readPublicationMetadataState(paths.jobDir);
      await deps.audit.recordEvent({ jobId: req.params.jobId, eventType: "steward_workbench.opened", payload: { actor: req.query.actor ?? null } });
      res.json({ state, dictionaryEditFormSchema, publicationMetadataEditFormSchema, validationRules, sessionTemplate, readiness, apiContract, auditTemplate, interactiveEditPlan, formDefaultValues, formSubmissionContract, editImpactPreview, inlineValidationReport, interactiveUiState, interactiveApiContract, dataDictionary, publicationMetadata });
    } catch {
      res.status(404).json({ error: "Steward workbench artifacts not found" });
    }
  });

  app.get("/api/jobs/:jobId/data-dictionary", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const current = await withMetadataLock(paths.jobDir, () => readDataDictionaryState(paths.jobDir));
      const stewardshipPlan = await readJson(path.join(paths.jobDir, "dictionary", "data-dictionary-stewardship-plan.json"));
      const controlledVocabularyHintIndex = await readJson(path.join(paths.jobDir, "dictionary", "controlled-vocabulary-hint-index.json"));
      const changeTemplate = await readJson(path.join(paths.jobDir, "dictionary", "data-dictionary-change-template.json"));
      const apiContract = await readJson(path.join(paths.jobDir, "dictionary", "data-dictionary-api-contract.json"));
      const changeLog = await readJson(path.join(paths.jobDir, "dictionary", "data-dictionary-change-log.json"));
      res.set("Cache-Control", "no-store").json({ ...current, stewardshipPlan, controlledVocabularyHintIndex, changeTemplate, apiContract, changeLog,
        access: { canEdit: !authEnabled() || getRequestRoles(req).some(role => role === "data-steward" || role === "admin") } });
    } catch {
      res.status(404).json({ error: "Data dictionary artifacts not found" });
    }
  });

  app.post("/api/jobs/:jobId/data-dictionary/update", requireAnyRole(["data-steward", "admin"]), async (req, res) => {
    try {
      const manifest = await loadManifest(deps.dataDir, req.params.jobId);
      if (manifest.status !== "completed") {
        res.status(409).json({ error: "Job must be completed before the data dictionary can be updated" });
        return;
      }
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const result = await updateDataDictionaryEntry(paths.jobDir, req.body);
      await refreshStewardWorkbenchState(paths.jobDir, req.params.jobId);
      await markPackageStale(paths.jobDir, "data dictionary entry updated");
      await deps.audit.recordEvent({ jobId: req.params.jobId, eventType: "data_dictionary.entry.updated", payload: { column: req.body.column, actor: req.body.actor } });
      res.json(result);
    } catch (error) {
      res.status(error instanceof MetadataRevisionConflict ? 409 : 400).json({ error: error instanceof Error ? error.message : "Data dictionary update failed" });
    }
  });

  app.get("/api/jobs/:jobId/publication-metadata", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const stewardshipPlan = await readJson(path.join(paths.jobDir, "metadata-stewardship", "metadata-stewardship-plan.json"));
      const editorSchema = await readJson(path.join(paths.jobDir, "metadata-stewardship", "dcat-field-editor-schema.json"));
      const changeTemplate = await readJson(path.join(paths.jobDir, "metadata-stewardship", "metadata-change-template.json"));
      const changeLog = await readJson(path.join(paths.jobDir, "metadata-stewardship", "metadata-change-log.json"));
      const apiContract = await readJson(path.join(paths.jobDir, "metadata-stewardship", "metadata-api-contract.json"));
      res.json({ stewardshipPlan, editorSchema, changeTemplate, changeLog, apiContract, ...await readPublicationMetadataState(paths.jobDir) });
    } catch {
      res.status(404).json({ error: "Publication metadata artifacts not found" });
    }
  });

  app.post("/api/jobs/:jobId/publication-metadata/update", requireAnyRole(["data-steward", "admin"]), async (req, res) => {
    try {
      const manifest = await loadManifest(deps.dataDir, req.params.jobId);
      if (manifest.status !== "completed") {
        res.status(409).json({ error: "Job must be completed before publication metadata can be updated" });
        return;
      }
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const result = await updatePublicationMetadata(paths.jobDir, req.body);
      await refreshStewardWorkbenchState(paths.jobDir, req.params.jobId);
      await markPackageStale(paths.jobDir, "publication metadata updated");
      await deps.audit.recordEvent({ jobId: req.params.jobId, eventType: "publication_metadata.updated", payload: { actor: req.body.actor, reviewed: req.body.reviewed ?? null } });
      res.json(result);
    } catch (error) {
      res.status(error instanceof MetadataRevisionConflict ? 409 : 400).json({ error: error instanceof Error ? error.message : "Publication metadata update failed" });
    }
  });
};
