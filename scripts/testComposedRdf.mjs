import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { mkdtemp, readFile, writeFile, rm, rename, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { Parser } from 'n3';
import { inspectComposedRdfBundle, createComposedRdfBundle, isComposedRdfDependencies, isComposedRdfBundleInspection,
  inspectRdfCollection, isRdfCollectionInspection, inspectPortableRdfCollection, isRdfMultiAnchorCollectionInspection } from '../packages/core/dist/index.js';
import { previewOntology, saveOntologyImport } from '../services/api/dist/ontologyImports.js';
import { previewRowSubjectModel, saveRowSubjectModel } from '../services/api/dist/rowSubjectModels.js';
import { readRowRelationOptions, previewRowRelation, reviewRowRelation } from '../services/api/dist/rowRelations.js';
import { readTargetRelationOptions, previewTargetRowRelation, reviewTargetRowRelation } from '../services/api/dist/targetRowRelations.js';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const artifactDirectory = process.env.SODPUB_RELEASE_TEST_ARTIFACTS;
const fixtureProfileCache = path.resolve(process.env.SODPUB_DCAT_PROFILE_CACHE ?? 'data/shacl-profiles/dcat-ap-de-3.0');

test('composition dependency planning, queued retention, historical packages and offline verification work together', { timeout: 150_000 }, async t => {
  for (const key of Object.keys(process.env)) if (/^(SODPUB_|PIVEAU_|CKAN_|POSTGRES_|S3_|RDF_STORE_|NEO4J_|ZEEBE_)/.test(key) || key === 'DATABASE_URL') delete process.env[key];
  process.env.SODPUB_AUTH_TOKEN = 'composition-release-test'; process.env.SODPUB_MONITOR_INTERVAL_MS = '0';
  process.env.SODPUB_DCAT_PROFILE_CACHE = fixtureProfileCache;
  const root = await mkdtemp(path.join(tmpdir(), 'sodpub-composition-release-'));
  const { createSodpubApiApp } = await import('../services/api/dist/createApp.js');
  const runtime = await createSodpubApiApp({ dataDir: root, autoApprove: false });
  const server = runtime.app.listen(0, '127.0.0.1'); await new Promise(resolve => server.once('listening', resolve));
  t.after(async () => {
    server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); await runtime.close();
    assert.equal(path.dirname(root), path.resolve(tmpdir())); assert.ok(path.basename(root).startsWith('sodpub-composition-release-'));
    await rm(root, { recursive: true, force: true });
  });
  const api = 'http://127.0.0.1:' + server.address().port + '/api/jobs', headers = { Authorization: 'Bearer composition-release-test', 'x-sodpub-role': 'admin,data-steward,operator' };
  const get = (url, auth = headers) => fetch(url, { headers: auth });
  const post = (url, body) => fetch(url, { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const json = async response => { assert.equal(response.ok, true, await response.clone().text()); return response.json(); };
  async function create(title) {
    const form = new FormData(); form.append('title', title); form.append('file', new Blob(['id,ref\none,one\n']), 'record.csv');
    const response = await fetch(api, { method: 'POST', headers, body: form }); assert.equal(response.status, 201);
    const id = (await response.json()).jobId, base = api + '/' + id, directory = path.join(root, id, 'sodpub-output');
    await json(await post(base + '/review', { acceptAll: true }));
    const source = { baseIRI: 'https://example.test/', turtle: '@prefix owl: <http://www.w3.org/2002/07/owl#>. @prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#>. <Record> a owl:Class. <related> a owl:ObjectProperty; rdfs:domain <Record>; rdfs:range <Record>.' };
    const ontology = previewOntology(source);
    await saveOntologyImport(directory, { ...source, importId: ontology.importId, sourceName: 'fixture.ttl', actor: 'Importer', confirmed: true });
    const definition = { columnIndex: 0, iriPrefix: 'https://example.test/jobs/' + id + '/', classIRI: 'https://example.test/Record', ontologyImportId: ontology.importId };
    await saveRowSubjectModel(directory, { ...definition, revision: (await previewRowSubjectModel(directory, definition)).revision, actor: 'Reviewer', rationale: 'Explicit identities', confirmed: true });
    const selection = { revision: (await readRowRelationOptions(directory)).revision, columnIndex: 1, propertyIRI: 'https://example.test/related' };
    const checked = await previewRowRelation(directory, selection);
    await reviewRowRelation(directory, { ...selection, assessmentRevision: checked.assessmentRevision, action: 'accepted', actor: 'Reviewer', rationale: 'Local reference', confirmed: true });
    return { id, base, directory };
  }
  const a = await create('Composition A'), b = await create('Composition B'), c = await create('Composition C');
  async function link(source, target) {
    const input = { targetJobId: target.id, revision: (await readTargetRelationOptions(root, source.id, { targetJobId: target.id })).revision, columnIndex: 1, propertyIRI: 'https://example.test/related' };
    const checked = await previewTargetRowRelation(root, source.id, input);
    await reviewTargetRowRelation(root, source.id, { ...input, assessmentRevision: checked.assessmentRevision, action: 'accepted', actor: 'Reviewer', rationale: 'Reviewed cross-dataset reference', confirmed: true });
  }
  await link(a, b); await link(b, c);
  const selection = { jobIds: [a.id, b.id, c.id].sort(), policy: { connected: true, closedLocalTargets: true } };
  let retained, bundle, inspected, collection, collectionPins, multiCollection, multiPins;
  await t.test('authorized recursive planning has exact depths and missing targets remain incomplete', async () => {
    assert.equal((await get(a.base + '/composed-rdf/dependencies', {})).status, 401);
    assert.equal((await get(a.base + '/composed-rdf/dependencies', { ...headers, 'x-sodpub-role': 'operator' })).status, 403);
    assert.equal((await get(a.base + '/composed-rdf/dependencies?jobIds=no-json')).status, 422);
    const plan = await json(await get(a.base + '/composed-rdf/dependencies'));
    assert.equal(isComposedRdfDependencies(plan), true); assert.deepEqual(plan.closureJobIds, selection.jobIds);
    assert.deepEqual([a, b, c].map(job => plan.nodes.find(node => node.jobId === job.id).depth), [0, 1, 2]); assert.equal(plan.summary.canApply, true);
    const original = path.dirname(c.directory), missing = path.join(root, c.id + '-offline'); assert.equal(path.dirname(original), root);
    await rename(original, missing);
    try { const incomplete = await json(await get(a.base + '/composed-rdf/dependencies')); assert.equal(incomplete.summary.complete, false); assert.equal(incomplete.summary.canApply, false); assert.deepEqual(incomplete.unavailableJobIds, [c.id]); }
    finally { await rename(missing, original); }
  });
  await t.test('explicit local closure blocks partial download, retention and queue readiness while optional selection remains valid', async () => {
    const partial = { jobIds: [a.id, b.id].sort(), policy: { closedLocalTargets: true } };
    const checked = await json(await post(a.base + '/composed-rdf/preview', partial));
    assert.equal(checked.report.policyPassed, false); assert.equal(checked.report.exportable, false);
    assert.deepEqual(checked.validationJobIds.filter(id => !checked.jobIds.includes(id)), [c.id]);
    assert.equal((await post(a.base + '/composed-rdf/download', { ...partial, revision: checked.revision, confirmed: true })).status, 409);
    assert.equal((await post(a.base + '/composed-rdf/exports', { ...partial, revision: checked.revision, confirmed: true, actor: 'Reviewer', rationale: 'Incomplete scope must not commit' })).status, 409);
    const blocked = await json(await get(a.base + '/operations/preview?kind=composed-rdf-retain&composition=' + encodeURIComponent(JSON.stringify(partial))));
    assert.equal(blocked.ready, false);
    const optional = await json(await post(a.base + '/composed-rdf/preview', { jobIds: partial.jobIds }));
    assert.equal(optional.report.exportable, true); assert.notEqual(optional.revision, checked.revision);
    const history = await json(await get(a.base + '/composed-rdf/exports')); assert.equal(history.entries.length, 0);
  });
  await t.test('current RDF, queued retention and request reconciliation bind the same reviewed composition', async () => {
    const preview = await json(await post(a.base + '/composed-rdf/preview', selection)); assert.equal(preview.report.exportable, true);
    const current = await post(a.base + '/composed-rdf/download', { ...selection, revision: preview.revision, confirmed: true }); assert.equal(current.status, 200);
    const nq = Buffer.from(await current.arrayBuffer()); assert.equal(digest(nq), preview.nquadsSha256);
    assert.equal(new Parser({ format: 'N-Quads' }).parse(nq.toString()).length, preview.report.statements);
    const preflight = await json(await get(a.base + '/operations/preview?kind=composed-rdf-retain&composition=' + encodeURIComponent(JSON.stringify(selection)))); assert.equal(preflight.ready, true);
    const request = { operationId: randomUUID(), kind: 'composed-rdf-retain', revision: preflight.revision, compositionRevision: preview.revision, composition: selection, actor: 'Original producer', rationale: 'Preserve reviewed graph scope', confirmed: true };
    const accepted = await post(a.base + '/operations', request); assert.equal(accepted.status, 202, await accepted.clone().text());
    let operation;
    for (let attempt = 0; attempt < 200; attempt++) { operation = await json(await get(a.base + '/operations/' + request.operationId)); if (!['queued', 'running'].includes(operation.record.phase)) break; await new Promise(resolve => setTimeout(resolve, 50)); }
    assert.equal(operation.record.phase, 'succeeded', JSON.stringify(operation)); retained = operation.record.result.composition.entry;
    assert.equal(retained.revision, preview.revision); assert.equal(retained.actor, request.actor);
    assert.equal(retained.policy.closedLocalTargets, true);
    const reconciled = await post(a.base + '/operations', request); assert.equal(reconciled.status, 200); assert.equal((await reconciled.json()).record.operationId, request.operationId);
    const changedRules = await post(a.base + '/operations', { ...request, composition: { ...selection, policy: { connected: true } } });
    assert.equal(changedRules.status, 409, 'A retained request ID must not reconcile a different closure rule');
    const reused = await json(await post(a.base + '/composed-rdf/exports', { ...selection, revision: preview.revision, confirmed: true, actor: 'Later reader', rationale: 'Check historical reuse' }));
    assert.equal(reused.alreadyRetained, true); assert.equal(reused.entry.actor, request.actor); assert.equal(reused.entry.receiptSha256, retained.receiptSha256);
  });
  await t.test('repeatable packages match original files and are independently inspectable with optional pins', async () => {
    const url = a.base + '/composed-rdf/exports/' + retained.revision + '/bundle?receiptSha256=' + retained.receiptSha256;
    const response = await get(url); assert.equal(response.status, 200); assert.match(response.headers.get('content-type'), /application\/zip/);
    bundle = Buffer.from(await response.arrayBuffer()); assert.equal(response.headers.get('content-length'), String(bundle.length)); assert.equal(response.headers.get('x-sodpub-composition-sha256'), digest(bundle));
    inspected = await inspectComposedRdfBundle(bundle, digest, { jobId: a.id, revision: retained.revision, receiptSha256: retained.receiptSha256, bundleSha256: digest(bundle) });
    assert.equal(isComposedRdfBundleInspection(inspected), true); assert.deepEqual(inspected.entry, retained); assert.equal(inspected.files.length, 5);
    if (artifactDirectory) {
      const relative = path.relative(path.resolve('data'), path.resolve(artifactDirectory));
      assert.ok(relative && !relative.startsWith('..') && !path.isAbsolute(relative));
      await mkdir(artifactDirectory, { recursive: true });
      await writeFile(path.join(artifactDirectory, 'synthetic-composition.zip'), bundle);
      await writeFile(path.join(artifactDirectory, 'synthetic-composition-inspection.json'), JSON.stringify(inspected, null, 2));
    }
    assert.deepEqual(Buffer.from(await (await get(url)).arrayBuffer()), bundle);
    const files = await Promise.all(['download', 'observation', 'receipt'].map(async action => Buffer.from(await (await get(a.base + '/composed-rdf/exports/' + retained.revision + '/' + action + '?receiptSha256=' + retained.receiptSha256)).arrayBuffer())));
    assert.deepEqual(Buffer.from((await createComposedRdfBundle(...files, digest)).bytes), bundle);
    const file = path.join(root, 'composition.zip'); await writeFile(file, bundle);
    const cli = spawnSync(process.execPath, ['packages/core/dist/composedRdfBundleCli.js', file, '--receipt-sha256', retained.receiptSha256], { encoding: 'utf8', windowsHide: true });
    assert.equal(cli.status, 0, cli.stderr); assert.equal(JSON.parse(cli.stdout).bundleSha256, digest(bundle));
    const bad = spawnSync(process.execPath, ['packages/core/dist/composedRdfBundleCli.js', file, '--bundle-sha256', '0'.repeat(64)], { encoding: 'utf8', windowsHide: true });
    assert.equal(bad.status, 1); assert.equal(JSON.parse(bad.stderr).error, 'bundle-pin');
    const usage = spawnSync(process.execPath, ['packages/core/dist/composedRdfBundleCli.js', file, '--unknown', 'value'], { encoding: 'utf8', windowsHide: true });
    assert.equal(usage.status, 2); assert.match(usage.stderr, /^Usage:/);
  });
  await t.test('tampered, truncated, repinned and trailing-byte packages fail without partial success', async () => {
    const changed = Buffer.from(bundle); changed[100] ^= 1;
    for (const bytes of [changed, bundle.subarray(0, bundle.length - 1), Buffer.concat([bundle, Buffer.from('hidden')])]) await assert.rejects(() => inspectComposedRdfBundle(bytes, digest));
    await assert.rejects(() => inspectComposedRdfBundle(bundle, digest, { receiptSha256: '0'.repeat(64) }), { code: 'bundle-pin' });
    const url = a.base + '/composed-rdf/exports/' + retained.revision + '/bundle?receiptSha256=' + '0'.repeat(64); assert.equal((await get(url)).status, 409);
  });
  await t.test('portable revision collections preserve original producers, exact member pins and offline CLI inspection', async () => {
    const optional = { jobIds: selection.jobIds, policy: { connected: true } };
    const checked = await json(await post(a.base + '/composed-rdf/preview', optional));
    const earlier = await json(await post(a.base + '/composed-rdf/exports', { ...optional, revision: checked.revision, confirmed: true, actor: 'Optional scope producer', rationale: 'Preserve an independently chosen graph policy' }));
    collectionPins = [retained, earlier.entry].map(entry => ({ revision: entry.revision, receiptSha256: entry.receiptSha256 }));
    const input = { entries: collectionPins, confirmed: true }, url = a.base + '/composed-rdf/collection';
    const unauthorized = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) }); assert.equal(unauthorized.status, 401);
    const denied = await fetch(url, { method: 'POST', headers: { ...headers, 'x-sodpub-role': 'operator', 'Content-Type': 'application/json' }, body: JSON.stringify(input) }); assert.equal(denied.status, 403);
    assert.equal((await post(url, { ...input, confirmed: false })).status, 422);
    assert.equal((await post(url, { ...input, entries: [collectionPins[0], collectionPins[0]] })).status, 422);
    assert.equal((await post(url, { ...input, extra: true })).status, 422);
    assert.equal((await post(url, { ...input, entries: [{ ...collectionPins[0], receiptSha256: '0'.repeat(64) }, collectionPins[1]] })).status, 409);
    const response = await post(url, input); assert.equal(response.status, 200); collection = Buffer.from(await response.arrayBuffer());
    assert.equal(response.headers.get('content-length'), String(collection.length)); assert.equal(response.headers.get('x-sodpub-collection-sha256'), digest(collection));
    const report = await inspectRdfCollection(collection, digest, digest(collection)); assert.equal(isRdfCollectionInspection(report), true);
    assert.equal(response.headers.get('x-sodpub-collection-manifest-sha256'), report.manifestSha256);
    assert.deepEqual(report.members.map(member => member.entry.actor).sort(), ['Optional scope producer', 'Original producer']);
    assert.equal(report.manifest.semantics.graphMerge, 'not-performed');
    assert.deepEqual(Buffer.from(await (await post(url, { ...input, entries: [...collectionPins].reverse() })).arrayBuffer()), collection);
    const file = path.join(root, 'revision-collection.zip'); await writeFile(file, collection);
    const cli = spawnSync(process.execPath, ['packages/core/dist/rdfCollectionCli.js', file, '--collection-sha256', digest(collection)], { encoding: 'utf8', windowsHide: true });
    assert.equal(cli.status, 0, cli.stderr); assert.equal(JSON.parse(cli.stdout).members.length, 2);
    const wrong = spawnSync(process.execPath, ['packages/core/dist/rdfCollectionCli.js', file, '--collection-sha256', '0'.repeat(64)], { encoding: 'utf8', windowsHide: true }); assert.equal(wrong.status, 1);
  });
  await t.test('multi-anchor collection verifies authorization, exact historical pins, unchanged packages and offline inspection', async () => {
    const preview = await json(await post(b.base + '/composed-rdf/preview', selection));
    const foreign = await json(await post(b.base + '/composed-rdf/exports', { ...selection, revision: preview.revision, confirmed: true,
      actor: 'Second anchor producer', rationale: 'Preserve a separately anchored historical composition' }));
    multiPins = [{ jobId: a.id, revision: retained.revision, receiptSha256: retained.receiptSha256 },
      { jobId: b.id, revision: foreign.entry.revision, receiptSha256: foreign.entry.receiptSha256 }];
    const url = api.replace(/\/jobs$/, '/composed-rdf/collection'), input = { entries: multiPins, confirmed: true };
    for (const [auth, status] of [[{}, 401], [{ ...headers, 'x-sodpub-role': 'operator' }, 403]]) {
      const response = await fetch(url, { method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
      assert.equal(response.status, status);
    }
    for (const bad of [{ ...input, confirmed: false }, { ...input, extra: true }, { ...input, entries: collectionPins },
      { ...input, entries: [{ ...multiPins[0], jobId: '../outside' }, multiPins[1]] }, { ...input, entries: [multiPins[0], multiPins[0], multiPins[1]] }]) {
      assert.equal((await post(url, bad)).status, 422);
    }
    assert.equal((await post(url, { ...input, entries: [{ ...multiPins[0], receiptSha256: '0'.repeat(64) }, multiPins[1]] })).status, 409);
    const response = await post(url, input); assert.equal(response.status, 200, await response.clone().text());
    multiCollection = Buffer.from(await response.arrayBuffer());
    const report = await inspectPortableRdfCollection(multiCollection, digest, digest(multiCollection));
    assert.equal(isRdfMultiAnchorCollectionInspection(report), true); assert.deepEqual(report.jobIds, [a.id, b.id].sort());
    assert.equal(response.headers.get('content-length'), String(multiCollection.length));
    assert.equal(response.headers.get('x-sodpub-collection-version'), 'sodpub-rdf-multi-anchor-collection-1');
    assert.equal(response.headers.get('x-sodpub-collection-manifest-sha256'), report.manifestSha256);
    assert.deepEqual(report.members.map(item => item.entry.actor).sort(), ['Original producer', 'Second anchor producer']);
    assert.equal(report.members.find(item => item.jobId === a.id).bundleSha256, digest(bundle));
    const other = Buffer.from(await (await get(b.base + '/composed-rdf/exports/' + foreign.entry.revision + '/bundle?receiptSha256=' + foreign.entry.receiptSha256)).arrayBuffer());
    assert.equal(report.members.find(item => item.jobId === b.id).bundleSha256, digest(other));
    assert.deepEqual(Buffer.from(await (await post(url, { ...input, entries: [...multiPins].reverse() })).arrayBuffer()), multiCollection);
    const file = path.join(root, 'multi-anchor.zip'); await writeFile(file, multiCollection);
    const cli = spawnSync(process.execPath, ['packages/core/dist/rdfCollectionCli.js', file, '--collection-sha256', digest(multiCollection)], { encoding: 'utf8', windowsHide: true });
    assert.equal(cli.status, 0, cli.stderr); assert.deepEqual(JSON.parse(cli.stdout).jobIds, [a.id, b.id].sort());
    const wrong = spawnSync(process.execPath, ['packages/core/dist/rdfCollectionCli.js', file, '--collection-sha256', '0'.repeat(64)], { encoding: 'utf8', windowsHide: true }); assert.equal(wrong.status, 1);
    if (artifactDirectory) { await writeFile(path.join(artifactDirectory, 'synthetic-multi-anchor.zip'), multiCollection); await writeFile(path.join(artifactDirectory, 'synthetic-multi-anchor-inspection.json'), JSON.stringify(report, null, 2)); }
  });
  await t.test('twelve-source closure exports every graph and retains checked packages while new thirteenth targets invalidate fresh intent', async () => {
    const jobs = [a, b, c];
    for (let i = 3; i < 12; i++) { const added = await create('Closure dataset ' + (i + 1)); await link(jobs.at(-1), added); jobs.push(added); }
    const expanded = { jobIds: jobs.map(job => job.id).sort(), policy: { connected: true, closedLocalTargets: true } };
    const plan = await json(await get(a.base + '/composed-rdf/dependencies'));
    assert.equal(plan.summary.canApply, true); assert.deepEqual(plan.closureJobIds, expanded.jobIds);
    const allSeeds = await json(await get(a.base + '/composed-rdf/dependencies?jobIds=' + encodeURIComponent(JSON.stringify(expanded.jobIds))));
    assert.equal(allSeeds.summary.closedSelection, true);
    const preview = await json(await post(a.base + '/composed-rdf/preview', expanded));
    assert.equal(preview.report.exportable, true); assert.equal(preview.components.length, 12); assert.equal(preview.report.externalTargets, 0);
    const downloaded = await post(a.base + '/composed-rdf/download', { ...expanded, revision: preview.revision, confirmed: true });
    assert.equal(downloaded.status, 200);
    const quads = new Parser({ format: 'N-Quads' }).parse(await downloaded.text()); assert.equal(new Set(quads.map(quad => quad.graph.value)).size, 12);
    const saved = await json(await post(a.base + '/composed-rdf/exports', { ...expanded, revision: preview.revision, confirmed: true, actor: 'Closure producer', rationale: 'Preserve complete twelve-source graph' }));
    const url = a.base + '/composed-rdf/exports/' + saved.entry.revision + '/bundle?receiptSha256=' + saved.entry.receiptSha256;
    const original = Buffer.from(await (await get(url)).arrayBuffer()), checked = await inspectComposedRdfBundle(original, digest);
    assert.equal(checked.entry.jobIds.length, 12); assert.equal(checked.entry.policy.closedLocalTargets, true);
    const preflight = await json(await get(a.base + '/operations/preview?kind=composed-rdf-retain&composition=' + encodeURIComponent(JSON.stringify(expanded))));
    assert.equal(preflight.ready, true);
    const extra = await create('Closure dataset 13'); await link(jobs.at(-1), extra);
    const obsolete = await post(a.base + '/operations', { operationId: randomUUID(), kind: 'composed-rdf-retain', revision: preflight.revision,
      compositionRevision: preview.revision, composition: expanded, actor: 'Reviewer', rationale: 'Must reject changed target graph', confirmed: true });
    assert.equal(obsolete.status, 409);
    const blocked = await json(await post(a.base + '/composed-rdf/preview', expanded)); assert.equal(blocked.report.exportable, false);
    const over = await json(await get(a.base + '/composed-rdf/dependencies')); assert.equal(over.nodes.length, 13); assert.equal(over.summary.canApply, false);
    assert.equal((await post(a.base + '/composed-rdf/preview', { ...expanded, jobIds: [...expanded.jobIds, extra.id] })).status, 422);
    // Original historical bytes remain available after the live dependency graph changes.
    assert.deepEqual(Buffer.from(await (await get(url)).arrayBuffer()), original);
  });
  await t.test('historical packages survive changed current data but damaged retained bytes block every download', async () => {
    await writeFile(path.join(c.directory, 'improved/dataset_improved.csv'), 'id,ref\nchanged,changed\n');
    assert.equal((await post(a.base + '/composed-rdf/preview', selection)).status, 409);
    const base = a.base + '/composed-rdf/exports/' + retained.revision;
    assert.deepEqual(Buffer.from(await (await get(base + '/bundle?receiptSha256=' + retained.receiptSha256)).arrayBuffer()), bundle);
    assert.deepEqual(Buffer.from(await (await post(a.base + '/composed-rdf/collection', { entries: collectionPins, confirmed: true })).arrayBuffer()), collection);
    const multiUrl = api.replace(/\/jobs$/, '/composed-rdf/collection');
    assert.deepEqual(Buffer.from(await (await post(multiUrl, { entries: multiPins, confirmed: true })).arrayBuffer()), multiCollection);
    const nqFile = path.join(root, a.id, 'rdf-compositions', retained.revision, 'instances.nq');
    const original = await readFile(nqFile); await writeFile(nqFile, Buffer.concat([original, Buffer.from('\n')]));
    for (const action of ['download', 'observation', 'receipt', 'bundle']) assert.notEqual((await get(base + '/' + action + '?receiptSha256=' + retained.receiptSha256)).status, 200);
    assert.notEqual((await post(a.base + '/composed-rdf/collection', { entries: collectionPins, confirmed: true })).status, 200, 'A damaged member must block the complete collection');
    assert.notEqual((await post(multiUrl, { entries: multiPins, confirmed: true })).status, 200, 'A damaged member must block the entire multi-anchor response');
    const history = await json(await get(a.base + '/composed-rdf/exports')); assert.equal(history.entries.find(entry => entry.revision === retained.revision).status, 'damaged');
    assert.equal(inspected.entry.actor, 'Original producer');
  });
});
