import { readFile } from "node:fs/promises";
import { writeArtifactFile as writeFile } from './artifactWrites.js';
import path from "node:path";
import { parseCsvFile, validateCsvDelimiter, CsvInputError } from "../csv.js";
import { applySuggestions } from "../improve.js";
import { createCsvwMetadata, createDcat, createDcatApDe } from "../metadata.js";
import { preCheckCsv } from "../precheck.js";
import { profileCsv } from "../profiling.js";
import { createProvO } from "../provenance.js";
import { computeQuality } from "../quality.js";
import { createHtmlReport, createPdfReport } from "../report.js";
import type { ChangeSuggestion, RunLogEntry, ValidationResult } from "../types.js";
import { validateDataset } from "../validation.js";
import { attachSemanticValidation, validateDcatMetadata, writeSemanticValidation } from "../shacl.js";
import { ensureDir, safeJsonWrite } from "../fs.js";
import { createReviewDecisionLedger } from "../reviewGovernance.js";
import { createDcatApDeFieldCoverage, createRdfContractValidation } from "../semanticValidation.js";
import { createExternalValidatorContract, createProfileValidationSummary, createStrictValidationGate, createStrictValidationPolicy, createValidatorCommandTemplates } from "../strictValidation.js";
import { createExternalValidatorAdapterStatus, createExternalValidatorNormalizationMap, createExternalValidatorRawReadme, createExternalValidatorReadiness, createExternalValidatorResultsPlaceholder, createExternalValidatorRunPlan } from "../externalValidatorArtifacts.js";
import { createExternalValidatorCiRecipe, createExternalValidatorCommandAvailability, createExternalValidatorExecutionApiContract, createExternalValidatorExecutionProfile, createExternalValidatorExecutionSummary, createExternalValidatorNormalizedIssues } from "../externalValidatorExecution.js";
import { createColumnIssueIndex, createColumnProfileIndex, createDataDictionaryDraft, createDataPreviewSample, createPreviewApiContract, createTransformationPreview } from "../dataPreview.js";
import { createControlledVocabularyHintIndex, createDataDictionaryApiContract, createDataDictionaryApprovalState, createDataDictionaryChangeLog, createDataDictionaryChangeTemplate, createDataDictionaryCompletenessReport, createDataDictionaryStewardshipPlan } from "../dataDictionaryStewardship.js";
import { createDcatFieldEditorSchema, createMetadataApiContract, createMetadataApprovalState, createMetadataChangeLog, createMetadataChangeTemplate, createMetadataCompletenessReport, createMetadataStewardshipPlan, createPublicationMetadataDraft } from "../metadataStewardship.js";
import { createMaterializationReport, createMetadataMaterializationApiContract, createMetadataMaterializationPlan, createMetadataMaterializationReadiness, createMetadataSyncStatus } from "../metadataMaterialization.js";

import type { CompletionPipelineInput } from '../pipeline.js';
import { applyReviewDecisions } from './review.js';

const log = async (input: CompletionPipelineInput, entries: RunLogEntry[], step: string, status: RunLogEntry['status'], details?: Record<string, unknown>) => {
  const entry = { step, status, timestamp: new Date().toISOString(), details };
  entries.push(entry); await input.onProgress?.(entry);
};

