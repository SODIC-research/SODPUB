import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateImportedPropertyApplication } from './importedPropertyReviews.js';
import {
  type PublicationMetadataDraft, createMetadataApprovalState, createMetadataCompletenessReport,
  METADATA_LANGUAGES_VERSION, METADATA_LANGUAGE_LIMITS,
  METADATA_DISTRIBUTIONS_VERSION, METADATA_DISTRIBUTION_LIMITS,
  writeDcatAssessment, safeJsonWrite, SEMANTIC_CATALOG_VERSION, SEMANTIC_MAPPING_VERSION, SemanticComputationAdmissionError
} from "@sodpub/core";
import { computeOfficialDcatFromCache } from './semanticComputation.js';

export const metadataHash = (value: string | Uint8Array) => createHash("sha256").update(value).digest("hex");
const statePath = (jobDir: string) => path.join(jobDir, "validation", "official-dcat-validation.json");
const lockUrl = new URL("../../../infra/shacl/dcat-ap-de-3.0.lock.json", import.meta.url);
type Assessment = Awaited<ReturnType<typeof writeDcatAssessment>>;
export type OfficialMetadataState = {
  status: "not-run" | "completed" | "stale" | "error";
  current: boolean;
  conforms: boolean;
  generatedAt?: string;
  draftSha256?: string;
  dcatSha256?: string;
  assessmentPath?: string;
  assessmentSha256?: string;
  assessment?: Assessment;
  error?: string;
};

/** Read the current bytes, never trust a previously persisted approval boolean. */
export const readPublicationMetadataState = async (jobDir: string) => {
  const draftBytes = await readFile(path.join(jobDir, "metadata-stewardship", "publication-metadata-draft.json"));
  const draft = JSON.parse(draftBytes.toString("utf8")) as PublicationMetadataDraft;
  const draftRevision = metadataHash(draftBytes);
  let officialValidation: OfficialMetadataState = { status: "not-run", current: false, conforms: false };
  let recordPresent = false;
  try {
    const recordBytes = await readFile(statePath(jobDir), "utf8");
    recordPresent = true;
    const recorded = JSON.parse(recordBytes) as OfficialMetadataState;
    if (recorded.status === "error") officialValidation = { ...recorded, current: false, conforms: false };
    else if (recorded.status !== "completed") throw new Error("Incomplete official DCAT validation record");
    else {
      if (!recorded.assessmentPath || !/^validation\/official-dcat\/[a-f0-9-]{36}\/assessment\.json$/.test(recorded.assessmentPath)) throw new Error("Invalid assessment path");
      const assessmentBytes = await readFile(path.join(jobDir, recorded.assessmentPath));
      if (metadataHash(assessmentBytes) !== recorded.assessmentSha256) throw new Error("Official assessment checksum mismatch");
      const assessment = JSON.parse(assessmentBytes.toString("utf8")) as Assessment;
      const directory = path.dirname(path.join(jobDir, recorded.assessmentPath));
      if (metadataHash(await readFile(path.join(directory, "draft.json"))) !== recorded.draftSha256) throw new Error("Official assessment draft mismatch");
      const [dcat, dcatApDe, currentLock, report, shapes, assessedInput, assessedLock] = await Promise.all([
        readFile(path.join(jobDir, "metadata", "dcat.ttl")), readFile(path.join(jobDir, "metadata", "dcat-ap-de.ttl")),
        readFile(lockUrl), readFile(path.join(directory, "report.ttl")), readFile(path.join(directory, "shapes.ttl")),
        readFile(path.join(directory, "input.ttl")), readFile(path.join(directory, "profile.lock.json"))
      ]);
      if (assessment.status !== "completed" || assessment.jobId !== draft.jobId || metadataHash(report) !== assessment.evidence.reportSha256 || metadataHash(shapes) !== assessment.evidence.shapesSha256) throw new Error("Official assessment evidence mismatch");
      if (metadataHash(assessedInput) !== assessment.input.sha256 || metadataHash(assessedLock) !== assessment.profileLockSha256) throw new Error("Official assessment input or lock mismatch");
      // Only use filenames from the trusted repository lock, even for old assessments.
      const locked = JSON.parse(currentLock.toString("utf8")) as { engine: { name: string; version: string }; files: Array<{ file: string; sha256: string }> };
      const sameProfile = assessment.profileLockSha256 === metadataHash(currentLock);
      if (sameProfile) {
        if (assessment.engine.name !== locked.engine.name || assessment.engine.version !== locked.engine.version) throw new Error("Official assessment engine mismatch");
        for (const asset of locked.files) if (metadataHash(await readFile(path.join(directory, "profile", asset.file))) !== asset.sha256) throw new Error("Official assessment asset mismatch: " + asset.file);
      }
      const current = recorded.draftSha256 === draftRevision && recorded.dcatSha256 === metadataHash(dcat)
        && assessment.input.sha256 === metadataHash(dcatApDe) && sameProfile;
      officialValidation = { ...recorded, assessment, status: current ? "completed" : "stale", current, conforms: current && assessment.conforms === true };
    }
  } catch (error) {
    if (recordPresent || (error as NodeJS.ErrnoException).code !== "ENOENT") officialValidation = {
      status: "error", current: false, conforms: false, error: error instanceof Error ? error.message : "Cannot verify official DCAT evidence"
    };
  }
  let semanticMappingError: string | null = null;
  if (draft.semanticMappingRevision) {
    try {
      const [reviewBytes, source, csvw] = await Promise.all([
        readFile(path.join(jobDir, draft.semanticMappingEvidenceKind === 'imported-properties-1' ? 'metadata/imported-property-application.json' : 'metadata/semantic-mapping-review.json')),
        readFile(path.join(jobDir, 'improved/dataset_improved.csv')), readFile(path.join(jobDir, 'metadata/csvw-metadata.json'))
      ]);
      const review = JSON.parse(reviewBytes.toString('utf8'));
      if (metadataHash(reviewBytes) !== draft.semanticMappingRevision || review.sourceSha256 !== metadataHash(source) || review.csvwSha256 !== metadataHash(csvw)) throw new Error('Column mapping evidence no longer matches the current dataset or CSVW. Review column assignments again.');
      if (draft.semanticMappingEvidenceKind === 'imported-properties-1') await validateImportedPropertyApplication(jobDir, review, source, csvw);
      else if (review.catalogVersion !== SEMANTIC_CATALOG_VERSION || review.methodVersion !== SEMANTIC_MAPPING_VERSION) throw new Error('Column mapping catalog changed');
    } catch (error) { semanticMappingError = error instanceof Error ? error.message : 'Column mapping evidence is unavailable.'; }
  }
  const completenessReport = createMetadataCompletenessReport(draft, officialValidation);
  const approvalState = createMetadataApprovalState(draft, officialValidation);
  if (semanticMappingError) {
    completenessReport.readyForHarvesting = false;
    approvalState.readyForHarvesting = false;
    approvalState.state = 'semantic-mapping-review-required';
  }
  return { draft, draftRevision, officialValidation, completenessReport, approvalState,
    metadataLanguagePolicy: { methodVersion: METADATA_LANGUAGES_VERSION, limits: METADATA_LANGUAGE_LIMITS },
    metadataDistributionPolicy: { methodVersion: METADATA_DISTRIBUTIONS_VERSION, limits: METADATA_DISTRIBUTION_LIMITS },
    semanticMappingIntegrity: { current: !semanticMappingError, error: semanticMappingError } };
};

