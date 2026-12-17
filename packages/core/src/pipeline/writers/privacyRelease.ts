import {writeEvidenceJson,writeEvidenceFile} from '../evidenceWrites.js';
import { readFile } from "node:fs/promises";

import path from "node:path";
import { fileURLToPath } from "node:url";
import { writeCsvFile } from "../../csv.js";
import { ensureDir, zipDirectory } from "../../fs.js";
import { createFrictionlessDataPackage } from "../../publicationBundle.js";
import { createDisclosureRiskRegister, createDataMinimizationChecklist, createAccessControlPolicy, createRedactionSuggestionPlan } from "../../privacy.js";
import { createPersonalDataPatternReport, createQuasiIdentifierRiskScore, createPublicationPrivacyGate, createSensitiveColumnEvidence, createPrivacyReviewWorkflow, createRedactionDecisionTemplate, createDataProtectionImpactNote, createPrivacyAuditApiContract } from "../../privacyPublicationGate.js";
import { createRedactionExecutionPlan, createRedactedRecords, createRedactionRuleCatalog, createRedactionImpactSummary, createRedactionWorkflowState, createRedactedDatasetPreview, createReleaseSafeColumnSet, createAnonymizationPolicy, createRedactionApiContract } from "../../redactionWorkflow.js";
import { createReleaseCandidateDatasetSelector, createReleaseCandidateManifest, createReleaseArtifactRoutingPlan, createReleaseDownloadIndex, createConnectorDatasetRoutingPolicy, createPublicationPackageReadinessGate, createReleaseCandidateProvenance, createReleaseCandidateApiContract } from "../../privacyAwareReleaseCandidate.js";
import { createPublicReleaseReadme, createPublicReleaseLicenseNote, createPublicReleaseBundleManifest, createPublicReleaseFileIndex, createPublicReleaseReuseGuide, createPublicReleaseCitationNote, createPublicReleaseReadinessGate, createPublicReleaseApiContract } from "../../publicReleaseBundle.js";
import { createResearchRepositoryDepositPlan, createZenodoMetadata, createCodeMetaMetadata, createGithubReleaseDraft, createSoftwareAvailabilityStatement, createDataAvailabilityStatement, createOpenScienceComplianceChecklist, createReleaseArtifactInventory, createDepositReadinessGate, createDepositApiContract } from "../../researchRepositoryDeposit.js";
import { createDependencyInventory, createSpdxSoftwareBillOfMaterials, createLicenseComplianceReport, createVulnerabilityAuditPlan, createPackageLockIntegritySummary, createBuildProvenanceAttestation, createDependencyRiskRegister, createSupplyChainReadinessGate, createSupplyChainApiContract } from "../../supplyChainAudit.js";
import { createDatasetVersionManifest, createDatasetVersionDiff, createPublicationDecisionRecord, createReleaseNotesMarkdown, createLandingPageMetadata } from "../../releaseManagement.js";
import type { PipelineArtifactContext } from '../../pipeline.js';
import type { writeCoreEvidence } from './core.js';
export const pipelineRepositoryRoot = () => fileURLToPath(new URL("../../../../../", import.meta.url));

