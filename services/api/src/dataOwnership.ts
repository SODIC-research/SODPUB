import path from 'node:path';
import { hostname } from 'node:os';
import { randomUUID } from 'node:crypto';
import { lstat, mkdir, open, readdir, realpath, unlink } from 'node:fs/promises';
import { API_DATA_OWNERSHIP_LIMITS as limits, SODPUB_VERSION, type ApiDataOwnerRecord, type ApiDataOwnershipObservation } from '@sodpub/core';
import { archiveDigest, readArchiveJson, requireArchiveDirectory, validArchiveDigest, validArchiveId } from './archivalFiles.js';
import { writeDurableJson } from './durableJson.js';

const ownerName = '.api-owner.json', maintenanceName = '.api-owner-maintenance.json', recoveryName = '.api-owner-recoveries';
const missing = (error: unknown) => (error as NodeJS.ErrnoException).code === 'ENOENT';
const exists = (error: unknown) => (error as NodeJS.ErrnoException).code === 'EEXIST';
export class DataOwnershipError extends Error {
  constructor(public code: string) { super(code + (code === 'data-owner-restore-incomplete'
    ? '. Inspect with manageDataSnapshots.js inspect-restore; keep the partial directory offline and restore into a new directory. See docs/architecture/api-data-snapshots.md.'
    : '. Inspect ownership with manageDataOwnership.js; see docs/architecture/api-data-ownership.md.')); }
}
type Maintenance = { schemaVersion: 'sodpub-api-owner-maintenance-1'; id: string; operation: 'acquire' | 'release' | 'recover'; startedAt: string; pid: number; hostname: string };
type Slot = { state: 'absent' | 'valid' | 'invalid' | 'unsafe' | 'unavailable' | 'oversized'; revision: string | null; bytes: number | null; record: ApiDataOwnerRecord | Maintenance | null; raw: Buffer | null };
const object = (value: unknown): value is Record<string, unknown> => Boolean(value && typeof value === 'object' && !Array.isArray(value));
function validRecord(value: unknown, maintenance: boolean): value is ApiDataOwnerRecord | Maintenance {
  return object(value) && value.schemaVersion === (maintenance ? 'sodpub-api-owner-maintenance-1' : 'sodpub-api-data-owner-1') && validArchiveId(value.id)
    && typeof value.startedAt === 'string' && Number.isFinite(Date.parse(value.startedAt)) && Number.isSafeInteger(value.pid) && Number(value.pid) > 0
    && typeof value.hostname === 'string' && value.hostname.length > 0 && value.hostname.length <= 255
    && (maintenance ? typeof value.operation === 'string' && ['acquire', 'release', 'recover'].includes(value.operation) : typeof value.version === 'string' && value.version.length <= 100)
    && Object.keys(value).every(key => ['schemaVersion', 'id', 'startedAt', 'pid', 'hostname', maintenance ? 'operation' : 'version'].includes(key));
}
async function readSlot(root: string, maintenance: boolean): Promise<Slot> {
  const file = path.join(root, maintenance ? maintenanceName : ownerName);
  try {
    const stat = await lstat(file);
    if (!stat.isFile() || stat.isSymbolicLink()) return { state: 'unsafe', revision: null, bytes: null, record: null, raw: null };
    if (stat.size > limits.fileBytes) return { state: 'oversized', revision: null, bytes: stat.size, record: null, raw: null };
    const handle = await open(file, 'r');
    try {
      const before = await handle.stat();
      if (!before.isFile() || before.size > limits.fileBytes) throw new Error();
      const raw = Buffer.alloc(before.size + 1); let offset = 0;
      while (offset < raw.length) { const chunk = await handle.read(raw, offset, raw.length - offset, offset); if (!chunk.bytesRead) break; offset += chunk.bytesRead; }
      const after = await handle.stat(), current = await lstat(file);
      if (offset !== before.size || after.size !== before.size || after.mtimeMs !== before.mtimeMs || current.isSymbolicLink() || current.ino !== before.ino || current.dev !== before.dev || current.size !== before.size) throw new Error();
      const bytes = raw.subarray(0, offset), revision = archiveDigest(bytes);
      let record: unknown; try { record = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)); } catch { /* Retain bounded malformed bytes for explicit offline inspection. */ }
      return { state: validRecord(record, maintenance) ? 'valid' : 'invalid', revision, bytes: offset, record: validRecord(record, maintenance) ? record : null, raw: bytes };
    } finally { await handle.close(); }
  } catch (error) { return { state: missing(error) ? 'absent' : 'unavailable', revision: null, bytes: null, record: null, raw: null }; }
}
const publicSlot = ({ raw: _raw, ...value }: Slot) => value;
async function inspectRoot(root: string) {
  const owner = await readSlot(root, false), maintenance = await readSlot(root, true);
  const value = { owner: publicSlot(owner), maintenance: publicSlot(maintenance) };
  return { ...value, revision: archiveDigest(JSON.stringify(value)), rawOwner: owner.raw, rawMaintenance: maintenance.raw };
}
async function exclusiveJson(file: string, value: unknown) {
  const body = Buffer.from(JSON.stringify(value, null, 2) + '\n');
  const handle = await open(file, 'wx', 0o600);
  try { await handle.writeFile(body); await handle.sync(); } finally { await handle.close(); }
  return archiveDigest(body);
}
async function maintenance<T>(root: string, operation: Maintenance['operation'], run: () => Promise<T>) {
  const file = path.join(root, maintenanceName);
  const value: Maintenance = { schemaVersion: 'sodpub-api-owner-maintenance-1', id: randomUUID(), operation, startedAt: new Date().toISOString(), pid: process.pid, hostname: hostname() };
  let revision: string | undefined;
  for (let attempt = 0; attempt < 40; attempt++) {
    try { revision = await exclusiveJson(file, value); break; }
    catch (error) { if (!exists(error)) throw error; if (attempt === 39) throw new DataOwnershipError('data-owner-maintenance-present'); await new Promise(resolve => setTimeout(resolve, 50)); }
  }
  try { return await run(); }
  finally {
    const current = await readSlot(root, true);
    if (current.revision !== revision || current.record?.id !== value.id) throw new DataOwnershipError('data-owner-maintenance-changed');
    await unlink(file);
  }
}