export const persistMetadataApproval = async (jobDir: string) => {
  const state = await readPublicationMetadataState(jobDir);
  await safeJsonWrite(path.join(jobDir, "metadata-stewardship", "metadata-completeness-report.json"), state.completenessReport);
  await safeJsonWrite(path.join(jobDir, "metadata-stewardship", "metadata-approval-state.json"), state.approvalState);
  return state;
};

/** No network access: profile installation is an explicit administrative setup step. */
export const runOfficialMetadataValidation = async (jobDir: string, input: { jobId: string; dcat: string; dcatApDe: string; draftBytes: Buffer }) => {
  const draftRevision = metadataHash(input.draftBytes);
  let state: OfficialMetadataState;
  try {
    const repositoryRoot = fileURLToPath(new URL("../../../", import.meta.url));
    const cache = path.resolve(repositoryRoot, process.env.SODPUB_DCAT_PROFILE_CACHE ?? "data/shacl-profiles/dcat-ap-de-3.0");
    const { profile, validation } = await computeOfficialDcatFromCache(cache, { jobId: input.jobId, turtle: input.dcatApDe });
    const relativeDirectory = "validation/official-dcat/" + randomUUID();
    const directory = path.join(jobDir, relativeDirectory);
    await mkdir(path.dirname(directory), { recursive: true });
    const assessment = await writeDcatAssessment(directory, Buffer.from(input.dcatApDe, "utf8"), profile, validation);
    await writeFile(path.join(directory, "draft.json"), input.draftBytes, { flag: "wx" });
    state = {
      status: "completed", current: true, conforms: assessment.conforms, generatedAt: new Date().toISOString(),
      draftSha256: draftRevision, dcatSha256: metadataHash(input.dcat),
      assessmentPath: relativeDirectory + "/assessment.json", assessmentSha256: metadataHash(await readFile(path.join(directory, "assessment.json")))
    };
  } catch (error) {
    if (error instanceof SemanticComputationAdmissionError) throw error;
    state = { status: "error", current: false, conforms: false, generatedAt: new Date().toISOString(), draftSha256: draftRevision,
      error: "Official DCAT validation unavailable or failed. Verify the local profile with npm run profile:fetch. " + (error instanceof Error ? error.message : String(error)) };
  }
  await safeJsonWrite(statePath(jobDir), state);
  return state;
};
