import test from 'node:test';
import assert from 'node:assert/strict';
import { API_DATA_SNAPSHOT_SEMANTICS, isApiDataInventory, isApiDataSnapshotManifest, isApiDataRestorationReceipt, isSnapshotPath } from './apiDataSnapshots.js';
import { workbenchDraftJson } from './workbenchDrafts.js';
const inventory = { directories: ['.rdf-collections', 'job', 'job/empty'], files: [{ path: 'job/source.csv', bytes: 2, sha256: 'a'.repeat(64) }], bytes: 2 };
test('snapshot inventories preserve exact sorted files and empty directories without path aliases', () => {
  assert.ok(isApiDataInventory(inventory));
  for (const path of ['../outside', '/root', 'a\\b', 'a//b', '.api-owner.json', '.api-restore-in-progress.json', 'CON.csv', 'a/trailing.']) assert.equal(isSnapshotPath(path), false, path);
  assert.equal(isApiDataInventory({ ...inventory, directories: [...inventory.directories, 'JOB'] }), false);
  assert.equal(isApiDataInventory({ ...inventory, files: [{ ...inventory.files[0], path: 'missing/file.csv' }] }), false);
  assert.equal(isApiDataInventory({ ...inventory, bytes: 3 }), false);
  assert.equal(isApiDataInventory({ ...inventory, files: [...inventory.files, inventory.files[0]], bytes: 4 }), false);
});
test('snapshot manifests bind explicit local semantics and round trip canonical JSON', () => {
  const manifest = { schemaVersion: 'sodpub-api-data-snapshot-1', snapshotId: '11111111-1111-4111-8111-111111111111',
    createdAt: '2026-10-23T10:00:00.000Z', version: '1.145.0', actor: 'Offline operator', rationale: 'Retain complete local state',
    sourceRevision: 'b'.repeat(64), ...inventory, semantics: API_DATA_SNAPSHOT_SEMANTICS };
  assert.ok(isApiDataSnapshotManifest(JSON.parse(workbenchDraftJson(manifest))));
  assert.equal(isApiDataSnapshotManifest({ ...manifest, extra: true }), false);
  assert.equal(isApiDataSnapshotManifest({ ...manifest, semantics: { ...manifest.semantics, approval: 'granted' } }), false);
  assert.equal(isApiDataSnapshotManifest({ ...manifest, actor: ' ' }), false);
});
test('restoration receipts retain separate operator evidence with exact scope and bounded counts', () => {
  const receipt = { schemaVersion: 'sodpub-api-data-restoration-1', restorationId: '11111111-1111-4111-8111-111111111111', snapshotId: '22222222-2222-4222-8222-222222222222',
    manifestSha256: 'a'.repeat(64), actor: 'Offline restorer', rationale: 'Restore private local state', startedAt: '2026-10-23T10:00:00.000Z', finishedAt: '2026-10-23T10:01:00.000Z',
    next: 'configure-this-new-data-directory-and-start-one-matching-api-explicitly', sourceVersion: '1.145.0', destinationVersion: '1.145.0',
    restoredFiles: 1, restoredBytes: 2, semantics: API_DATA_SNAPSHOT_SEMANTICS };
  assert.ok(isApiDataRestorationReceipt(JSON.parse(workbenchDraftJson(receipt))));
  for (const change of [{ restoredFiles: 10001 }, { actor: '' }, { restorationId: 'wrong' }, { semantics: {} }, { extra: true }]) assert.equal(isApiDataRestorationReceipt({ ...receipt, ...change }), false);
});
