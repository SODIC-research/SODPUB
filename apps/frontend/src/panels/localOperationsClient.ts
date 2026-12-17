import type { LocalOperationKind } from '../../../../packages/core/src/localOperations.js';
import { LOCAL_OPERATION_KINDS, isPublicationOperation } from '../../../../packages/core/src/localOperations.js';
import { isLocalOperationObservation, isLocalOperationPreview, operationUuid } from './localOperationObservations.js';
import { normalizeCombinedGraphPolicy, type CombinedGraphPolicy } from '../../../../packages/core/src/combinedGraphPolicy.js';
import { normalizeLocalOperationCompositionSelection, sameLocalOperationCompositionSelection, type LocalOperationCompositionSelection } from '../../../../packages/core/src/localOperationComposition.js';
import { isPublicRdfSelection, publicRdfSelection, samePublicRdfSelection, type PublicRdfSelection } from '../../../../packages/core/src/publicRdfDistribution.js';
import { readWorkbenchDraftBytes } from './workbenchDraftClient.js';

async function readOperationResponse(response: Response, signal: AbortSignal): Promise<unknown> {
  try { return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await readWorkbenchDraftBytes(response, response.ok ? 256 * 1024 : 4096, signal, true))); }
  catch { return null; }
}

export type PendingOperation = { operationId: string; kind: LocalOperationKind; revision: string; actor: string; rationale: string; confirmed: true;
  retryOf?: string; acknowledgeUncertain?: boolean; draftRevision?: string; publicationRevision?: string; archivalRevision?: string; rdfRevision?: string; graphPolicy?: CombinedGraphPolicy;
  compositionRevision?: string; composition?: LocalOperationCompositionSelection; publicRdf?: PublicRdfSelection };
