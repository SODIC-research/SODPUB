import path from 'node:path';
import { lstat, mkdir, readdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { WORKBENCH_DRAFT_KINDS, WORKBENCH_DRAFT_LIMITS as limits, isVerifiedActor, isWorkbenchDraftData, workbenchDraftJson, loadManifest,
  type CsvReviewDraftData, type MappingDraftData, type WorkbenchDraftContext, type WorkbenchDraftData, type WorkbenchDraftKind,
  type WorkbenchDraftObservation, type WorkbenchDraftOwner, type WorkbenchDraftRecord, type VerifiedActor } from '@sodpub/core';
import type { WorkbenchDraftDownload, WorkbenchDraftInventory, WorkbenchDraftInventoryItem } from '@sodpub/core';
import { archiveDigest, archiveJobPaths, readArchiveJson, requireArchiveDirectory, validArchiveDigest, validArchiveId } from './archivalFiles.js';
import { withMetadataLock } from './metadataMutation.js';
import { readSemanticMappingsUnlocked } from './semanticMappings.js';
import { writeDurableJson } from './durableJson.js';
import { MODELING_DRAFT_KINDS, isModelingDraftData, type ModelingDraftKind } from '@sodpub/core';
import { loadRowSubjectContextUnlocked, readRowPropertyOptionsUnlocked } from './rowSubjectModels.js';
import { readRowRelationOptionsUnlocked } from './rowRelations.js';
import { readNestedResourceOptionsUnlocked } from './nestedResources.js';
import { readNestedRelationOptionsUnlocked } from './nestedRelations.js';

export class WorkbenchDraftError extends Error {
  constructor(public code: string, public status = 409) { super(code); }
}
type Audit = { recordEvent(event: { jobId: string; eventType: string; payload?: Record<string, unknown> }): Promise<unknown> };
type Owner = { owner: WorkbenchDraftOwner; verifiedActor?: VerifiedActor };
const missing = (error: unknown) => (error as NodeJS.ErrnoException).code === 'ENOENT';
const digestRecord = (record: WorkbenchDraftRecord) => archiveDigest(JSON.stringify(record));
const ownerName = (owner: WorkbenchDraftOwner) => owner.scope === 'personal-account' ? 'principal-' + owner.id : 'installation';

async function context(dataDir: string, jobId: string, jobDir: string, kind: WorkbenchDraftKind) {
  try {
    const manifest = await loadManifest(dataDir, jobId);
    if (kind === 'csv-review') {
      const read = await readArchiveJson(path.join(jobDir, 'provenance', 'suggestions.json'));
      if (!Array.isArray(read.value)) throw new Error();
      const suggestions = read.value as Array<{ id: string }>;
      return { public: { revision: archiveDigest(JSON.stringify(suggestions)), available: true, editable: manifest.status === 'awaiting_review',
        reason: manifest.status === 'awaiting_review' ? null : 'draft-review-not-open' } satisfies WorkbenchDraftContext, suggestions };
    }
    if (kind === 'metadata') {
      const read = await readArchiveJson(path.join(jobDir, 'metadata-stewardship', 'publication-metadata-draft.json'));
      return { public: { revision: read.sha256, available: true, editable: manifest.status === 'completed',
        reason: manifest.status === 'completed' ? null : 'draft-initial-processing-required' } satisfies WorkbenchDraftContext };
    }
    if (manifest.status !== 'completed') return { public: { revision: null, available: true, editable: false, reason: 'draft-initial-processing-required' } satisfies WorkbenchDraftContext };
    if (kind === 'row-model' || kind === 'target-relation') {
      const { state } = await loadRowSubjectContextUnlocked(jobDir);
      const editable = kind === 'row-model' || Boolean(state.current?.model.valid && !state.stale);
      return { public: { revision: state.revision, available: true, editable, reason: editable ? null : 'draft-model-context-unavailable' } satisfies WorkbenchDraftContext,
        modeling: { columns: state.columns.length, activeKeys: [] as string[], classKeys: state.classes.map(entry => JSON.stringify([entry.importId, entry.iri])) } };
    }
    if (kind === 'literal-mapping' || kind === 'row-relation') {
      const options = kind === 'literal-mapping' ? await readRowPropertyOptionsUnlocked(jobDir) : await readRowRelationOptionsUnlocked(jobDir);
      return { public: { revision: options.revision, available: true, editable: true, reason: null } satisfies WorkbenchDraftContext,
        modeling: { columns: options.columns.length, activeKeys: [] as string[], classKeys: [] as string[] } };
    }
    if (kind === 'child-model' || kind === 'child-relation') {
      const options = kind === 'child-model' ? await readNestedResourceOptionsUnlocked(jobDir) : await readNestedRelationOptionsUnlocked(jobDir);
      const available = Boolean(options.context && options.revision);
      return { public: { revision: options.revision, available, editable: available, reason: available ? null : 'draft-model-context-unavailable' } satisfies WorkbenchDraftContext,
        modeling: { columns: options.context?.columns.length ?? 0, activeKeys: options.active.map(entry => entry.definition.key), classKeys: [] as string[] } };
    }
    const mapping = await readSemanticMappingsUnlocked(jobDir);
    return { public: { revision: mapping.revision, available: true, editable: !mapping.importedMappingCount,
      reason: mapping.importedMappingCount ? 'draft-curated-mapper-unavailable' : null } satisfies WorkbenchDraftContext, mapping };
  } catch { return { public: { revision: null, available: false, editable: false, reason: 'draft-context-unavailable' } satisfies WorkbenchDraftContext }; }
}

function validateAgainstContext(kind: WorkbenchDraftKind, data: WorkbenchDraftData, current: Awaited<ReturnType<typeof context>>) {
  if (MODELING_DRAFT_KINDS.includes(kind as ModelingDraftKind)) {
    const model = current.modeling;
    if (!model || !isModelingDraftData(kind as ModelingDraftKind, data, model.columns)) throw new WorkbenchDraftError('draft-model-fields-do-not-match', 422);
    if ('classKey' in data && data.classKey && !model.classKeys.includes(data.classKey)
      || 'editingKey' in data && data.editingKey && !model.activeKeys.includes(data.editingKey)) throw new WorkbenchDraftError('draft-model-fields-do-not-match', 422);
    return;
  }
  if (kind === 'csv-review') {
    const draft = data as CsvReviewDraftData, suggestions = current.suggestions;
    if (!suggestions || Object.keys(draft).length !== suggestions.length || suggestions.some(row => !Object.hasOwn(draft, row.id))) throw new WorkbenchDraftError('draft-decisions-do-not-match', 422);
  } else if (kind === 'mapping') {
    const draft = data as MappingDraftData, state = current.mapping;
    if (!state || draft.decisions.length !== state.suggestions.mappings.length) throw new WorkbenchDraftError('draft-columns-do-not-match', 422);
    const types = draft.datatypeOverrides ?? state.datatypeOverrides;
    if (state.suggestions.mappings.some(original => {
      const column = state.datatypeOptions[original.columnIndex][types[original.columnIndex] === 'string' ? 'text' : 'automatic'];
      const decision = draft.decisions.find(entry => entry.columnIndex === column.columnIndex);
      return !decision || (decision.decision === 'accepted' && !column.eligibleTermIds.some(id => id === decision.termId));
    })) throw new WorkbenchDraftError('draft-columns-do-not-match', 422);
  }
}

async function readRecord(root: string, jobId: string, kind: WorkbenchDraftKind, owner: WorkbenchDraftOwner) {
  const store = path.join(root, 'workbench-drafts'), directory = path.join(store, ownerName(owner)), file = path.join(directory, kind + '.json');
  for (const dir of [store, directory]) try { await requireArchiveDirectory(dir); } catch (error) { if (missing(error)) return { record: null, file, store, directory }; throw error; }
  try {
    const stat = await lstat(file); if (stat.size > limits.recordBytes) throw new Error();
    const read = await readArchiveJson(file, limits.recordBytes), wrapper = read.value as { schemaVersion: string; sha256: string; record: WorkbenchDraftRecord };
    const record = wrapper?.record;
    if (read.bytes > limits.recordBytes || wrapper.schemaVersion !== 'sodpub-workbench-draft-store-1' || !record || wrapper.sha256 !== digestRecord(record)
      || record.schemaVersion !== 'sodpub-workbench-draft-1' || record.jobId !== jobId || record.kind !== kind
      || record.owner?.scope !== owner.scope || record.owner.id !== owner.id || !validArchiveId(record.version) || !validArchiveId(record.requestId)
      || !validArchiveDigest(record.requestSha256) || !Number.isFinite(Date.parse(record.updatedAt)) || !['save', 'delete'].includes(record.action)
      || (record.action === 'delete' ? record.data !== null || record.contextRevision !== null : !validArchiveDigest(record.contextRevision) || !isWorkbenchDraftData(kind, record.data))
      || (owner.scope === 'personal-account' && (!isVerifiedActor(record.verifiedActor) || record.verifiedActor.principalId !== owner.id))) throw new Error();
    if (record.requestSha256 !== archiveDigest(workbenchDraftJson({ jobId, kind, owner, action: record.action, data: record.data, contextRevision: record.contextRevision }))) throw new Error();
    return { record, file, store, directory };
  } catch (error) { if (missing(error)) return { record: null, file, store, directory }; throw new WorkbenchDraftError('draft-record-unavailable', 503); }
}

async function capacity(store: string) {
  let bytes = 0, entries = 0;
  const owners = await readdir(store, { withFileTypes: true });
  if (owners.length > limits.owners) throw new WorkbenchDraftError('draft-owner-limit', 413);
  for (const owner of owners) {
    if (!owner.isDirectory() || owner.isSymbolicLink() || !(owner.name === 'installation' || (owner.name.startsWith('principal-') && validArchiveId(owner.name.slice(10))))) throw new WorkbenchDraftError('draft-store-unavailable', 503);
    for (const file of await readdir(path.join(store, owner.name), { withFileTypes: true })) {
      if (++entries > limits.entries || !file.isFile() || file.isSymbolicLink() || !WORKBENCH_DRAFT_KINDS.some(kind => file.name === kind + '.json')) throw new WorkbenchDraftError('draft-store-unavailable', 503);
      const stat = await lstat(path.join(store, owner.name, file.name));
      if (!stat.isFile() || stat.isSymbolicLink() || stat.size > limits.recordBytes) throw new WorkbenchDraftError('draft-store-unavailable', 503);
      bytes += stat.size; if (bytes > limits.jobBytes) throw new WorkbenchDraftError('draft-capacity-limit', 413);
    }
  }
  return { bytes, entries, owners: owners.length };
}

export function createWorkbenchDrafts(deps: { dataDir: string; audit: Audit }) {
  const observation = (record: WorkbenchDraftRecord | null, jobId: string, kind: WorkbenchDraftKind, owner: WorkbenchDraftOwner, current: WorkbenchDraftContext): WorkbenchDraftObservation => {
    const value = { schemaVersion: 'sodpub-workbench-draft-observation-1' as const, jobId, kind, owner, record, context: current,
      current: Boolean(record?.data && current.available && current.editable && record.contextRevision === current.revision), limits };
    return { ...value, revision: archiveDigest(JSON.stringify(value)) };
  };
  const guard = (jobId: string, kind: WorkbenchDraftKind, who: Owner) => {
    if (!validArchiveId(jobId) || !WORKBENCH_DRAFT_KINDS.includes(kind)) throw new WorkbenchDraftError('draft-invalid-id', 400);
    if (who.owner.scope === 'personal-account' && (!validArchiveId(who.owner.id) || !isVerifiedActor(who.verifiedActor) || who.verifiedActor.principalId !== who.owner.id)) throw new WorkbenchDraftError('draft-personal-identity-required', 403);
  };
  return {
    /** Read fixed checkpoint files only, without waiting behind source/target computation locks. */
    async inventory(jobId: string, who: Owner): Promise<WorkbenchDraftInventory> {
      guard(jobId, 'csv-review', who);
      const paths = await archiveJobPaths(deps.dataDir, jobId);
      const items: WorkbenchDraftInventoryItem[] = [], counts = { saved: 0, deleted: 0, empty: 0, unavailable: 0 };
      for (const kind of WORKBENCH_DRAFT_KINDS) {
        let item: WorkbenchDraftInventoryItem;
        try {
          const { record } = await readRecord(paths.root, jobId, kind, who.owner);
          item = record ? { kind, state: record.data === null ? 'deleted' : 'saved', version: record.version, updatedAt: record.updatedAt, contextRevision: record.contextRevision }
            : { kind, state: 'empty', version: null, updatedAt: null, contextRevision: null };
        } catch { item = { kind, state: 'unavailable', version: null, updatedAt: null, contextRevision: null }; }
        items.push(item); counts[item.state]++;
      }
      const content = { schemaVersion: 'sodpub-workbench-draft-inventory-1' as const, jobId, owner: who.owner, items, counts,
        limitations: { sourceContext: 'not-checked' as const, approval: 'not-granted' as const, consistency: 'per-record-observations' as const } };
      return { ...content, observedAt: new Date().toISOString(), revision: archiveDigest(workbenchDraftJson(content)) };
    },
    /** Export exactly the selected saved version, even when domain context is unavailable or busy. */
    async savedDownload(jobId: string, kind: WorkbenchDraftKind, who: Owner, expectedVersion: unknown) {
      guard(jobId, kind, who);
      if (!validArchiveId(expectedVersion)) throw new WorkbenchDraftError('draft-version-required', 400);
      const paths = await archiveJobPaths(deps.dataDir, jobId), { record } = await readRecord(paths.root, jobId, kind, who.owner);
      if (!record?.data) throw new WorkbenchDraftError('draft-saved-copy-unavailable', 404);
      if (record.version !== expectedVersion) throw new WorkbenchDraftError('draft-checkpoint-changed', 409);
      const file: WorkbenchDraftDownload = { schemaVersion: 'sodpub-workbench-draft-download-1', jobId, kind,
        contextRevision: record.contextRevision, savedAt: record.updatedAt, data: record.data };
      const bytes = Buffer.from(JSON.stringify(file, null, 2) + '\n', 'utf8');
      if (bytes.length > limits.downloadBytes) throw new WorkbenchDraftError('draft-data-limit', 413);
      return { bytes, sha256: archiveDigest(bytes), version: record.version };
    },
    async read(jobId: string, kind: WorkbenchDraftKind, who: Owner) {
      guard(jobId, kind, who); const paths = await archiveJobPaths(deps.dataDir, jobId);
      return withMetadataLock(paths.lockDir, async () => {
        const saved = await readRecord(paths.root, jobId, kind, who.owner);
        const current = await context(deps.dataDir, jobId, paths.jobDir, kind);
        return observation(saved.record, jobId, kind, who.owner, current.public);
      });
    },
    async write(jobId: string, kind: WorkbenchDraftKind, who: Owner, expected: unknown, body: { requestId?: unknown; contextRevision?: unknown; data?: unknown }, action: 'save' | 'delete') {
      guard(jobId, kind, who);
      if (typeof expected !== 'string' || !/^"[a-f0-9]{64}"$/.test(expected)) throw new WorkbenchDraftError('draft-precondition-required', 428);
      if (!validArchiveId(body?.requestId)) throw new WorkbenchDraftError('draft-request-id-required', 400);
      if (action === 'save' && (!validArchiveDigest(body.contextRevision) || !isWorkbenchDraftData(kind, body.data))) throw new WorkbenchDraftError('draft-data-invalid', 422);
      const data = action === 'save' ? body.data as WorkbenchDraftData : null, contextRevision = action === 'save' ? body.contextRevision as string : null;
      if (Buffer.byteLength(JSON.stringify(data)) > limits.dataBytes) throw new WorkbenchDraftError('draft-data-limit', 413);
      const requestSha256 = archiveDigest(workbenchDraftJson({ jobId, kind, owner: who.owner, action, data, contextRevision }));
      const paths = await archiveJobPaths(deps.dataDir, jobId);
      return withMetadataLock(paths.lockDir, async () => {
        const saved = await readRecord(paths.root, jobId, kind, who.owner);
        const current = await context(deps.dataDir, jobId, paths.jobDir, kind);
        if (saved.record && saved.record.requestId === body.requestId) {
          if (saved.record.requestSha256 !== requestSha256) throw new WorkbenchDraftError('draft-request-conflict', 409);
          return { ...observation(saved.record, jobId, kind, who.owner, current.public), reused: true };
        }
        if (expected.slice(1, -1) !== observation(saved.record, jobId, kind, who.owner, current.public).revision) throw new WorkbenchDraftError('draft-write-conflict', 412);
        if (action === 'save') {
          if (!current.public.available || !current.public.editable || current.public.revision !== contextRevision) throw new WorkbenchDraftError('draft-context-changed', 409);
          validateAgainstContext(kind, data!, current);
          if (kind === 'target-relation' && data && 'targetJobId' in data && data.targetJobId === jobId) throw new WorkbenchDraftError('draft-model-fields-do-not-match', 422);
        }
        await mkdir(saved.store, { recursive: true, mode: 0o700 }); await requireArchiveDirectory(saved.store);
        const used = await capacity(saved.store);
        let oldBytes = 0, newOwner = false, newEntry = false;
        try { oldBytes = (await lstat(saved.file)).size; } catch (error) { if (!missing(error)) throw error; newEntry = true; }
        if (newEntry && used.entries >= limits.entries) throw new WorkbenchDraftError('draft-capacity-limit', 413);
        try { await requireArchiveDirectory(saved.directory); } catch (error) { if (!missing(error)) throw error; newOwner = true; }
        if (newOwner && used.owners >= limits.owners) throw new WorkbenchDraftError('draft-owner-limit', 413);
        const record: WorkbenchDraftRecord = { schemaVersion: 'sodpub-workbench-draft-1', jobId, kind, owner: who.owner, version: randomUUID(),
          updatedAt: new Date().toISOString(), contextRevision, data, action, requestId: body.requestId as string, requestSha256,
          ...(who.verifiedActor ? { verifiedActor: who.verifiedActor } : {}) };
        const wrapper = { schemaVersion: 'sodpub-workbench-draft-store-1', sha256: digestRecord(record), record };
        const bytes = Buffer.byteLength(JSON.stringify(wrapper, null, 2));
        if (bytes > limits.recordBytes || used.bytes - oldBytes + bytes > limits.jobBytes) throw new WorkbenchDraftError('draft-capacity-limit', 413);
        await mkdir(saved.directory, { recursive: true, mode: 0o700 }); await requireArchiveDirectory(saved.directory);
        await writeDurableJson(saved.file, wrapper);
        let auditRecorded = true;
        try { await deps.audit.recordEvent({ jobId, eventType: 'workbench_draft.' + (action === 'save' ? 'saved' : 'deleted'), payload: {
          kind, owner: who.owner, version: record.version, requestId: record.requestId, recordSha256: digestRecord(record), verifiedActor: who.verifiedActor ?? null
        } }); } catch { auditRecorded = false; }
        return { ...observation(record, jobId, kind, who.owner, current.public), reused: false, auditRecorded };
      });
    }
  };
}
