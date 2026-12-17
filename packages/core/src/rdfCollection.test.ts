import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { composeInstanceRdf } from './composedRdf.js';
import { composedRdfRevisionInput, type ComposedRdfPreview } from './composedRdfContract.js';
import { type ComposedRdfReceipt } from './composedRdfRetention.js';
import { createComposedRdfBundle } from './composedRdfBundle.js';
import { readComposedRdfBundleZip, writeComposedRdfBundleZip, readStoredRdfZip, writeStoredRdfZip } from './composedRdfBundleZip.js';
import { createRdfCollection, inspectRdfCollection, createRdfMultiAnchorCollection, inspectPortableRdfCollection } from './rdfCollection.js';
import { isRdfCollectionInspection, normalizeRdfCollectionSelection, RDF_COLLECTION_LIMITS,
  normalizeRdfMultiAnchorCollectionSelection, isRdfMultiAnchorCollectionInspection } from './rdfCollectionContract.js';
import { workbenchDraftJson } from './workbenchDrafts.js';

const anchor = '11111111-1111-4111-8111-111111111111', target = '22222222-2222-4222-8222-222222222222';
const digest = (bytes: Uint8Array | string) => createHash('sha256').update(bytes).digest('hex'), encode = (v: unknown) => Buffer.from(workbenchDraftJson(v));
async function bundle(value: number, jobId = anchor) {
  const inputs = [jobId, target].map((id, index) => {
    const turtle = `<https://example.test/${value}/${index}> <http://www.w3.org/1999/02/22-rdf-syntax-ns#type> <https://example.test/Record> .\n`;
    return { jobId: id, turtle, revision: digest(turtle), turtleSha256: digest(turtle), triples: 1, subjects: 1, allSubjects: 1 };
  });
  const built = await composeInstanceRdf(jobId, inputs), nquads = Buffer.from(built.nquads);
  const preview: ComposedRdfPreview = { schemaVersion: 'sodpub-composed-rdf-preview-1', methodVersion: 'sodpub-composed-rdf-1', jobId,
    jobIds: [jobId, target].sort(), validationJobIds: [jobId, target].sort(), components: built.components, policy: built.policy, report: built.report,
    nquadsSha256: digest(nquads), bytes: nquads.length, revision: '', observedAt: '2026-10-21T12:00:00Z', sample: '',
    limitations: { selection: 'explicit-local-jobs', namedGraphs: 'source-job-provenance', targetTraversal: 'not-performed', domainApproval: 'not-granted', retention: 'not-stored' } };
  preview.revision = digest(encode(composedRdfRevisionInput(preview)));
  const observation = encode(preview), receipt: ComposedRdfReceipt = { schemaVersion: 'sodpub-composed-rdf-receipt-1', jobId, revision: preview.revision,
    createdAt: preview.observedAt, actor: 'Collection fixture', rationale: 'Historical test context ' + value, preview,
    files: { nquads: { sha256: digest(nquads), bytes: nquads.length }, observation: { sha256: digest(observation), bytes: observation.length } },
    semantics: { retention: 'application-append-only', sourceStatus: 'historical-not-revalidated', approval: 'not-granted' } };
  return createComposedRdfBundle(nquads, observation, encode(receipt), digest);
}

