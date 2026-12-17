import { createModelingTemplate, MODELING_TEMPLATE_LIMITS } from '../../../../packages/core/src/modelingTemplates.js';
import { isModelingDraftData, type ModelingDraftKind } from '../../../../packages/core/src/modelingDrafts.js';
import { WORKBENCH_DRAFT_LIMITS, type WorkbenchDraftOwner } from '../../../../packages/core/src/workbenchDrafts.js';
import { jobInventoryId } from '../../../../packages/core/src/jobInventoryProtocol.js';
import { fetchApiJson } from '../apiJsonRead.js';
import { fetchWorkspaceJob } from '../jobInventoryClient.js';

const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const hash = (value: unknown): value is string => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const ownerMatches = (value: unknown, expected: WorkbenchDraftOwner) => object(value) && value.scope === expected.scope && value.id === expected.id;

/** Read one current checkpoint for the same access owner; do not apply or save model input. */
export async function readSavedModelingTemplate(apiBase: string, sourceJobId: string, targetJobId: string, kind: ModelingDraftKind,
  owner: WorkbenchDraftOwner, headers: Record<string, string>, signal: AbortSignal) {
  if (!jobInventoryId(sourceJobId) || !jobInventoryId(targetJobId) || sourceJobId === targetJobId) throw new Error('modeling-source-invalid');
  const job = await fetchWorkspaceJob(apiBase, sourceJobId, headers, signal);
  if (job.status !== 'completed') throw new Error('modeling-source-not-completed');
  const sourceBase = `${apiBase}/api/jobs/${sourceJobId}`;
  const readCheckpoint = async () => {
    const value = await fetchApiJson(sourceBase + '/drafts/' + kind, headers, signal, WORKBENCH_DRAFT_LIMITS.recordBytes);
    if (!object(value) || value.schemaVersion !== 'sodpub-workbench-draft-observation-1' || value.jobId !== sourceJobId
      || value.kind !== kind || value.current !== true || !hash(value.revision) || !ownerMatches(value.owner, owner)
      || !object(value.context) || value.context.available !== true || value.context.editable !== true || !hash(value.context.revision)
      || !object(value.record) || value.record.schemaVersion !== 'sodpub-workbench-draft-1' || value.record.jobId !== sourceJobId
      || value.record.kind !== kind || value.record.action !== 'save' || !ownerMatches(value.record.owner, owner)
      || value.record.contextRevision !== value.context.revision || typeof value.record.version !== 'string' || !value.record.version) throw new Error('modeling-source-checkpoint-unavailable');
    return { revision: value.revision, contextRevision: value.context.revision, version: value.record.version, data: value.record.data };
  };
  const before = await readCheckpoint();
  const rows = await fetchApiJson(sourceBase + '/row-subject-model', headers, signal, WORKBENCH_DRAFT_LIMITS.recordBytes);
  if (!object(rows) || rows.schemaVersion !== 'sodpub-row-subject-state-1' || !Array.isArray(rows.columns)
    || rows.columns.length > MODELING_TEMPLATE_LIMITS.columns) throw new Error('modeling-source-columns-unavailable');
  const columns = rows.columns.map((column, index) => {
    if (!object(column) || column.columnIndex !== index || typeof column.name !== 'string' || column.name.length > MODELING_TEMPLATE_LIMITS.label) throw new Error('modeling-source-columns-unavailable');
    return column.name;
  });
  const after = await readCheckpoint();
  if (before.revision !== after.revision || before.version !== after.version || before.contextRevision !== after.contextRevision
    || !isModelingDraftData(kind, before.data, columns.length)) throw new Error('modeling-source-changed');
  const template = createModelingTemplate(kind, before.data, columns, { jobId: sourceJobId, contextRevision: before.contextRevision });
  const bytes = new TextEncoder().encode(JSON.stringify(template, null, 2) + '\n');
  if (bytes.length > MODELING_TEMPLATE_LIMITS.fileBytes) throw new Error('modeling-source-too-large');
  signal.throwIfAborted();
  return { name: `${job.title || job.originalFileName || sourceJobId} (${sourceJobId})`, bytes };
}