/** Explicit privacyRelease artifact writer; caller owns the job mutation lock. */
export async function writePrivacyReleaseEvidence(context: Pick<PipelineArtifactContext, "input" | "profileAfter" | "reviewedSuggestions" | "improvedParsed" | "publicationMetadataDraft" | "preCheckAfter" | "profileBefore" | "qualityBefore" | "qualityAfter" | "validationAfter"> & Pick<Awaited<ReturnType<typeof writeCoreEvidence>>, "privacyRiskAssessment">) {
  const { input, privacyRiskAssessment, profileAfter, reviewedSuggestions, improvedParsed, publicationMetadataDraft, preCheckAfter, profileBefore, qualityBefore, qualityAfter, validationAfter } = context;
  await context.input.onCheckpoint?.();
  await writeEvidenceJson(input, path.join(input.jobDir, "privacy", "privacy-risk-assessment.json"), () => (privacyRiskAssessment));
  await writeEvidenceJson(input, path.join(input.jobDir, "privacy", "disclosure-risk-register.json"), () => (createDisclosureRiskRegister(profileAfter)));
  await writeEvidenceJson(input, path.join(input.jobDir, "privacy", "data-minimization-checklist.json"), () => (createDataMinimizationChecklist(profileAfter)));
  await writeEvidenceJson(input, path.join(input.jobDir, "privacy", "access-control-policy.json"), () => (createAccessControlPolicy(privacyRiskAssessment)));
  await writeEvidenceJson(input, path.join(input.jobDir, "privacy", "redaction-suggestion-plan.json"), () => (createRedactionSuggestionPlan(profileAfter, reviewedSuggestions)));
  const personalDataPatternReport = createPersonalDataPatternReport(improvedParsed, profileAfter);
  const quasiIdentifierRiskScore = createQuasiIdentifierRiskScore(profileAfter);
  const publicationPrivacyGate = createPublicationPrivacyGate(personalDataPatternReport, quasiIdentifierRiskScore);
  await writeEvidenceJson(input, path.join(input.jobDir, "privacy", "personal-data-pattern-report.json"), () => (personalDataPatternReport));
  await writeEvidenceJson(input, path.join(input.jobDir, "privacy", "quasi-identifier-risk-score.json"), () => (quasiIdentifierRiskScore));
  await writeEvidenceJson(input, path.join(input.jobDir, "privacy", "sensitive-column-evidence.json"), () => (createSensitiveColumnEvidence(profileAfter)));
  await writeEvidenceJson(input, path.join(input.jobDir, "privacy", "publication-privacy-gate.json"), () => (publicationPrivacyGate));
  await writeEvidenceJson(input, path.join(input.jobDir, "privacy", "privacy-review-workflow.json"), () => (createPrivacyReviewWorkflow()));
  await writeEvidenceJson(input, path.join(input.jobDir, "privacy", "redaction-decision-template.json"), () => (createRedactionDecisionTemplate(personalDataPatternReport, quasiIdentifierRiskScore)));
  await writeEvidenceJson(input, path.join(input.jobDir, "privacy", "data-protection-impact-note.json"), () => (createDataProtectionImpactNote(publicationPrivacyGate)));
  await writeEvidenceJson(input, path.join(input.jobDir, "privacy", "privacy-audit-api-contract.json"), () => (createPrivacyAuditApiContract()));
  const redactionDecisionTemplate = createRedactionDecisionTemplate(personalDataPatternReport, quasiIdentifierRiskScore);
  const redactionExecutionPlan = createRedactionExecutionPlan(improvedParsed, publicationPrivacyGate, redactionDecisionTemplate);
  await ensureDir(path.join(input.jobDir, "redacted"));
  await writeCsvFile(path.join(input.jobDir, "redacted", "dataset_redacted.csv"), improvedParsed.header, createRedactedRecords(improvedParsed, redactionExecutionPlan), improvedParsed.delimiter, improvedParsed.sourceHeader);
  await writeEvidenceJson(input, path.join(input.jobDir, "redaction", "redaction-rule-catalog.json"), () => (createRedactionRuleCatalog()));
  const redactionImpactSummary = createRedactionImpactSummary(improvedParsed, redactionExecutionPlan);
  const redactionWorkflowState = createRedactionWorkflowState(publicationPrivacyGate, redactionExecutionPlan);
  await writeEvidenceJson(input, path.join(input.jobDir, "redaction", "redaction-execution-plan.json"), () => (redactionExecutionPlan));
  await writeEvidenceJson(input, path.join(input.jobDir, "redaction", "redacted-dataset-preview.json"), () => (createRedactedDatasetPreview(improvedParsed, redactionExecutionPlan)));
  await writeEvidenceJson(input, path.join(input.jobDir, "redaction", "redaction-impact-summary.json"), () => (redactionImpactSummary));
  await writeEvidenceJson(input, path.join(input.jobDir, "redaction", "release-safe-column-set.json"), () => (createReleaseSafeColumnSet(improvedParsed, redactionExecutionPlan)));
  await writeEvidenceJson(input, path.join(input.jobDir, "redaction", "anonymization-policy.json"), () => (createAnonymizationPolicy()));
  await writeEvidenceJson(input, path.join(input.jobDir, "redaction", "redaction-workflow-state.json"), () => (redactionWorkflowState));
  await writeEvidenceJson(input, path.join(input.jobDir, "redaction", "redaction-api-contract.json"), () => (createRedactionApiContract()));
  const releaseCandidateSelector = createReleaseCandidateDatasetSelector(publicationPrivacyGate, redactionWorkflowState);
  const releaseCandidateManifest = createReleaseCandidateManifest(input.jobId, input.title, releaseCandidateSelector, redactionImpactSummary);
  await context.input.onCheckpoint?.();
  await ensureDir(path.join(input.jobDir, "release-candidate"));
  const selectedDatasetPath = path.join(input.jobDir, releaseCandidateSelector.selectedDataset);
  const selectedDatasetContent = await readFile(selectedDatasetPath, "utf-8");
  await writeEvidenceFile(input, path.join(input.jobDir, "release-candidate", "dataset_for_publication.csv"), () => (selectedDatasetContent), "utf-8");
  await writeEvidenceJson(input, path.join(input.jobDir, "release", "release-candidate-dataset-selector.json"), () => (releaseCandidateSelector));
  await writeEvidenceJson(input, path.join(input.jobDir, "release", "release-candidate-manifest.json"), () => (releaseCandidateManifest));
  await writeEvidenceJson(input, path.join(input.jobDir, "release", "release-artifact-routing-plan.json"), () => (createReleaseArtifactRoutingPlan(releaseCandidateSelector)));
  await writeEvidenceJson(input, path.join(input.jobDir, "release", "release-download-index.json"), () => (createReleaseDownloadIndex(releaseCandidateSelector)));
  await writeEvidenceJson(input, path.join(input.jobDir, "release", "connector-dataset-routing-policy.json"), () => (createConnectorDatasetRoutingPolicy(releaseCandidateSelector)));
  const publicationPackageReadinessGate = createPublicationPackageReadinessGate(releaseCandidateSelector, { packageValid: null, metadataReady: false, dictionaryReady: false });
  await writeEvidenceJson(input, path.join(input.jobDir, "release", "publication-package-readiness-gate.json"), () => (publicationPackageReadinessGate));
  await writeEvidenceJson(input, path.join(input.jobDir, "release", "release-candidate-provenance.json"), () => (createReleaseCandidateProvenance(releaseCandidateSelector, releaseCandidateManifest)));
  await writeEvidenceJson(input, path.join(input.jobDir, "release", "release-candidate-api-contract.json"), () => (createReleaseCandidateApiContract()));
  const publicReleaseInput = {
    jobId: input.jobId,
    title: input.title,
    description: input.description,
    selector: releaseCandidateSelector,
    readinessGate: publicationPackageReadinessGate,
    license: publicationMetadataDraft.license,
    publisher: publicationMetadataDraft.publisher
  };
  const publicReleaseDir = path.join(input.jobDir, "public-release");
  await ensureDir(publicReleaseDir);
  await writeEvidenceFile(input, path.join(publicReleaseDir, "dataset.csv"), () => (selectedDatasetContent), "utf-8");
  await writeEvidenceFile(input, path.join(publicReleaseDir, "dcat.ttl"), async () => (await readFile(path.join(input.jobDir, "metadata", "dcat.ttl"), "utf-8")), "utf-8");
  await writeEvidenceFile(input, path.join(publicReleaseDir, "dcat-ap-de.ttl"), async () => (await readFile(path.join(input.jobDir, "metadata", "dcat-ap-de.ttl"), "utf-8")), "utf-8");
  await writeEvidenceFile(input, path.join(publicReleaseDir, "datapackage.json"), () => (JSON.stringify(createFrictionlessDataPackage({ jobId: input.jobId, title: input.title, description: input.description, profile: profileAfter, preCheck: preCheckAfter }), null, 2)), "utf-8");
  await writeEvidenceFile(input, path.join(publicReleaseDir, "README.md"), () => (createPublicReleaseReadme(publicReleaseInput)), "utf-8");
  const publicReleaseLicenseNote = createPublicReleaseLicenseNote(publicReleaseInput);
  await writeEvidenceFile(input, path.join(publicReleaseDir, "LICENSE.txt"), () => (`${publicReleaseLicenseNote.license}\n\n${publicReleaseLicenseNote.note}\n`), "utf-8");
  await writeEvidenceJson(input, path.join(input.jobDir, "release", "public-release-bundle-manifest.json"), () => (createPublicReleaseBundleManifest(publicReleaseInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "release", "public-release-file-index.json"), () => (createPublicReleaseFileIndex(publicReleaseInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "release", "public-release-license-note.json"), () => (publicReleaseLicenseNote));
  await writeEvidenceJson(input, path.join(input.jobDir, "release", "public-release-reuse-guide.json"), () => (createPublicReleaseReuseGuide(publicReleaseInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "release", "public-release-citation-note.json"), () => (createPublicReleaseCitationNote(publicReleaseInput)));
  const publicReleaseReadinessGate = createPublicReleaseReadinessGate(publicReleaseInput);
  await writeEvidenceJson(input, path.join(input.jobDir, "release", "public-release-readiness-gate.json"), () => (publicReleaseReadinessGate));
  await writeEvidenceJson(input, path.join(input.jobDir, "release", "public-release-api-contract.json"), () => (createPublicReleaseApiContract()));
  await zipDirectory(publicReleaseDir, path.join(input.jobDir, "release", "public-release.zip"));
  await context.input.onCheckpoint?.();
  const depositInput = {
    jobId: input.jobId,
    title: input.title,
    description: input.description,
    version: "1.56.0",
    license: publicationMetadataDraft.license,
    publisher: publicationMetadataDraft.publisher,
    releaseReady: publicReleaseReadinessGate.ready,
    publicReleaseZip: "release/public-release.zip"
  };
  await ensureDir(path.join(input.jobDir, "deposit"));
  await writeEvidenceJson(input, path.join(input.jobDir, "deposit", "research-repository-deposit-plan.json"), () => (createResearchRepositoryDepositPlan(depositInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "deposit", "zenodo-metadata.json"), () => (createZenodoMetadata(depositInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "deposit", "codemeta.json"), () => (createCodeMetaMetadata(depositInput)));
  await writeEvidenceFile(input, path.join(input.jobDir, "deposit", "github-release-draft.md"), () => (createGithubReleaseDraft(depositInput)), "utf-8");
  await writeEvidenceFile(input, path.join(input.jobDir, "deposit", "software-availability-statement.md"), () => (createSoftwareAvailabilityStatement(depositInput)), "utf-8");
  await writeEvidenceFile(input, path.join(input.jobDir, "deposit", "data-availability-statement.md"), () => (createDataAvailabilityStatement(depositInput)), "utf-8");
  await writeEvidenceJson(input, path.join(input.jobDir, "deposit", "open-science-compliance-checklist.json"), () => (createOpenScienceComplianceChecklist(depositInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "deposit", "release-artifact-inventory.json"), () => (createReleaseArtifactInventory(depositInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "deposit", "deposit-readiness-gate.json"), () => (createDepositReadinessGate(depositInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "deposit", "deposit-api-contract.json"), () => (createDepositApiContract()));
  const repositoryRoot = pipelineRepositoryRoot();
  const packageJsonRaw = await readFile(path.join(repositoryRoot, "package.json"), "utf-8");
  const packageLockRaw = await readFile(path.join(repositoryRoot, "package-lock.json"), "utf-8");
  await ensureDir(path.join(input.jobDir, "supply-chain"));
  await writeEvidenceJson(input, path.join(input.jobDir, "supply-chain", "dependency-inventory.json"), () => (createDependencyInventory(packageJsonRaw, packageLockRaw)));
  await writeEvidenceJson(input, path.join(input.jobDir, "supply-chain", "sbom-spdx.json"), () => (createSpdxSoftwareBillOfMaterials(packageJsonRaw, packageLockRaw)));
  await writeEvidenceJson(input, path.join(input.jobDir, "supply-chain", "license-compliance-report.json"), () => (createLicenseComplianceReport(packageJsonRaw, packageLockRaw)));
  await writeEvidenceJson(input, path.join(input.jobDir, "supply-chain", "vulnerability-audit-plan.json"), () => (createVulnerabilityAuditPlan()));
  await writeEvidenceJson(input, path.join(input.jobDir, "supply-chain", "package-lock-integrity-summary.json"), () => (createPackageLockIntegritySummary(packageLockRaw)));
  await writeEvidenceJson(input, path.join(input.jobDir, "supply-chain", "build-provenance-attestation.json"), () => (createBuildProvenanceAttestation(packageJsonRaw, packageLockRaw)));
  await writeEvidenceJson(input, path.join(input.jobDir, "supply-chain", "dependency-risk-register.json"), () => (createDependencyRiskRegister(packageJsonRaw, packageLockRaw)));
  await writeEvidenceJson(input, path.join(input.jobDir, "supply-chain", "supply-chain-readiness-gate.json"), () => (createSupplyChainReadinessGate(packageJsonRaw, packageLockRaw)));
  await writeEvidenceJson(input, path.join(input.jobDir, "supply-chain", "supply-chain-api-contract.json"), () => (createSupplyChainApiContract()));
  const releaseInput = {
    jobId: input.jobId,
    title: input.title,
    description: input.description,
    profileBefore,
    profileAfter,
    qualityBefore,
    qualityAfter,
    validationAfter,
    reviewedSuggestions
  };
  await writeEvidenceJson(input, path.join(input.jobDir, "release", "version-manifest.json"), () => (createDatasetVersionManifest(releaseInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "release", "dataset-version-diff.json"), () => (createDatasetVersionDiff(releaseInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "release", "publication-decision-record.json"), () => (createPublicationDecisionRecord(releaseInput)));
  await writeEvidenceFile(input, path.join(input.jobDir, "release", "release-notes.md"), () => (createReleaseNotesMarkdown(releaseInput)), "utf-8");
  await writeEvidenceJson(input, path.join(input.jobDir, "release", "landing-page-metadata.json"), () => (createLandingPageMetadata(releaseInput)));
  return { repositoryRoot, publicationPrivacyGate };
}