/** Acquire before starting any API-owned recovery, background work or monitoring writes. */
export async function acquireApiDataOwnership(dataDir: string) {
  await mkdir(dataDir, { recursive: true, mode: 0o700 });
  const root = await realpath(dataDir); await requireArchiveDirectory(root);
  const owner: ApiDataOwnerRecord = { schemaVersion: 'sodpub-api-data-owner-1', id: randomUUID(), startedAt: new Date().toISOString(), pid: process.pid, hostname: hostname(), version: SODPUB_VERSION };
  const revision = await maintenance(root, 'acquire', async () => {
    const current = await readSlot(root, false);
    if (current.state !== 'absent') throw new DataOwnershipError('data-owner-already-present');
    // Failed offline restores keep this barrier even after a clean owner release.
    try { await lstat(path.join(root, '.api-restore-in-progress.json')); }
    catch (error) { if (missing(error)) return exclusiveJson(path.join(root, ownerName), owner); throw error; }
    throw new DataOwnershipError('data-owner-restore-incomplete');
  });
  let state: ApiDataOwnershipObservation['state'] = 'held', checkedAt = new Date().toISOString(), error: string | null = null;
  let checking: Promise<boolean> | null = null, releasing: Promise<void> | null = null;
  const snapshot = (): ApiDataOwnershipObservation => ({ schemaVersion: 'sodpub-api-data-ownership-observation-1', state, owner: { ...owner }, checkedAt, error,
    semantics: { coordination: 'cooperating-single-api', automaticTakeover: false, distributedFencing: false } });
  const check = () => {
    if (state !== 'held') return Promise.resolve(false);
    if (!checking) checking = (async () => {
      const current = await readSlot(root, false); checkedAt = new Date().toISOString();
      if (current.state !== 'valid' || current.revision !== revision || current.record?.id !== owner.id) { state = 'lost'; error = 'data-owner-claim-unavailable'; return false; }
      return true;
    })().finally(() => { checking = null; });
    return checking;
  };
  return {
    snapshot, check,
    closing() { if (state === 'held') state = 'closing'; },
    release() {
      if (!releasing) releasing = (async () => {
        if (checking) await checking;
        if (state === 'lost') throw new DataOwnershipError('data-owner-claim-unavailable');
        if (state === 'released') return;
        state = 'closing';
        await maintenance(root, 'release', async () => {
          const current = await readSlot(root, false);
          if (current.revision !== revision || current.record?.id !== owner.id) { state = 'lost'; error = 'data-owner-claim-changed'; throw new DataOwnershipError(error); }
          await unlink(path.join(root, ownerName)); state = 'released'; checkedAt = new Date().toISOString();
        });
      })();
      return releasing;
    }
  };
}
export type ApiDataOwnership = Awaited<ReturnType<typeof acquireApiDataOwnership>>;

