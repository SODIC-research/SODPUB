import { useEffect, useState } from "react";
import type { PublicationWorkflowObservation } from "../../../../packages/core/src/publicationWorkflow.js";
import { readWorkbenchDraftBytes } from './workbenchDraftClient.js';

const record = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === "object" && !Array.isArray(value);
const strings = (value: unknown): value is string[] => Array.isArray(value) && value.every(item => typeof item === "string");
const nullableString = (value: unknown) => value === null || typeof value === "string";
const digest = (value: unknown) => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
const stageIds = ["processing", "review", "metadata", "privacy", "approval", "package", "publication"];
const stageStatuses = ["complete", "action-required", "blocked", "active", "waiting", "unknown", "stopped", "not-required"];
const destinations = ["execution", "review", "metadata", "approvals", "package", "archives", "rdf", "composition", "operations", "ckan", "piveau", "distribution", "portal-targets"];

/** An incomplete response must not produce an approval signal or an enabled mutation. */
export function isPublicationWorkflowObservation(value: unknown): value is PublicationWorkflowObservation {
  if (!record(value) || value.schemaVersion !== "sodpub-publication-workflow-1" || typeof value.jobId !== "string"
    || !['created', 'preparing', 'awaiting_review', 'running', 'completed', 'failed', 'paused', 'cancelled'].includes(String(value.jobStatus))
    || typeof value.observedAt !== "string" || !Number.isFinite(Date.parse(value.observedAt))
    || !digest(value.revision) || !(value.next === null || destinations.includes(String(value.next)))) return false;
  if (value.operationsObservedAt !== undefined && (typeof value.operationsObservedAt !== 'string' || !Number.isFinite(Date.parse(value.operationsObservedAt)))) return false;
  if (value.archival !== undefined && (!record(value.archival) || typeof value.archival.operationId !== 'string' || !/^[a-f0-9-]{36}$/.test(value.archival.operationId)
    || value.archival.releaseId !== value.archival.operationId || !['queued', 'running', 'succeeded', 'failed', 'interrupted', 'cancelled'].includes(String(value.archival.phase))
    || !(value.archival.receiptSha256 === null || digest(value.archival.receiptSha256)) || !(value.archival.archiveSha256 === null || digest(value.archival.archiveSha256)))) return false;
  if (value.rdf !== undefined && (!record(value.rdf) || typeof value.rdf.operationId !== 'string' || !/^[a-f0-9-]{36}$/.test(value.rdf.operationId)
    || !['queued', 'running', 'succeeded', 'failed', 'interrupted', 'cancelled'].includes(String(value.rdf.phase)) || !digest(value.rdf.revision)
    || !(value.rdf.turtleSha256 === null || digest(value.rdf.turtleSha256)) || !(value.rdf.evidenceSha256 === null || digest(value.rdf.evidenceSha256)))) return false;
  if (value.composition !== undefined && (!record(value.composition) || typeof value.composition.operationId !== 'string' || !/^[a-f0-9-]{36}$/.test(value.composition.operationId)
    || !['queued', 'running', 'succeeded', 'failed', 'interrupted', 'cancelled'].includes(String(value.composition.phase)) || !digest(value.composition.revision)
    || !(value.composition.nquadsSha256 === null || digest(value.composition.nquadsSha256)) || !(value.composition.receiptSha256 === null || digest(value.composition.receiptSha256)))) return false;
  if (!Array.isArray(value.stages) || value.stages.length !== 7 || new Set(value.stages.map(stage => record(stage) ? stage.id : null)).size !== 7
    || !value.stages.every(stage => record(stage) && stageIds.includes(String(stage.id)) && stageStatuses.includes(String(stage.status))
      && destinations.includes(String(stage.destination)) && strings(stage.reasons) && strings(stage.evidence)
      && strings(stage.dependsOn) && stage.dependsOn.every(id => stageIds.includes(id)))) return false;
  if (!Array.isArray(value.targets) || value.targets.length !== 2 || new Set(value.targets.map(target => record(target) ? target.id : null)).size !== 2
    || !value.targets.every(target => record(target) && ["ckan", "piveau"].includes(String(target.id)) && ["ready", "blocked", "unknown", "waiting"].includes(String(target.status))
      && strings(target.reasons) && (target.revision === null || digest(target.revision)) && (target.status !== "ready" || (digest(target.revision) && target.reasons.length === 0)))) return false;
  if (value.targets.some(target => {
    const operation = (target as Record<string, unknown>).operation;
    return operation !== undefined && (!record(operation) || typeof operation.operationId !== 'string' || !/^[a-f0-9-]{36}$/.test(operation.operationId)
      || !['queued', 'running', 'succeeded', 'failed', 'interrupted', 'cancelled'].includes(String(operation.phase))
      || ![null, 'completed', 'accepted', 'rejected', 'uncertain'].includes(operation.outcome as string | null)
      || !(operation.sourceCurrent === null || typeof operation.sourceCurrent === 'boolean') || typeof operation.inspectionRequired !== 'boolean');
  })) return false;
  const approval = value.approval;
  if (approval !== null && (!record(approval) || !digest(approval.draftRevision) || !digest(approval.reviewRevision) || typeof approval.metadataReady !== "boolean"
    || typeof approval.ready !== "boolean" || !strings(approval.requiredRoles) || !Array.isArray(approval.records)
    || !approval.records.every(row => record(row) && typeof row.role === "string" && ["approved", "rejected", "requires-changes", "pending"].includes(String(row.decision))
      && nullableString(row.actor) && nullableString(row.rationale) && nullableString(row.timestamp) && typeof row.current === "boolean"))) return false;
  const pkg = value.package;
  if (pkg !== null && (!record(pkg) || !(pkg.stale === null || typeof pkg.stale === "boolean") || !(pkg.valid === null || typeof pkg.valid === "boolean")
    || !nullableString(pkg.refreshedAt) || !nullableString(pkg.reason))) return false;
  return record(value.access) && typeof value.access.enforced === "boolean" && strings(value.access.roles) && strings(value.access.signoffRoles)
    && typeof value.access.refreshPackage === "boolean" && typeof value.access.publishTargets === "boolean"
    && record(value.limitations) && value.limitations.observationOnly === true && value.limitations.portalStatus === "not-queried"
    && value.limitations.packageIntegrity === 'retained-assessment-only'
    && value.limitations.privacy === 'risk-dependent-role-signoff-not-legal-certification' && value.limitations.ownership === 'single-api-process';
}