export const pendingOperationKey = (jobBase: string, principalId?: string) => 'sodpub-operation-intent-1:' + JSON.stringify([jobBase, principalId ?? 'asserted']);
export function readPendingOperation(key: string): PendingOperation | null {
  const raw = sessionStorage.getItem(key); if (!raw) return null;
  if (raw.length > 10000) throw new Error('operations.pendingInvalid');
  let value: PendingOperation;
  try { value = JSON.parse(raw) as PendingOperation; } catch { throw new Error('operations.pendingInvalid'); }
  if (!value || !operationUuid(value.operationId) || !LOCAL_OPERATION_KINDS.includes(value.kind)
    || (isPublicationOperation(value.kind) && (typeof value.publicationRevision !== 'string' || !/^[a-f0-9]{64}$/.test(value.publicationRevision)))
    || (value.kind === 'archive-create' && (typeof value.archivalRevision !== 'string' || !/^[a-f0-9]{64}$/.test(value.archivalRevision)))
    || (value.kind === 'instance-rdf-export' && (typeof value.rdfRevision !== 'string' || !/^[a-f0-9]{64}$/.test(value.rdfRevision)))
    || (value.kind === 'composed-rdf-retain' && (typeof value.compositionRevision !== 'string' || !/^[a-f0-9]{64}$/.test(value.compositionRevision)))
    || !/^[a-f0-9]{64}$/.test(value.revision) || typeof value.actor !== 'string' || typeof value.rationale !== 'string' || value.confirmed !== true) throw new Error('operations.pendingInvalid');
  try {
    if (value.publicRdf !== undefined && (value.kind !== 'distribution-upload' || !isPublicRdfSelection(value.publicRdf))) throw new Error();
    if (JSON.stringify(normalizeCombinedGraphPolicy(value.graphPolicy)) !== JSON.stringify(value.graphPolicy) || (value.kind !== 'instance-rdf-export' && value.graphPolicy !== undefined)) throw new Error();
    if (value.kind === 'composed-rdf-retain') {
      const selected = value.composition!, normalized = normalizeLocalOperationCompositionSelection(selected.jobIds[0], selected);
      if (!sameLocalOperationCompositionSelection(selected, normalized) || Object.values(selected.policy).some(flag => flag !== true)) throw new Error();
    } else if (value.composition !== undefined || value.compositionRevision !== undefined) throw new Error();
  } catch { throw new Error('operations.pendingInvalid'); }
  return value;
}
export async function sendOperation(jobBase: string, headers: Record<string, string>, request: PendingOperation, key: string, signal?: AbortSignal) {
  // If this copy cannot be retained, do not send a mutation that cannot be reconciled after a lost response.
  if (signal?.aborted) throw new Error('operations.failed');
  sessionStorage.setItem(key, JSON.stringify(request));
  const requestSignal = signal ? AbortSignal.any([signal, AbortSignal.timeout(120_000)]) : AbortSignal.timeout(120_000);
  const response = await fetch(jobBase + '/operations', { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, cache: 'no-store', redirect: 'error',
    signal: requestSignal, body: JSON.stringify(request) });
  const result = await readOperationResponse(response, requestSignal);
  if (requestSignal.aborted) throw new Error('operations.failed');
  if (!response.ok) {
    // Keep unknown/503 outcomes for explicit lookup/reconciliation. Do not automatically repeat a command.
    if ([400, 403, 409, 413].includes(response.status)) sessionStorage.removeItem(key);
    throw new Error(result && typeof result === 'object' && 'error' in result && result.error === 'publication-inspection-required' ? 'operations.inspectionRequired' : response.status === 409 ? 'operations.conflict' : 'operations.failed');
  }
  if (!isLocalOperationObservation(result) || result.record.operationId !== request.operationId || result.record.jobId !== jobBase.split('/').pop()
    || result.record.kind !== request.kind || result.record.revision !== request.revision || result.record.actor !== request.actor.trim() || result.record.rationale !== request.rationale.trim()
    || !samePublicRdfSelection(result.record.input.publicRdf, request.publicRdf)
    || result.record.retryOf !== (request.retryOf ?? null) || result.record.uncertaintyAcknowledged !== (request.acknowledgeUncertain === true)
    || isPublicationOperation(request.kind) && result.record.input.publication?.revision !== request.publicationRevision
    || request.kind === 'archive-create' && result.record.input.archival?.revision !== request.archivalRevision
    || request.kind === 'instance-rdf-export' && (result.record.input.rdf?.revision !== request.rdfRevision || JSON.stringify(result.record.input.rdf?.graphPolicy) !== JSON.stringify(request.graphPolicy))
    || request.kind === 'composed-rdf-retain' && (result.record.input.composition?.revision !== request.compositionRevision || !request.composition
      || !sameLocalOperationCompositionSelection(result.record.input.composition!, request.composition))) throw new Error('operations.failed');
  sessionStorage.removeItem(key); return result;
}
export async function enqueueLocalOperation(jobBase: string, headers: Record<string, string>, input: {
  kind: LocalOperationKind; actor: string; rationale: string; expectedDraftRevision?: string; expectedPublicationRevision?: string; expectedArchivalRevision?: string; expectedRdfRevision?: string; graphPolicy?: CombinedGraphPolicy; retryOf?: string; acknowledgeUncertain?: boolean;
  expectedCompositionRevision?: string; composition?: LocalOperationCompositionSelection; publicRdf?: PublicRdfSelection;
}, principalId?: string, signal?: AbortSignal) {
  const key = pendingOperationKey(jobBase, principalId);
  if (readPendingOperation(key)) throw new Error('operations.pendingExists');
  const graphPolicy = normalizeCombinedGraphPolicy(input.graphPolicy);
  const composition = input.kind === 'composed-rdf-retain' ? normalizeLocalOperationCompositionSelection(jobBase.split('/').pop()!, input.composition) : undefined;
  if (input.publicRdf !== undefined && (input.kind !== 'distribution-upload' || !isPublicRdfSelection(input.publicRdf))) throw new Error('operations.conflict');
  const query = new URLSearchParams({ kind: input.kind, ...(input.publicRdf ? { publicRdf: JSON.stringify(input.publicRdf) } : {}), ...(graphPolicy ? { graphPolicy: JSON.stringify(graphPolicy) } : {}), ...(composition ? { composition: JSON.stringify(composition) } : {}) });
  const requestSignal = signal ? AbortSignal.any([signal, AbortSignal.timeout(120_000)]) : AbortSignal.timeout(120_000);
  const response = await fetch(jobBase + '/operations/preview?' + query, { headers, cache: 'no-store', redirect: 'error', signal: requestSignal });
  if (!response.ok) { await response.body?.cancel().catch(() => undefined); throw new Error(response.status === 409 ? 'operations.conflict' : 'operations.failed'); }
  const preview = await readOperationResponse(response, requestSignal);
  if (requestSignal.aborted) throw new Error('operations.failed');
  if (!isLocalOperationPreview(preview) || preview.jobId !== jobBase.split('/').pop() || preview.kind !== input.kind) throw new Error('operations.failed');
  if (!samePublicRdfSelection(input.publicRdf, preview.publicRdf)) throw new Error('operations.conflict');
  if (!preview.ready) throw new Error(preview.reasons.includes('publication-inspection-required') ? 'operations.inspectionRequired' : 'operations.notReady');
  if (input.expectedDraftRevision !== undefined && input.expectedDraftRevision !== preview.draftRevision) throw new Error('operations.conflict');
  if (isPublicationOperation(input.kind) && (!preview.publication || (input.expectedPublicationRevision !== undefined && input.expectedPublicationRevision !== preview.publication.revision))) throw new Error('operations.conflict');
  if (input.kind === 'archive-create' && (!preview.archival || (input.expectedArchivalRevision !== undefined && input.expectedArchivalRevision !== preview.archival.revision))) throw new Error('operations.conflict');
  if (input.kind === 'instance-rdf-export' && (!preview.rdf || (input.expectedRdfRevision !== undefined && input.expectedRdfRevision !== preview.rdf.revision)
    || JSON.stringify(graphPolicy) !== JSON.stringify(preview.rdf.graphPolicy))) throw new Error('operations.conflict');
  if (input.kind === 'composed-rdf-retain' && (!preview.composition || (input.expectedCompositionRevision !== undefined && input.expectedCompositionRevision !== preview.composition.revision)
    || !sameLocalOperationCompositionSelection(composition!, preview.composition))) throw new Error('operations.conflict');
  return sendOperation(jobBase, headers, { operationId: crypto.randomUUID(), kind: input.kind, revision: preview.revision,
    actor: input.actor.trim(), rationale: input.rationale.trim(), confirmed: true, draftRevision: preview.draftRevision,
    ...(preview.publication ? { publicationRevision: preview.publication.revision } : {}),
    ...(preview.publicRdf ? { publicRdf: publicRdfSelection(preview.publicRdf) } : {}),
    ...(preview.archival ? { archivalRevision: preview.archival.revision } : {}),
    ...(preview.rdf ? { rdfRevision: preview.rdf.revision, ...(preview.rdf.graphPolicy ? { graphPolicy: preview.rdf.graphPolicy } : {}) } : {}),
    ...(preview.composition ? { compositionRevision: preview.composition.revision, composition: { jobIds: preview.composition.jobIds, policy: preview.composition.policy } } : {}),
    ...(input.retryOf ? { retryOf: input.retryOf, acknowledgeUncertain: input.acknowledgeUncertain === true } : {}) }, key, signal);
}
