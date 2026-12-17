import { readFile } from "node:fs/promises";
import path from "node:path";
import { createPipelinePaths, loadManifest, publicationNeedsInspection, type LocalOperationPage, type PublicationWorkflowObservation, type PublicationWorkflowStage, type PublicationWorkflowTarget, type SodpubJobManifest } from "@sodpub/core";
import { metadataHash, readPublicationMetadataState } from "./officialMetadataValidation.js";
import { withMetadataLock } from "./metadataMutation.js";
import { readFinalPublicationDecision, readSignoffState } from "./signoff.js";
import { readCkanPreviewFromLockedJob } from "./ckan.js";
import { readPiveauPreviewFromLockedJob } from "./piveau.js";

type Access = PublicationWorkflowObservation["access"];
const stagesAfterReview: Array<PublicationWorkflowStage["id"]> = ["metadata", "privacy", "approval", "package", "publication"];
const destination = { processing: "execution", review: "review", metadata: "metadata", privacy: "approvals", approval: "approvals", package: "package", publication: "ckan" } as const;
const dependencies = { processing: [], review: ["processing"], metadata: ["review"], privacy: ["metadata"], approval: ["metadata", "privacy"], package: ["review"], publication: ["metadata", "approval"] } satisfies Record<PublicationWorkflowStage["id"], PublicationWorkflowStage["id"][]>;
const stage = (id: PublicationWorkflowStage["id"], status: PublicationWorkflowStage["status"], reasons: string[] = [], evidence: string[] = []): PublicationWorkflowStage => ({ id, status, reasons, evidence, dependsOn: dependencies[id], destination: destination[id] });