export async function inspectApiDataOwnership(dataDir: string) {
  const root = await realpath(dataDir); await requireArchiveDirectory(root);
  const { rawOwner: _owner, rawMaintenance: _maintenance, ...value } = await inspectRoot(root);
  return { schemaVersion: 'sodpub-api-data-owner-inspection-1' as const, observedAt: new Date().toISOString(), ...value,
    automaticTakeover: false, requiresAllApiAndMaintenanceProcessesStopped: true };
}
function refusePresentProcess(record: Slot['record']) {
  if (!record || record.hostname !== hostname()) return;
  try { process.kill(record.pid, 0); } catch (error) { if ((error as NodeJS.ErrnoException).code === 'ESRCH') return; }
  throw new DataOwnershipError('data-owner-process-may-still-exist');
}

/** Offline operator action only. No age/PID-based automatic takeover and no HTTP recovery endpoint. */
export async function recoverApiDataOwnership(dataDir: string, input: { revision: string; recoveryId: string; actor: string; rationale: string; confirmedStopped: boolean }) {
  if (!validArchiveDigest(input.revision) || !validArchiveId(input.recoveryId) || !input.actor.trim() || input.actor.length > 200 || !input.rationale.trim() || input.rationale.length > 2000 || input.confirmedStopped !== true) throw new DataOwnershipError('data-owner-recovery-confirmation-required');
  const root = await realpath(dataDir); await requireArchiveDirectory(root);
  const before = await inspectRoot(root);
  if (before.revision !== input.revision) throw new DataOwnershipError('data-owner-inspection-changed');
  if (before.owner.state === 'absent' && before.maintenance.state === 'absent') throw new DataOwnershipError('data-owner-recovery-not-required');
  if ([before.owner, before.maintenance].some(slot => !['valid', 'invalid', 'absent'].includes(slot.state))) throw new DataOwnershipError('data-owner-recovery-needs-filesystem-inspection');
  refusePresentProcess(before.owner.record); refusePresentProcess(before.maintenance.record);
  const directory = path.join(root, recoveryName);
  await mkdir(directory, { recursive: true, mode: 0o700 }); await requireArchiveDirectory(directory);
  const entries = await readdir(directory, { withFileTypes: true });
  if (entries.length >= limits.recoveries || entries.some(entry => !entry.isFile() || entry.isSymbolicLink() || !entry.name.endsWith('.json') || !validArchiveId(entry.name.slice(0, -5)))) throw new DataOwnershipError('data-owner-recovery-store-unavailable');
  const file = path.join(directory, input.recoveryId + '.json');
  const receipt = { schemaVersion: 'sodpub-api-owner-recovery-1', recoveryId: input.recoveryId, at: new Date().toISOString(), actor: input.actor.trim(), rationale: input.rationale.trim(),
    confirmedStopped: true, inspectionRevision: input.revision, phase: 'prepared', before: { owner: before.owner, maintenance: before.maintenance },
    retainedBytes: { ownerBase64: before.rawOwner?.toString('base64') ?? null, maintenanceBase64: before.rawMaintenance?.toString('base64') ?? null } };
  if (Buffer.byteLength(JSON.stringify(receipt, null, 2)) > limits.recoveryBytes) throw new DataOwnershipError('data-owner-recovery-receipt-limit');
  await exclusiveJson(file, receipt);
  // Removing a retained maintenance gate is permitted only under the explicit offline precondition.
  if (before.maintenance.state !== 'absent') {
    if ((await inspectRoot(root)).revision !== input.revision) throw new DataOwnershipError('data-owner-inspection-changed');
    await unlink(path.join(root, maintenanceName));
  }
  await maintenance(root, 'recover', async () => {
    const current = await readSlot(root, false);
    if (current.state !== before.owner.state || current.revision !== before.owner.revision) throw new DataOwnershipError('data-owner-inspection-changed');
    if (current.state !== 'absent') await unlink(path.join(root, ownerName));
    await writeDurableJson(file, { ...receipt, phase: 'recovered', finishedAt: new Date().toISOString() });
  });
  const retained = await readArchiveJson(file, limits.recoveryBytes);
  return { recoveryId: input.recoveryId, phase: 'recovered', receiptSha256: retained.sha256, next: 'inspect-current-ownership-before-starting-one-api' };
}
