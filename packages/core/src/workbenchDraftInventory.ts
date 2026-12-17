import { WORKBENCH_DRAFT_KINDS, type WorkbenchDraftKind, type WorkbenchDraftOwner } from './workbenchDrafts.js';

export const WORKBENCH_DRAFT_INVENTORY_STATES = ['saved', 'deleted', 'empty', 'unavailable'] as const;
export type WorkbenchDraftInventoryState = typeof WORKBENCH_DRAFT_INVENTORY_STATES[number];
export type WorkbenchDraftInventoryItem = {
  kind: WorkbenchDraftKind; state: WorkbenchDraftInventoryState;
  version: string | null; updatedAt: string | null; contextRevision: string | null;
};
export type WorkbenchDraftInventory = {
  schemaVersion: 'sodpub-workbench-draft-inventory-1'; jobId: string; owner: WorkbenchDraftOwner;
  observedAt: string; revision: string; items: WorkbenchDraftInventoryItem[];
  counts: Record<WorkbenchDraftInventoryState, number>;
  limitations: { sourceContext: 'not-checked'; approval: 'not-granted'; consistency: 'per-record-observations' };
};

const object = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const keys = (v: Record<string, unknown>, names: readonly string[]) => Object.keys(v).length === names.length && names.every(name => Object.hasOwn(v, name));
const uuid = (v: unknown) => typeof v === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(v);
const hash = (v: unknown) => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
const time = (v: unknown) => typeof v === 'string' && v.length <= 40 && Number.isFinite(Date.parse(v));

/** Metadata-only observation. A saved item is never a claim of current context or domain approval. */
export function isWorkbenchDraftInventory(v: unknown): v is WorkbenchDraftInventory {
  if (!object(v) || !keys(v, ['schemaVersion', 'jobId', 'owner', 'observedAt', 'revision', 'items', 'counts', 'limitations'])
    || v.schemaVersion !== 'sodpub-workbench-draft-inventory-1' || !uuid(v.jobId) || !time(v.observedAt) || !hash(v.revision)
    || !object(v.owner) || !keys(v.owner, ['scope', 'id'])
    || !(v.owner.scope === 'personal-account' && uuid(v.owner.id) || v.owner.scope === 'installation-shared' && v.owner.id === 'installation')
    || !Array.isArray(v.items) || v.items.length !== WORKBENCH_DRAFT_KINDS.length || !object(v.counts)
    || !keys(v.counts, WORKBENCH_DRAFT_INVENTORY_STATES) || !object(v.limitations)
    || !keys(v.limitations, ['sourceContext', 'approval', 'consistency']) || v.limitations.sourceContext !== 'not-checked'
    || v.limitations.approval !== 'not-granted' || v.limitations.consistency !== 'per-record-observations') return false;
  const counts = { saved: 0, deleted: 0, empty: 0, unavailable: 0 };
  for (let i = 0; i < v.items.length; i++) {
    const item: unknown = v.items[i];
    if (!object(item) || !keys(item, ['kind', 'state', 'version', 'updatedAt', 'contextRevision']) || item.kind !== WORKBENCH_DRAFT_KINDS[i]
      || !WORKBENCH_DRAFT_INVENTORY_STATES.includes(item.state as WorkbenchDraftInventoryState)) return false;
    const state = item.state as WorkbenchDraftInventoryState;
    if (state === 'saved' || state === 'deleted') {
      if (!uuid(item.version) || !time(item.updatedAt) || (state === 'saved' ? !hash(item.contextRevision) : item.contextRevision !== null)) return false;
    } else if (item.version !== null || item.updatedAt !== null || item.contextRevision !== null) return false;
    counts[state]++;
  }
  return WORKBENCH_DRAFT_INVENTORY_STATES.every(state => v.counts && (v.counts as Record<string, unknown>)[state] === counts[state]);
}