async function optionalRecord(jobDir: string, relative: string): Promise<Record<string, unknown> | null> {
  try {
    const value: unknown = JSON.parse(await readFile(path.join(jobDir, relative), "utf8"));
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid workflow evidence");
    return value as Record<string, unknown>;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

function observation(manifest: SodpubJobManifest, access: Access): PublicationWorkflowObservation {
  const complete = manifest.status === "completed";
  const awaiting = manifest.status === "awaiting_review";
  const stopped = ["paused", "cancelled", "failed"].includes(manifest.status);
  return {
    schemaVersion: "sodpub-publication-workflow-1", jobId: manifest.jobId, jobStatus: manifest.status,
    observedAt: new Date().toISOString(), revision: "",
    stages: [stage("processing", complete || awaiting || manifest.status === "running" ? "complete" : stopped ? "stopped" : "active", [], ["manifest.json"]),
      stage("review", complete ? "complete" : awaiting ? "action-required" : stopped ? "stopped" : manifest.status === "running" ? "active" : "waiting", [], ["provenance/review-decisions.json"]),
      ...stagesAfterReview.map(id => stage(id, "waiting", ["csv-review-required"]))],
    next: awaiting ? "review" : complete ? "metadata" : "execution",
    targets: ["ckan", "piveau"].map(id => ({ id, status: "waiting", revision: null, reasons: ["csv-review-required"] }) as PublicationWorkflowTarget),
    approval: null, package: null, access,
    limitations: { observationOnly: true, portalStatus: "not-queried", packageIntegrity: "retained-assessment-only",
      privacy: "risk-dependent-role-signoff-not-legal-certification", ownership: "single-api-process" }
  };
}

function seal(result: PublicationWorkflowObservation, operations?: LocalOperationPage) {
  if (operations) {
    result.operationsObservedAt = operations.observedAt;
    const archive = operations.items.find(item => item.record.jobId === result.jobId && item.record.kind === 'archive-create')?.record;
    if (archive) result.archival = { operationId: archive.operationId, phase: archive.phase, releaseId: archive.operationId,
      receiptSha256: archive.result?.archive?.receiptSha256 ?? null, archiveSha256: archive.result?.archive?.archiveSha256 ?? null };
    const rdf = operations.items.find(item => item.record.jobId === result.jobId && item.record.kind === 'instance-rdf-export')?.record;
    if (rdf) result.rdf = { operationId: rdf.operationId, phase: rdf.phase, revision: rdf.input.rdf!.revision,
      turtleSha256: rdf.result?.rdf?.turtleSha256 ?? null, evidenceSha256: rdf.result?.rdf?.evidenceSha256 ?? null };
    const composition = operations.items.find(item => item.record.jobId === result.jobId && item.record.kind === 'composed-rdf-retain')?.record;
    if (composition) result.composition = { operationId: composition.operationId, phase: composition.phase, revision: composition.input.composition!.revision,
      nquadsSha256: composition.result?.composition?.entry.nquadsSha256 ?? null, receiptSha256: composition.result?.composition?.entry.receiptSha256 ?? null };
    for (const target of result.targets) {
      const records = operations.items.map(item => item.record).filter(record => record.jobId === result.jobId && record.kind === target.id + '-publication');
      const record = records.find(publicationNeedsInspection) ?? records[0];
      if (!record) continue;
      const inspectionRequired = publicationNeedsInspection(record);
      target.operation = { operationId: record.operationId, phase: record.phase, outcome: record.result?.publication?.outcome ?? null,
        sourceCurrent: target.revision ? target.revision === record.input.publication?.revision : null, inspectionRequired };
      if (inspectionRequired) {
        target.status = 'blocked'; target.reasons.push('publication-inspection-required');
        const publication = result.stages.find(value => value.id === 'publication')!;
        if (!publication.reasons.includes('publication-inspection-required')) publication.reasons.push('publication-inspection-required');
      }
      if (record.phase === 'queued' || record.phase === 'running') { target.status = 'waiting'; target.reasons.push('publication-operation-pending'); }
    }
    // A preflight-ready destination may have become blocked by its retained uncertain attempt.
    // Keep activity/unknown dependent gates intact while post-processing owns the job lock.
    const blockedAttempt = result.targets.find(target => target.operation?.inspectionRequired);
    const publication = result.stages.find(value => value.id === 'publication')!;
    if (blockedAttempt && !publication.reasons.some(reason => ['post-processing-pending', 'referenced-rdf-operation-pending', 'operation-coordinator-unavailable'].includes(reason))) {
      const ready = result.targets.find(target => target.status === 'ready');
      publication.status = ready ? 'action-required' : result.targets.some(target => target.status === 'unknown') ? 'unknown' : 'blocked';
      publication.destination = ready?.id ?? blockedAttempt.id;
      publication.reasons = [ready ? 'publication-not-observed' : 'portal-preflight-required', 'publication-inspection-required'];
      if (result.next === 'ckan' || result.next === 'piveau') result.next = publication.destination;
    }
  }
  // Observation time is not a semantic revision. This revision never authorizes a mutation.
  const { observedAt: _time, operationsObservedAt: _operationsTime, revision: _revision, ...content } = result;
  result.revision = metadataHash(JSON.stringify(content));
  return result;
}

/** Never wait behind a running computation merely to show its lifecycle. Completed jobs are read under the mutation lock. */
export async function readPublicationWorkflow(dataDir: string, jobId: string, access: Access, observeOperations?: () => LocalOperationPage) {
  const manifest = await loadManifest(dataDir, jobId);
  const operations = observeOperations?.();
  if (manifest.status !== "completed") return seal(observation(manifest, access), operations);
  const active = operations?.items.find(item => item.record.jobId === jobId && ['queued', 'running'].includes(item.record.phase))?.record;
  const referenced = Boolean(operations?.dependencies?.length);
  if (active || referenced || operations?.healthy === false) {
    // Pending post-processing may hold the job lock across remote calls. Report activity without waiting behind it.
    const result = observation(manifest, access);
    const activeStage = active?.kind === 'metadata-validation' || active?.kind === 'instance-rdf-export' || active?.kind === 'composed-rdf-retain' ? 'metadata' : active?.kind === 'package-refresh' || active?.kind === 'archive-create' ? 'package' : active ? 'publication' : null;
    const reason = active ? 'post-processing-pending' : referenced ? 'referenced-rdf-operation-pending' : 'operation-coordinator-unavailable';
    result.stages = result.stages.map(value => stagesAfterReview.includes(value.id) ? stage(value.id, value.id === activeStage ? 'active' : 'unknown', [reason]) : value);
    if (active?.kind === 'archive-create') result.stages.find(value => value.id === 'package')!.destination = 'archives';
    if (active?.kind === 'instance-rdf-export') result.stages.find(value => value.id === 'metadata')!.destination = 'rdf';
    if (active?.kind === 'composed-rdf-retain') result.stages.find(value => value.id === 'metadata')!.destination = 'composition';
    if (active?.kind === 'distribution-upload') result.stages.find(value => value.id === 'publication')!.destination = 'operations';
    result.targets = result.targets.map(target => ({ ...target, status: active || referenced ? 'waiting' : 'unknown', reasons: [reason] }));
    result.next = active?.kind === 'distribution-upload' ? 'operations' : active?.kind === 'composed-rdf-retain' ? 'composition' : active?.kind === 'instance-rdf-export' ? 'rdf' : active?.kind === 'archive-create' ? 'archives' : !active && referenced ? 'operations' : activeStage === 'publication' ? active?.kind === 'ckan-publication' ? 'ckan' : 'piveau' : activeStage === 'package' ? 'package' : 'metadata';
    return seal(result, operations);
  }
  const jobDir = createPipelinePaths(dataDir, jobId).jobDir;
  return withMetadataLock(jobDir, async () => {
    const result = observation(await loadManifest(dataDir, jobId), access);
    if (result.jobStatus !== "completed") return seal(result, operations);
    const replace = (value: PublicationWorkflowStage) => { result.stages[result.stages.findIndex(s => s.id === value.id)] = value; };
    let metadata: Awaited<ReturnType<typeof readPublicationMetadataState>> | undefined;
    let finalDecision: Awaited<ReturnType<typeof readFinalPublicationDecision>> | undefined;
    try {
      metadata = await readPublicationMetadataState(jobDir);
      const reasons = [
        ...metadata.completenessReport.missingRequiredFields.map(field => `metadata-field:${field}`),
        ...(metadata.draft.reviewed ? [] : ["metadata-review-required"]),
        ...(metadata.officialValidation.current && metadata.officialValidation.conforms ? [] : [`official-validation:${metadata.officialValidation.status}`]),
        ...(metadata.semanticMappingIntegrity.current ? [] : ["semantic-mapping-stale"])
      ];
      replace(stage("metadata", metadata.approvalState.readyForHarvesting ? "complete" : "action-required", reasons,
        ["metadata-stewardship/publication-metadata-draft.json", "validation/official-dcat-validation.json"]));
    } catch { replace(stage("metadata", "unknown", ["metadata-evidence-unavailable"])); }

    try {
      const state = await readSignoffState(jobDir, metadata);
      if (state.jobId !== jobId || !Array.isArray(state.requiredRoles) || state.requiredRoles.length === 0) throw new Error("Invalid signoff identity or policy");
      const invalidRoles = new Set([...state.validation.missingRoles, ...state.validation.blockingRoles, ...state.validation.missingRationaleRoles, ...state.validation.staleRoles, ...state.validation.unverifiedRoles, ...state.validation.sharedReviewerRoles]);
      result.approval = { draftRevision: state.draftRevision, reviewRevision: state.reviewRevision, metadataReady: state.metadataReady,
        requiredRoles: state.requiredRoles, ready: state.metadataReady && state.validation.valid,
        records: state.records.map(record => ({ role: record.role, decision: record.decision, actor: record.actor, timestamp: record.timestamp,
          rationale: record.rationale, verifiedActor: record.verifiedActor ?? null, current: record.decision === "approved" && !invalidRoles.has(record.role) })) };
      const privacyRequired = state.requiredRoles.includes("privacy-reviewer");
      const privacyRecord = result.approval.records.find(record => record.role === "privacy-reviewer");
      replace(stage("privacy", !privacyRequired ? "not-required" : privacyRecord?.current ? "complete" : state.metadataReady ? "action-required" : "blocked",
        privacyRequired ? privacyRecord?.current ? [] : ["privacy-role-signoff-required"] : ["privacy-role-not-required-by-retained-policy"], ["approval/signoff-ledger.json"]));
      const approvalReasons = [
        ...state.validation.missingRoles.map(role => `missing-signoff:${role}`),
        ...state.validation.blockingRoles.map(role => `blocking-signoff:${role}`),
        ...state.validation.missingRationaleRoles.map(role => `missing-rationale:${role}`),
        ...state.validation.staleRoles.map(role => `stale-signoff:${role}`),
        ...state.validation.unverifiedRoles.map(role => `unverified-signoff:${role}`),
        ...state.validation.sharedReviewerRoles.map(role => `distinct-reviewer-required:${role}`),
        ...(state.metadataReady ? [] : ["metadata-official-validation-required"])
      ];
      replace(stage("approval", result.approval.ready ? "complete" : state.metadataReady ? "action-required" : "blocked", approvalReasons, ["approval/signoff-ledger.json"]));
      result.access.signoffRoles = state.requiredRoles.filter(role => !access.enforced || access.roles.includes("admin") || access.roles.includes(role));
      finalDecision = await readFinalPublicationDecision(jobDir, state);
    } catch {
      replace(stage("privacy", "unknown", ["approval-evidence-unavailable"]));
      replace(stage("approval", "unknown", ["approval-evidence-unavailable"]));
    }

    try {
      const status = await optionalRecord(jobDir, "package-refresh/package-refresh-status.json");
      const validation = await optionalRecord(jobDir, "package-refresh/package-integrity-validation-state.json");
      result.package = { stale: typeof status?.stale === "boolean" ? status.stale : null,
        valid: typeof validation?.valid === "boolean" ? validation.valid : null,
        refreshedAt: typeof status?.refreshedAt === "string" ? status.refreshedAt : null,
        reason: typeof status?.reason === "string" ? status.reason : null };
      const ready = result.package.stale === false && result.package.valid === true;
      replace(stage("package", ready ? "complete" : status && validation ? "action-required" : "unknown",
        ready ? [] : [status?.stale === true ? "package-stale" : "package-assessment-required"],
        ["package-refresh/package-refresh-status.json", "package-refresh/package-integrity-validation-state.json"]));
    } catch { replace(stage("package", "unknown", ["package-evidence-unavailable"])); }

    // These are the same preflight implementations used by the real publishers; no remote calls.
    for (const id of ["ckan", "piveau"] as const) {
      try {
        const preview = id === "ckan" ? await readCkanPreviewFromLockedJob(jobDir, finalDecision) : await readPiveauPreviewFromLockedJob(jobDir, finalDecision);
        result.targets[result.targets.findIndex(target => target.id === id)] = { id, status: preview.readyForPublication ? "ready" : "blocked", revision: preview.revision, reasons: preview.blockingReasons };
      } catch {
        result.targets[result.targets.findIndex(target => target.id === id)] = { id, status: "unknown", revision: null, reasons: [`${id}-preview-unavailable`] };
      }
    }
    const readyTarget = result.targets.find(target => target.status === "ready");
    replace({ ...stage("publication", readyTarget ? "action-required" : result.targets.some(target => target.status === "unknown") ? "unknown" : "blocked",
      readyTarget ? ["publication-not-observed"] : ["portal-preflight-required"], ["approval/signoff-ledger.json"]), destination: readyTarget?.id ?? "ckan" });
    const nextStage = result.stages.find(s => ["unknown", "action-required", "blocked"].includes(s.status) && s.id !== "package" && s.id !== "publication");
    // A stale ZIP does not block portals whose actual policies publish selected resources/RDF.
    result.next = nextStage?.destination ?? readyTarget?.id ?? (result.stages.find(s => s.id === "package")?.status !== "complete" ? "package" : "ckan");
    return seal(result, operations);
  });
}
