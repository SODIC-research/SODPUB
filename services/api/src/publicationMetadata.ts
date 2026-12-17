import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { type PublicationMetadataDraft, createMaterializedDcatApDe, createMetadataApprovalState, createMetadataCompletenessReport, normalizeDataThemes, normalizeMetadataLanguageOptions, normalizeAdditionalDistributions, METADATA_DISTRIBUTIONS_VERSION } from "@sodpub/core";
import { metadataHash, persistMetadataApproval } from "./officialMetadataValidation.js";
import { MetadataRevisionConflict, withMetadataLock } from "./metadataMutation.js";
import { markPackageStale } from "./packageRefresh.js";
import { refreshFinalPublicationDecision } from "./signoff.js";
import { refreshCkanMetadataArtifacts } from './ckanMetadata.js';

const asStringArray = (value: unknown) => {
  if (typeof value === "string") return value.split(",").map((item) => item.trim()).filter(Boolean);
  if (!Array.isArray(value) || !value.every((item) => typeof item === "string")) throw new Error("keywords and themes must be string arrays or comma-separated strings");
  return value.map((item: string) => item.trim()).filter(Boolean);
};

export const updatePublicationMetadata = (jobDir: string, input: Record<string, unknown>) => withMetadataLock(jobDir, async () => {
  const actor = String(input.actor ?? "");
  const rationale = String(input.rationale ?? "");
  if (typeof input.actor !== "string" || typeof input.rationale !== "string" || !actor.trim() || !rationale.trim()) {
    throw new Error("actor and rationale are required");
  }

  const draftPath = path.join(jobDir, "metadata-stewardship", "publication-metadata-draft.json");
  const changeLogPath = path.join(jobDir, "metadata-stewardship", "metadata-change-log.json");
  if (input.reviewed !== undefined && typeof input.reviewed !== "boolean") throw new Error("reviewed must be a boolean");
  const draftBytes = await readFile(draftPath);
  if (input.draftRevision !== undefined && input.draftRevision !== metadataHash(draftBytes)) throw new MetadataRevisionConflict("Metadata changed since it was loaded. Reload before saving.");
  const draft = JSON.parse(draftBytes.toString("utf8")) as PublicationMetadataDraft;
  const before = { ...draft };
  const distributionsPresent = draft.additionalDistributions !== undefined && (!Array.isArray(draft.additionalDistributions) || draft.additionalDistributions.length > 0)
    || Array.isArray(input.additionalDistributions) && input.additionalDistributions.length > 0;
  if ((distributionsPresent || input.metadataDistributionsVersion !== undefined) && input.metadataDistributionsVersion !== METADATA_DISTRIBUTIONS_VERSION) throw new Error('metadataDistributions.unsupportedApi');
  if (distributionsPresent && (typeof input.draftRevision !== 'string' || input.draftRevision !== metadataHash(draftBytes))) throw new MetadataRevisionConflict('Reload the exact metadata draft before changing or reviewing additional representations.');

  for (const field of ["title", "description", "publisher", "distributionUrl"] as const) if (input[field] !== undefined && typeof input[field] !== "string") throw new Error(field + " must be a string");
  for (const field of ["license", "temporalCoverage", "spatialCoverage", "landingPage", "contactPoint"] as const) if (input[field] !== undefined && input[field] !== null && typeof input[field] !== "string") throw new Error(field + " must be a string or null");

  if (input.title !== undefined) draft.title = String(input.title);
  if (input.description !== undefined) draft.description = String(input.description);
  if (input.publisher !== undefined) draft.publisher = String(input.publisher);
  if (input.metadataLanguage !== undefined || input.translations !== undefined) {
    const languages = normalizeMetadataLanguageOptions({ metadataLanguage: input.metadataLanguage !== undefined ? input.metadataLanguage : draft.metadataLanguage,
      translations: input.translations !== undefined ? input.translations : draft.translations });
    if (languages.metadataLanguage) draft.metadataLanguage = languages.metadataLanguage; else delete draft.metadataLanguage;
    if (languages.translations) draft.translations = languages.translations; else delete draft.translations;
  }
  if (input.license !== undefined) draft.license = input.license === null ? null : String(input.license);
  if (input.keywords !== undefined) draft.keywords = asStringArray(input.keywords);
  if (input.themes !== undefined) draft.themes = normalizeDataThemes(asStringArray(input.themes));
  if (input.temporalCoverage !== undefined) draft.temporalCoverage = input.temporalCoverage === null ? null : String(input.temporalCoverage);
  if (input.spatialCoverage !== undefined) draft.spatialCoverage = input.spatialCoverage === null ? null : String(input.spatialCoverage);
  if (input.landingPage !== undefined) draft.landingPage = input.landingPage === null ? null : String(input.landingPage);
  if (input.distributionUrl !== undefined) draft.distributionUrl = String(input.distributionUrl);
  if (input.additionalDistributions !== undefined) draft.additionalDistributions = normalizeAdditionalDistributions(input.additionalDistributions, draft.distributionUrl);
  normalizeAdditionalDistributions(draft.additionalDistributions, draft.distributionUrl);
  if (input.contactPoint !== undefined) draft.contactPoint = input.contactPoint === null ? null : String(input.contactPoint);
  for (const field of ["contactEmail", "contactUrl", "contactTelephone", "temporalStart", "temporalEnd"] as const) if (input[field] !== undefined) {
    if (input[field] !== null && typeof input[field] !== "string") throw new Error(field + " must be a string or null");
    draft[field] = typeof input[field] === "string" ? (input[field] as string).trim() || null : null;
  }
  const changed = JSON.stringify(draft) !== JSON.stringify(before);
  draft.reviewed = typeof input.reviewed === "boolean" ? input.reviewed : changed ? false : before.reviewed;
  createMaterializedDcatApDe(draft);

  draft.generatedAt = new Date().toISOString();

  const log = JSON.parse(await readFile(changeLogPath, "utf-8")) as { changes?: unknown[] };
  const change = {
    changedAt: new Date().toISOString(),
    actor,
    rationale,
    before,
    after: draft
  };
  log.changes = [...(log.changes ?? []), change];

  const report = createMetadataCompletenessReport(draft);
  const state = createMetadataApprovalState(draft);

  await markPackageStale(jobDir, "publication metadata updated");
  await writeFile(path.join(jobDir, "metadata-stewardship", "metadata-sync-status.json"), JSON.stringify({ synchronized: false, publicationMetadataReviewed: draft.reviewed, recommendedAction: "Generate metadata and run official DCAT validation." }, null, 2), "utf8");

  await writeFile(draftPath, JSON.stringify(draft, null, 2), "utf-8");
  await writeFile(changeLogPath, JSON.stringify(log, null, 2), "utf-8");
  await writeFile(path.join(jobDir, "metadata-stewardship", "metadata-completeness-report.json"), JSON.stringify(report, null, 2), "utf-8");
  await writeFile(path.join(jobDir, "metadata-stewardship", "metadata-approval-state.json"), JSON.stringify(state, null, 2), "utf-8");

  const metadata = await persistMetadataApproval(jobDir);
  await refreshFinalPublicationDecision(jobDir);
  await refreshCkanMetadataArtifacts(jobDir, draft);
  return { ...metadata, change };
});
