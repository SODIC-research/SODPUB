import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  type PublicationMetadataDraft, type ValidationResult, type ChangeSuggestion, type ReviewDecision, type QualityReport,
  readJson, safeJsonWrite, createMaterializedDcat, createMaterializedDcatApDe, createMetadataMaterializationReadiness,
  writeSemanticValidation, attachSemanticValidation, createRdfContractValidation,
  createDcatApDeFieldCoverage, writePublicationReportArtifacts, applyReviewDecisions
} from "@sodpub/core";
import { computeDcatMetadata as validateDcatMetadata, computePublicationReports } from './semanticComputation.js';
import { metadataHash, persistMetadataApproval, runOfficialMetadataValidation } from "./officialMetadataValidation.js";
import { MetadataRevisionConflict, withMetadataLock } from "./metadataMutation.js";
import { markPackageStale } from "./packageRefresh.js";
import { refreshStewardWorkbenchState } from "./stewardWorkbench.js";
import { refreshFinalPublicationDecision } from "./signoff.js";
import { refreshCkanMetadataArtifacts } from './ckanMetadata.js';
import { withWorkingOutputRevision } from './workingRevisions.js';

export const materializePublicationMetadata = (jobDir: string, expectedRevision?: unknown) =>
  withMetadataLock(jobDir, () => materializePublicationMetadataUnlocked(jobDir, expectedRevision));

