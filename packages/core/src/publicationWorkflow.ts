import type { VerifiedActor } from './identity.js';
import type { LocalOperation } from './localOperations.js';
/** Live API observation contract, shared with the workbench. No generated readiness artifacts. */
export type PublicationWorkflowStageId = "processing" | "review" | "metadata" | "privacy" | "approval" | "package" | "publication";
export type PublicationWorkflowStageStatus = "complete" | "action-required" | "blocked" | "active" | "waiting" | "unknown" | "stopped" | "not-required";
export type PublicationWorkflowDestination = "execution" | "review" | "metadata" | "rdf" | "composition" | "operations" | "approvals" | "package" | "archives" | "ckan" | "piveau" | "distribution" | "portal-targets";
export type PublicationWorkflowStage = {
  id: PublicationWorkflowStageId;
  status: PublicationWorkflowStageStatus;
  dependsOn: PublicationWorkflowStageId[];
  reasons: string[];
  destination: PublicationWorkflowDestination;
  evidence: string[];
};
export type PublicationWorkflowTarget = {
  id: "ckan" | "piveau";
  status: "ready" | "blocked" | "unknown" | "waiting";
  revision: string | null;
  reasons: string[];
  operation?: { operationId: string; phase: LocalOperation['phase']; outcome: NonNullable<NonNullable<LocalOperation['result']>['publication']>['outcome'] | null;
    sourceCurrent: boolean | null; inspectionRequired: boolean };
};
export type PublicationWorkflowObservation = {
  schemaVersion: "sodpub-publication-workflow-1";
  jobId: string;
  jobStatus: string;
  observedAt: string;
  operationsObservedAt?: string;
  archival?: { operationId: string; phase: LocalOperation['phase']; releaseId: string; receiptSha256: string | null; archiveSha256: string | null };
  rdf?: { operationId: string; phase: LocalOperation['phase']; revision: string; turtleSha256: string | null; evidenceSha256: string | null };
  composition?: { operationId: string; phase: LocalOperation['phase']; revision: string; nquadsSha256: string | null; receiptSha256: string | null };
  revision: string;
  stages: PublicationWorkflowStage[];
  next: PublicationWorkflowDestination | null;
  targets: PublicationWorkflowTarget[];
  approval: null | {
    draftRevision: string;
    reviewRevision: string;
    metadataReady: boolean;
    requiredRoles: string[];
    ready: boolean;
    records: Array<{ role: string; decision: string; actor: string | null; timestamp: string | null; rationale: string | null; current: boolean; verifiedActor?: VerifiedActor | null }>;
  };
  package: null | { stale: boolean | null; valid: boolean | null; refreshedAt: string | null; reason: string | null };
  limitations: {
    observationOnly: true;
    portalStatus: "not-queried";
    packageIntegrity: "retained-assessment-only";
    privacy: "risk-dependent-role-signoff-not-legal-certification";
    ownership: "single-api-process";
  };
  access: { enforced: boolean; roles: string[]; signoffRoles: string[]; refreshPackage: boolean; publishTargets: boolean };
};