test('collections preserve exact member bytes, canonical revision order and independent pins without merging graphs', async () => {
  const a = await bundle(1), b = await bundle(2), collection = await createRdfCollection([a.bytes, b.bytes], digest);
  assert.equal(isRdfCollectionInspection(collection.inspection), true); assert.equal(collection.inspection.members.length, 2);
  assert.deepEqual((await createRdfCollection([b.bytes, a.bytes], digest)).bytes, collection.bytes);
  assert.equal(collection.inspection.manifest.semantics.graphMerge, 'not-performed');
  const checked = await inspectRdfCollection(collection.bytes, digest, digest(collection.bytes)); assert.equal(checked.verification.expectedCollection, 'matched');
  // The shared stored profile must reproduce an unchanged single-composition archive byte-for-byte.
  assert.deepEqual(writeComposedRdfBundleZip(readComposedRdfBundleZip(a.bytes)), a.bytes);
  const paths = ['manifest.json', 'README.txt', ...checked.manifest.members.map(member => member.path)];
  const profile = { paths, maximumBytes: RDF_COLLECTION_LIMITS.bytes, fileLimits: Object.fromEntries(paths.map(path => [path, RDF_COLLECTION_LIMITS.bytes])) };
  const files = readStoredRdfZip(collection.bytes, profile);
  for (const original of [a, b]) assert.ok(checked.manifest.members.some(member => digest(files[member.path]) === digest(original.bytes)));
  const other = checked.manifest.members[0].bundleSha256 === digest(a.bytes) ? b.bytes : a.bytes;
  const changed = { ...files, [checked.manifest.members[0].path]: other };
  await assert.rejects(() => inspectRdfCollection(writeStoredRdfZip(changed, profile), digest));
  await assert.rejects(() => inspectRdfCollection(collection.bytes, digest, '0'.repeat(64)), { code: 'bundle-pin' });
});

test('collections reject duplicates, mixed anchors, damaged members, unknown fields and excess scope', async () => {
  const a = await bundle(1), b = await bundle(2), foreign = await bundle(3, '33333333-3333-4333-8333-333333333333');
  await assert.rejects(() => createRdfCollection([a.bytes], digest));
  await assert.rejects(() => createRdfCollection([a.bytes, a.bytes], digest));
  await assert.rejects(() => createRdfCollection([a.bytes, foreign.bytes], digest));
  await assert.rejects(() => createRdfCollection(Array(9).fill(a.bytes), digest));
  const damaged = Uint8Array.from(b.bytes); damaged[100] ^= 1;
  await assert.rejects(() => createRdfCollection([a.bytes, damaged], digest));
  const collection = await createRdfCollection([a.bytes, b.bytes], digest);
  for (const bytes of [collection.bytes.subarray(0, 100), collection.bytes.subarray(0, collection.bytes.length - 1), Buffer.concat([collection.bytes, Buffer.from('hidden')])]) await assert.rejects(() => inspectRdfCollection(bytes, digest));
  assert.throws(() => normalizeRdfCollectionSelection([{ revision: 'a'.repeat(64), receiptSha256: 'b'.repeat(64), path: '../source' }, { revision: 'c'.repeat(64), receiptSha256: 'd'.repeat(64) }]));
  const boundary = await Promise.all(Array.from({ length: RDF_COLLECTION_LIMITS.members }, (_, index) => bundle(index + 10)));
  const maximum = await createRdfCollection(boundary.map(item => item.bytes), digest);
  assert.equal(maximum.inspection.members.length, 8);
  assert.equal(maximum.inspection.manifest.members.at(-1)!.path, 'compositions/008.zip');
});

