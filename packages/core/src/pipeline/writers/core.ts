import {writeEvidenceJson,writeEvidenceFile} from '../evidenceWrites.js';
import path from "node:path";
import { createRunLog } from "../../provenance.js";

import { ruleCatalog } from "../../ruleCatalog.js";
import { createSchemaProfile } from "../../schemaProfile.js";
import { createDecisionMatrix } from "../../reproducibility.js";
import { createReviewSummary } from "../../reviewGovernance.js";
import { createPrimaryKeyCandidates, createColumnConstraintProfile, createSchemaDriftPolicy, createSchemaValidationPlan, createForeignKeyCandidateHints } from "../../schemaIntelligence.js";
import { createPrivacyRiskAssessment } from "../../privacy.js";
import type { PipelineArtifactContext } from '../../pipeline.js';

/** Explicit core artifact writer; caller owns the job mutation lock. */
export async function writeCoreEvidence(context: Pick<PipelineArtifactContext, "input" | "runLog" | "reviewedSuggestions" | "preCheckAfter" | "profileAfter">) {
  const { input, runLog, reviewedSuggestions, preCheckAfter, profileAfter } = context;
  await context.input.onCheckpoint?.();
  await writeEvidenceJson(input, path.join(input.provenanceDir, "bpmn-run-log.json"), () => (createRunLog(runLog)));
  await writeEvidenceJson(input, path.join(input.provenanceDir, "rule-catalog.json"), () => (ruleCatalog));
  await writeEvidenceJson(input, path.join(input.provenanceDir, "human-review-matrix.json"), () => (createDecisionMatrix(reviewedSuggestions)));
  await writeEvidenceJson(input, path.join(input.provenanceDir, "review-summary.json"), () => (createReviewSummary(reviewedSuggestions)));
  await writeEvidenceJson(input, path.join(input.metadataDir, "schema-profile.json"), () => (createSchemaProfile(preCheckAfter, profileAfter)));
  await writeEvidenceJson(input, path.join(input.jobDir, "schema-intelligence", "primary-key-candidates.json"), () => (createPrimaryKeyCandidates(profileAfter)));
  await writeEvidenceJson(input, path.join(input.jobDir, "schema-intelligence", "column-constraint-profile.json"), () => (createColumnConstraintProfile(profileAfter)));
  await writeEvidenceJson(input, path.join(input.jobDir, "schema-intelligence", "schema-drift-policy.json"), () => (createSchemaDriftPolicy(profileAfter)));
  await writeEvidenceJson(input, path.join(input.jobDir, "schema-intelligence", "schema-validation-plan.json"), () => (createSchemaValidationPlan(profileAfter)));
  await writeEvidenceJson(input, path.join(input.jobDir, "schema-intelligence", "foreign-key-candidate-hints.json"), () => (createForeignKeyCandidateHints(profileAfter)));
  const privacyRiskAssessment = createPrivacyRiskAssessment(profileAfter);
  return { privacyRiskAssessment };
}
