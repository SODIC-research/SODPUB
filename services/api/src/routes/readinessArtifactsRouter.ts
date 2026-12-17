import type { Express } from "express";
import path from "node:path";
import {
  createPipelinePaths,
  readJson
} from "@sodpub/core";

type ArtifactSpec = {
  key: string;
  segments: string[];
};

type ReadinessRouteSpec = {
  route: string;
  error: string;
  artifacts: ArtifactSpec[];
};

const specs: ReadinessRouteSpec[] = [
  {
    route: "research-core-architecture-freeze-package",
    error: "Research core architecture freeze package artifacts not found",
    artifacts: [
      { key: "researchCoreArchitectureFreezePackageRuntimePlan", segments: ["api-router", "research-core-architecture-freeze-package-runtime-plan.json"] },
      { key: "researchCoreArchitectureFreezePackageInputContract", segments: ["api-router", "research-core-architecture-freeze-package-input-contract.json"] },
      { key: "researchCoreArchitectureFreezePackageDecisionContract", segments: ["api-router", "research-core-architecture-freeze-package-decision-contract.json"] },
      { key: "researchCoreArchitectureFreezePackageCleanupContract", segments: ["api-router", "research-core-architecture-freeze-package-cleanup-contract.json"] },
      { key: "researchCoreArchitectureFreezePackagePaperScopeContract", segments: ["api-router", "research-core-architecture-freeze-package-paper-scope-contract.json"] },
      { key: "researchCoreArchitectureFreezePackageEmpiricalNextStepsContract", segments: ["api-router", "research-core-architecture-freeze-package-empirical-next-steps-contract.json"] },
      { key: "researchCoreArchitectureFreezePackageExportContract", segments: ["api-router", "research-core-architecture-freeze-package-export-contract.json"] },
      { key: "researchCoreArchitectureFreezePackageDecisionPolicy", segments: ["api-router", "research-core-architecture-freeze-package-decision-policy.json"] },
      { key: "researchCoreArchitectureFreezePackageCiContract", segments: ["api-router", "research-core-architecture-freeze-package-ci-contract.json"] },
      { key: "researchCoreArchitectureFreezePackageReadinessGate", segments: ["api-router", "research-core-architecture-freeze-package-readiness-gate.json"] },
      { key: "researchCoreArchitectureFreezePackageApiContract", segments: ["api-router", "research-core-architecture-freeze-package-api-contract.json"] }
    ]
  },
  {
    route: "research-core-final-review-package",
    error: "Research core final review package artifacts not found",
    artifacts: [
      { key: "researchCoreFinalReviewPackageRuntimePlan", segments: ["api-router", "research-core-final-review-package-runtime-plan.json"] },
      { key: "researchCoreFinalReviewPackageInputContract", segments: ["api-router", "research-core-final-review-package-input-contract.json"] },
      { key: "researchCoreFinalReviewPackageReviewItemContract", segments: ["api-router", "research-core-final-review-package-review-item-contract.json"] },
      { key: "researchCoreFinalReviewPackageGapResolutionContract", segments: ["api-router", "research-core-final-review-package-gap-resolution-contract.json"] },
      { key: "researchCoreFinalReviewPackageSignoffContract", segments: ["api-router", "research-core-final-review-package-signoff-contract.json"] },
      { key: "researchCoreFinalReviewPackageExportContract", segments: ["api-router", "research-core-final-review-package-export-contract.json"] },
      { key: "researchCoreFinalReviewPackageDecisionPolicy", segments: ["api-router", "research-core-final-review-package-decision-policy.json"] },
      { key: "researchCoreFinalReviewPackageCiContract", segments: ["api-router", "research-core-final-review-package-ci-contract.json"] },
      { key: "researchCoreFinalReviewPackageReadinessGate", segments: ["api-router", "research-core-final-review-package-readiness-gate.json"] },
      { key: "researchCoreFinalReviewPackageApiContract", segments: ["api-router", "research-core-final-review-package-api-contract.json"] }
    ]
  },
  {
    route: "research-core-audit-report-package",
    error: "Research core audit report package artifacts not found",
    artifacts: [
      { key: "researchCoreAuditReportPackageRuntimePlan", segments: ["api-router", "research-core-audit-report-package-runtime-plan.json"] },
      { key: "researchCoreAuditReportPackageInputContract", segments: ["api-router", "research-core-audit-report-package-input-contract.json"] },
      { key: "researchCoreAuditReportPackageFindingContract", segments: ["api-router", "research-core-audit-report-package-finding-contract.json"] },
      { key: "researchCoreAuditReportPackageGapContract", segments: ["api-router", "research-core-audit-report-package-gap-contract.json"] },
      { key: "researchCoreAuditReportPackageReviewerQuestionContract", segments: ["api-router", "research-core-audit-report-package-reviewer-question-contract.json"] },
      { key: "researchCoreAuditReportPackageExportContract", segments: ["api-router", "research-core-audit-report-package-export-contract.json"] },
      { key: "researchCoreAuditReportPackageDecisionPolicy", segments: ["api-router", "research-core-audit-report-package-decision-policy.json"] },
      { key: "researchCoreAuditReportPackageCiContract", segments: ["api-router", "research-core-audit-report-package-ci-contract.json"] },
      { key: "researchCoreAuditReportPackageReadinessGate", segments: ["api-router", "research-core-audit-report-package-readiness-gate.json"] },
      { key: "researchCoreAuditReportPackageApiContract", segments: ["api-router", "research-core-audit-report-package-api-contract.json"] }
    ]
  },
  {
    route: "research-core-traceability-matrix-package",
    error: "Research core traceability matrix package artifacts not found",
    artifacts: [
      { key: "researchCoreTraceabilityMatrixPackageRuntimePlan", segments: ["api-router", "research-core-traceability-matrix-package-runtime-plan.json"] },
      { key: "researchCoreTraceabilityMatrixPackageInputContract", segments: ["api-router", "research-core-traceability-matrix-package-input-contract.json"] },
      { key: "researchCoreTraceabilityMatrixPackageClaimContract", segments: ["api-router", "research-core-traceability-matrix-package-claim-contract.json"] },
      { key: "researchCoreTraceabilityMatrixPackageCommandContract", segments: ["api-router", "research-core-traceability-matrix-package-command-contract.json"] },
      { key: "researchCoreTraceabilityMatrixPackageProvenanceContract", segments: ["api-router", "research-core-traceability-matrix-package-provenance-contract.json"] },
      { key: "researchCoreTraceabilityMatrixPackageAuditContract", segments: ["api-router", "research-core-traceability-matrix-package-audit-contract.json"] },
      { key: "researchCoreTraceabilityMatrixPackageExportContract", segments: ["api-router", "research-core-traceability-matrix-package-export-contract.json"] },
      { key: "researchCoreTraceabilityMatrixPackageDecisionPolicy", segments: ["api-router", "research-core-traceability-matrix-package-decision-policy.json"] },
      { key: "researchCoreTraceabilityMatrixPackageCiContract", segments: ["api-router", "research-core-traceability-matrix-package-ci-contract.json"] },
      { key: "researchCoreTraceabilityMatrixPackageReadinessGate", segments: ["api-router", "research-core-traceability-matrix-package-readiness-gate.json"] },
      { key: "researchCoreTraceabilityMatrixPackageApiContract", segments: ["api-router", "research-core-traceability-matrix-package-api-contract.json"] }
    ]
  },
  {
    route: "research-core-release-capsule-package",
    error: "Research core release capsule package artifacts not found",
    artifacts: [
      { key: "researchCoreReleaseCapsulePackageRuntimePlan", segments: ["api-router", "research-core-release-capsule-package-runtime-plan.json"] },
      { key: "researchCoreReleaseCapsulePackageInputContract", segments: ["api-router", "research-core-release-capsule-package-input-contract.json"] },
      { key: "researchCoreReleaseCapsulePackageManifestContract", segments: ["api-router", "research-core-release-capsule-package-manifest-contract.json"] },
      { key: "researchCoreReleaseCapsulePackageIntegrityContract", segments: ["api-router", "research-core-release-capsule-package-integrity-contract.json"] },
      { key: "researchCoreReleaseCapsulePackageCitationContract", segments: ["api-router", "research-core-release-capsule-package-citation-contract.json"] },
      { key: "researchCoreReleaseCapsulePackageSharingContract", segments: ["api-router", "research-core-release-capsule-package-sharing-contract.json"] },
      { key: "researchCoreReleaseCapsulePackageExportContract", segments: ["api-router", "research-core-release-capsule-package-export-contract.json"] },
      { key: "researchCoreReleaseCapsulePackageDecisionPolicy", segments: ["api-router", "research-core-release-capsule-package-decision-policy.json"] },
      { key: "researchCoreReleaseCapsulePackageCiContract", segments: ["api-router", "research-core-release-capsule-package-ci-contract.json"] },
      { key: "researchCoreReleaseCapsulePackageReadinessGate", segments: ["api-router", "research-core-release-capsule-package-readiness-gate.json"] },
      { key: "researchCoreReleaseCapsulePackageApiContract", segments: ["api-router", "research-core-release-capsule-package-api-contract.json"] }
    ]
  },
  {
    route: "research-core-reviewer-handoff-package",
    error: "Research core reviewer handoff package artifacts not found",
    artifacts: [
      { key: "researchCoreReviewerHandoffPackageRuntimePlan", segments: ["api-router", "research-core-reviewer-handoff-package-runtime-plan.json"] },
      { key: "researchCoreReviewerHandoffPackageInputContract", segments: ["api-router", "research-core-reviewer-handoff-package-input-contract.json"] },
      { key: "researchCoreReviewerHandoffPackageFileIndexContract", segments: ["api-router", "research-core-reviewer-handoff-package-file-index-contract.json"] },
      { key: "researchCoreReviewerHandoffPackageCommandContract", segments: ["api-router", "research-core-reviewer-handoff-package-command-contract.json"] },
      { key: "researchCoreReviewerHandoffPackageEvidenceMapContract", segments: ["api-router", "research-core-reviewer-handoff-package-evidence-map-contract.json"] },
      { key: "researchCoreReviewerHandoffPackageScopeGuardContract", segments: ["api-router", "research-core-reviewer-handoff-package-scope-guard-contract.json"] },
      { key: "researchCoreReviewerHandoffPackageExportContract", segments: ["api-router", "research-core-reviewer-handoff-package-export-contract.json"] },
      { key: "researchCoreReviewerHandoffPackageDecisionPolicy", segments: ["api-router", "research-core-reviewer-handoff-package-decision-policy.json"] },
      { key: "researchCoreReviewerHandoffPackageCiContract", segments: ["api-router", "research-core-reviewer-handoff-package-ci-contract.json"] },
      { key: "researchCoreReviewerHandoffPackageReadinessGate", segments: ["api-router", "research-core-reviewer-handoff-package-readiness-gate.json"] },
      { key: "researchCoreReviewerHandoffPackageApiContract", segments: ["api-router", "research-core-reviewer-handoff-package-api-contract.json"] }
    ]
  },
  {
    route: "research-core-distribution-package",
    error: "Research core distribution package artifacts not found",
    artifacts: [
      { key: "researchCoreDistributionPackageRuntimePlan", segments: ["api-router", "research-core-distribution-package-runtime-plan.json"] },
      { key: "researchCoreDistributionPackageInputContract", segments: ["api-router", "research-core-distribution-package-input-contract.json"] },
      { key: "researchCoreDistributionPackageManifestContract", segments: ["api-router", "research-core-distribution-package-manifest-contract.json"] },
      { key: "researchCoreDistributionPackageArchitectureTableContract", segments: ["api-router", "research-core-distribution-package-architecture-table-contract.json"] },
      { key: "researchCoreDistributionPackageReproducibilityContract", segments: ["api-router", "research-core-distribution-package-reproducibility-contract.json"] },
      { key: "researchCoreDistributionPackageBoundaryContract", segments: ["api-router", "research-core-distribution-package-boundary-contract.json"] },
      { key: "researchCoreDistributionPackageExportContract", segments: ["api-router", "research-core-distribution-package-export-contract.json"] },
      { key: "researchCoreDistributionPackageDecisionPolicy", segments: ["api-router", "research-core-distribution-package-decision-policy.json"] },
      { key: "researchCoreDistributionPackageCiContract", segments: ["api-router", "research-core-distribution-package-ci-contract.json"] },
      { key: "researchCoreDistributionPackageReadinessGate", segments: ["api-router", "research-core-distribution-package-readiness-gate.json"] },
      { key: "researchCoreDistributionPackageApiContract", segments: ["api-router", "research-core-distribution-package-api-contract.json"] }
    ]
  },
  {
    route: "research-core-extraction-package",
    error: "Research core extraction package artifacts not found",
    artifacts: [
      { key: "researchCoreExtractionPackageRuntimePlan", segments: ["api-router", "research-core-extraction-package-runtime-plan.json"] },
      { key: "researchCoreExtractionPackageInputContract", segments: ["api-router", "research-core-extraction-package-input-contract.json"] },
      { key: "researchCoreExtractionPackageCoreComponentContract", segments: ["api-router", "research-core-extraction-package-core-component-contract.json"] },
      { key: "researchCoreExtractionPackageScriptSetContract", segments: ["api-router", "research-core-extraction-package-script-set-contract.json"] },
      { key: "researchCoreExtractionPackageArtifactSetContract", segments: ["api-router", "research-core-extraction-package-artifact-set-contract.json"] },
      { key: "researchCoreExtractionPackageBoundaryContract", segments: ["api-router", "research-core-extraction-package-boundary-contract.json"] },
      { key: "researchCoreExtractionPackageExportContract", segments: ["api-router", "research-core-extraction-package-export-contract.json"] },
      { key: "researchCoreExtractionPackageDecisionPolicy", segments: ["api-router", "research-core-extraction-package-decision-policy.json"] },
      { key: "researchCoreExtractionPackageCiContract", segments: ["api-router", "research-core-extraction-package-ci-contract.json"] },
      { key: "researchCoreExtractionPackageReadinessGate", segments: ["api-router", "research-core-extraction-package-readiness-gate.json"] },
      { key: "researchCoreExtractionPackageApiContract", segments: ["api-router", "research-core-extraction-package-api-contract.json"] }
    ]
  },
  {
    route: "architecture-narrative-package",
    error: "Architecture narrative package artifacts not found",
    artifacts: [
      { key: "architectureNarrativePackageRuntimePlan", segments: ["api-router", "architecture-narrative-package-runtime-plan.json"] },
      { key: "architectureNarrativePackageInputContract", segments: ["api-router", "architecture-narrative-package-input-contract.json"] },
      { key: "architectureNarrativePackageNarrativeContract", segments: ["api-router", "architecture-narrative-package-narrative-contract.json"] },
      { key: "architectureNarrativePackageDiagramContract", segments: ["api-router", "architecture-narrative-package-diagram-contract.json"] },
      { key: "architectureNarrativePackageMethodsTextContract", segments: ["api-router", "architecture-narrative-package-methods-text-contract.json"] },
      { key: "architectureNarrativePackageReviewerExplanationContract", segments: ["api-router", "architecture-narrative-package-reviewer-explanation-contract.json"] },
      { key: "architectureNarrativePackageExportContract", segments: ["api-router", "architecture-narrative-package-export-contract.json"] },
      { key: "architectureNarrativePackageDecisionPolicy", segments: ["api-router", "architecture-narrative-package-decision-policy.json"] },
      { key: "architectureNarrativePackageCiContract", segments: ["api-router", "architecture-narrative-package-ci-contract.json"] },
      { key: "architectureNarrativePackageReadinessGate", segments: ["api-router", "architecture-narrative-package-readiness-gate.json"] },
      { key: "architectureNarrativePackageApiContract", segments: ["api-router", "architecture-narrative-package-api-contract.json"] }
    ]
  },
  {
    route: "full-system-readiness-report",
    error: "Full-system readiness report artifacts not found",
    artifacts: [
      { key: "fullSystemReadinessReportRuntimePlan", segments: ["api-router", "full-system-readiness-report-runtime-plan.json"] },
      { key: "fullSystemReadinessReportInputContract", segments: ["api-router", "full-system-readiness-report-input-contract.json"] },
      { key: "fullSystemReadinessReportLayerMapContract", segments: ["api-router", "full-system-readiness-report-layer-map-contract.json"] },
      { key: "fullSystemReadinessReportResearchCoreContract", segments: ["api-router", "full-system-readiness-report-research-core-contract.json"] },
      { key: "fullSystemReadinessReportScriptInventoryContract", segments: ["api-router", "full-system-readiness-report-script-inventory-contract.json"] },
      { key: "fullSystemReadinessReportArtifactReviewContract", segments: ["api-router", "full-system-readiness-report-artifact-review-contract.json"] },
      { key: "fullSystemReadinessReportMinimalPipelineContract", segments: ["api-router", "full-system-readiness-report-minimal-pipeline-contract.json"] },
      { key: "fullSystemReadinessReportExportContract", segments: ["api-router", "full-system-readiness-report-export-contract.json"] },
      { key: "fullSystemReadinessReportDecisionPolicy", segments: ["api-router", "full-system-readiness-report-decision-policy.json"] },
      { key: "fullSystemReadinessReportCiContract", segments: ["api-router", "full-system-readiness-report-ci-contract.json"] },
      { key: "fullSystemReadinessReportReadinessGate", segments: ["api-router", "full-system-readiness-report-readiness-gate.json"] },
      { key: "fullSystemReadinessReportApiContract", segments: ["api-router", "full-system-readiness-report-api-contract.json"] }
    ]
  },
  {
    route: "pilot-empirical-long-term-stewardship-package",
    error: "Pilot empirical long-term stewardship package artifacts not found",
    artifacts: [
      { key: "pilotEmpiricalLongTermStewardshipPackageRuntimePlan", segments: ["api-router", "pilot-empirical-long-term-stewardship-package-runtime-plan.json"] },
      { key: "pilotEmpiricalLongTermStewardshipPackageInputContract", segments: ["api-router", "pilot-empirical-long-term-stewardship-package-input-contract.json"] },
      { key: "pilotEmpiricalLongTermStewardshipPackageScheduleContract", segments: ["api-router", "pilot-empirical-long-term-stewardship-package-schedule-contract.json"] },
      { key: "pilotEmpiricalLongTermStewardshipPackagePreservationContract", segments: ["api-router", "pilot-empirical-long-term-stewardship-package-preservation-contract.json"] },
      { key: "pilotEmpiricalLongTermStewardshipPackageRerunContract", segments: ["api-router", "pilot-empirical-long-term-stewardship-package-rerun-contract.json"] },
      { key: "pilotEmpiricalLongTermStewardshipPackageMaintenanceContract", segments: ["api-router", "pilot-empirical-long-term-stewardship-package-maintenance-contract.json"] },
      { key: "pilotEmpiricalLongTermStewardshipPackageExportContract", segments: ["api-router", "pilot-empirical-long-term-stewardship-package-export-contract.json"] },
      { key: "pilotEmpiricalLongTermStewardshipPackageDecisionPolicy", segments: ["api-router", "pilot-empirical-long-term-stewardship-package-decision-policy.json"] },
      { key: "pilotEmpiricalLongTermStewardshipPackageCiContract", segments: ["api-router", "pilot-empirical-long-term-stewardship-package-ci-contract.json"] },
      { key: "pilotEmpiricalLongTermStewardshipPackageReadinessGate", segments: ["api-router", "pilot-empirical-long-term-stewardship-package-readiness-gate.json"] },
      { key: "pilotEmpiricalLongTermStewardshipPackageApiContract", segments: ["api-router", "pilot-empirical-long-term-stewardship-package-api-contract.json"] }
    ]
  },
  {
    route: "pilot-empirical-impact-report-package",
    error: "Pilot empirical impact report package artifacts not found",
    artifacts: [
      { key: "pilotEmpiricalImpactReportPackageRuntimePlan", segments: ["api-router", "pilot-empirical-impact-report-package-runtime-plan.json"] },
      { key: "pilotEmpiricalImpactReportPackageInputContract", segments: ["api-router", "pilot-empirical-impact-report-package-input-contract.json"] },
      { key: "pilotEmpiricalImpactReportPackageSectionContract", segments: ["api-router", "pilot-empirical-impact-report-package-section-contract.json"] },
      { key: "pilotEmpiricalImpactReportPackageSummaryContract", segments: ["api-router", "pilot-empirical-impact-report-package-summary-contract.json"] },
      { key: "pilotEmpiricalImpactReportPackageClaimLimitContract", segments: ["api-router", "pilot-empirical-impact-report-package-claim-limit-contract.json"] },
      { key: "pilotEmpiricalImpactReportPackageExportContract", segments: ["api-router", "pilot-empirical-impact-report-package-export-contract.json"] },
      { key: "pilotEmpiricalImpactReportPackageDecisionPolicy", segments: ["api-router", "pilot-empirical-impact-report-package-decision-policy.json"] },
      { key: "pilotEmpiricalImpactReportPackageCiContract", segments: ["api-router", "pilot-empirical-impact-report-package-ci-contract.json"] },
      { key: "pilotEmpiricalImpactReportPackageReadinessGate", segments: ["api-router", "pilot-empirical-impact-report-package-readiness-gate.json"] },
      { key: "pilotEmpiricalImpactReportPackageApiContract", segments: ["api-router", "pilot-empirical-impact-report-package-api-contract.json"] }
    ]
  },
  {
    route: "pilot-empirical-impact-evidence-package",
    error: "Pilot empirical impact evidence package artifacts not found",
    artifacts: [
      { key: "pilotEmpiricalImpactEvidencePackageRuntimePlan", segments: ["api-router", "pilot-empirical-impact-evidence-package-runtime-plan.json"] },
      { key: "pilotEmpiricalImpactEvidencePackageInputContract", segments: ["api-router", "pilot-empirical-impact-evidence-package-input-contract.json"] },
      { key: "pilotEmpiricalImpactEvidencePackageClassContract", segments: ["api-router", "pilot-empirical-impact-evidence-package-class-contract.json"] },
      { key: "pilotEmpiricalImpactEvidencePackageObservationContract", segments: ["api-router", "pilot-empirical-impact-evidence-package-observation-contract.json"] },
      { key: "pilotEmpiricalImpactEvidencePackageNarrativeGuardContract", segments: ["api-router", "pilot-empirical-impact-evidence-package-narrative-guard-contract.json"] },
      { key: "pilotEmpiricalImpactEvidencePackageExportContract", segments: ["api-router", "pilot-empirical-impact-evidence-package-export-contract.json"] },
      { key: "pilotEmpiricalImpactEvidencePackageDecisionPolicy", segments: ["api-router", "pilot-empirical-impact-evidence-package-decision-policy.json"] },
      { key: "pilotEmpiricalImpactEvidencePackageCiContract", segments: ["api-router", "pilot-empirical-impact-evidence-package-ci-contract.json"] },
      { key: "pilotEmpiricalImpactEvidencePackageReadinessGate", segments: ["api-router", "pilot-empirical-impact-evidence-package-readiness-gate.json"] },
      { key: "pilotEmpiricalImpactEvidencePackageApiContract", segments: ["api-router", "pilot-empirical-impact-evidence-package-api-contract.json"] }
    ]
  },
  {
    route: "pilot-empirical-post-publication-monitoring-package",
    error: "Pilot empirical post-publication monitoring package artifacts not found",
    artifacts: [
      { key: "pilotEmpiricalPostPublicationMonitoringPackageRuntimePlan", segments: ["api-router", "pilot-empirical-post-publication-monitoring-package-runtime-plan.json"] },
      { key: "pilotEmpiricalPostPublicationMonitoringPackageInputContract", segments: ["api-router", "pilot-empirical-post-publication-monitoring-package-input-contract.json"] },
      { key: "pilotEmpiricalPostPublicationMonitoringPackageMonitoringPlanContract", segments: ["api-router", "pilot-empirical-post-publication-monitoring-package-monitoring-plan-contract.json"] },
      { key: "pilotEmpiricalPostPublicationMonitoringPackageMetricsContract", segments: ["api-router", "pilot-empirical-post-publication-monitoring-package-metrics-contract.json"] },
      { key: "pilotEmpiricalPostPublicationMonitoringPackageDisseminationContract", segments: ["api-router", "pilot-empirical-post-publication-monitoring-package-dissemination-contract.json"] },
      { key: "pilotEmpiricalPostPublicationMonitoringPackageErrataContract", segments: ["api-router", "pilot-empirical-post-publication-monitoring-package-errata-contract.json"] },
      { key: "pilotEmpiricalPostPublicationMonitoringPackageExportContract", segments: ["api-router", "pilot-empirical-post-publication-monitoring-package-export-contract.json"] },
      { key: "pilotEmpiricalPostPublicationMonitoringPackageDecisionPolicy", segments: ["api-router", "pilot-empirical-post-publication-monitoring-package-decision-policy.json"] },
      { key: "pilotEmpiricalPostPublicationMonitoringPackageCiContract", segments: ["api-router", "pilot-empirical-post-publication-monitoring-package-ci-contract.json"] },
      { key: "pilotEmpiricalPostPublicationMonitoringPackageReadinessGate", segments: ["api-router", "pilot-empirical-post-publication-monitoring-package-readiness-gate.json"] },
      { key: "pilotEmpiricalPostPublicationMonitoringPackageApiContract", segments: ["api-router", "pilot-empirical-post-publication-monitoring-package-api-contract.json"] }
    ]
  },
  {
    route: "pilot-empirical-publication-release-package",
    error: "Pilot empirical publication release package artifacts not found",
    artifacts: [
      { key: "pilotEmpiricalPublicationReleasePackageRuntimePlan", segments: ["api-router", "pilot-empirical-publication-release-package-runtime-plan.json"] },
      { key: "pilotEmpiricalPublicationReleasePackageInputContract", segments: ["api-router", "pilot-empirical-publication-release-package-input-contract.json"] },
      { key: "pilotEmpiricalPublicationReleasePackageIdentifierContract", segments: ["api-router", "pilot-empirical-publication-release-package-identifier-contract.json"] },
      { key: "pilotEmpiricalPublicationReleasePackageCitationSyncContract", segments: ["api-router", "pilot-empirical-publication-release-package-citation-sync-contract.json"] },
      { key: "pilotEmpiricalPublicationReleasePackageArtifactSyncContract", segments: ["api-router", "pilot-empirical-publication-release-package-artifact-sync-contract.json"] },
      { key: "pilotEmpiricalPublicationReleasePackageReleaseNotesContract", segments: ["api-router", "pilot-empirical-publication-release-package-release-notes-contract.json"] },
      { key: "pilotEmpiricalPublicationReleasePackageExportContract", segments: ["api-router", "pilot-empirical-publication-release-package-export-contract.json"] },
      { key: "pilotEmpiricalPublicationReleasePackageDecisionPolicy", segments: ["api-router", "pilot-empirical-publication-release-package-decision-policy.json"] },
      { key: "pilotEmpiricalPublicationReleasePackageCiContract", segments: ["api-router", "pilot-empirical-publication-release-package-ci-contract.json"] },
      { key: "pilotEmpiricalPublicationReleasePackageReadinessGate", segments: ["api-router", "pilot-empirical-publication-release-package-readiness-gate.json"] },
      { key: "pilotEmpiricalPublicationReleasePackageApiContract", segments: ["api-router", "pilot-empirical-publication-release-package-api-contract.json"] }
    ]
  },
  {
    route: "pilot-empirical-camera-ready-package",
    error: "Pilot empirical camera-ready package artifacts not found",
    artifacts: [
      { key: "pilotEmpiricalCameraReadyPackageRuntimePlan", segments: ["api-router", "pilot-empirical-camera-ready-package-runtime-plan.json"] },
      { key: "pilotEmpiricalCameraReadyPackageInputContract", segments: ["api-router", "pilot-empirical-camera-ready-package-input-contract.json"] },
      { key: "pilotEmpiricalCameraReadyPackageResponseIntegrationContract", segments: ["api-router", "pilot-empirical-camera-ready-package-response-integration-contract.json"] },
      { key: "pilotEmpiricalCameraReadyPackageChangeLogContract", segments: ["api-router", "pilot-empirical-camera-ready-package-change-log-contract.json"] },
      { key: "pilotEmpiricalCameraReadyPackageDoiRepositoryContract", segments: ["api-router", "pilot-empirical-camera-ready-package-doi-repository-contract.json"] },
      { key: "pilotEmpiricalCameraReadyPackageSupplementSyncContract", segments: ["api-router", "pilot-empirical-camera-ready-package-supplement-sync-contract.json"] },
      { key: "pilotEmpiricalCameraReadyPackageExportContract", segments: ["api-router", "pilot-empirical-camera-ready-package-export-contract.json"] },
      { key: "pilotEmpiricalCameraReadyPackageDecisionPolicy", segments: ["api-router", "pilot-empirical-camera-ready-package-decision-policy.json"] },
      { key: "pilotEmpiricalCameraReadyPackageCiContract", segments: ["api-router", "pilot-empirical-camera-ready-package-ci-contract.json"] },
      { key: "pilotEmpiricalCameraReadyPackageReadinessGate", segments: ["api-router", "pilot-empirical-camera-ready-package-readiness-gate.json"] },
      { key: "pilotEmpiricalCameraReadyPackageApiContract", segments: ["api-router", "pilot-empirical-camera-ready-package-api-contract.json"] }
    ]
  },
  {
    route: "pilot-empirical-review-response-package",
    error: "Pilot empirical review response package artifacts not found",
    artifacts: [
      { key: "pilotEmpiricalReviewResponsePackageRuntimePlan", segments: ["api-router", "pilot-empirical-review-response-package-runtime-plan.json"] },
      { key: "pilotEmpiricalReviewResponsePackageInputContract", segments: ["api-router", "pilot-empirical-review-response-package-input-contract.json"] },
      { key: "pilotEmpiricalReviewResponsePackageMatrixContract", segments: ["api-router", "pilot-empirical-review-response-package-matrix-contract.json"] },
      { key: "pilotEmpiricalReviewResponsePackageCameraReadyContract", segments: ["api-router", "pilot-empirical-review-response-package-camera-ready-contract.json"] },
      { key: "pilotEmpiricalReviewResponsePackagePrinciplesContract", segments: ["api-router", "pilot-empirical-review-response-package-principles-contract.json"] },
      { key: "pilotEmpiricalReviewResponsePackageRiskContract", segments: ["api-router", "pilot-empirical-review-response-package-risk-contract.json"] },
      { key: "pilotEmpiricalReviewResponsePackageExportContract", segments: ["api-router", "pilot-empirical-review-response-package-export-contract.json"] },
      { key: "pilotEmpiricalReviewResponsePackageDecisionPolicy", segments: ["api-router", "pilot-empirical-review-response-package-decision-policy.json"] },
      { key: "pilotEmpiricalReviewResponsePackageCiContract", segments: ["api-router", "pilot-empirical-review-response-package-ci-contract.json"] },
      { key: "pilotEmpiricalReviewResponsePackageReadinessGate", segments: ["api-router", "pilot-empirical-review-response-package-readiness-gate.json"] },
      { key: "pilotEmpiricalReviewResponsePackageApiContract", segments: ["api-router", "pilot-empirical-review-response-package-api-contract.json"] }
    ]
  },
  {
    route: "pilot-empirical-final-submission-archive-package",
    error: "Pilot empirical final submission archive package artifacts not found",
    artifacts: [
      { key: "pilotEmpiricalFinalSubmissionArchivePackageRuntimePlan", segments: ["api-router", "pilot-empirical-final-submission-archive-package-runtime-plan.json"] },
      { key: "pilotEmpiricalFinalSubmissionArchivePackageInputContract", segments: ["api-router", "pilot-empirical-final-submission-archive-package-input-contract.json"] },
      { key: "pilotEmpiricalFinalSubmissionArchivePackageInventoryContract", segments: ["api-router", "pilot-empirical-final-submission-archive-package-inventory-contract.json"] },
      { key: "pilotEmpiricalFinalSubmissionArchivePackagePortalMetadataContract", segments: ["api-router", "pilot-empirical-final-submission-archive-package-portal-metadata-contract.json"] },
      { key: "pilotEmpiricalFinalSubmissionArchivePackageUploadGateContract", segments: ["api-router", "pilot-empirical-final-submission-archive-package-upload-gate-contract.json"] },
      { key: "pilotEmpiricalFinalSubmissionArchivePackageChecksumContract", segments: ["api-router", "pilot-empirical-final-submission-archive-package-checksum-contract.json"] },
      { key: "pilotEmpiricalFinalSubmissionArchivePackageExportContract", segments: ["api-router", "pilot-empirical-final-submission-archive-package-export-contract.json"] },
      { key: "pilotEmpiricalFinalSubmissionArchivePackageDecisionPolicy", segments: ["api-router", "pilot-empirical-final-submission-archive-package-decision-policy.json"] },
      { key: "pilotEmpiricalFinalSubmissionArchivePackageCiContract", segments: ["api-router", "pilot-empirical-final-submission-archive-package-ci-contract.json"] },
      { key: "pilotEmpiricalFinalSubmissionArchivePackageReadinessGate", segments: ["api-router", "pilot-empirical-final-submission-archive-package-readiness-gate.json"] },
      { key: "pilotEmpiricalFinalSubmissionArchivePackageApiContract", segments: ["api-router", "pilot-empirical-final-submission-archive-package-api-contract.json"] }
    ]
  },
  {
    route: "pilot-empirical-submission-readiness-package",
    error: "Pilot empirical submission readiness package artifacts not found",
    artifacts: [
      { key: "pilotEmpiricalSubmissionReadinessPackageRuntimePlan", segments: ["api-router", "pilot-empirical-submission-readiness-package-runtime-plan.json"] },
      { key: "pilotEmpiricalSubmissionReadinessPackageInputContract", segments: ["api-router", "pilot-empirical-submission-readiness-package-input-contract.json"] },
      { key: "pilotEmpiricalSubmissionReadinessPackageMetadataContract", segments: ["api-router", "pilot-empirical-submission-readiness-package-metadata-contract.json"] },
      { key: "pilotEmpiricalSubmissionReadinessPackageArtifactManifestContract", segments: ["api-router", "pilot-empirical-submission-readiness-package-artifact-manifest-contract.json"] },
      { key: "pilotEmpiricalSubmissionReadinessPackageBlindingContract", segments: ["api-router", "pilot-empirical-submission-readiness-package-blinding-contract.json"] },
      { key: "pilotEmpiricalSubmissionReadinessPackageRiskContract", segments: ["api-router", "pilot-empirical-submission-readiness-package-risk-contract.json"] },
      { key: "pilotEmpiricalSubmissionReadinessPackageExportContract", segments: ["api-router", "pilot-empirical-submission-readiness-package-export-contract.json"] },
      { key: "pilotEmpiricalSubmissionReadinessPackageDecisionPolicy", segments: ["api-router", "pilot-empirical-submission-readiness-package-decision-policy.json"] },
      { key: "pilotEmpiricalSubmissionReadinessPackageCiContract", segments: ["api-router", "pilot-empirical-submission-readiness-package-ci-contract.json"] },
      { key: "pilotEmpiricalSubmissionReadinessPackageReadinessGate", segments: ["api-router", "pilot-empirical-submission-readiness-package-readiness-gate.json"] },
      { key: "pilotEmpiricalSubmissionReadinessPackageApiContract", segments: ["api-router", "pilot-empirical-submission-readiness-package-api-contract.json"] }
    ]
  },
  {
    route: "pilot-empirical-manuscript-integration-package",
    error: "Pilot empirical manuscript integration package artifacts not found",
    artifacts: [
      { key: "pilotEmpiricalManuscriptIntegrationPackageRuntimePlan", segments: ["api-router", "pilot-empirical-manuscript-integration-package-runtime-plan.json"] },
      { key: "pilotEmpiricalManuscriptIntegrationPackageInputContract", segments: ["api-router", "pilot-empirical-manuscript-integration-package-input-contract.json"] },
      { key: "pilotEmpiricalManuscriptIntegrationPackageSectionContract", segments: ["api-router", "pilot-empirical-manuscript-integration-package-section-contract.json"] },
      { key: "pilotEmpiricalManuscriptIntegrationPackageSupplementMapContract", segments: ["api-router", "pilot-empirical-manuscript-integration-package-supplement-map-contract.json"] },
      { key: "pilotEmpiricalManuscriptIntegrationPackageOverclaimContract", segments: ["api-router", "pilot-empirical-manuscript-integration-package-overclaim-contract.json"] },
      { key: "pilotEmpiricalManuscriptIntegrationPackageExportContract", segments: ["api-router", "pilot-empirical-manuscript-integration-package-export-contract.json"] },
      { key: "pilotEmpiricalManuscriptIntegrationPackageDecisionPolicy", segments: ["api-router", "pilot-empirical-manuscript-integration-package-decision-policy.json"] },
      { key: "pilotEmpiricalManuscriptIntegrationPackageCiContract", segments: ["api-router", "pilot-empirical-manuscript-integration-package-ci-contract.json"] },
      { key: "pilotEmpiricalManuscriptIntegrationPackageReadinessGate", segments: ["api-router", "pilot-empirical-manuscript-integration-package-readiness-gate.json"] },
      { key: "pilotEmpiricalManuscriptIntegrationPackageApiContract", segments: ["api-router", "pilot-empirical-manuscript-integration-package-api-contract.json"] }
    ]
  },
  {
    route: "pilot-empirical-data-availability-package",
    error: "Pilot empirical data availability package artifacts not found",
    artifacts: [
      { key: "pilotEmpiricalDataAvailabilityPackageRuntimePlan", segments: ["api-router", "pilot-empirical-data-availability-package-runtime-plan.json"] },
      { key: "pilotEmpiricalDataAvailabilityPackageInputContract", segments: ["api-router", "pilot-empirical-data-availability-package-input-contract.json"] },
      { key: "pilotEmpiricalDataAvailabilityPackageStatementContract", segments: ["api-router", "pilot-empirical-data-availability-package-statement-contract.json"] },
      { key: "pilotEmpiricalDataAvailabilityPackageSupplementContract", segments: ["api-router", "pilot-empirical-data-availability-package-supplement-contract.json"] },
      { key: "pilotEmpiricalDataAvailabilityPackageReviewerAccessContract", segments: ["api-router", "pilot-empirical-data-availability-package-reviewer-access-contract.json"] },
      { key: "pilotEmpiricalDataAvailabilityPackageCitationContract", segments: ["api-router", "pilot-empirical-data-availability-package-citation-contract.json"] },
      { key: "pilotEmpiricalDataAvailabilityPackageExportContract", segments: ["api-router", "pilot-empirical-data-availability-package-export-contract.json"] },
      { key: "pilotEmpiricalDataAvailabilityPackageDecisionPolicy", segments: ["api-router", "pilot-empirical-data-availability-package-decision-policy.json"] },
      { key: "pilotEmpiricalDataAvailabilityPackageCiContract", segments: ["api-router", "pilot-empirical-data-availability-package-ci-contract.json"] },
      { key: "pilotEmpiricalDataAvailabilityPackageReadinessGate", segments: ["api-router", "pilot-empirical-data-availability-package-readiness-gate.json"] },
      { key: "pilotEmpiricalDataAvailabilityPackageApiContract", segments: ["api-router", "pilot-empirical-data-availability-package-api-contract.json"] }
    ]
  },
  {
    route: "pilot-empirical-repository-deposit-package",
    error: "Pilot empirical repository deposit package artifacts not found",
    artifacts: [
      { key: "pilotEmpiricalRepositoryDepositPackageRuntimePlan", segments: ["api-router", "pilot-empirical-repository-deposit-package-runtime-plan.json"] },
      { key: "pilotEmpiricalRepositoryDepositPackageInputContract", segments: ["api-router", "pilot-empirical-repository-deposit-package-input-contract.json"] },
      { key: "pilotEmpiricalRepositoryDepositPackageMetadataContract", segments: ["api-router", "pilot-empirical-repository-deposit-package-metadata-contract.json"] },
      { key: "pilotEmpiricalRepositoryDepositPackageAccessContract", segments: ["api-router", "pilot-empirical-repository-deposit-package-access-contract.json"] },
      { key: "pilotEmpiricalRepositoryDepositPackageFileInventoryContract", segments: ["api-router", "pilot-empirical-repository-deposit-package-file-inventory-contract.json"] },
      { key: "pilotEmpiricalRepositoryDepositPackageCitationContract", segments: ["api-router", "pilot-empirical-repository-deposit-package-citation-contract.json"] },
      { key: "pilotEmpiricalRepositoryDepositPackageExportContract", segments: ["api-router", "pilot-empirical-repository-deposit-package-export-contract.json"] },
      { key: "pilotEmpiricalRepositoryDepositPackageDecisionPolicy", segments: ["api-router", "pilot-empirical-repository-deposit-package-decision-policy.json"] },
      { key: "pilotEmpiricalRepositoryDepositPackageCiContract", segments: ["api-router", "pilot-empirical-repository-deposit-package-ci-contract.json"] },
      { key: "pilotEmpiricalRepositoryDepositPackageReadinessGate", segments: ["api-router", "pilot-empirical-repository-deposit-package-readiness-gate.json"] },
      { key: "pilotEmpiricalRepositoryDepositPackageApiContract", segments: ["api-router", "pilot-empirical-repository-deposit-package-api-contract.json"] }
    ]
  },
  {
    route: "pilot-empirical-data-publication-package",
    error: "Pilot empirical data publication package artifacts not found",
    artifacts: [
      { key: "pilotEmpiricalDataPublicationPackageRuntimePlan", segments: ["api-router", "pilot-empirical-data-publication-package-runtime-plan.json"] },
      { key: "pilotEmpiricalDataPublicationPackageInputContract", segments: ["api-router", "pilot-empirical-data-publication-package-input-contract.json"] },
      { key: "pilotEmpiricalDataPublicationPackageCodebookContract", segments: ["api-router", "pilot-empirical-data-publication-package-codebook-contract.json"] },
      { key: "pilotEmpiricalDataPublicationPackageAnonymizationContract", segments: ["api-router", "pilot-empirical-data-publication-package-anonymization-contract.json"] },
      { key: "pilotEmpiricalDataPublicationPackageManifestContract", segments: ["api-router", "pilot-empirical-data-publication-package-manifest-contract.json"] },
      { key: "pilotEmpiricalDataPublicationPackageReplicationContract", segments: ["api-router", "pilot-empirical-data-publication-package-replication-contract.json"] },
      { key: "pilotEmpiricalDataPublicationPackageLicenseContract", segments: ["api-router", "pilot-empirical-data-publication-package-license-contract.json"] },
      { key: "pilotEmpiricalDataPublicationPackageExportContract", segments: ["api-router", "pilot-empirical-data-publication-package-export-contract.json"] },
      { key: "pilotEmpiricalDataPublicationPackageDecisionPolicy", segments: ["api-router", "pilot-empirical-data-publication-package-decision-policy.json"] },
      { key: "pilotEmpiricalDataPublicationPackageCiContract", segments: ["api-router", "pilot-empirical-data-publication-package-ci-contract.json"] },
      { key: "pilotEmpiricalDataPublicationPackageReadinessGate", segments: ["api-router", "pilot-empirical-data-publication-package-readiness-gate.json"] },
      { key: "pilotEmpiricalDataPublicationPackageApiContract", segments: ["api-router", "pilot-empirical-data-publication-package-api-contract.json"] }
    ]
  },
  {
    route: "pilot-empirical-results-reporting-package",
    error: "Pilot empirical results reporting package artifacts not found",
    artifacts: [
      { key: "pilotEmpiricalResultsReportingPackageRuntimePlan", segments: ["api-router", "pilot-empirical-results-reporting-package-runtime-plan.json"] },
      { key: "pilotEmpiricalResultsReportingPackageInputContract", segments: ["api-router", "pilot-empirical-results-reporting-package-input-contract.json"] },
      { key: "pilotEmpiricalResultsReportingPackageNarrativeContract", segments: ["api-router", "pilot-empirical-results-reporting-package-narrative-contract.json"] },
      { key: "pilotEmpiricalResultsReportingPackageClaimGuardContract", segments: ["api-router", "pilot-empirical-results-reporting-package-claim-guard-contract.json"] },
      { key: "pilotEmpiricalResultsReportingPackageTableContract", segments: ["api-router", "pilot-empirical-results-reporting-package-table-contract.json"] },
      { key: "pilotEmpiricalResultsReportingPackageDiscussionContract", segments: ["api-router", "pilot-empirical-results-reporting-package-discussion-contract.json"] },
      { key: "pilotEmpiricalResultsReportingPackageExportContract", segments: ["api-router", "pilot-empirical-results-reporting-package-export-contract.json"] },
      { key: "pilotEmpiricalResultsReportingPackageDecisionPolicy", segments: ["api-router", "pilot-empirical-results-reporting-package-decision-policy.json"] },
      { key: "pilotEmpiricalResultsReportingPackageCiContract", segments: ["api-router", "pilot-empirical-results-reporting-package-ci-contract.json"] },
      { key: "pilotEmpiricalResultsReportingPackageReadinessGate", segments: ["api-router", "pilot-empirical-results-reporting-package-readiness-gate.json"] },
      { key: "pilotEmpiricalResultsReportingPackageApiContract", segments: ["api-router", "pilot-empirical-results-reporting-package-api-contract.json"] }
    ]
  },
  {
    route: "pilot-empirical-results-computation-package",
    error: "Pilot empirical results computation package artifacts not found",
    artifacts: [
      { key: "pilotEmpiricalResultsComputationPackageRuntimePlan", segments: ["api-router", "pilot-empirical-results-computation-package-runtime-plan.json"] },
      { key: "pilotEmpiricalResultsComputationPackageInputContract", segments: ["api-router", "pilot-empirical-results-computation-package-input-contract.json"] },
      { key: "pilotEmpiricalResultsComputationPackageDataQualityContract", segments: ["api-router", "pilot-empirical-results-computation-package-data-quality-contract.json"] },
      { key: "pilotEmpiricalResultsComputationPackageKpiComputationContract", segments: ["api-router", "pilot-empirical-results-computation-package-kpi-computation-contract.json"] },
      { key: "pilotEmpiricalResultsComputationPackageInterpretationContract", segments: ["api-router", "pilot-empirical-results-computation-package-interpretation-contract.json"] },
      { key: "pilotEmpiricalResultsComputationPackageExportContract", segments: ["api-router", "pilot-empirical-results-computation-package-export-contract.json"] },
      { key: "pilotEmpiricalResultsComputationPackageDecisionPolicy", segments: ["api-router", "pilot-empirical-results-computation-package-decision-policy.json"] },
      { key: "pilotEmpiricalResultsComputationPackageCiContract", segments: ["api-router", "pilot-empirical-results-computation-package-ci-contract.json"] },
      { key: "pilotEmpiricalResultsComputationPackageReadinessGate", segments: ["api-router", "pilot-empirical-results-computation-package-readiness-gate.json"] },
      { key: "pilotEmpiricalResultsComputationPackageApiContract", segments: ["api-router", "pilot-empirical-results-computation-package-api-contract.json"] }
    ]
  },
  {
    route: "pilot-empirical-analysis-package",
    error: "Pilot empirical analysis package artifacts not found",
    artifacts: [
      { key: "pilotEmpiricalAnalysisPackageRuntimePlan", segments: ["api-router", "pilot-empirical-analysis-package-runtime-plan.json"] },
      { key: "pilotEmpiricalAnalysisPackageInputContract", segments: ["api-router", "pilot-empirical-analysis-package-input-contract.json"] },
      { key: "pilotEmpiricalAnalysisPackageKpiContract", segments: ["api-router", "pilot-empirical-analysis-package-kpi-contract.json"] },
      { key: "pilotEmpiricalAnalysisPackageComparisonContract", segments: ["api-router", "pilot-empirical-analysis-package-comparison-contract.json"] },
      { key: "pilotEmpiricalAnalysisPackageMissingDataContract", segments: ["api-router", "pilot-empirical-analysis-package-missing-data-contract.json"] },
      { key: "pilotEmpiricalAnalysisPackageValidityContract", segments: ["api-router", "pilot-empirical-analysis-package-validity-contract.json"] },
      { key: "pilotEmpiricalAnalysisPackageExportContract", segments: ["api-router", "pilot-empirical-analysis-package-export-contract.json"] },
      { key: "pilotEmpiricalAnalysisPackageDecisionPolicy", segments: ["api-router", "pilot-empirical-analysis-package-decision-policy.json"] },
      { key: "pilotEmpiricalAnalysisPackageCiContract", segments: ["api-router", "pilot-empirical-analysis-package-ci-contract.json"] },
      { key: "pilotEmpiricalAnalysisPackageReadinessGate", segments: ["api-router", "pilot-empirical-analysis-package-readiness-gate.json"] },
      { key: "pilotEmpiricalAnalysisPackageApiContract", segments: ["api-router", "pilot-empirical-analysis-package-api-contract.json"] }
    ]
  },
  {
    route: "pilot-empirical-study-execution-package",
    error: "Pilot empirical study execution package artifacts not found",
    artifacts: [
      { key: "pilotEmpiricalStudyExecutionPackageRuntimePlan", segments: ["api-router", "pilot-empirical-study-execution-package-runtime-plan.json"] },
      { key: "pilotEmpiricalStudyExecutionPackageInputContract", segments: ["api-router", "pilot-empirical-study-execution-package-input-contract.json"] },
      { key: "pilotEmpiricalStudyExecutionPackageStudyDesignContract", segments: ["api-router", "pilot-empirical-study-execution-package-study-design-contract.json"] },
      { key: "pilotEmpiricalStudyExecutionPackageMetricContract", segments: ["api-router", "pilot-empirical-study-execution-package-metric-contract.json"] },
      { key: "pilotEmpiricalStudyExecutionPackageTaskProtocolContract", segments: ["api-router", "pilot-empirical-study-execution-package-task-protocol-contract.json"] },
      { key: "pilotEmpiricalStudyExecutionPackageAnalysisPlanContract", segments: ["api-router", "pilot-empirical-study-execution-package-analysis-plan-contract.json"] },
      { key: "pilotEmpiricalStudyExecutionPackageExportContract", segments: ["api-router", "pilot-empirical-study-execution-package-export-contract.json"] },
      { key: "pilotEmpiricalStudyExecutionPackageDecisionPolicy", segments: ["api-router", "pilot-empirical-study-execution-package-decision-policy.json"] },
      { key: "pilotEmpiricalStudyExecutionPackageCiContract", segments: ["api-router", "pilot-empirical-study-execution-package-ci-contract.json"] },
      { key: "pilotEmpiricalStudyExecutionPackageReadinessGate", segments: ["api-router", "pilot-empirical-study-execution-package-readiness-gate.json"] },
      { key: "pilotEmpiricalStudyExecutionPackageApiContract", segments: ["api-router", "pilot-empirical-study-execution-package-api-contract.json"] }
    ]
  },
  {
    route: "pilot-research-writing-package",
    error: "Pilot research writing package artifacts not found",
    artifacts: [
      { key: "pilotResearchWritingPackageRuntimePlan", segments: ["api-router", "pilot-research-writing-package-runtime-plan.json"] },
      { key: "pilotResearchWritingPackageInputContract", segments: ["api-router", "pilot-research-writing-package-input-contract.json"] },
      { key: "pilotResearchWritingPackageNarrativeContract", segments: ["api-router", "pilot-research-writing-package-narrative-contract.json"] },
      { key: "pilotResearchWritingPackageSectionContract", segments: ["api-router", "pilot-research-writing-package-section-contract.json"] },
      { key: "pilotResearchWritingPackageBoundaryContract", segments: ["api-router", "pilot-research-writing-package-boundary-contract.json"] },
      { key: "pilotResearchWritingPackageSupportLayerContract", segments: ["api-router", "pilot-research-writing-package-support-layer-contract.json"] },
      { key: "pilotResearchWritingPackageExportContract", segments: ["api-router", "pilot-research-writing-package-export-contract.json"] },
      { key: "pilotResearchWritingPackageDecisionPolicy", segments: ["api-router", "pilot-research-writing-package-decision-policy.json"] },
      { key: "pilotResearchWritingPackageCiContract", segments: ["api-router", "pilot-research-writing-package-ci-contract.json"] },
      { key: "pilotResearchWritingPackageReadinessGate", segments: ["api-router", "pilot-research-writing-package-readiness-gate.json"] },
      { key: "pilotResearchWritingPackageApiContract", segments: ["api-router", "pilot-research-writing-package-api-contract.json"] }
    ]
  },
  {
    route: "pilot-system-consolidation-package",
    error: "Pilot system consolidation package artifacts not found",
    artifacts: [
      { key: "pilotSystemConsolidationPackageRuntimePlan", segments: ["api-router", "pilot-system-consolidation-package-runtime-plan.json"] },
      { key: "pilotSystemConsolidationPackageInputContract", segments: ["api-router", "pilot-system-consolidation-package-input-contract.json"] },
      { key: "pilotSystemConsolidationPackageArchitectureContract", segments: ["api-router", "pilot-system-consolidation-package-architecture-contract.json"] },
      { key: "pilotSystemConsolidationPackageScriptGroupingContract", segments: ["api-router", "pilot-system-consolidation-package-script-grouping-contract.json"] },
      { key: "pilotSystemConsolidationPackageCoreBoundaryContract", segments: ["api-router", "pilot-system-consolidation-package-core-boundary-contract.json"] },
      { key: "pilotSystemConsolidationPackageReadinessContract", segments: ["api-router", "pilot-system-consolidation-package-readiness-contract.json"] },
      { key: "pilotSystemConsolidationPackageArtifactAuditContract", segments: ["api-router", "pilot-system-consolidation-package-artifact-audit-contract.json"] },
      { key: "pilotSystemConsolidationPackageExportContract", segments: ["api-router", "pilot-system-consolidation-package-export-contract.json"] },
      { key: "pilotSystemConsolidationPackageDecisionPolicy", segments: ["api-router", "pilot-system-consolidation-package-decision-policy.json"] },
      { key: "pilotSystemConsolidationPackageCiContract", segments: ["api-router", "pilot-system-consolidation-package-ci-contract.json"] },
      { key: "pilotSystemConsolidationPackageReadinessGate", segments: ["api-router", "pilot-system-consolidation-package-readiness-gate.json"] },
      { key: "pilotSystemConsolidationPackageApiContract", segments: ["api-router", "pilot-system-consolidation-package-api-contract.json"] }
    ]
  },
  {
    route: "pilot-operational-launch-package",
    error: "Pilot operational launch package artifacts not found",
    artifacts: [
      { key: "pilotOperationalLaunchPackageRuntimePlan", segments: ["api-router", "pilot-operational-launch-package-runtime-plan.json"] },
      { key: "pilotOperationalLaunchPackageInputContract", segments: ["api-router", "pilot-operational-launch-package-input-contract.json"] },
      { key: "pilotOperationalLaunchPackageOwnerContract", segments: ["api-router", "pilot-operational-launch-package-owner-contract.json"] },
      { key: "pilotOperationalLaunchPackageAgendaContract", segments: ["api-router", "pilot-operational-launch-package-agenda-contract.json"] },
      { key: "pilotOperationalLaunchPackageNinetyDayPlanContract", segments: ["api-router", "pilot-operational-launch-package-ninety-day-plan-contract.json"] },
      { key: "pilotOperationalLaunchPackageExportContract", segments: ["api-router", "pilot-operational-launch-package-export-contract.json"] },
      { key: "pilotOperationalLaunchPackageDecisionPolicy", segments: ["api-router", "pilot-operational-launch-package-decision-policy.json"] },
      { key: "pilotOperationalLaunchPackageCiContract", segments: ["api-router", "pilot-operational-launch-package-ci-contract.json"] },
      { key: "pilotOperationalLaunchPackageReadinessGate", segments: ["api-router", "pilot-operational-launch-package-readiness-gate.json"] },
      { key: "pilotOperationalLaunchPackageApiContract", segments: ["api-router", "pilot-operational-launch-package-api-contract.json"] }
    ]
  },
  {
    route: "pilot-governance-handover-package",
    error: "Pilot governance handover package artifacts not found",
    artifacts: [
      { key: "pilotGovernanceHandoverPackageRuntimePlan", segments: ["api-router", "pilot-governance-handover-package-runtime-plan.json"] },
      { key: "pilotGovernanceHandoverPackageInputContract", segments: ["api-router", "pilot-governance-handover-package-input-contract.json"] },
      { key: "pilotGovernanceHandoverPackageDashboardContract", segments: ["api-router", "pilot-governance-handover-package-dashboard-contract.json"] },
      { key: "pilotGovernanceHandoverPackageRoleContract", segments: ["api-router", "pilot-governance-handover-package-role-contract.json"] },
      { key: "pilotGovernanceHandoverPackageCalendarContract", segments: ["api-router", "pilot-governance-handover-package-calendar-contract.json"] },
      { key: "pilotGovernanceHandoverPackageRunbookContract", segments: ["api-router", "pilot-governance-handover-package-runbook-contract.json"] },
      { key: "pilotGovernanceHandoverPackageExportContract", segments: ["api-router", "pilot-governance-handover-package-export-contract.json"] },
      { key: "pilotGovernanceHandoverPackageDecisionPolicy", segments: ["api-router", "pilot-governance-handover-package-decision-policy.json"] },
      { key: "pilotGovernanceHandoverPackageCiContract", segments: ["api-router", "pilot-governance-handover-package-ci-contract.json"] },
      { key: "pilotGovernanceHandoverPackageReadinessGate", segments: ["api-router", "pilot-governance-handover-package-readiness-gate.json"] },
      { key: "pilotGovernanceHandoverPackageApiContract", segments: ["api-router", "pilot-governance-handover-package-api-contract.json"] }
    ]
  },
  {
    route: "pilot-stewardship-review-package",
    error: "Pilot stewardship review package artifacts not found",
    artifacts: [
      { key: "pilotStewardshipReviewPackageRuntimePlan", segments: ["api-router", "pilot-stewardship-review-package-runtime-plan.json"] },
      { key: "pilotStewardshipReviewPackageInputContract", segments: ["api-router", "pilot-stewardship-review-package-input-contract.json"] },
      { key: "pilotStewardshipReviewPackageIssueRegisterContract", segments: ["api-router", "pilot-stewardship-review-package-issue-register-contract.json"] },
      { key: "pilotStewardshipReviewPackageRoleContract", segments: ["api-router", "pilot-stewardship-review-package-role-contract.json"] },
      { key: "pilotStewardshipReviewPackageMetricContract", segments: ["api-router", "pilot-stewardship-review-package-metric-contract.json"] },
      { key: "pilotStewardshipReviewPackageExportContract", segments: ["api-router", "pilot-stewardship-review-package-export-contract.json"] },
      { key: "pilotStewardshipReviewPackageDecisionPolicy", segments: ["api-router", "pilot-stewardship-review-package-decision-policy.json"] },
      { key: "pilotStewardshipReviewPackageCiContract", segments: ["api-router", "pilot-stewardship-review-package-ci-contract.json"] },
      { key: "pilotStewardshipReviewPackageReadinessGate", segments: ["api-router", "pilot-stewardship-review-package-readiness-gate.json"] },
      { key: "pilotStewardshipReviewPackageApiContract", segments: ["api-router", "pilot-stewardship-review-package-api-contract.json"] }
    ]
  },
  {
    route: "pilot-maintenance-package",
    error: "Pilot maintenance package artifacts not found",
    artifacts: [
      { key: "pilotMaintenancePackageRuntimePlan", segments: ["api-router", "pilot-maintenance-package-runtime-plan.json"] },
      { key: "pilotMaintenancePackageInputContract", segments: ["api-router", "pilot-maintenance-package-input-contract.json"] },
      { key: "pilotMaintenancePackageScheduleContract", segments: ["api-router", "pilot-maintenance-package-schedule-contract.json"] },
      { key: "pilotMaintenancePackageEscalationContract", segments: ["api-router", "pilot-maintenance-package-escalation-contract.json"] },
      { key: "pilotMaintenancePackageChecklistContract", segments: ["api-router", "pilot-maintenance-package-checklist-contract.json"] },
      { key: "pilotMaintenancePackageExportContract", segments: ["api-router", "pilot-maintenance-package-export-contract.json"] },
      { key: "pilotMaintenancePackageDecisionPolicy", segments: ["api-router", "pilot-maintenance-package-decision-policy.json"] },
      { key: "pilotMaintenancePackageCiContract", segments: ["api-router", "pilot-maintenance-package-ci-contract.json"] },
      { key: "pilotMaintenancePackageReadinessGate", segments: ["api-router", "pilot-maintenance-package-readiness-gate.json"] },
      { key: "pilotMaintenancePackageApiContract", segments: ["api-router", "pilot-maintenance-package-api-contract.json"] }
    ]
  },
  {
    route: "pilot-preservation-package",
    error: "Pilot preservation package artifacts not found",
    artifacts: [
      { key: "pilotPreservationPackageRuntimePlan", segments: ["api-router", "pilot-preservation-package-runtime-plan.json"] },
      { key: "pilotPreservationPackageInputContract", segments: ["api-router", "pilot-preservation-package-input-contract.json"] },
      { key: "pilotPreservationPackageFairContract", segments: ["api-router", "pilot-preservation-package-fair-contract.json"] },
      { key: "pilotPreservationPackagePolicyContract", segments: ["api-router", "pilot-preservation-package-policy-contract.json"] },
      { key: "pilotPreservationPackageChecklistContract", segments: ["api-router", "pilot-preservation-package-checklist-contract.json"] },
      { key: "pilotPreservationPackageExportContract", segments: ["api-router", "pilot-preservation-package-export-contract.json"] },
      { key: "pilotPreservationPackageDecisionPolicy", segments: ["api-router", "pilot-preservation-package-decision-policy.json"] },
      { key: "pilotPreservationPackageCiContract", segments: ["api-router", "pilot-preservation-package-ci-contract.json"] },
      { key: "pilotPreservationPackageReadinessGate", segments: ["api-router", "pilot-preservation-package-readiness-gate.json"] },
      { key: "pilotPreservationPackageApiContract", segments: ["api-router", "pilot-preservation-package-api-contract.json"] }
    ]
  },
  {
    route: "pilot-doi-deposit-package",
    error: "Pilot DOI deposit package artifacts not found",
    artifacts: [
      { key: "pilotDoiDepositPackageRuntimePlan", segments: ["api-router", "pilot-doi-deposit-package-runtime-plan.json"] },
      { key: "pilotDoiDepositPackageInputContract", segments: ["api-router", "pilot-doi-deposit-package-input-contract.json"] },
      { key: "pilotDoiDepositPackageMetadataContract", segments: ["api-router", "pilot-doi-deposit-package-metadata-contract.json"] },
      { key: "pilotDoiDepositPackageCitationContract", segments: ["api-router", "pilot-doi-deposit-package-citation-contract.json"] },
      { key: "pilotDoiDepositPackageChecklistContract", segments: ["api-router", "pilot-doi-deposit-package-checklist-contract.json"] },
      { key: "pilotDoiDepositPackageExportContract", segments: ["api-router", "pilot-doi-deposit-package-export-contract.json"] },
      { key: "pilotDoiDepositPackageDecisionPolicy", segments: ["api-router", "pilot-doi-deposit-package-decision-policy.json"] },
      { key: "pilotDoiDepositPackageCiContract", segments: ["api-router", "pilot-doi-deposit-package-ci-contract.json"] },
      { key: "pilotDoiDepositPackageReadinessGate", segments: ["api-router", "pilot-doi-deposit-package-readiness-gate.json"] },
      { key: "pilotDoiDepositPackageApiContract", segments: ["api-router", "pilot-doi-deposit-package-api-contract.json"] }
    ]
  },
  {
    route: "pilot-repository-release-package",
    error: "Pilot repository release package artifacts not found",
    artifacts: [
      { key: "pilotRepositoryReleasePackageRuntimePlan", segments: ["api-router", "pilot-repository-release-package-runtime-plan.json"] },
      { key: "pilotRepositoryReleasePackageInputContract", segments: ["api-router", "pilot-repository-release-package-input-contract.json"] },
      { key: "pilotRepositoryReleasePackageReleaseNotesContract", segments: ["api-router", "pilot-repository-release-package-release-notes-contract.json"] },
      { key: "pilotRepositoryReleasePackageCitationMetadataContract", segments: ["api-router", "pilot-repository-release-package-citation-metadata-contract.json"] },
      { key: "pilotRepositoryReleasePackageZenodoMetadataContract", segments: ["api-router", "pilot-repository-release-package-zenodo-metadata-contract.json"] },
      { key: "pilotRepositoryReleasePackageChecklistContract", segments: ["api-router", "pilot-repository-release-package-checklist-contract.json"] },
      { key: "pilotRepositoryReleasePackageExportContract", segments: ["api-router", "pilot-repository-release-package-export-contract.json"] },
      { key: "pilotRepositoryReleasePackageDecisionPolicy", segments: ["api-router", "pilot-repository-release-package-decision-policy.json"] },
      { key: "pilotRepositoryReleasePackageCiContract", segments: ["api-router", "pilot-repository-release-package-ci-contract.json"] },
      { key: "pilotRepositoryReleasePackageReadinessGate", segments: ["api-router", "pilot-repository-release-package-readiness-gate.json"] },
      { key: "pilotRepositoryReleasePackageApiContract", segments: ["api-router", "pilot-repository-release-package-api-contract.json"] }
    ]
  },
  {
    route: "pilot-release-archive-package",
    error: "Pilot release archive package artifacts not found",
    artifacts: [
      { key: "pilotReleaseArchivePackageRuntimePlan", segments: ["api-router", "pilot-release-archive-package-runtime-plan.json"] },
      { key: "pilotReleaseArchivePackageInputContract", segments: ["api-router", "pilot-release-archive-package-input-contract.json"] },
      { key: "pilotReleaseArchivePackageManifestContract", segments: ["api-router", "pilot-release-archive-package-manifest-contract.json"] },
      { key: "pilotReleaseArchivePackageChecklistContract", segments: ["api-router", "pilot-release-archive-package-checklist-contract.json"] },
      { key: "pilotReleaseArchivePackageExportContract", segments: ["api-router", "pilot-release-archive-package-export-contract.json"] },
      { key: "pilotReleaseArchivePackageDecisionPolicy", segments: ["api-router", "pilot-release-archive-package-decision-policy.json"] },
      { key: "pilotReleaseArchivePackageCiContract", segments: ["api-router", "pilot-release-archive-package-ci-contract.json"] },
      { key: "pilotReleaseArchivePackageReadinessGate", segments: ["api-router", "pilot-release-archive-package-readiness-gate.json"] },
      { key: "pilotReleaseArchivePackageApiContract", segments: ["api-router", "pilot-release-archive-package-api-contract.json"] }
    ]
  },
  {
    route: "pilot-camera-ready-package",
    error: "Pilot camera-ready package artifacts not found",
    artifacts: [
      { key: "pilotCameraReadyPackageRuntimePlan", segments: ["api-router", "pilot-camera-ready-package-runtime-plan.json"] },
      { key: "pilotCameraReadyPackageInputContract", segments: ["api-router", "pilot-camera-ready-package-input-contract.json"] },
      { key: "pilotCameraReadyPackageChecklistContract", segments: ["api-router", "pilot-camera-ready-package-checklist-contract.json"] },
      { key: "pilotCameraReadyPackageAccessStatementContract", segments: ["api-router", "pilot-camera-ready-package-access-statement-contract.json"] },
      { key: "pilotCameraReadyPackageReproducibilityContract", segments: ["api-router", "pilot-camera-ready-package-reproducibility-contract.json"] },
      { key: "pilotCameraReadyPackageExportContract", segments: ["api-router", "pilot-camera-ready-package-export-contract.json"] },
      { key: "pilotCameraReadyPackageDecisionPolicy", segments: ["api-router", "pilot-camera-ready-package-decision-policy.json"] },
      { key: "pilotCameraReadyPackageCiContract", segments: ["api-router", "pilot-camera-ready-package-ci-contract.json"] },
      { key: "pilotCameraReadyPackageReadinessGate", segments: ["api-router", "pilot-camera-ready-package-readiness-gate.json"] },
      { key: "pilotCameraReadyPackageApiContract", segments: ["api-router", "pilot-camera-ready-package-api-contract.json"] }
    ]
  },
  {
    route: "pilot-conference-submission-package",
    error: "Pilot conference submission package artifacts not found",
    artifacts: [
      { key: "pilotConferenceSubmissionPackageRuntimePlan", segments: ["api-router", "pilot-conference-submission-package-runtime-plan.json"] },
      { key: "pilotConferenceSubmissionPackageInputContract", segments: ["api-router", "pilot-conference-submission-package-input-contract.json"] },
      { key: "pilotConferenceSubmissionPackageTitleContract", segments: ["api-router", "pilot-conference-submission-package-title-contract.json"] },
      { key: "pilotConferenceSubmissionPackageContributionCatalog", segments: ["api-router", "pilot-conference-submission-package-contribution-catalog.json"] },
      { key: "pilotConferenceSubmissionPackageReviewerChecklistContract", segments: ["api-router", "pilot-conference-submission-package-reviewer-checklist-contract.json"] },
      { key: "pilotConferenceSubmissionPackageExportContract", segments: ["api-router", "pilot-conference-submission-package-export-contract.json"] },
      { key: "pilotConferenceSubmissionPackageDecisionPolicy", segments: ["api-router", "pilot-conference-submission-package-decision-policy.json"] },
      { key: "pilotConferenceSubmissionPackageCiContract", segments: ["api-router", "pilot-conference-submission-package-ci-contract.json"] },
      { key: "pilotConferenceSubmissionPackageReadinessGate", segments: ["api-router", "pilot-conference-submission-package-readiness-gate.json"] },
      { key: "pilotConferenceSubmissionPackageApiContract", segments: ["api-router", "pilot-conference-submission-package-api-contract.json"] }
    ]
  },
  {
    route: "pilot-manuscript-package",
    error: "Pilot manuscript package artifacts not found",
    artifacts: [
      { key: "pilotManuscriptPackageRuntimePlan", segments: ["api-router", "pilot-manuscript-package-runtime-plan.json"] },
      { key: "pilotManuscriptPackageInputContract", segments: ["api-router", "pilot-manuscript-package-input-contract.json"] },
      { key: "pilotManuscriptPackageSectionCatalog", segments: ["api-router", "pilot-manuscript-package-section-catalog.json"] },
      { key: "pilotManuscriptPackageClaimCatalog", segments: ["api-router", "pilot-manuscript-package-claim-catalog.json"] },
      { key: "pilotManuscriptPackageAppendixContract", segments: ["api-router", "pilot-manuscript-package-appendix-contract.json"] },
      { key: "pilotManuscriptPackageExportContract", segments: ["api-router", "pilot-manuscript-package-export-contract.json"] },
      { key: "pilotManuscriptPackageDecisionPolicy", segments: ["api-router", "pilot-manuscript-package-decision-policy.json"] },
      { key: "pilotManuscriptPackageCiContract", segments: ["api-router", "pilot-manuscript-package-ci-contract.json"] },
      { key: "pilotManuscriptPackageReadinessGate", segments: ["api-router", "pilot-manuscript-package-readiness-gate.json"] },
      { key: "pilotManuscriptPackageApiContract", segments: ["api-router", "pilot-manuscript-package-api-contract.json"] }
    ]
  },
  {
    route: "pilot-study-dossier",
    error: "Pilot study dossier artifacts not found",
    artifacts: [
      { key: "pilotStudyDossierRuntimePlan", segments: ["api-router", "pilot-study-dossier-runtime-plan.json"] },
      { key: "pilotStudyDossierInputContract", segments: ["api-router", "pilot-study-dossier-input-contract.json"] },
      { key: "pilotStudyDossierSectionCatalog", segments: ["api-router", "pilot-study-dossier-section-catalog.json"] },
      { key: "pilotStudyDossierMetricCatalog", segments: ["api-router", "pilot-study-dossier-metric-catalog.json"] },
      { key: "pilotStudyDossierLimitationPolicy", segments: ["api-router", "pilot-study-dossier-limitation-policy.json"] },
      { key: "pilotStudyDossierExportContract", segments: ["api-router", "pilot-study-dossier-export-contract.json"] },
      { key: "pilotStudyDossierDecisionPolicy", segments: ["api-router", "pilot-study-dossier-decision-policy.json"] },
      { key: "pilotStudyDossierCiContract", segments: ["api-router", "pilot-study-dossier-ci-contract.json"] },
      { key: "pilotStudyDossierReadinessGate", segments: ["api-router", "pilot-study-dossier-readiness-gate.json"] },
      { key: "pilotStudyDossierApiContract", segments: ["api-router", "pilot-study-dossier-api-contract.json"] }
    ]
  },
  {
    route: "pilot-baseline-comparison",
    error: "Pilot baseline comparison artifacts not found",
    artifacts: [
      { key: "pilotBaselineComparisonRuntimePlan", segments: ["api-router", "pilot-baseline-comparison-runtime-plan.json"] },
      { key: "pilotBaselineComparisonInputContract", segments: ["api-router", "pilot-baseline-comparison-input-contract.json"] },
      { key: "pilotBaselineComparisonMetricCatalog", segments: ["api-router", "pilot-baseline-comparison-metric-catalog.json"] },
      { key: "pilotBaselineComparisonTemplateContract", segments: ["api-router", "pilot-baseline-comparison-template-contract.json"] },
      { key: "pilotBaselineComparisonExportContract", segments: ["api-router", "pilot-baseline-comparison-export-contract.json"] },
      { key: "pilotBaselineComparisonDecisionPolicy", segments: ["api-router", "pilot-baseline-comparison-decision-policy.json"] },
      { key: "pilotBaselineComparisonCiContract", segments: ["api-router", "pilot-baseline-comparison-ci-contract.json"] },
      { key: "pilotBaselineComparisonReadinessGate", segments: ["api-router", "pilot-baseline-comparison-readiness-gate.json"] },
      { key: "pilotBaselineComparisonApiContract", segments: ["api-router", "pilot-baseline-comparison-api-contract.json"] }
    ]
  },
  {
    route: "pilot-findings-report",
    error: "Pilot findings report artifacts not found",
    artifacts: [
      { key: "pilotFindingsReportRuntimePlan", segments: ["api-router", "pilot-findings-report-runtime-plan.json"] },
      { key: "pilotFindingsReportInputContract", segments: ["api-router", "pilot-findings-report-input-contract.json"] },
      { key: "pilotFindingsReportClaimCatalog", segments: ["api-router", "pilot-findings-report-claim-catalog.json"] },
      { key: "pilotFindingsReportLimitationContract", segments: ["api-router", "pilot-findings-report-limitation-contract.json"] },
      { key: "pilotFindingsReportExportContract", segments: ["api-router", "pilot-findings-report-export-contract.json"] },
      { key: "pilotFindingsReportDecisionPolicy", segments: ["api-router", "pilot-findings-report-decision-policy.json"] },
      { key: "pilotFindingsReportCiContract", segments: ["api-router", "pilot-findings-report-ci-contract.json"] },
      { key: "pilotFindingsReportReadinessGate", segments: ["api-router", "pilot-findings-report-readiness-gate.json"] },
      { key: "pilotFindingsReportApiContract", segments: ["api-router", "pilot-findings-report-api-contract.json"] }
    ]
  },
  {
    route: "pilot-empirical-synthesis",
    error: "Pilot empirical synthesis artifacts not found",
    artifacts: [
      { key: "pilotEmpiricalSynthesisRuntimePlan", segments: ["api-router", "pilot-empirical-synthesis-runtime-plan.json"] },
      { key: "pilotEmpiricalSynthesisInputContract", segments: ["api-router", "pilot-empirical-synthesis-input-contract.json"] },
      { key: "pilotEmpiricalSynthesisMetricCatalog", segments: ["api-router", "pilot-empirical-synthesis-metric-catalog.json"] },
      { key: "pilotEmpiricalSynthesisThresholdPolicy", segments: ["api-router", "pilot-empirical-synthesis-threshold-policy.json"] },
      { key: "pilotEmpiricalSynthesisExportContract", segments: ["api-router", "pilot-empirical-synthesis-export-contract.json"] },
      { key: "pilotEmpiricalSynthesisDecisionPolicy", segments: ["api-router", "pilot-empirical-synthesis-decision-policy.json"] },
      { key: "pilotEmpiricalSynthesisCiContract", segments: ["api-router", "pilot-empirical-synthesis-ci-contract.json"] },
      { key: "pilotEmpiricalSynthesisReadinessGate", segments: ["api-router", "pilot-empirical-synthesis-readiness-gate.json"] },
      { key: "pilotEmpiricalSynthesisApiContract", segments: ["api-router", "pilot-empirical-synthesis-api-contract.json"] }
    ]
  },
  {
    route: "pilot-participant-feedback",
    error: "Pilot participant feedback artifacts not found",
    artifacts: [
      { key: "pilotParticipantFeedbackRuntimePlan", segments: ["api-router", "pilot-participant-feedback-runtime-plan.json"] },
      { key: "pilotParticipantFeedbackInputContract", segments: ["api-router", "pilot-participant-feedback-input-contract.json"] },
      { key: "pilotParticipantFeedbackMetricCatalog", segments: ["api-router", "pilot-participant-feedback-metric-catalog.json"] },
      { key: "pilotParticipantFeedbackExportContract", segments: ["api-router", "pilot-participant-feedback-export-contract.json"] },
      { key: "pilotParticipantFeedbackDecisionPolicy", segments: ["api-router", "pilot-participant-feedback-decision-policy.json"] },
      { key: "pilotParticipantFeedbackCiContract", segments: ["api-router", "pilot-participant-feedback-ci-contract.json"] },
      { key: "pilotParticipantFeedbackReadinessGate", segments: ["api-router", "pilot-participant-feedback-readiness-gate.json"] },
      { key: "pilotParticipantFeedbackApiContract", segments: ["api-router", "pilot-participant-feedback-api-contract.json"] }
    ]
  },
  {
    route: "pilot-observation-analysis",
    error: "Pilot observation analysis artifacts not found",
    artifacts: [
      { key: "pilotObservationAnalysisRuntimePlan", segments: ["api-router", "pilot-observation-analysis-runtime-plan.json"] },
      { key: "pilotObservationAnalysisInputContract", segments: ["api-router", "pilot-observation-analysis-input-contract.json"] },
      { key: "pilotObservationAnalysisMetricCatalog", segments: ["api-router", "pilot-observation-analysis-metric-catalog.json"] },
      { key: "pilotObservationAnalysisExportContract", segments: ["api-router", "pilot-observation-analysis-export-contract.json"] },
      { key: "pilotObservationAnalysisDecisionPolicy", segments: ["api-router", "pilot-observation-analysis-decision-policy.json"] },
      { key: "pilotObservationAnalysisCiContract", segments: ["api-router", "pilot-observation-analysis-ci-contract.json"] },
      { key: "pilotObservationAnalysisReadinessGate", segments: ["api-router", "pilot-observation-analysis-readiness-gate.json"] },
      { key: "pilotObservationAnalysisApiContract", segments: ["api-router", "pilot-observation-analysis-api-contract.json"] }
    ]
  },
  {
    route: "pilot-evaluation-metrics",
    error: "Pilot evaluation metrics artifacts not found",
    artifacts: [
      { key: "pilotEvaluationMetricsRuntimePlan", segments: ["api-router", "pilot-evaluation-metrics-runtime-plan.json"] },
      { key: "pilotEvaluationMetricsInputContract", segments: ["api-router", "pilot-evaluation-metrics-input-contract.json"] },
      { key: "pilotEvaluationMetricsCatalog", segments: ["api-router", "pilot-evaluation-metrics-catalog.json"] },
      { key: "pilotEvaluationMetricsExportContract", segments: ["api-router", "pilot-evaluation-metrics-export-contract.json"] },
      { key: "pilotEvaluationMetricsDecisionPolicy", segments: ["api-router", "pilot-evaluation-metrics-decision-policy.json"] },
      { key: "pilotEvaluationMetricsCiContract", segments: ["api-router", "pilot-evaluation-metrics-ci-contract.json"] },
      { key: "pilotEvaluationMetricsReadinessGate", segments: ["api-router", "pilot-evaluation-metrics-readiness-gate.json"] },
      { key: "pilotEvaluationMetricsApiContract", segments: ["api-router", "pilot-evaluation-metrics-api-contract.json"] }
    ]
  },
  {
    route: "pilot-dataset-execution",
    error: "Pilot dataset execution artifacts not found",
    artifacts: [
      { key: "pilotDatasetExecutionRuntimePlan", segments: ["api-router", "pilot-dataset-execution-runtime-plan.json"] },
      { key: "pilotDatasetExecutionDatasetContract", segments: ["api-router", "pilot-dataset-execution-dataset-contract.json"] },
      { key: "pilotDatasetExecutionApiScenarioContract", segments: ["api-router", "pilot-dataset-execution-api-scenario-contract.json"] },
      { key: "pilotDatasetExecutionEvidenceSummaryContract", segments: ["api-router", "pilot-dataset-execution-evidence-summary-contract.json"] },
      { key: "pilotDatasetExecutionDecisionPolicy", segments: ["api-router", "pilot-dataset-execution-decision-policy.json"] },
      { key: "pilotDatasetExecutionCiContract", segments: ["api-router", "pilot-dataset-execution-ci-contract.json"] },
      { key: "pilotDatasetExecutionReadinessGate", segments: ["api-router", "pilot-dataset-execution-readiness-gate.json"] },
      { key: "pilotDatasetExecutionApiContract", segments: ["api-router", "pilot-dataset-execution-api-contract.json"] }
    ]
  },
  {
    route: "pilot-rehearsal-execution",
    error: "Pilot rehearsal execution artifacts not found",
    artifacts: [
      { key: "pilotRehearsalExecutionRuntimePlan", segments: ["api-router", "pilot-rehearsal-execution-runtime-plan.json"] },
      { key: "pilotRehearsalExecutionSessionBriefContract", segments: ["api-router", "pilot-rehearsal-execution-session-brief-contract.json"] },
      { key: "pilotRehearsalExecutionObservationWorkbookContract", segments: ["api-router", "pilot-rehearsal-execution-observation-workbook-contract.json"] },
      { key: "pilotRehearsalExecutionAcceptanceWorksheetContract", segments: ["api-router", "pilot-rehearsal-execution-acceptance-worksheet-contract.json"] },
      { key: "pilotRehearsalExecutionDecisionPolicy", segments: ["api-router", "pilot-rehearsal-execution-decision-policy.json"] },
      { key: "pilotRehearsalExecutionCiContract", segments: ["api-router", "pilot-rehearsal-execution-ci-contract.json"] },
      { key: "pilotRehearsalExecutionReadinessGate", segments: ["api-router", "pilot-rehearsal-execution-readiness-gate.json"] },
      { key: "pilotRehearsalExecutionApiContract", segments: ["api-router", "pilot-rehearsal-execution-api-contract.json"] }
    ]
  },
  {
    route: "pilot-rehearsal-pack",
    error: "Pilot rehearsal pack artifacts not found",
    artifacts: [
      { key: "pilotRehearsalPackRuntimePlan", segments: ["api-router", "pilot-rehearsal-pack-runtime-plan.json"] },
      { key: "pilotRehearsalPackRoleMatrix", segments: ["api-router", "pilot-rehearsal-pack-role-matrix.json"] },
      { key: "pilotRehearsalPackAgendaContract", segments: ["api-router", "pilot-rehearsal-pack-agenda-contract.json"] },
      { key: "pilotRehearsalPackObservationContract", segments: ["api-router", "pilot-rehearsal-pack-observation-contract.json"] },
      { key: "pilotRehearsalPackDecisionPolicy", segments: ["api-router", "pilot-rehearsal-pack-decision-policy.json"] },
      { key: "pilotRehearsalPackCiContract", segments: ["api-router", "pilot-rehearsal-pack-ci-contract.json"] },
      { key: "pilotRehearsalPackReadinessGate", segments: ["api-router", "pilot-rehearsal-pack-readiness-gate.json"] },
      { key: "pilotRehearsalPackApiContract", segments: ["api-router", "pilot-rehearsal-pack-api-contract.json"] }
    ]
  },
  {
    route: "pilot-deployment-pack",
    error: "Pilot deployment pack artifacts not found",
    artifacts: [
      { key: "pilotDeploymentPackRuntimePlan", segments: ["api-router", "pilot-deployment-pack-runtime-plan.json"] },
      { key: "pilotDeploymentPackChecklistContract", segments: ["api-router", "pilot-deployment-pack-checklist-contract.json"] },
      { key: "pilotDeploymentPackOperatorRunbookContract", segments: ["api-router", "pilot-deployment-pack-operator-runbook-contract.json"] },
      { key: "pilotDeploymentPackHandoverContract", segments: ["api-router", "pilot-deployment-pack-handover-contract.json"] },
      { key: "pilotDeploymentPackLimitations", segments: ["api-router", "pilot-deployment-pack-limitations.json"] },
      { key: "pilotDeploymentPackCiContract", segments: ["api-router", "pilot-deployment-pack-ci-contract.json"] },
      { key: "pilotDeploymentPackReadinessGate", segments: ["api-router", "pilot-deployment-pack-readiness-gate.json"] },
      { key: "pilotDeploymentPackApiContract", segments: ["api-router", "pilot-deployment-pack-api-contract.json"] }
    ]
  },
  {
    route: "pilot-readiness-gate",
    error: "Pilot readiness gate artifacts not found",
    artifacts: [
      { key: "pilotReadinessGateRuntimePlan", segments: ["api-router", "pilot-readiness-gate-runtime-plan.json"] },
      { key: "pilotReadinessGateInputContract", segments: ["api-router", "pilot-readiness-gate-input-contract.json"] },
      { key: "pilotReadinessGateDecisionPolicy", segments: ["api-router", "pilot-readiness-gate-decision-policy.json"] },
      { key: "pilotReadinessGateOutputContract", segments: ["api-router", "pilot-readiness-gate-output-contract.json"] },
      { key: "pilotReadinessGateLimitations", segments: ["api-router", "pilot-readiness-gate-limitations.json"] },
      { key: "pilotReadinessGateCiContract", segments: ["api-router", "pilot-readiness-gate-ci-contract.json"] },
      { key: "pilotReadinessGateReadinessGate", segments: ["api-router", "pilot-readiness-gate-readiness-gate.json"] },
      { key: "pilotReadinessGateApiContract", segments: ["api-router", "pilot-readiness-gate-api-contract.json"] }
    ]
  },
  {
    route: "neo4j-configured-harness",
    error: "Neo4j configured harness artifacts not found",
    artifacts: [
      { key: "neo4jConfiguredHarnessRuntimePlan", segments: ["api-router", "neo4j-configured-harness-runtime-plan.json"] },
      { key: "neo4jConfiguredHarnessCoverageMatrix", segments: ["api-router", "neo4j-configured-harness-coverage-matrix.json"] },
      { key: "neo4jConfiguredHarnessEnvironmentContract", segments: ["api-router", "neo4j-configured-harness-environment-contract.json"] },
      { key: "neo4jConfiguredHarnessAssertionPolicy", segments: ["api-router", "neo4j-configured-harness-assertion-policy.json"] },
      { key: "neo4jConfiguredHarnessCiContract", segments: ["api-router", "neo4j-configured-harness-ci-contract.json"] },
      { key: "neo4jConfiguredHarnessReadinessGate", segments: ["api-router", "neo4j-configured-harness-readiness-gate.json"] },
      { key: "neo4jConfiguredHarnessApiContract", segments: ["api-router", "neo4j-configured-harness-api-contract.json"] }
    ]
  },
  {
    route: "configured-connector-harness",
    error: "Configured connector harness artifacts not found",
    artifacts: [
      { key: "configuredConnectorHarnessRuntimePlan", segments: ["api-router", "configured-connector-harness-runtime-plan.json"] },
      { key: "configuredConnectorHarnessCoverageMatrix", segments: ["api-router", "configured-connector-harness-coverage-matrix.json"] },
      { key: "configuredConnectorHarnessMockServiceContract", segments: ["api-router", "configured-connector-harness-mock-service-contract.json"] },
      { key: "configuredConnectorHarnessAssertionPolicy", segments: ["api-router", "configured-connector-harness-assertion-policy.json"] },
      { key: "configuredConnectorHarnessCiContract", segments: ["api-router", "configured-connector-harness-ci-contract.json"] },
      { key: "configuredConnectorHarnessReadinessGate", segments: ["api-router", "configured-connector-harness-readiness-gate.json"] },
      { key: "configuredConnectorHarnessApiContract", segments: ["api-router", "configured-connector-harness-api-contract.json"] }
    ]
  },
  {
    route: "connector-smoke-harness",
    error: "Connector smoke harness artifacts not found",
    artifacts: [
      { key: "connectorSmokeHarnessRuntimePlan", segments: ["api-router", "connector-smoke-harness-runtime-plan.json"] },
      { key: "connectorSmokeHarnessCoverageMatrix", segments: ["api-router", "connector-smoke-harness-coverage-matrix.json"] },
      { key: "connectorSmokeHarnessEnvironmentContract", segments: ["api-router", "connector-smoke-harness-environment-contract.json"] },
      { key: "connectorSmokeHarnessAssertionPolicy", segments: ["api-router", "connector-smoke-harness-assertion-policy.json"] },
      { key: "connectorSmokeHarnessCiContract", segments: ["api-router", "connector-smoke-harness-ci-contract.json"] },
      { key: "connectorSmokeHarnessReadinessGate", segments: ["api-router", "connector-smoke-harness-readiness-gate.json"] },
      { key: "connectorSmokeHarnessApiContract", segments: ["api-router", "connector-smoke-harness-api-contract.json"] }
    ]
  },
  {
    route: "frontend-smoke-harness",
    error: "Frontend smoke harness artifacts not found",
    artifacts: [
      { key: "frontendSmokeHarnessRuntimePlan", segments: ["api-router", "frontend-smoke-harness-runtime-plan.json"] },
      { key: "frontendSmokeHarnessStaticAssetContract", segments: ["api-router", "frontend-smoke-harness-static-asset-contract.json"] },
      { key: "frontendSmokeHarnessUiCoverageMatrix", segments: ["api-router", "frontend-smoke-harness-ui-coverage-matrix.json"] },
      { key: "frontendSmokeHarnessAccessibilitySmokePlan", segments: ["api-router", "frontend-smoke-harness-accessibility-smoke-plan.json"] },
      { key: "frontendSmokeHarnessCiContract", segments: ["api-router", "frontend-smoke-harness-ci-contract.json"] },
      { key: "frontendSmokeHarnessReadinessGate", segments: ["api-router", "frontend-smoke-harness-readiness-gate.json"] },
      { key: "frontendSmokeHarnessApiContract", segments: ["api-router", "frontend-smoke-harness-api-contract.json"] }
    ]
  },
  {
    route: "api-integration-harness",
    error: "API integration harness artifacts not found",
    artifacts: [
      { key: "apiIntegrationHarnessRuntimePlan", segments: ["api-router", "api-integration-harness-runtime-plan.json"] },
      { key: "apiIntegrationHarnessRouteCoverageMatrix", segments: ["api-router", "api-integration-harness-route-coverage-matrix.json"] },
      { key: "apiIntegrationHarnessAuthFixtureContract", segments: ["api-router", "api-integration-harness-auth-fixture-contract.json"] },
      { key: "apiIntegrationHarnessSmokeScenarioCatalog", segments: ["api-router", "api-integration-harness-smoke-scenario-catalog.json"] },
      { key: "apiIntegrationHarnessAssertionPolicy", segments: ["api-router", "api-integration-harness-assertion-policy.json"] },
      { key: "apiIntegrationHarnessCiContract", segments: ["api-router", "api-integration-harness-ci-contract.json"] },
      { key: "apiIntegrationHarnessReadinessGate", segments: ["api-router", "api-integration-harness-readiness-gate.json"] },
      { key: "apiIntegrationHarnessApiContract", segments: ["api-router", "api-integration-harness-api-contract.json"] }
    ]
  },
  {
    route: "api-bootstrap-composition",
    error: "API bootstrap composition artifacts not found",
    artifacts: [
      { key: "apiBootstrapCompositionRuntimeExtractionRecord", segments: ["api-router", "api-bootstrap-composition-runtime-extraction-record.json"] },
      { key: "apiBootstrapCompositionBoundaryContract", segments: ["api-router", "api-bootstrap-composition-boundary-contract.json"] },
      { key: "apiBootstrapCompositionOrderContract", segments: ["api-router", "api-bootstrap-composition-order-contract.json"] },
      { key: "apiBootstrapCompositionSmokeTestPlan", segments: ["api-router", "api-bootstrap-composition-smoke-test-plan.json"] },
      { key: "apiBootstrapCompositionReadinessGate", segments: ["api-router", "api-bootstrap-composition-readiness-gate.json"] },
      { key: "apiBootstrapCompositionApiContract", segments: ["api-router", "api-bootstrap-composition-api-contract.json"] }
    ]
  },
  {
    route: "legacy-artifact-audit-router-extraction",
    error: "Legacy artifact audit router extraction artifacts not found",
    artifacts: [
      { key: "legacyArtifactAuditRouterRuntimeExtractionRecord", segments: ["api-router", "legacy-artifact-audit-router-runtime-extraction-record.json"] },
      { key: "legacyArtifactAuditRouterSafetyContract", segments: ["api-router", "legacy-artifact-audit-router-safety-contract.json"] },
      { key: "legacyArtifactAuditRouterResponseShapeContract", segments: ["api-router", "legacy-artifact-audit-router-response-shape-contract.json"] },
      { key: "legacyArtifactAuditRouterAuthParityRecord", segments: ["api-router", "legacy-artifact-audit-router-auth-parity-record.json"] },
      { key: "legacyArtifactAuditRouterSmokeTestPlan", segments: ["api-router", "legacy-artifact-audit-router-smoke-test-plan.json"] },
      { key: "legacyArtifactAuditRouterExtractionReadinessGate", segments: ["api-router", "legacy-artifact-audit-router-extraction-readiness-gate.json"] },
      { key: "legacyArtifactAuditRouterExtractionApiContract", segments: ["api-router", "legacy-artifact-audit-router-extraction-api-contract.json"] }
    ]
  },
  {
    route: "domain-artifact-summary-router-extraction",
    error: "Domain artifact summary router extraction artifacts not found",
    artifacts: [
      { key: "domainArtifactSummaryRouterRuntimeExtractionRecord", segments: ["api-router", "domain-artifact-summary-router-runtime-extraction-record.json"] },
      { key: "domainArtifactSummaryRouterSafetyContract", segments: ["api-router", "domain-artifact-summary-router-safety-contract.json"] },
      { key: "domainArtifactSummaryRouterResponseShapeContract", segments: ["api-router", "domain-artifact-summary-router-response-shape-contract.json"] },
      { key: "domainArtifactSummaryRouterAuthParityRecord", segments: ["api-router", "domain-artifact-summary-router-auth-parity-record.json"] },
      { key: "domainArtifactSummaryRouterSmokeTestPlan", segments: ["api-router", "domain-artifact-summary-router-smoke-test-plan.json"] },
      { key: "domainArtifactSummaryRouterExtractionReadinessGate", segments: ["api-router", "domain-artifact-summary-router-extraction-readiness-gate.json"] },
      { key: "domainArtifactSummaryRouterExtractionApiContract", segments: ["api-router", "domain-artifact-summary-router-extraction-api-contract.json"] }
    ]
  },
  {
    route: "preview-artifact-access-router-extraction",
    error: "Preview artifact access router extraction artifacts not found",
    artifacts: [
      { key: "previewArtifactAccessRouterRuntimeExtractionRecord", segments: ["api-router", "preview-artifact-access-router-runtime-extraction-record.json"] },
      { key: "previewArtifactAccessRouterSafetyContract", segments: ["api-router", "preview-artifact-access-router-safety-contract.json"] },
      { key: "previewArtifactAccessRouterResponseShapeContract", segments: ["api-router", "preview-artifact-access-router-response-shape-contract.json"] },
      { key: "previewArtifactAccessRouterAuditParityRecord", segments: ["api-router", "preview-artifact-access-router-audit-parity-record.json"] },
      { key: "previewArtifactAccessRouterSmokeTestPlan", segments: ["api-router", "preview-artifact-access-router-smoke-test-plan.json"] },
      { key: "previewArtifactAccessRouterExtractionReadinessGate", segments: ["api-router", "preview-artifact-access-router-extraction-readiness-gate.json"] },
      { key: "previewArtifactAccessRouterExtractionApiContract", segments: ["api-router", "preview-artifact-access-router-extraction-api-contract.json"] }
    ]
  },
  {
    route: "evaluation-router-extraction",
    error: "Evaluation router extraction artifacts not found",
    artifacts: [
      { key: "evaluationRouterRuntimeExtractionRecord", segments: ["api-router", "evaluation-router-runtime-extraction-record.json"] },
      { key: "evaluationRouterMutationSafetyContract", segments: ["api-router", "evaluation-router-mutation-safety-contract.json"] },
      { key: "evaluationRouterResponseShapeContract", segments: ["api-router", "evaluation-router-response-shape-contract.json"] },
      { key: "evaluationRouterAuditParityRecord", segments: ["api-router", "evaluation-router-audit-parity-record.json"] },
      { key: "evaluationRouterSmokeTestPlan", segments: ["api-router", "evaluation-router-smoke-test-plan.json"] },
      { key: "evaluationRouterExtractionReadinessGate", segments: ["api-router", "evaluation-router-extraction-readiness-gate.json"] },
      { key: "evaluationRouterExtractionApiContract", segments: ["api-router", "evaluation-router-extraction-api-contract.json"] }
    ]
  },
  {
    route: "orchestration-overview-router-extraction",
    error: "Orchestration overview router extraction artifacts not found",
    artifacts: [
      { key: "orchestrationOverviewRouterRuntimeExtractionRecord", segments: ["api-router", "orchestration-overview-router-runtime-extraction-record.json"] },
      { key: "orchestrationOverviewRouterSafetyContract", segments: ["api-router", "orchestration-overview-router-safety-contract.json"] },
      { key: "orchestrationOverviewRouterResponseShapeContract", segments: ["api-router", "orchestration-overview-router-response-shape-contract.json"] },
      { key: "orchestrationOverviewRouterAuthParityRecord", segments: ["api-router", "orchestration-overview-router-auth-parity-record.json"] },
      { key: "orchestrationOverviewRouterSmokeTestPlan", segments: ["api-router", "orchestration-overview-router-smoke-test-plan.json"] },
      { key: "orchestrationOverviewRouterExtractionReadinessGate", segments: ["api-router", "orchestration-overview-router-extraction-readiness-gate.json"] },
      { key: "orchestrationOverviewRouterExtractionApiContract", segments: ["api-router", "orchestration-overview-router-extraction-api-contract.json"] }
    ]
  },
  {
    route: "runtime-worker-router-extraction",
    error: "Runtime worker router extraction artifacts not found",
    artifacts: [
      { key: "runtimeWorkerRouterRuntimeExtractionRecord", segments: ["api-router", "runtime-worker-router-runtime-extraction-record.json"] },
      { key: "runtimeWorkerRouterMutationSafetyContract", segments: ["api-router", "runtime-worker-router-mutation-safety-contract.json"] },
      { key: "runtimeWorkerRouterResponseShapeContract", segments: ["api-router", "runtime-worker-router-response-shape-contract.json"] },
      { key: "runtimeWorkerRouterAuditParityRecord", segments: ["api-router", "runtime-worker-router-audit-parity-record.json"] },
      { key: "runtimeWorkerRouterSmokeTestPlan", segments: ["api-router", "runtime-worker-router-smoke-test-plan.json"] },
      { key: "runtimeWorkerRouterExtractionReadinessGate", segments: ["api-router", "runtime-worker-router-extraction-readiness-gate.json"] },
      { key: "runtimeWorkerRouterExtractionApiContract", segments: ["api-router", "runtime-worker-router-extraction-api-contract.json"] }
    ]
  },
  {
    route: "approval-operator-router-extraction",
    error: "Approval operator router extraction artifacts not found",
    artifacts: [
      { key: "approvalOperatorRouterRuntimeExtractionRecord", segments: ["api-router", "approval-operator-router-runtime-extraction-record.json"] },
      { key: "approvalOperatorRouterMutationSafetyContract", segments: ["api-router", "approval-operator-router-mutation-safety-contract.json"] },
      { key: "approvalOperatorRouterResponseShapeContract", segments: ["api-router", "approval-operator-router-response-shape-contract.json"] },
      { key: "approvalOperatorRouterAuditParityRecord", segments: ["api-router", "approval-operator-router-audit-parity-record.json"] },
      { key: "approvalOperatorRouterSmokeTestPlan", segments: ["api-router", "approval-operator-router-smoke-test-plan.json"] },
      { key: "approvalOperatorRouterExtractionReadinessGate", segments: ["api-router", "approval-operator-router-extraction-readiness-gate.json"] },
      { key: "approvalOperatorRouterExtractionApiContract", segments: ["api-router", "approval-operator-router-extraction-api-contract.json"] }
    ]
  },
  {
    route: "job-lifecycle-router-extraction",
    error: "Job lifecycle router extraction artifacts not found",
    artifacts: [
      { key: "jobLifecycleRouterRuntimeExtractionRecord", segments: ["api-router", "job-lifecycle-router-runtime-extraction-record.json"] },
      { key: "jobLifecycleRouterMutationSafetyContract", segments: ["api-router", "job-lifecycle-router-mutation-safety-contract.json"] },
      { key: "jobLifecycleRouterResponseShapeContract", segments: ["api-router", "job-lifecycle-router-response-shape-contract.json"] },
      { key: "jobLifecycleRouterAuditParityRecord", segments: ["api-router", "job-lifecycle-router-audit-parity-record.json"] },
      { key: "jobLifecycleRouterSmokeTestPlan", segments: ["api-router", "job-lifecycle-router-smoke-test-plan.json"] },
      { key: "jobLifecycleRouterExtractionReadinessGate", segments: ["api-router", "job-lifecycle-router-extraction-readiness-gate.json"] },
      { key: "jobLifecycleRouterExtractionApiContract", segments: ["api-router", "job-lifecycle-router-extraction-api-contract.json"] }
    ]
  },
  {
    route: "privacy-validation-router-extraction",
    error: "Privacy validation router extraction artifacts not found",
    artifacts: [
      { key: "privacyValidationRouterRuntimeExtractionRecord", segments: ["api-router", "privacy-validation-router-runtime-extraction-record.json"] },
      { key: "privacyValidationRouterSafetyContract", segments: ["api-router", "privacy-validation-router-safety-contract.json"] },
      { key: "privacyValidationRouterResponseShapeContract", segments: ["api-router", "privacy-validation-router-response-shape-contract.json"] },
      { key: "privacyValidationRouterAuditParityRecord", segments: ["api-router", "privacy-validation-router-audit-parity-record.json"] },
      { key: "privacyValidationRouterSmokeTestPlan", segments: ["api-router", "privacy-validation-router-smoke-test-plan.json"] },
      { key: "privacyValidationRouterExtractionReadinessGate", segments: ["api-router", "privacy-validation-router-extraction-readiness-gate.json"] },
      { key: "privacyValidationRouterExtractionApiContract", segments: ["api-router", "privacy-validation-router-extraction-api-contract.json"] }
    ]
  },
  {
    route: "connector-router-extraction",
    error: "Connector router extraction artifacts not found",
    artifacts: [
      { key: "connectorRouterRuntimeExtractionRecord", segments: ["api-router", "connector-router-runtime-extraction-record.json"] },
      { key: "connectorRouterSideEffectSafetyContract", segments: ["api-router", "connector-router-side-effect-safety-contract.json"] },
      { key: "connectorRouterResponseShapeContract", segments: ["api-router", "connector-router-response-shape-contract.json"] },
      { key: "connectorRouterAuditParityRecord", segments: ["api-router", "connector-router-audit-parity-record.json"] },
      { key: "connectorRouterSmokeTestPlan", segments: ["api-router", "connector-router-smoke-test-plan.json"] },
      { key: "connectorRouterExtractionReadinessGate", segments: ["api-router", "connector-router-extraction-readiness-gate.json"] },
      { key: "connectorRouterExtractionApiContract", segments: ["api-router", "connector-router-extraction-api-contract.json"] }
    ]
  },
  {
    route: "publication-package-router-extraction",
    error: "Publication package router extraction artifacts not found",
    artifacts: [
      { key: "publicationPackageRouterRuntimeExtractionRecord", segments: ["api-router", "publication-package-router-runtime-extraction-record.json"] },
      { key: "publicationPackageMutationSafetyContract", segments: ["api-router", "publication-package-mutation-safety-contract.json"] },
      { key: "publicationPackageResponseShapeContract", segments: ["api-router", "publication-package-response-shape-contract.json"] },
      { key: "publicationPackageAuditParityRecord", segments: ["api-router", "publication-package-audit-parity-record.json"] },
      { key: "publicationPackageRouterSmokeTestPlan", segments: ["api-router", "publication-package-router-smoke-test-plan.json"] },
      { key: "publicationPackageRouterExtractionReadinessGate", segments: ["api-router", "publication-package-router-extraction-readiness-gate.json"] },
      { key: "publicationPackageRouterExtractionApiContract", segments: ["api-router", "publication-package-router-extraction-api-contract.json"] }
    ]
  },
  {
    route: "stewardship-router-extraction",
    error: "Stewardship router extraction artifacts not found",
    artifacts: [
      { key: "stewardshipRouterRuntimeExtractionRecord", segments: ["api-router", "stewardship-router-runtime-extraction-record.json"] },
      { key: "stewardshipRouterMutationSafetyContract", segments: ["api-router", "stewardship-router-mutation-safety-contract.json"] },
      { key: "stewardshipRouterResponseShapeContract", segments: ["api-router", "stewardship-router-response-shape-contract.json"] },
      { key: "stewardshipRouterAuditParityRecord", segments: ["api-router", "stewardship-router-audit-parity-record.json"] },
      { key: "stewardshipRouterSmokeTestPlan", segments: ["api-router", "stewardship-router-smoke-test-plan.json"] },
      { key: "stewardshipRouterExtractionReadinessGate", segments: ["api-router", "stewardship-router-extraction-readiness-gate.json"] },
      { key: "stewardshipRouterExtractionApiContract", segments: ["api-router", "stewardship-router-extraction-api-contract.json"] }
    ]
  },
  {
    route: "ops-router-extraction",
    error: "Ops router extraction artifacts not found",
    artifacts: [
      { key: "opsRouterRuntimeExtractionRecord", segments: ["api-router", "ops-router-runtime-extraction-record.json"] },
      { key: "opsRouterResponseShapeContract", segments: ["api-router", "ops-router-response-shape-contract.json"] },
      { key: "opsRouterAuthBoundaryRecord", segments: ["api-router", "ops-router-auth-boundary-record.json"] },
      { key: "opsRouterConfigDependencyContract", segments: ["api-router", "ops-router-config-dependency-contract.json"] },
      { key: "opsRouterSmokeTestPlan", segments: ["api-router", "ops-router-smoke-test-plan.json"] },
      { key: "opsRouterExtractionReadinessGate", segments: ["api-router", "ops-router-extraction-readiness-gate.json"] },
      { key: "opsRouterExtractionApiContract", segments: ["api-router", "ops-router-extraction-api-contract.json"] }
    ]
  },
  {
    route: "artifact-router-extraction",
    error: "Artifact router extraction artifacts not found",
    artifacts: [
      { key: "artifactRouterRuntimeExtractionRecord", segments: ["api-router", "artifact-router-runtime-extraction-record.json"] },
      { key: "artifactRouterPathSafetyContract", segments: ["api-router", "artifact-router-path-safety-contract.json"] },
      { key: "artifactRouterResponseShapeContract", segments: ["api-router", "artifact-router-response-shape-contract.json"] },
      { key: "artifactRouterAuditParityRecord", segments: ["api-router", "artifact-router-audit-parity-record.json"] },
      { key: "artifactRouterSmokeTestPlan", segments: ["api-router", "artifact-router-smoke-test-plan.json"] },
      { key: "artifactRouterExtractionReadinessGate", segments: ["api-router", "artifact-router-extraction-readiness-gate.json"] },
      { key: "artifactRouterExtractionApiContract", segments: ["api-router", "artifact-router-extraction-api-contract.json"] }
    ]
  },
  {
    route: "docs-router-extraction",
    error: "Docs router extraction artifacts not found",
    artifacts: [
      { key: "docsRouterRuntimeExtractionRecord", segments: ["api-router", "docs-router-runtime-extraction-record.json"] },
      { key: "docsRouterResponseShapeContract", segments: ["api-router", "docs-router-response-shape-contract.json"] },
      { key: "docsRouterSmokeTestPlan", segments: ["api-router", "docs-router-smoke-test-plan.json"] },
      { key: "docsRouterAuthParityRecord", segments: ["api-router", "docs-router-auth-parity-record.json"] },
      { key: "docsRouterImportReductionPlan", segments: ["api-router", "docs-router-import-reduction-plan.json"] },
      { key: "docsRouterExtractionReadinessGate", segments: ["api-router", "docs-router-extraction-readiness-gate.json"] },
      { key: "docsRouterExtractionApiContract", segments: ["api-router", "docs-router-extraction-api-contract.json"] }
    ]
  },
  {
    route: "api-router-modularization",
    error: "API router modularization artifacts not found",
    artifacts: [
      { key: "apiRouterRegistry", segments: ["api-router", "api-router-registry.json"] },
      { key: "routeHandlerContract", segments: ["api-router", "route-handler-contract.json"] },
      { key: "apiMiddlewareBoundaryPlan", segments: ["api-router", "api-middleware-boundary-plan.json"] },
      { key: "apiRouterMigrationSequence", segments: ["api-router", "api-router-migration-sequence.json"] },
      { key: "apiRouteSmokeAssertionCatalog", segments: ["api-router", "api-route-smoke-assertion-catalog.json"] },
      { key: "apiAuthAuditParityMatrix", segments: ["api-router", "api-auth-audit-parity-matrix.json"] },
      { key: "apiRouterFileScaffoldIndex", segments: ["api-router", "api-router-file-scaffold-index.json"] },
      { key: "apiRouteExtractionStatus", segments: ["api-router", "api-route-extraction-status.json"] },
      { key: "apiRouterModularizationReadinessGate", segments: ["api-router", "api-router-modularization-readiness-gate.json"] },
      { key: "apiRouterModularizationApiContract", segments: ["api-router", "api-router-modularization-api-contract.json"] }
    ]
  },
  {
    route: "refactoring",
    error: "Refactoring artifacts not found",
    artifacts: [
      { key: "refactoringExecutionPlan", segments: ["refactoring", "refactoring-execution-plan.json"] },
      { key: "apiRouterExtractionMap", segments: ["refactoring", "api-router-extraction-map.json"] },
      { key: "pipelineArtifactWriterRegistry", segments: ["refactoring", "pipeline-artifact-writer-registry.json"] },
      { key: "domainWriterMigrationChecklist", segments: ["refactoring", "domain-writer-migration-checklist.json"] },
      { key: "dependencyDirectionMatrix", segments: ["refactoring", "dependency-direction-matrix.json"] },
      { key: "refactoringRegressionSuitePlan", segments: ["refactoring", "refactoring-regression-suite-plan.json"] },
      { key: "apiRouteSmokeTestPlan", segments: ["refactoring", "api-route-smoke-test-plan.json"] },
      { key: "refactoringDecisionLogTemplate", segments: ["refactoring", "refactoring-decision-log-template.json"] },
      { key: "refactoringExecutionReadinessGate", segments: ["refactoring", "refactoring-execution-readiness-gate.json"] },
      { key: "refactoringApiContract", segments: ["refactoring", "refactoring-api-contract.json"] }
    ]
  },
  {
    route: "maintainability",
    error: "Maintainability artifacts not found",
    artifacts: [
      { key: "architectureLayerIndex", segments: ["maintainability", "architecture-layer-index.json"] },
      { key: "moduleBoundaryMap", segments: ["maintainability", "module-boundary-map.json"] },
      { key: "sourceFileSizeReport", segments: ["maintainability", "source-file-size-report.json"] },
      { key: "refactoringBacklog", segments: ["maintainability", "refactoring-backlog.json"] },
      { key: "deadCodeReviewPlan", segments: ["maintainability", "dead-code-review-plan.json"] },
      { key: "testCoverageRoadmap", segments: ["maintainability", "test-coverage-roadmap.json"] },
      { key: "namingConventionGuide", segments: ["maintainability", "naming-convention-guide.json"] },
      { key: "codeOwnershipMatrix", segments: ["maintainability", "code-ownership-matrix.json"] },
      { key: "maintainabilityRiskRegister", segments: ["maintainability", "maintainability-risk-register.json"] },
      { key: "maintainabilityReadinessGate", segments: ["maintainability", "maintainability-readiness-gate.json"] },
      { key: "maintainabilityApiContract", segments: ["maintainability", "maintainability-api-contract.json"] }
    ]
  },
  {
    route: "zeebe-cutover",
    error: "Zeebe cutover artifacts not found",
    artifacts: [
      { key: "zeebeCutoverPlan", segments: ["orchestration", "zeebe-cutover-plan.json"] },
      { key: "zeebeRuntimeOperationalReadiness", segments: ["orchestration", "zeebe-runtime-operational-readiness.json"] },
      { key: "zeebeTaskRetryBoundary", segments: ["orchestration", "zeebe-task-retry-boundary.json"] },
      { key: "zeebeWorkerHeartbeatPolicy", segments: ["orchestration", "zeebe-worker-heartbeat-policy.json"] },
      { key: "zeebeVariableMappingContract", segments: ["orchestration", "zeebe-variable-mapping-contract.json"] },
      { key: "zeebeLocalParityGate", segments: ["orchestration", "zeebe-local-parity-gate.json"] },
      { key: "zeebeIncidentRunbook", segments: ["orchestration", "zeebe-incident-runbook.json"] },
      { key: "zeebePilotRolloutChecklist", segments: ["orchestration", "zeebe-pilot-rollout-checklist.json"] },
      { key: "zeebeCutoverApiContract", segments: ["orchestration", "zeebe-cutover-api-contract.json"] }
    ]
  },
  {
    route: "integration-health",
    error: "Integration health artifacts not found",
    artifacts: [
      { key: "integrationEndpointRegistry", segments: ["integration", "integration-endpoint-registry.json"] },
      { key: "connectorHealthProbePlan", segments: ["integration", "connector-health-probe-plan.json"] },
      { key: "integrationSmokeTestMatrix", segments: ["integration", "integration-smoke-test-matrix.json"] },
      { key: "integrationRuntimeConfigChecklist", segments: ["integration", "runtime-config-checklist.json"] },
      { key: "endToEndPilotScenario", segments: ["integration", "end-to-end-pilot-scenario.json"] },
      { key: "integrationFailureModeRegister", segments: ["integration", "integration-failure-mode-register.json"] },
      { key: "integrationAcceptanceCriteria", segments: ["integration", "integration-acceptance-criteria.json"] },
      { key: "integrationReadinessGate", segments: ["integration", "integration-readiness-gate.json"] },
      { key: "integrationApiContract", segments: ["integration", "integration-api-contract.json"] }
    ]
  },
  {
    route: "frontend-readiness",
    error: "Frontend readiness artifacts not found",
    artifacts: [
      { key: "frontendInformationArchitecture", segments: ["frontend", "information-architecture.json"] },
      { key: "frontendStatusCardModel", segments: ["frontend", "status-card-model.json"] },
      { key: "frontendWorkflowStepper", segments: ["frontend", "workflow-stepper.json"] },
      { key: "frontendEmptyStateCatalog", segments: ["frontend", "empty-state-catalog.json"] },
      { key: "frontendErrorStateCatalog", segments: ["frontend", "error-state-catalog.json"] },
      { key: "frontendAccessibilityChecklist", segments: ["frontend", "accessibility-checklist.json"] },
      { key: "frontendTelemetryPlan", segments: ["frontend", "telemetry-plan.json"] },
      { key: "frontendProductReadinessGate", segments: ["frontend", "frontend-product-readiness-gate.json"] },
      { key: "frontendProductApiContract", segments: ["frontend", "frontend-product-api-contract.json"] }
    ]
  },
  {
    route: "security-hardening",
    error: "Security hardening artifacts not found",
    artifacts: [
      { key: "rolePermissionMatrix", segments: ["security", "role-permission-matrix.json"] },
      { key: "endpointAuthorizationMatrix", segments: ["security", "endpoint-authorization-matrix.json"] },
      { key: "securityHeadersPolicy", segments: ["security", "security-headers-policy.json"] },
      { key: "rateLimitPolicy", segments: ["security", "rate-limit-policy.json"] },
      { key: "secretExposureScanPlan", segments: ["security", "secret-exposure-scan-plan.json"] },
      { key: "productionAuthConfigurationGuide", segments: ["security", "production-auth-configuration-guide.json"] },
      { key: "auditTrailCompletenessPolicy", segments: ["security", "audit-trail-completeness-policy.json"] },
      { key: "securityHardeningReadinessGate", segments: ["security", "security-hardening-readiness-gate.json"] },
      { key: "securityHardeningApiContract", segments: ["security", "security-hardening-api-contract.json"] }
    ]
  },
  {
    route: "supply-chain",
    error: "Supply-chain artifacts not found",
    artifacts: [
      { key: "dependencyInventory", segments: ["supply-chain", "dependency-inventory.json"] },
      { key: "sbomSpdx", segments: ["supply-chain", "sbom-spdx.json"] },
      { key: "licenseComplianceReport", segments: ["supply-chain", "license-compliance-report.json"] },
      { key: "vulnerabilityAuditPlan", segments: ["supply-chain", "vulnerability-audit-plan.json"] },
      { key: "packageLockIntegritySummary", segments: ["supply-chain", "package-lock-integrity-summary.json"] },
      { key: "buildProvenanceAttestation", segments: ["supply-chain", "build-provenance-attestation.json"] },
      { key: "dependencyRiskRegister", segments: ["supply-chain", "dependency-risk-register.json"] },
      { key: "supplyChainReadinessGate", segments: ["supply-chain", "supply-chain-readiness-gate.json"] },
      { key: "supplyChainApiContract", segments: ["supply-chain", "supply-chain-api-contract.json"] }
    ]
  },
  {
    route: "readiness-router-extraction",
    error: "Readiness router extraction artifacts not found",
    artifacts: [
      { key: "readinessArtifactRouterRuntimeExtractionRecord", segments: ["api-router", "readiness-artifact-router-runtime-extraction-record.json"] },
      { key: "readinessArtifactRouterRouteMap", segments: ["api-router", "readiness-artifact-router-route-map.json"] },
      { key: "readinessArtifactRouterResponseShapeContract", segments: ["api-router", "readiness-artifact-router-response-shape-contract.json"] },
      { key: "readinessArtifactRouterAuthParityRecord", segments: ["api-router", "readiness-artifact-router-auth-parity-record.json"] },
      { key: "readinessArtifactRouterArtifactGroupContract", segments: ["api-router", "readiness-artifact-router-artifact-group-contract.json"] },
      { key: "readinessArtifactRouterSmokeTestPlan", segments: ["api-router", "readiness-artifact-router-smoke-test-plan.json"] },
      { key: "readinessArtifactRouterExtractionReadinessGate", segments: ["api-router", "readiness-artifact-router-extraction-readiness-gate.json"] },
      { key: "readinessArtifactRouterExtractionApiContract", segments: ["api-router", "readiness-artifact-router-extraction-api-contract.json"] }
    ]
  }
];

export const registerReadinessArtifactRoutes = (app: Express, deps: { dataDir: string }) => {
  for (const spec of specs) {
    app.get(`/api/jobs/:jobId/${spec.route}`, async (req, res) => {
      try {
        const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
        const payload: Record<string, unknown> = {};
        for (const artifact of spec.artifacts) {
          payload[artifact.key] = await readJson(path.join(paths.jobDir, ...artifact.segments));
        }
        res.json(payload);
      } catch {
        res.status(404).json({ error: spec.error });
      }
    });
  }
};