export async function runImprovementTask(input: CompletionPipelineInput) {
  const runLog: RunLogEntry[] = [];
  let delimiter = input.delimiter;
  try {
    const saved = JSON.parse(await readFile(path.join(input.provenanceDir, "csv-dialect.json"), "utf8"));
    if (saved.schemaVersion !== "sodpub-csv-dialect-1") throw new CsvInputError("Unsupported saved CSV dialect.");
    const retained = validateCsvDelimiter(saved.delimiter);
    if (delimiter !== undefined && delimiter !== retained) throw new CsvInputError("CSV delimiter differs from the initial review.");
    delimiter = retained;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  const parsed = await parseCsvFile(input.originalCsvPath, { delimiter });
  const preCheckBefore = preCheckCsv(parsed);
  const profileBefore = profileCsv(parsed);
  const validationBefore: ValidationResult = validateDataset(preCheckBefore, profileBefore);
  const suggestions = JSON.parse(await readFile(path.join(input.provenanceDir, "suggestions.json"), "utf-8")) as ChangeSuggestion[];
  const reviewedSuggestions = applyReviewDecisions(suggestions, input.decisions);

  await log(input, runLog, "human-review", "completed", { accepted: reviewedSuggestions.filter((item) => item.accepted).length, rejected: reviewedSuggestions.filter((item) => !item.accepted).length });

  await log(input, runLog, "csv-improvement", "started");
  const improvement = await applySuggestions(parsed, reviewedSuggestions, input.improvedCsvPath);
  await safeJsonWrite(path.join(input.provenanceDir, "review-decision-ledger.json"), createReviewDecisionLedger(suggestions, input.decisions, input.reviewMode));
  await log(input, runLog, "csv-improvement", "completed");

  return { runLog, parsed, preCheckBefore, profileBefore, validationBefore, suggestions, reviewedSuggestions, improvement };
}

export async function runMetadataTask(input: CompletionPipelineInput, previous: Awaited<ReturnType<typeof runImprovementTask>>) {
  const { runLog, parsed, profileBefore, preCheckBefore, reviewedSuggestions } = previous;
  const improvedParsed = await parseCsvFile(input.improvedCsvPath, { delimiter: parsed.delimiter });
  const preCheckAfter = preCheckCsv(improvedParsed);
  const profileAfter = profileCsv(improvedParsed);
  const dcat = createDcat(input.jobId, input.title, input.description);
  const dcatApDe = createDcatApDe(input.jobId, input.title, input.description);
  await log(input, runLog, "shacl-validation", "started");
  const semantic = await validateDcatMetadata({ jobId: input.jobId, dcat, dcatApDe });
  const validationAfter = attachSemanticValidation(validateDataset(preCheckAfter, profileAfter), semantic);
  await log(input, runLog, "shacl-validation", "completed", { profile: semantic.summary.profile, conforms: semantic.summary.conforms, issues: semantic.summary.results.length });
  const csvw = createCsvwMetadata(input.jobId, profileAfter, preCheckAfter);
  const metadataEvidence = { title: input.title, description: input.description };
  const qualityBefore = computeQuality(preCheckBefore, profileBefore, metadataEvidence);
  const qualityAfter = computeQuality(preCheckAfter, profileAfter, { ...metadataEvidence, csvw });
  const dataPreviewInput = { original: parsed, improved: improvedParsed, profileBefore, profileAfter, validationAfter, reviewedSuggestions };
  await safeJsonWrite(path.join(input.jobDir, "preview", "data-preview-sample.json"), createDataPreviewSample(dataPreviewInput));
  await safeJsonWrite(path.join(input.jobDir, "preview", "column-profile-index.json"), createColumnProfileIndex(dataPreviewInput));
  await safeJsonWrite(path.join(input.jobDir, "preview", "transformation-preview.json"), createTransformationPreview(dataPreviewInput));
  await safeJsonWrite(path.join(input.jobDir, "preview", "data-dictionary-draft.json"), createDataDictionaryDraft(dataPreviewInput));
  await safeJsonWrite(path.join(input.jobDir, "preview", "column-issue-index.json"), createColumnIssueIndex(dataPreviewInput));
  await safeJsonWrite(path.join(input.jobDir, "preview", "preview-api-contract.json"), createPreviewApiContract());
  const dataDictionaryDraft = createDataDictionaryDraft(dataPreviewInput);
  await safeJsonWrite(path.join(input.jobDir, "dictionary", "data-dictionary-stewardship-plan.json"), createDataDictionaryStewardshipPlan());
  await safeJsonWrite(path.join(input.jobDir, "dictionary", "controlled-vocabulary-hint-index.json"), createControlledVocabularyHintIndex(profileAfter));
  await safeJsonWrite(path.join(input.jobDir, "dictionary", "data-dictionary-completeness-report.json"), createDataDictionaryCompletenessReport(dataDictionaryDraft));
  await safeJsonWrite(path.join(input.jobDir, "dictionary", "data-dictionary-approval-state.json"), createDataDictionaryApprovalState(dataDictionaryDraft));
  await safeJsonWrite(path.join(input.jobDir, "dictionary", "data-dictionary-change-template.json"), createDataDictionaryChangeTemplate());
  await safeJsonWrite(path.join(input.jobDir, "dictionary", "data-dictionary-api-contract.json"), createDataDictionaryApiContract());
  await safeJsonWrite(path.join(input.jobDir, "dictionary", "data-dictionary-change-log.json"), createDataDictionaryChangeLog());
  const publicationMetadataDraft = createPublicationMetadataDraft({ jobId: input.jobId, title: input.title, description: input.description });
  await safeJsonWrite(path.join(input.jobDir, "metadata-stewardship", "publication-metadata-draft.json"), publicationMetadataDraft);
  await safeJsonWrite(path.join(input.jobDir, "metadata-stewardship", "metadata-stewardship-plan.json"), createMetadataStewardshipPlan());
  await safeJsonWrite(path.join(input.jobDir, "metadata-stewardship", "dcat-field-editor-schema.json"), createDcatFieldEditorSchema());
  await safeJsonWrite(path.join(input.jobDir, "metadata-stewardship", "metadata-completeness-report.json"), createMetadataCompletenessReport(publicationMetadataDraft));
  await safeJsonWrite(path.join(input.jobDir, "metadata-stewardship", "metadata-approval-state.json"), createMetadataApprovalState(publicationMetadataDraft));
  await safeJsonWrite(path.join(input.jobDir, "metadata-stewardship", "metadata-change-template.json"), createMetadataChangeTemplate());
  await safeJsonWrite(path.join(input.jobDir, "metadata-stewardship", "metadata-change-log.json"), createMetadataChangeLog());
  await safeJsonWrite(path.join(input.jobDir, "metadata-stewardship", "metadata-api-contract.json"), createMetadataApiContract());
  await safeJsonWrite(path.join(input.jobDir, "metadata-stewardship", "metadata-materialization-plan.json"), createMetadataMaterializationPlan());
  await safeJsonWrite(path.join(input.jobDir, "metadata-stewardship", "metadata-materialization-readiness.json"), createMetadataMaterializationReadiness(publicationMetadataDraft));
  await safeJsonWrite(path.join(input.jobDir, "metadata-stewardship", "metadata-materialization-report.json"), createMaterializationReport(publicationMetadataDraft, { materialized: false }));
  await safeJsonWrite(path.join(input.jobDir, "metadata-stewardship", "metadata-sync-status.json"), createMetadataSyncStatus(publicationMetadataDraft, false));
  await safeJsonWrite(path.join(input.jobDir, "metadata-stewardship", "metadata-materialization-api-contract.json"), createMetadataMaterializationApiContract());

  await log(input, runLog, "metadata-generation", "started");
  await safeJsonWrite(path.join(input.metadataDir, "csvw-metadata.json"), csvw);
  await writeFile(path.join(input.metadataDir, "dcat.ttl"), dcat, "utf-8");
  await writeFile(path.join(input.metadataDir, "dcat-ap-de.ttl"), dcatApDe, "utf-8");
  await log(input, runLog, "metadata-generation", "completed");

  return { ...previous, improvedParsed, preCheckAfter, profileAfter, validationAfter, dcat, dcatApDe, semantic, csvw, qualityBefore, qualityAfter, dataDictionaryDraft, publicationMetadataDraft };
}

export async function runProvenanceTask(input: CompletionPipelineInput, previous: Awaited<ReturnType<typeof runMetadataTask>>) {
  const { runLog, improvement, reviewedSuggestions } = previous;
  await log(input, runLog, "provenance-generation", "started");
  const prov = createProvO(input.jobId, improvement.appliedChanges);
  await writeFile(path.join(input.provenanceDir, "prov-o.ttl"), prov, "utf-8");
  await safeJsonWrite(path.join(input.provenanceDir, "review-decisions.json"), reviewedSuggestions.map((suggestion) => ({ suggestionId: suggestion.id, accepted: suggestion.accepted, rationale: suggestion.rationale, newValue: suggestion.newValue, applied: improvement.appliedChanges.some((change) => change.id === suggestion.id) })));
  await safeJsonWrite(path.join(input.provenanceDir, "changeset.json"), improvement.appliedChanges);
  await log(input, runLog, "provenance-generation", "completed");

  return { ...previous, prov };
}

export async function runReportTask(input: CompletionPipelineInput, previous: Awaited<ReturnType<typeof runProvenanceTask>>) {
  const { runLog, reviewedSuggestions, preCheckAfter, profileAfter, improvedParsed, publicationMetadataDraft, profileBefore, qualityBefore, qualityAfter, validationAfter, preCheckBefore, validationBefore, dataDictionaryDraft, semantic, dcat, dcatApDe, prov } = previous;
  await log(input, runLog, "validation-export", "started");
  await safeJsonWrite(path.join(input.validationDir, "quality-before.json"), qualityBefore);
  await safeJsonWrite(path.join(input.validationDir, "quality-after.json"), qualityAfter);
  await safeJsonWrite(path.join(input.validationDir, "validation-result-after.json"), validationAfter);
  const shaclReport = semantic.reportTurtle;
  await writeSemanticValidation(input.validationDir, semantic);
  await safeJsonWrite(path.join(input.validationDir, "rdf-contract-validation.json"), createRdfContractValidation({ dcat, dcatApDe, prov, shacl: shaclReport }));
  await safeJsonWrite(path.join(input.validationDir, "dcat-ap-de-field-coverage.json"), createDcatApDeFieldCoverage(dcatApDe));
  const profileValidationSummary = createProfileValidationSummary({ preCheck: preCheckAfter, profile: profileAfter, qualityAfter, validationAfter });
  await safeJsonWrite(path.join(input.validationDir, "strict-validation-policy.json"), createStrictValidationPolicy());
  await safeJsonWrite(path.join(input.validationDir, "external-validator-contract.json"), createExternalValidatorContract());
  await safeJsonWrite(path.join(input.validationDir, "profile-validation-summary.json"), profileValidationSummary);
  await safeJsonWrite(path.join(input.validationDir, "strict-validation-gate.json"), createStrictValidationGate({
    validationAfter,
    profileValidationReady: profileValidationSummary.ready,
    externalValidatorResultsAvailable: false
  }));
  await safeJsonWrite(path.join(input.validationDir, "validator-command-templates.json"), createValidatorCommandTemplates());
  const externalValidatorInput = { jobId: input.jobId, validationAfter, qualityAfter };
  const externalValidatorRunPlan = createExternalValidatorRunPlan(externalValidatorInput);
  await safeJsonWrite(path.join(input.validationDir, "external-validator-run-plan.json"), externalValidatorRunPlan);
  await safeJsonWrite(path.join(input.validationDir, "external-validator-readiness.json"), createExternalValidatorReadiness(externalValidatorInput));
  const externalValidatorResultsPlaceholder = createExternalValidatorResultsPlaceholder();
  await safeJsonWrite(path.join(input.validationDir, "external-validator-results.json"), externalValidatorResultsPlaceholder);
  await safeJsonWrite(path.join(input.validationDir, "external-validator-execution-profile.json"), createExternalValidatorExecutionProfile(externalValidatorRunPlan.validators));
  await safeJsonWrite(path.join(input.validationDir, "external-validator-command-availability.json"), createExternalValidatorCommandAvailability(externalValidatorRunPlan.validators));
  await safeJsonWrite(path.join(input.validationDir, "external-validator-normalized-issues.json"), createExternalValidatorNormalizedIssues(externalValidatorResultsPlaceholder));
  await safeJsonWrite(path.join(input.validationDir, "external-validator-execution-summary.json"), createExternalValidatorExecutionSummary(externalValidatorResultsPlaceholder));
  await safeJsonWrite(path.join(input.validationDir, "external-validator-ci-recipe.json"), createExternalValidatorCiRecipe());
  await safeJsonWrite(path.join(input.validationDir, "external-validator-execution-api-contract.json"), createExternalValidatorExecutionApiContract());
  await safeJsonWrite(path.join(input.validationDir, "external-validator-normalization-map.json"), createExternalValidatorNormalizationMap());
  await safeJsonWrite(path.join(input.validationDir, "external-validator-adapter-status.json"), createExternalValidatorAdapterStatus());
  await ensureDir(path.join(input.validationDir, "external-validator-raw"));
  await writeFile(path.join(input.validationDir, "external-validator-raw", "README.md"), createExternalValidatorRawReadme(), "utf-8");
  await log(input, runLog, "validation-export", "completed");

  await log(input, runLog, "report-generation", "started");
  await createHtmlReport(path.join(input.reportDir, "report.html"), {
    jobId: input.jobId,
    title: input.title,
    qualityBefore,
    qualityAfter,
    validation: validationAfter,
    changes: reviewedSuggestions
  });
  await createPdfReport(path.join(input.reportDir, "report.pdf"), {
    jobId: input.jobId,
    title: input.title,
    qualityBefore,
    qualityAfter,
    validation: validationAfter,
    changes: reviewedSuggestions
  });
  await log(input, runLog, "report-generation", "completed");
  return { input, runLog, reviewedSuggestions, preCheckAfter, profileAfter, improvedParsed, publicationMetadataDraft, profileBefore, qualityBefore, qualityAfter, validationAfter, preCheckBefore, validationBefore, dataDictionaryDraft };
}
export async function prepareCompletionArtifacts(input: CompletionPipelineInput) {
  return runReportTask(input, await runProvenanceTask(input, await runMetadataTask(input, await runImprovementTask(input))));
}
