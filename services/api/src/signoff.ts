import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { metadataHash, readPublicationMetadataState } from "./officialMetadataValidation.js";
import { MetadataRevisionConflict, withMetadataLock } from "./metadataMutation.js";
import { markPackageStale } from "./packageRefresh.js";
import { isVerifiedActor, principalActor, type VerifiedActor } from "@sodpub/core";
import { reviewerIdentityPolicy } from "./auth.js";

export type ApiSignoffDecision = "approved" | "rejected" | "requires-changes";

export type SignoffMetadataBinding = {
  draftSha256: string;
  dcatSha256: string;
  dcatApDeSha256: string;
  profileLockSha256: string;
};

export type ApiSignoffRecord = {
  role: string;
  actor: string | null;
  decision: "approved" | "rejected" | "requires-changes" | "pending";
  rationale: string | null;
  timestamp: string | null;
  metadataBinding?: SignoffMetadataBinding | null;
  verifiedActor?: VerifiedActor | null;
};

export type ApiSignoffLedger = {
  schemaVersion: string;
  generatedAt: string;
  jobId: string;
  requiredRoles: string[];
  records: ApiSignoffRecord[];
  policy: string;
  history?: ApiSignoffRecord[];
};

const allowedDecisions = new Set(["approved", "rejected", "requires-changes"]);
export class PublicationNotReadyError extends Error {}
export class ReviewerIdentityConflict extends Error {}

const bindingFor = (metadata: Awaited<ReturnType<typeof readPublicationMetadataState>>): SignoffMetadataBinding | null => {
  const official = metadata.officialValidation;
  if (!metadata.approvalState.readyForHarvesting || !official.current || !official.dcatSha256 || !official.assessment) return null;
  return {
    draftSha256: metadata.draftRevision,
    dcatSha256: official.dcatSha256,
    dcatApDeSha256: official.assessment.input.sha256,
    profileLockSha256: official.assessment.profileLockSha256
  };
};

const bindingMatches = (recorded: SignoffMetadataBinding | null | undefined, current: SignoffMetadataBinding | null) =>
  Boolean(recorded && current && recorded.draftSha256 === current.draftSha256 && recorded.dcatSha256 === current.dcatSha256
    && recorded.dcatApDeSha256 === current.dcatApDeSha256 && recorded.profileLockSha256 === current.profileLockSha256);

export const readSignoffLedger = async (jobDir: string): Promise<ApiSignoffLedger> => {
  const ledgerPath = path.join(jobDir, "approval", "signoff-ledger.json");
  return JSON.parse(await readFile(ledgerPath, "utf-8")) as ApiSignoffLedger;
};

/** A supplied metadata observation must be read under the same job mutation lock. */
export const readSignoffState = async (jobDir: string, observedMetadata?: Awaited<ReturnType<typeof readPublicationMetadataState>>) => {
  const ledgerBytes = await readFile(path.join(jobDir, "approval", "signoff-ledger.json"));
  const ledger = JSON.parse(ledgerBytes.toString("utf8")) as ApiSignoffLedger;
  const metadata = observedMetadata ?? await readPublicationMetadataState(jobDir);
  const binding = bindingFor(metadata);
  return {
    ...ledger,
    draftRevision: metadata.draftRevision,
    metadataReady: metadata.approvalState.readyForHarvesting,
    officialValidationStatus: metadata.officialValidation.status,
    reviewRevision: metadataHash(JSON.stringify({ ledgerSha256: metadataHash(ledgerBytes), draftRevision: metadata.draftRevision, binding, identityPolicy: reviewerIdentityPolicy() })),
    validation: createSignoffValidation(ledger, binding)
  };
};

export const recordSignoff = async (
  jobDir: string,
  input: { role: string; actor: string; decision: string; rationale: string; draftRevision?: unknown; reviewRevision?: unknown; verifiedActor?: VerifiedActor }
) => withMetadataLock(jobDir, async () => {
  if (![input.role, input.actor, input.decision, input.rationale].every((value) => typeof value === "string" && value.trim())) {
    throw new Error("role, actor, decision, and rationale are required");
  }
  if (!allowedDecisions.has(input.decision)) {
    throw new Error("decision must be approved, rejected, or requires-changes");
  }
  if (reviewerIdentityPolicy().requireVerified && (!isVerifiedActor(input.verifiedActor) || input.actor !== principalActor(input.verifiedActor))) throw new Error("Authenticated reviewer identity required");

  const current = await readSignoffState(jobDir);
  const { draftRevision: _draft, metadataReady: _ready, officialValidationStatus: _official, reviewRevision: _review, validation: _validation, ...ledger } = current;
  if (input.reviewRevision !== undefined && input.reviewRevision !== current.reviewRevision) {
    throw new MetadataRevisionConflict("Approval evidence or another role's decision changed. Reload before recording a signoff.");
  }
  const roleAllowed = ledger.requiredRoles.includes(input.role) || input.role === "admin";
  if (!roleAllowed) {
    throw new Error(`Role ${input.role} is not required for this signoff ledger`);
  }
  if (reviewerIdentityPolicy().distinctReviewers && input.decision === "approved" && ledger.requiredRoles.includes(input.role)
    && input.verifiedActor && ledger.records.some(record => record.role !== input.role && ledger.requiredRoles.includes(record.role) && record.decision === "approved"
      && isVerifiedActor(record.verifiedActor) && record.verifiedActor.principalId === input.verifiedActor!.principalId)) {
    throw new ReviewerIdentityConflict("A different authenticated reviewer must approve the other required role.");
  }

  const metadata = await readPublicationMetadataState(jobDir);
  if (input.draftRevision !== undefined && input.draftRevision !== metadata.draftRevision) {
    throw new MetadataRevisionConflict("Metadata changed since it was loaded. Reload before recording a signoff.");
  }

  const now = new Date().toISOString();
  const existing = ledger.records.find((record) => record.role === input.role);
  const nextRecord: ApiSignoffRecord = {
    role: input.role,
    actor: input.actor,
    decision: input.decision as ApiSignoffDecision,
    rationale: input.rationale,
    timestamp: now,
    // Decisions may be recorded before validation, but such approvals cannot authorize publication.
    metadataBinding: bindingFor(metadata),
    verifiedActor: input.verifiedActor ?? null
  };

  if (existing) {
    if (existing.decision !== "pending") ledger.history = [...(ledger.history ?? []), { ...existing }];
    Object.assign(existing, nextRecord);
  } else {
    ledger.records.push(nextRecord);
  }
  ledger.generatedAt = now;

  await markPackageStale(jobDir, "approval signoff recorded");
  await writeFile(path.join(jobDir, "approval", "signoff-ledger.json"), JSON.stringify(ledger, null, 2), "utf-8");
  const finalDecision = await refreshFinalPublicationDecision(jobDir);
  return { ledger, validation: finalDecision.signoffValidation, finalDecision };
});

