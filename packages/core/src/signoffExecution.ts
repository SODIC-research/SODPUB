export type SignoffDecision = "approved" | "rejected" | "requires-changes" | "pending";

export type SignoffRecord = {
  role: string;
  actor: string | null;
  decision: SignoffDecision;
  rationale: string | null;
  timestamp: string | null;
};

export type SignoffInput = {
  jobId: string;
  privacyRisk: string;
  approvalState: string;
  productionState: string;
};

const requiredRolesFor = (privacyRisk: string) => {
  const roles = ["data-steward"];
  if (privacyRisk === "high") roles.push("privacy-reviewer");
  return roles;
};

export const createSignoffLedger = (input: SignoffInput) => {
  const records: SignoffRecord[] = requiredRolesFor(input.privacyRisk).map((role) => ({
    role,
    actor: null,
    decision: "pending",
    rationale: null,
    timestamp: null
  }));

  return {
    schemaVersion: "sodpub-signoff-ledger-1.24.0",
    generatedAt: new Date().toISOString(),
    jobId: input.jobId,
    requiredRoles: requiredRolesFor(input.privacyRisk),
    records,
    policy: "Signoffs are append/update records. Rejections and requires-changes decisions block final publication."
  };
};

export const createSignoffApiContract = () => ({
  schemaVersion: "sodpub-signoff-api-contract-1.24.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/approval/signoffs",
      purpose: "Read the current signoff ledger, draftRevision and recomputed validation including staleRoles."
    },
    {
      method: "POST",
      path: "/api/jobs/:jobId/approval/signoff",
      purpose: "Record or update a role-based signoff decision.",
      body: {
        role: "data-steward|privacy-reviewer|admin",
        actor: "string",
        decision: "approved|rejected|requires-changes",
        rationale: "string",
        draftRevision: "optional SHA-256 revision returned by the signoff or publication-metadata endpoint",
        reviewRevision: "optional SHA-256 binding the displayed ledger, draft and validated metadata; the workbench always supplies it"
      }
    }
  ],
  requirements: [
    "The job must be completed before signoffs are accepted.",
    "A rationale is required for each non-pending decision.",
    "The role must match the authenticated role header or be admin in production deployments.",
    "API publication requires approvals bound to the current validated draft, both RDF files and official profile lock; legacy or pre-validation approvals require renewal.",
    "A supplied stale draftRevision returns HTTP 409 without changing the ledger. Clients should always supply the revision they reviewed.",
    "A supplied stale reviewRevision returns HTTP 409 without changing the ledger, including another role's decision or a changed current metadata binding. Legacy callers omitting this token retain their existing behavior.",
    "Superseded decisions are retained in the local ledger history; this is not an immutable audit archive.",
    "Every signoff mutation should be written to the audit event log."
  ]
});

export const createApprovalAuditPolicy = () => ({
  schemaVersion: "sodpub-approval-audit-policy-1.24.0",
  generatedAt: new Date().toISOString(),
  auditEvents: [
    {
      eventType: "approval.signoff.recorded",
      requiredPayload: ["role", "actor", "decision", "rationale"]
    },
    {
      eventType: "approval.signoff.rejected",
      requiredPayload: ["role", "actor", "rationale"]
    },
    {
      eventType: "approval.final_decision.updated",
      requiredPayload: ["readyForPublication", "blockingReasons"]
    }
  ],
  retentionRule: "Approval audit events should be retained at least as long as the evidence package and any linked portal publication remain available.",
  evidenceRule: "The signoff ledger and approval audit policy must be preserved in the evidence package."
});

export const createSignoffValidationReport = (ledger: ReturnType<typeof createSignoffLedger>) => {
  const records = ledger.records;
  const missing = records.filter((record) => record.decision === "pending");
  const blocking = records.filter((record) => record.decision === "rejected" || record.decision === "requires-changes");
  const missingRationale = records.filter((record) => record.decision !== "pending" && (!record.rationale || record.rationale.trim().length === 0));

  return {
    schemaVersion: "sodpub-signoff-validation-report-1.24.0",
    generatedAt: new Date().toISOString(),
    jobId: ledger.jobId,
    valid: missing.length === 0 && blocking.length === 0 && missingRationale.length === 0,
    missingRoles: missing.map((record) => record.role),
    blockingRoles: blocking.map((record) => record.role),
    missingRationaleRoles: missingRationale.map((record) => record.role)
  };
};

export const createFinalPublicationDecision = (input: SignoffInput, ledger: ReturnType<typeof createSignoffLedger>) => {
  const validation = createSignoffValidationReport(ledger);
  const gateAllowsPublication = input.approvalState === "awaiting-final-signoff";
  const readyForPublication = gateAllowsPublication && validation.valid;

  return {
    schemaVersion: "sodpub-final-publication-decision-1.24.0",
    generatedAt: new Date().toISOString(),
    jobId: input.jobId,
    readyForPublication,
    publicationMode: input.productionState === "production-publication-ready" ? "production" : "research-controlled",
    blockingReasons: [
      ...(gateAllowsPublication ? [] : ["approval-workflow-state-blocked"]),
      ...validation.missingRoles.map((role) => `missing-signoff:${role}`),
      ...validation.blockingRoles.map((role) => `blocking-signoff:${role}`),
      ...validation.missingRationaleRoles.map((role) => `missing-rationale:${role}`)
    ],
    recommendation: readyForPublication
      ? "All required signoffs are present. Controlled publication can proceed according to connector safety policies."
      : "Publication must wait until approval workflow and signoff issues are resolved."
  };
};