/** Internal coordinator entry point. Caller holds the same job metadata lock. */
const materializePublicationMetadataImplementation = async (jobDir: string, expectedRevision?: unknown, step?: (event: string) => Promise<void>) => {
  await step?.('metadata-reading-draft');
  const draftBytes = await readFile(path.join(jobDir, "metadata-stewardship", "publication-metadata-draft.json"));
  const draftRevision = metadataHash(draftBytes);
  if (expectedRevision !== undefined && expectedRevision !== draftRevision) throw new MetadataRevisionConflict("Metadata changed before validation. Reload before continuing.");
  const draft = JSON.parse(draftBytes.toString("utf8")) as PublicationMetadataDraft;
  const ready = createMetadataMaterializationReadiness(draft);
  if (!ready.readyForMaterialization) throw new Error("Publication metadata is not ready for materialization: " + (ready.missingRequiredFields.join(", ") || "not reviewed"));

  const dcat = createMaterializedDcat(draft);
  const dcatApDe = createMaterializedDcatApDe(draft);
  // Generate and validate before replacing any existing metadata or validation artifacts.
  await step?.('metadata-validating-rdf');
  const semantic = await validateDcatMetadata({ jobId: draft.jobId, dcat, dcatApDe });
  const validationDir = path.join(jobDir, "validation");
  const [previousValidation, qualityBefore, qualityAfter, suggestions, decisions, manifest] = await Promise.all([
    readJson<ValidationResult>(path.join(validationDir, "validation-result-after.json")),
    readJson<QualityReport>(path.join(validationDir, "quality-before.json")),
    readJson<QualityReport>(path.join(validationDir, "quality-after.json")),
    readJson<ChangeSuggestion[]>(path.join(jobDir, "provenance", "suggestions.json")),
    readJson<ReviewDecision[]>(path.join(jobDir, "provenance", "review-decisions.json")),
    readJson<Record<string, unknown> & { artifacts: Record<string, string> }>(path.join(jobDir, "manifest.json"))
  ]);
  const prov = await readFile(path.join(jobDir, "provenance", "prov-o.ttl"), "utf8");
  const validation = attachSemanticValidation(previousValidation, semantic);
  const reportInput = { jobId: draft.jobId, title: draft.title, qualityBefore, qualityAfter, validation, changes: applyReviewDecisions(suggestions, decisions) };
  await step?.('metadata-writing-artifacts');
  await markPackageStale(jobDir, "metadata materialized and official DCAT validation refreshed");
  await writeFile(path.join(jobDir, "metadata", "dcat.ttl"), dcat, "utf8");
  await writeFile(path.join(jobDir, "metadata", "dcat-ap-de.ttl"), dcatApDe, "utf8");
  await writeSemanticValidation(validationDir, semantic);
  await safeJsonWrite(path.join(validationDir, "validation-result-after.json"), validation);
  await safeJsonWrite(path.join(validationDir, "rdf-contract-validation.json"), createRdfContractValidation({ dcat, dcatApDe, prov, shacl: semantic.reportTurtle }));
  await safeJsonWrite(path.join(validationDir, "dcat-ap-de-field-coverage.json"), createDcatApDeFieldCoverage(dcatApDe));
  await safeJsonWrite(path.join(jobDir, "manifest.json"), { ...manifest, semanticValidationProfile: semantic.summary.profile, artifacts: { ...manifest.artifacts, shaclValidation: "validation/shacl-validation.json", shaclShapes: "validation/shacl-shapes.ttl", officialDcatValidation: "validation/official-dcat-validation.json" } });
  await step?.('metadata-writing-reports');
  const reports = await computePublicationReports(reportInput);
  await writePublicationReportArtifacts({ html: path.join(jobDir, "report", "report.html"), pdf: path.join(jobDir, "report", "report.pdf") }, reports);

  const report = {
    schemaVersion: "sodpub-metadata-materialization-report-1.33.0",
    generatedAt: new Date().toISOString(),
    jobId: draft.jobId,
    materialized: true,
    readyForMaterialization: true,
    sourceReviewed: draft.reviewed,
    generatedTargets: ["metadata/dcat.ttl", "metadata/dcat-ap-de.ttl"],
    missingRequiredFields: [],
    sourceDraftSha256: draftRevision,
    sourceSnapshot: { ...draft }
  };

  const syncStatus = {
    schemaVersion: "sodpub-metadata-sync-status-1.33.0",
    generatedAt: new Date().toISOString(),
    synchronized: true,
    publicationMetadataReviewed: draft.reviewed,
    dcatTarget: "metadata/dcat.ttl",
    dcatApDeTarget: "metadata/dcat-ap-de.ttl",
    recommendedAction: "SHACL validation has been refreshed. Refresh the package and downstream publication gates before release; quality scores remain the pipeline snapshot."
  };

  await step?.('metadata-recording-materialization');
  await writeFile(path.join(jobDir, "metadata-stewardship", "metadata-materialization-readiness.json"), JSON.stringify(ready, null, 2), "utf-8");
  await writeFile(path.join(jobDir, "metadata-stewardship", "metadata-materialization-report.json"), JSON.stringify(report, null, 2), "utf-8");
  await writeFile(path.join(jobDir, "metadata-stewardship", "metadata-sync-status.json"), JSON.stringify(syncStatus, null, 2), "utf-8");

  await step?.('metadata-validating-official');
  await runOfficialMetadataValidation(jobDir, { jobId: draft.jobId, dcat, dcatApDe, draftBytes });
  await step?.('metadata-committing-approval');
  const metadata = await persistMetadataApproval(jobDir);
  await refreshStewardWorkbenchState(jobDir, draft.jobId);
  await refreshFinalPublicationDecision(jobDir);
  await refreshCkanMetadataArtifacts(jobDir, draft);
  return { report, syncStatus, ...metadata };
};

/** Caller retains the original metadata lock; journal capture never repeats an interrupted action. */
export const materializePublicationMetadataUnlocked = (jobDir: string, expectedRevision?: unknown, step?: (event: string) => Promise<void>, operationId?: string) =>
  withWorkingOutputRevision(jobDir, { expectedRevision, operationId }, markEffects =>
    materializePublicationMetadataImplementation(jobDir, expectedRevision, async event => {
      await step?.(event);
      if (event === 'metadata-writing-artifacts') await markEffects();
    }));
