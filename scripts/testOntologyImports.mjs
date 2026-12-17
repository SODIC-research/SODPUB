import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile, readdir, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { previewOntology, readOntologyImports, saveOntologyImport } from '../services/api/dist/ontologyImports.js';

async function fixture(t) {
  const job = await mkdtemp(path.join(tmpdir(), 'sodpub-ontology-'));
  t.after(async () => {
    assert.equal(path.dirname(job), path.resolve(tmpdir()));
    assert.ok(path.basename(job).startsWith('sodpub-ontology-'));
    await rm(job, { recursive: true, force: true });
  });
  await mkdir(path.join(job, 'metadata'));
  return job;
}
const source = { turtle: '<Record> a <http://www.w3.org/2002/07/owl#Class> .', baseIRI: 'https://example.test/vocabulary/' };
const request = (value = source) => ({ ...value, importId: previewOntology(value).importId, sourceName: 'example.ttl', actor: 'Reviewer', confirmed: true });

test('preview is read-only; source/base bind confirmation; duplicate import preserves original evidence', async t => {
  const job = await fixture(t);
  await writeFile(path.join(job, 'metadata', 'csvw-metadata.json'), 'unchanged CSVW');
  const preview = previewOntology(source);
  assert.deepEqual(await readdir(path.join(job, 'metadata')), ['csvw-metadata.json']);
  assert.notEqual(preview.importId, previewOntology({ ...source, baseIRI: 'https://other.test/' }).importId);
  await assert.rejects(() => saveOntologyImport(job, { ...request(), confirmed: false }));
  await assert.rejects(() => saveOntologyImport(job, { ...request(), turtle: source.turtle + '\n' }));
  assert.equal((await readOntologyImports(job)).total, 0);
  const results = await Promise.all([saveOntologyImport(job, request()), saveOntologyImport(job, { ...request(), actor: 'Second reviewer' })]);
  assert.equal(results.filter(r => r.alreadyImported).length, 1);
  const history = await readOntologyImports(job);
  assert.equal(history.total, 1); assert.equal(history.imports[0].actor, 'Reviewer');
  const stored = JSON.parse(await readFile(path.join(job, 'metadata', 'ontology-imports', preview.importId + '.json'), 'utf8'));
  assert.equal(stored.turtle, source.turtle);
  assert.equal(await readFile(path.join(job, 'metadata', 'csvw-metadata.json'), 'utf8'), 'unchanged CSVW');
  assert.equal(JSON.parse(await readFile(path.join(job, 'package-refresh', 'package-refresh-status.json'), 'utf8')).stale, true);
});

test('corrupt evidence stays unavailable and cannot be silently overwritten; imports are bounded', async t => {
  const job = await fixture(t);
  const first = await saveOntologyImport(job, request());
  const file = path.join(job, 'metadata', 'ontology-imports', first.importId + '.json');
  await writeFile(file, JSON.stringify({ ...source, turtle: source.turtle + '\n' }));
  assert.equal((await readOntologyImports(job)).imports[0].status, 'unavailable');
  await assert.rejects(() => saveOntologyImport(job, request()), /damaged/);
  for (let i = 1; i < 20; i++) await saveOntologyImport(job, request({ ...source, turtle: source.turtle + '\n'.repeat(i) }));
  await assert.rejects(() => saveOntologyImport(job, request({ ...source, turtle: source.turtle + '\n'.repeat(20) })), /20/);
});

test('rejects imports directories redirected outside the job', async t => {
  const job = await fixture(t), outside = await fixture(t);
  await symlink(outside, path.join(job, 'metadata', 'ontology-imports'), 'junction');
  await assert.rejects(() => readOntologyImports(job), /Invalid ontology directory/);
  await assert.rejects(() => saveOntologyImport(job, request()), /Invalid ontology directory/);
});