/** Read-only, bounded live observation; its revision never authorizes a mutation. */
export async function fetchPublicationWorkflow(jobBase: string, headers: Record<string, string>, signal: AbortSignal) {
  const response = await fetch(jobBase + '/workflow', { headers, cache: 'no-store', redirect: 'error', signal });
  if (response.status === 401 || response.status === 403) {
    await response.body?.cancel().catch(() => undefined); throw new Error('workflow.denied');
  }
  const bytes = await readWorkbenchDraftBytes(response, 256 * 1024, signal);
  const data: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  if (!isPublicationWorkflowObservation(data) || data.jobId !== jobBase.split('/').at(-1)) throw new Error('Invalid workflow observation');
  return data;
}

export function usePublicationWorkflow(jobBase: string | null, status: string | undefined, requestHeaders: Record<string, string>, revision: string, dirty: boolean, postProcessingPending = false) {
  const [reload, setReload] = useState(0);
  const [remote, setRemote] = useState<{ key: string; data?: PublicationWorkflowObservation; error?: true } | null>(null);
  const headersKey = JSON.stringify(requestHeaders);
  const key = JSON.stringify([jobBase, status, headersKey, revision, reload, postProcessingPending]);
  useEffect(() => {
    if (!jobBase || dirty) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = async () => {
      try {
        const data = await fetchPublicationWorkflow(jobBase, JSON.parse(headersKey), AbortSignal.any([controller.signal, AbortSignal.timeout(30_000)]));
        if (!controller.signal.aborted) setRemote({ key, data });
      } catch { if (!controller.signal.aborted) setRemote({ key, error: true }); }
      finally {
        if (!controller.signal.aborted && (status === "preparing" || status === "running" || postProcessingPending)) timer = setTimeout(load, 5000);
      }
    };
    void load();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [jobBase, status, key, headersKey, dirty]);
  const current = !dirty && remote?.key === key ? remote : null;
  return { data: current?.data ?? null, error: current?.error ?? false, loading: Boolean(jobBase && !dirty && !current),
    refresh: () => setReload(value => value + 1) };
}
