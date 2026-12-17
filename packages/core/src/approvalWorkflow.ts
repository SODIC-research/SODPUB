import { QualityReport, ValidationResult } from "./types.js";

export type ApprovalWorkflowInput = {
  jobId: string;
  title: string;
  qualityBefore: QualityReport;
  qualityAfter: QualityReport;
  validationAfter: ValidationResult;
  privacyRisk: string;
  securityGatePassed: boolean;
  federationReady: boolean;
  strictValidationProductionPassed?: boolean;
};

const qualityDelta = (input: ApprovalWorkflowInput) => Number((input.qualityAfter.overall - input.qualityBefore.overall).toFixed(3));

export const createRolePermissionMatrix = () => ({
  schemaVersion: "sodpub-role-permission-matrix-1.23.0",
  generatedAt: new Date().toISOString(),
  roles: [
    {
      role: "operator",
      permissions: ["upload-dataset", "view-own-job", "download-improved-data", "download-report"],
      cannot: ["approve-publication", "approve-privacy-risk", "execute-external-publication"]
    },
    {
      role: "data-steward",
      permissions: ["review-suggestions", "edit-review-decisions", "approve-publication", "execute-dry-run-publication"],
      cannot: ["approve-high-privacy-risk-without-privacy-review"]
    },
    {
      role: "privacy-reviewer",
      permissions: ["inspect-privacy-artifacts", "approve-high-privacy-risk", "require-redaction", "record-privacy-rationale"],
      cannot: ["silently-publish-without-data-steward"]
    },
    {
      role: "auditor",
      permissions: ["view-evidence-package", "verify-checksums", "inspect-run-log", "inspect-approval-records"],
      cannot: ["modify-review-decisions", "execute-publication"]
    },
    {
      role: "admin",
      permissions: ["manage-configuration", "manage-users", "override-failed-gates-with-rationale", "execute-publication"],
      cannot: ["modify-original-dataset"]
    }
  ],
  enforcement: {
    apiAuthentication: "Bearer token when SODPUB_AUTH_TOKEN is set",
    roleHeader: "x-sodpub-role",
    productionRecommendation: "Use institutional identity management instead of static tokens for shared deployments."
  }
});

export const createApprovalWorkflowState = (input: ApprovalWorkflowInput) => {
  const validationViolations = input.validationAfter.issues.filter((issue) => issue.severity === "violation").length;
  const gates = [
    {
      gate: "quality-not-decreased",
      passed: input.qualityAfter.overall >= input.qualityBefore.overall,
      requiredApprover: "data-steward"
    },
    {
      gate: "no-validation-violations",
      passed: validationViolations === 0,
      requiredApprover: "data-steward"
    },
    {
      gate: "privacy-risk-reviewed",
      passed: input.privacyRisk !== "high",
      requiredApprover: input.privacyRisk === "high" ? "privacy-reviewer" : "data-steward"
    },
    {
      gate: "security-gate-passed",
      passed: input.securityGatePassed,
      requiredApprover: "data-steward"
    },
    {
      gate: "federation-ready",
      passed: input.federationReady,
      requiredApprover: "data-steward"
    },
    {
      gate: "strict-production-validation",
      passed: input.strictValidationProductionPassed === true,
      requiredApprover: "data-steward",
      mode: "required-for-production-publication"
    }
  ];

  const failedRequiredGates = gates.filter((gate) => !gate.passed && gate.gate !== "strict-production-validation");
  const productionOnlyFailed = gates.filter((gate) => !gate.passed && gate.gate === "strict-production-validation");

  return {
    schemaVersion: "sodpub-approval-workflow-state-1.23.0",
    generatedAt: new Date().toISOString(),
    jobId: input.jobId,
    title: input.title,
    state: failedRequiredGates.length === 0 ? "awaiting-final-signoff" : "blocked-for-remediation",
    productionState: gates.every((gate) => gate.passed) ? "production-publication-ready" : "not-production-ready",
    gates,
    failedRequiredGates: failedRequiredGates.map((gate) => gate.gate),
    productionOnlyFailedGates: productionOnlyFailed.map((gate) => gate.gate)
  };
};

export const createPublicationApprovalRecord = (input: ApprovalWorkflowInput) => {
  const state = createApprovalWorkflowState(input);
  return {
    schemaVersion: "sodpub-publication-approval-record-1.23.0",
    generatedAt: new Date().toISOString(),
    jobId: input.jobId,
    title: input.title,
    decision: state.state === "awaiting-final-signoff" ? "manual-signoff-required" : "blocked",
    requiredSignoffs: state.state === "awaiting-final-signoff"
      ? ["data-steward"]
      : Array.from(new Set(state.gates.filter((gate) => !gate.passed).map((gate) => gate.requiredApprover))),
    metrics: {
      qualityBefore: input.qualityBefore.overall,
      qualityAfter: input.qualityAfter.overall,
      qualityDelta: qualityDelta(input),
      validationIssues: input.validationAfter.issues.length,
      privacyRisk: input.privacyRisk,
      securityGatePassed: input.securityGatePassed,
      federationReady: input.federationReady
    },
    signoffPlaceholders: [
      {
        role: "data-steward",
        decision: "pending",
        actor: null,
        timestamp: null,
        rationale: null
      },
      {
        role: "privacy-reviewer",
        decision: input.privacyRisk === "high" ? "pending" : "not-required",
        actor: null,
        timestamp: null,
        rationale: null
      }
    ],
    rule: "No external publication should happen until pending signoffs are completed and preserved in the audit trail."
  };
};

export const createExceptionRequestTemplate = (input: ApprovalWorkflowInput) => {
  const state = createApprovalWorkflowState(input);
  return {
    schemaVersion: "sodpub-exception-request-template-1.23.0",
    generatedAt: new Date().toISOString(),
    jobId: input.jobId,
    failedGates: state.gates.filter((gate) => !gate.passed).map((gate) => gate.gate),
    template: {
      requestedBy: null,
      requestedAt: null,
      affectedGate: null,
      reason: null,
      riskAssessment: null,
      compensatingControl: null,
      expiryDate: null,
      approverRole: null,
      approverName: null,
      approvalDecision: "pending"
    },
    policy: "Exceptions must be explicit, time-bounded, role-approved, and preserved with the evidence package."
  };
};

export const createSignOffChecklist = (input: ApprovalWorkflowInput) => ({
  schemaVersion: "sodpub-signoff-checklist-1.23.0",
  generatedAt: new Date().toISOString(),
  jobId: input.jobId,
  checklist: [
    {
      item: "Improved CSV inspected",
      requiredRole: "data-steward",
      required: true,
      evidence: "improved/dataset_improved.csv"
    },
    {
      item: "Review decisions inspected",
      requiredRole: "data-steward",
      required: true,
      evidence: "provenance/review-decision-ledger.json"
    },
    {
      item: "Validation results inspected",
      requiredRole: "data-steward",
      required: true,
      evidence: "validation/strict-validation-gate.json"
    },
    {
      item: "Privacy risk inspected",
      requiredRole: input.privacyRisk === "high" ? "privacy-reviewer" : "data-steward",
      required: true,
      evidence: "privacy/privacy-risk-assessment.json"
    },
    {
      item: "Security gate inspected",
      requiredRole: "data-steward",
      required: true,
      evidence: "security/security-review-gate.json"
    },
    {
      item: "Publication target checked",
      requiredRole: "data-steward",
      required: true,
      evidence: "connectors/connector-publication-safety-matrix.json"
    },
    {
      item: "Evidence package checksum verified",
      requiredRole: "auditor",
      required: false,
      evidence: "checksums-sha256.txt"
    }
  ]
});