/** Supplied signoff state is for read-only aggregation under the same job mutation lock. */
export const readFinalPublicationDecision = async (jobDir: string, observedSignoffs?: Awaited<ReturnType<typeof readSignoffState>>) => {
  const ledger = observedSignoffs ?? await readSignoffState(jobDir);
  const validation = ledger.validation;
  const readyForPublication = validation.valid && ledger.metadataReady;
  return {
    schemaVersion: "sodpub-final-publication-decision-1.24.0",
    generatedAt: new Date().toISOString(),
    jobId: ledger.jobId,
    readyForPublication,
    metadataReady: ledger.metadataReady,
    officialValidationStatus: ledger.officialValidationStatus,
    signoffValidation: validation,
    publicationMode: "research-controlled",
    blockingReasons: [
      ...validation.missingRoles.map((role) => `missing-signoff:${role}`),
      ...validation.blockingRoles.map((role) => `blocking-signoff:${role}`),
      ...validation.missingRationaleRoles.map((role) => `missing-rationale:${role}`),
      ...validation.staleRoles.map((role) => `stale-signoff:${role}`),
      ...validation.unverifiedRoles.map((role) => `unverified-signoff:${role}`),
      ...validation.sharedReviewerRoles.map((role) => `distinct-reviewer-required:${role}`),
      ...(ledger.metadataReady ? [] : ["metadata-official-validation-required"])
    ],
    recommendation: readyForPublication
      ? "All required signoffs are present. Controlled publication can proceed according to connector safety policies."
      : "Publication must wait until approval workflow and signoff issues are resolved."
  };

};

export const refreshFinalPublicationDecision = async (jobDir: string) => {
  const decision = await readFinalPublicationDecision(jobDir);
  await writeFile(path.join(jobDir, "approval", "signoff-validation-report.json"), JSON.stringify(decision.signoffValidation, null, 2), "utf8");
  await writeFile(path.join(jobDir, "approval", "final-publication-decision.json"), JSON.stringify(decision, null, 2), "utf8");
  return decision;
};

export const createSignoffValidation = (ledger: ApiSignoffLedger, currentBinding: SignoffMetadataBinding | null = null) => {
  const missing = ledger.requiredRoles.filter((role) => !ledger.records.some((record) => record.role === role && record.decision !== "pending"));
  const blocking = ledger.records.filter((record) => record.decision === "rejected" || record.decision === "requires-changes");
  const missingRationale = ledger.records.filter((record) => record.decision !== "pending" && (!record.rationale || record.rationale.trim().length === 0));
  const stale = ledger.records.filter((record) => record.decision === "approved" && !bindingMatches(record.metadataBinding, currentBinding));
  const identityPolicy = reviewerIdentityPolicy();
  const verified = (record: ApiSignoffRecord) => isVerifiedActor(record.verifiedActor) && record.actor === principalActor(record.verifiedActor)
    && (record.verifiedActor.roles.includes("admin") || record.verifiedActor.roles.some(role => role === record.role));
  const allApproved = ledger.records.filter(record => record.decision === "approved");
  const approved = allApproved.filter(record => ledger.requiredRoles.includes(record.role));
  const unverifiedRoles = identityPolicy.requireVerified ? allApproved.filter(record => !verified(record)).map(record => record.role) : [];
  const sharedReviewerRoles = identityPolicy.distinctReviewers ? approved.filter(record => verified(record)
    && approved.some(other => other.role !== record.role && verified(other) && other.verifiedActor!.principalId === record.verifiedActor!.principalId)).map(record => record.role) : [];

  return {
    schemaVersion: "sodpub-signoff-validation-report-1.24.0",
    generatedAt: new Date().toISOString(),
    jobId: ledger.jobId,
    valid: ledger.requiredRoles.length > 0 && missing.length === 0 && blocking.length === 0 && missingRationale.length === 0 && stale.length === 0 && unverifiedRoles.length === 0 && sharedReviewerRoles.length === 0,
    identityPolicy, unverifiedRoles, sharedReviewerRoles,
    missingRoles: missing,
    blockingRoles: blocking.map((record) => record.role),
    missingRationaleRoles: missingRationale.map((record) => record.role),
    staleRoles: stale.map((record) => record.role)
  };
};