test('multi-anchor collections retain exact independent packages, canonical anchor/revision order and legacy formats', async () => {
  const a = await bundle(1), b = await bundle(2), c = await bundle(3, '33333333-3333-4333-8333-333333333333');
  const collection = await createRdfMultiAnchorCollection([c.bytes, b.bytes, a.bytes], digest);
  assert.equal(isRdfMultiAnchorCollectionInspection(collection.inspection), true);
  assert.deepEqual(collection.inspection.jobIds, [anchor, c.inspection.jobId]);
  assert.equal(collection.inspection.members.length, 3);
  assert.deepEqual((await createRdfMultiAnchorCollection([a.bytes, c.bytes, b.bytes], digest)).bytes, collection.bytes);
  const checked = await inspectPortableRdfCollection(collection.bytes, digest, digest(collection.bytes));
  assert.equal(checked.verification.expectedCollection, 'matched'); assert.equal(checked.manifest.semantics.graphMerge, 'not-performed');
  const paths = ['manifest.json', 'README.txt', ...checked.manifest.members.map(item => item.path)];
  const layout = { paths, maximumBytes: RDF_COLLECTION_LIMITS.bytes, fileLimits: Object.fromEntries(paths.map(path => [path, RDF_COLLECTION_LIMITS.bytes])) };
  const files = readStoredRdfZip(collection.bytes, layout);
  for (const original of [a, b, c]) {
    const member = checked.manifest.members.find(item => item.bundleSha256 === digest(original.bytes))!;
    assert.deepEqual(files[member.path], original.bytes);
  }
  // Legacy readers keep their original format contract; the common offline reader accepts both explicitly versioned formats.
  await assert.rejects(() => inspectRdfCollection(collection.bytes, digest), { code: 'bundle-contract' });
  const legacy = await createRdfCollection([a.bytes, b.bytes], digest);
  assert.equal(isRdfCollectionInspection(await inspectPortableRdfCollection(legacy.bytes, digest)), true);
  for (const change of [
    (manifest: any) => { manifest.jobIds.reverse(); },
    (manifest: any) => { manifest.members[0].jobId = c.inspection.jobId; },
    (manifest: any) => { manifest.members[0].receiptSha256 = '0'.repeat(64); },
    (manifest: any) => { manifest.members[0].path = '../outside.zip'; },
    (manifest: any) => { manifest.extra = true; }
  ]) {
    const manifest = JSON.parse(Buffer.from(files['manifest.json']).toString()); change(manifest);
    await assert.rejects(() => inspectPortableRdfCollection(writeStoredRdfZip({ ...files, 'manifest.json': encode(manifest) }, layout), digest));
  }
  const changed = Uint8Array.from(collection.bytes); changed[100] ^= 1;
  for (const bytes of [changed, collection.bytes.subarray(0, collection.bytes.length - 1), Buffer.concat([collection.bytes, Buffer.from('hidden')])]) {
    await assert.rejects(() => inspectPortableRdfCollection(bytes, digest));
  }
  await assert.rejects(() => inspectPortableRdfCollection(collection.bytes, digest, '0'.repeat(64)), { code: 'bundle-pin' });
});

test('multi-anchor selection is exact and bounded, including the eight-member boundary', async () => {
  const a = await bundle(1), b = await bundle(2), c = await bundle(3, '33333333-3333-4333-8333-333333333333');
  const pin = (item: typeof a) => ({ jobId: item.inspection.jobId, revision: item.inspection.entry.revision, receiptSha256: item.inspection.entry.receiptSha256 });
  assert.deepEqual(normalizeRdfMultiAnchorCollectionSelection([pin(c), pin(a)]).map(item => item.jobId), [anchor, c.inspection.jobId]);
  for (const value of [[pin(a)], [pin(a), pin(b)], [pin(a), pin(a), pin(c)], [{ ...pin(a), jobId: '../x' }, pin(c)], [{ ...pin(a), extra: true }, pin(c)], Array(9).fill(pin(a))]) {
    assert.throws(() => normalizeRdfMultiAnchorCollectionSelection(value));
  }
  await assert.rejects(() => createRdfMultiAnchorCollection([a.bytes, b.bytes], digest));
  await assert.rejects(() => createRdfMultiAnchorCollection([a.bytes, a.bytes, c.bytes], digest));
  const boundary = await Promise.all(Array.from({ length: 8 }, (_, index) => bundle(index + 10, index % 2 ? c.inspection.jobId : anchor)));
  const maximum = await createRdfMultiAnchorCollection(boundary.map(item => item.bytes), digest);
  assert.equal(maximum.inspection.members.length, 8); assert.equal(maximum.inspection.manifest.members.at(-1)!.path, 'compositions/008.zip');
  const anchors = await Promise.all(Array.from({ length: 8 }, (_, index) => bundle(index + 30, (index + 10).toString(16).padStart(8, '0') + '-1111-4111-8111-111111111111')));
  const allAnchors = await createRdfMultiAnchorCollection(anchors.map(item => item.bytes), digest);
  assert.equal(allAnchors.inspection.jobIds.length, 8); assert.equal(allAnchors.inspection.members.length, 8);
});
