import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { once } from 'node:events';
import { Parser } from 'n3';

const fixtureProfileCache = path.resolve(process.env.SODPUB_DCAT_PROFILE_CACHE ?? 'data/shacl-profiles/dcat-ap-de-3.0');

for (const key of Object.keys(process.env)) if (/^(POSTGRES_|S3_|CKAN_|PIVEAU_|RDF_STORE_|NEO4J_|ZEEBE_|SODPUB_)/.test(key) || key === 'DATABASE_URL') delete process.env[key];
process.env.SODPUB_AUTH_TOKEN = 'imported-property-test';
process.env.SODPUB_DCAT_PROFILE_CACHE = fixtureProfileCache;
const { createSodpubApiApp } = await import('../services/api/dist/createApp.js');

for (const mode of ['plain', 'numeric', 'allowed', 'combined', 'length']) test(`literal value rules (${mode}) bind decisions, reject violations, survive reload and enforce export evidence`, async t => {
  const numeric = mode === 'numeric' || mode === 'combined', allowed = mode === 'allowed' || mode === 'combined';
  const length = mode === 'length' || mode === 'combined';
  const dataDir = await mkdtemp(path.join(os.tmpdir(), 'sodpub-value-rules-'));
  const { app, close } = await createSodpubApiApp({ dataDir, autoApprove: false });
  const server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
  t.after(async () => {
    await new Promise(resolve => server.close(resolve)); await close();
    assert.equal(path.dirname(dataDir), path.resolve(os.tmpdir())); assert.ok(path.basename(dataDir).startsWith('sodpub-value-rules-'));
    await rm(dataDir, { recursive: true, force: true });
  });
  const headers = { Authorization: 'Bearer imported-property-test', 'x-sodpub-role': 'data-steward' };
  const base = `http://127.0.0.1:${server.address().port}/api/jobs`;
  const csv = numeric ? 'id,code,bad\n001,001,-1\n002,1,-1\n003,002,\n' : 'id,code,bad\n001,001,A\n002,1,A\n003,002,\n';
  const form = new FormData(); form.append('file', new Blob([csv]), 'values.csv');
  const created = await fetch(base, { method: 'POST', headers, body: form }); assert.equal(created.status, 201);
  const jobId = (await created.json()).jobId, job = base + '/' + jobId, dir = path.join(dataDir, jobId, 'sodpub-output');
  const post = async (route, body) => { const r = await fetch(job + route, { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); return { status: r.status, body: await r.json() }; };
  const get = async route => (await fetch(job + route, { headers })).json();
  assert.equal((await post('/review', { decisions: [] })).status, 200);
  const source = { baseIRI: 'https://example.test/', turtle: `@prefix owl: <http://www.w3.org/2002/07/owl#>. @prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#>.
    <Record> a owl:Class. <code> a owl:DatatypeProperty; rdfs:domain <Record>; rdfs:range <http://www.w3.org/2001/XMLSchema#string>.` };
  const ontology = (await post('/ontologies/preview', source)).body;
  assert.equal((await post('/ontologies/import', { ...source, importId: ontology.importId, sourceName: 'values.ttl', actor: 'Importer', confirmed: true })).status, 200);
  const definition = { columnIndex: 0, iriPrefix: 'https://example.test/rows/', ontologyImportId: ontology.importId, classIRI: 'https://example.test/Record' };
  const preview = (await post('/row-subject-model/preview', definition)).body;
  assert.equal((await post('/row-subject-model/save', { ...definition, revision: preview.revision, actor: 'Reviewer', rationale: 'Row identities', confirmed: true })).status, 200);
  const valuePolicy = { required: true, uniqueValues: true, ...(numeric ? { numericRange: { min: '0', max: '2' } } : {}), ...(allowed ? { allowedValues: ['001', '002', '1'] } : {}), ...(length ? { lengthRange: { min: 1, max: 3 } } : {}) };
  const check = async (columnIndex, policy = valuePolicy) => {
    const options = await get('/row-subject-model/properties');
    return post('/row-subject-model/check-property', { revision: options.revision, columnIndex, propertyIRI: 'https://example.test/code', valuePolicy: policy });
  };
  const payload = (report, action = 'accepted') => ({ assessmentRevision: report.assessmentRevision, columnIndex: report.assessment.columnIndex,
    propertyIRI: report.assessment.propertyIRI, valuePolicy: report.assessment.valuePolicy, action, actor: 'Reviewer', rationale: 'Explicit value rules', confirmed: true });
  assert.equal((await check(1, { required: 'true' })).status, 400);
  const invalid = (await check(2)).body;
  assert.equal(invalid.assessment.constraints.missingRequired, 1);
  assert.equal(invalid.assessment.constraints.duplicateRows, 1);
  if (numeric) {
    assert.equal(invalid.assessment.constraints.outsideNumericRange, 2);
    assert.equal((await check(1, { numericRange: {} })).status, 400);
  }
  if (allowed) {
    assert.equal(invalid.assessment.constraints.disallowedValues, 2);
    for (const allowedValues of [[], ['A', 'A'], [1]]) assert.equal((await check(1, { allowedValues })).status, 400);
  }
  assert.equal((await post('/row-subject-model/review-property', payload(invalid))).status, 400);
  assert.equal((await post('/row-subject-model/review-property', payload(invalid, 'rejected'))).status, 200);
  const report = (await check(1)).body;
  assert.equal(report.assessment.methodVersion, length ? 'sodpub-ontology-applicability-11' : allowed ? 'sodpub-ontology-applicability-10' : numeric ? 'sodpub-ontology-applicability-9' : 'sodpub-ontology-applicability-8');
  if (length) {
    assert.equal((await check(1, { lengthRange: { min: 3, max: 3 } })).body.assessment.constraints.tooShortValues, 1);
    for (const lengthRange of [{}, { min: -1 }, { min: 4, max: 3 }, { max: '3' }]) assert.equal((await check(1, { lengthRange })).status, 400);
    assert.equal((await post('/row-subject-model/review-property', { ...payload(report), valuePolicy: { ...valuePolicy, lengthRange: { min: 1, max: 4 } } })).status, 409);
  }
  if (numeric) assert.equal((await post('/row-subject-model/review-property', { ...payload(report), valuePolicy: { ...valuePolicy, numericRange: { min: '0', max: '3' } } })).status, 409);
  if (allowed) {
    const reordered = (await check(1, { ...valuePolicy, allowedValues: [...valuePolicy.allowedValues].reverse() })).body;
    assert.equal(reordered.assessmentRevision, report.assessmentRevision);
    assert.equal((await post('/row-subject-model/review-property', { ...payload(report), valuePolicy: { ...valuePolicy, allowedValues: [...valuePolicy.allowedValues, '3'] } })).status, 409);
  }
  const changedRules = { ...payload(report), valuePolicy: { required: true } };
  assert.equal((await post('/row-subject-model/review-property', changedRules)).status, 409);
  assert.equal((await post('/row-subject-model/review-property', payload(report))).status, 200);
  assert.equal((await post('/row-subject-model/review-property', payload(report))).status, 409);
  const acceptedOptions = await get('/row-subject-model/properties');
  assert.deepEqual(acceptedOptions.activeAssignments[0].valuePolicy, valuePolicy);
  assert.deepEqual(acceptedOptions.history[0].valuePolicy, valuePolicy);
  assert.equal(acceptedOptions.history[0].range, 'http://www.w3.org/2001/XMLSchema#string');
  assert.equal(acceptedOptions.history[0].datatype, 'string');
  assert.equal((await get('/publication-metadata')).semanticMappingIntegrity.current, true);
  assert.equal(await readFile(path.join(dir, 'improved/dataset_improved.csv'), 'utf8'), csv);
  const rdf = await get('/instance-rdf/preview');
  assert.deepEqual(rdf.mappedColumns[0].valuePolicy, valuePolicy);
  assert.equal((await post('/instance-rdf/export', { revision: rdf.revision, actor: 'Exporter', confirmed: true })).status, 200);
  const url = job + '/instance-rdf/download?revision=' + rdf.revision;
  assert.equal((await fetch(url, { headers })).status, 200);
  const historyFile = path.join(dir, 'metadata/imported-property-reviews.json');
  const saved = await readFile(historyFile, 'utf8'), damaged = JSON.parse(saved);
  delete damaged.reviews.at(-1).valuePolicy;
  await writeFile(historyFile, JSON.stringify(damaged));
  assert.equal((await get('/publication-metadata')).semanticMappingIntegrity.current, false);
  await writeFile(historyFile, saved);
  const noRules = (await check(1, {})).body;
  assert.equal((await post('/row-subject-model/review-property', payload(noRules, 'removed'))).status, 400);
  assert.equal((await post('/row-subject-model/review-property', payload((await check(1)).body, 'removed'))).status, 200);
  assert.equal((await fetch(url, { headers })).status, 409);
  assert.deepEqual(JSON.parse(await readFile(historyFile, 'utf8')).reviews.at(-1).valuePolicy, valuePolicy);
  const removedOptions = await get('/row-subject-model/properties');
  assert.equal(removedOptions.history[0].action, 'removed');
  assert.deepEqual(removedOptions.history[0].valuePolicy, valuePolicy);
  assert.deepEqual(removedOptions.history[1].valuePolicy, valuePolicy);
  assert.equal(removedOptions.activeAssignments.length, 0);
  const receipt = JSON.parse(await readFile(path.join(dir, 'metadata/instance-rdf', rdf.revision, 'evidence.json'), 'utf8'));
  assert.deepEqual(receipt.preview.mappedColumns[0].valuePolicy, valuePolicy);
});

test('temporal assignments preserve CSV, offsets and precision through review, evidence, export and removal', async t => {
  const dataDir = await mkdtemp(path.join(os.tmpdir(), 'sodpub-temporal-review-'));
  const { app, close } = await createSodpubApiApp({ dataDir, autoApprove: false });
  const server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
  t.after(async () => {
    await new Promise(resolve => server.close(resolve)); await close();
    assert.equal(path.dirname(dataDir), path.resolve(os.tmpdir())); assert.ok(path.basename(dataDir).startsWith('sodpub-temporal-review-'));
    await rm(dataDir, { recursive: true, force: true });
  });
  const headers = { Authorization: 'Bearer imported-property-test', 'x-sodpub-role': 'data-steward' };
  const base = `http://127.0.0.1:${server.address().port}/api/jobs`;
  const stamp = '2024-02-29T10:20:30.000123456789+02:00', clock = '10:20:30.000Z';
  const form = new FormData(); form.append('title', 'Temporal review');
  form.append('file', new Blob([`id,stamp,clock,bad\n001,${stamp},${clock},2025-02-29T00:00:00Z\n002,2024-01-01T12:00:00,12:00:00,0000-01-01T00:00:00\n`]), 'times.csv');
  const created = await fetch(base, { method: 'POST', headers, body: form }); assert.equal(created.status, 201);
  const jobId = (await created.json()).jobId, job = base + '/' + jobId, dir = path.join(dataDir, jobId, 'sodpub-output');
  const post = async (route, body) => { const r = await fetch(job + route, { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); return { status: r.status, body: await r.json() }; };
  const get = async route => (await fetch(job + route, { headers })).json();
  assert.equal((await post('/review', { decisions: [] })).status, 200); // Keep timestamp cells; do not accept datetime-to-date suggestions.
  const original = await readFile(path.join(dir, 'improved/dataset_improved.csv'));
  const source = { baseIRI: 'https://example.test/', turtle: `@prefix owl: <http://www.w3.org/2002/07/owl#>. @prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#>. @prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
    <Record> a owl:Class. <stamp> a owl:DatatypeProperty; rdfs:domain <Record>; rdfs:range xsd:dateTime.
    <clock> a owl:DatatypeProperty; rdfs:domain <Record>; rdfs:range xsd:time.` };
  const ontology = (await post('/ontologies/preview', source)).body;
  assert.equal((await post('/ontologies/import', { ...source, importId: ontology.importId, sourceName: 'times.ttl', actor: 'Importer', confirmed: true })).status, 200);
  const definition = { columnIndex: 0, iriPrefix: 'https://example.test/rows/', ontologyImportId: ontology.importId, classIRI: 'https://example.test/Record' };
  const preview = (await post('/row-subject-model/preview', definition)).body;
  assert.equal((await post('/row-subject-model/save', { ...definition, revision: preview.revision, actor: 'Reviewer', rationale: 'Row identities', confirmed: true })).status, 200);
  const check = async (columnIndex, propertyIRI) => {
    const options = await get('/row-subject-model/properties');
    return (await post('/row-subject-model/check-property', { revision: options.revision, columnIndex, propertyIRI })).body;
  };
  const review = (report, action = 'accepted') => post('/row-subject-model/review-property', { assessmentRevision: report.assessmentRevision, columnIndex: report.assessment.columnIndex, propertyIRI: report.assessment.propertyIRI, action, actor: 'Reviewer', rationale: 'Preserve temporal lexical values', confirmed: true });
  const invalid = await check(3, 'https://example.test/stamp');
  assert.deepEqual(invalid.assessment.findings.map(f => f.reason), ['temporal-calendar', 'temporal-year-scope']);
  assert.equal((await review(invalid)).status, 400);
  assert.equal((await review(invalid, 'rejected')).status, 200);
  for (const [column, name] of [[1, 'stamp'], [2, 'clock']]) {
    const report = await check(column, 'https://example.test/' + name);
    assert.equal(report.assessment.methodVersion, 'sodpub-ontology-applicability-6');
    assert.deepEqual(report.assessment.temporalCounts, { withTimezone: 1, withoutTimezone: 1 });
    assert.equal((await review(report)).status, 200);
    assert.equal((await review(report)).status, 409);
  }
  const csvw = JSON.parse(await readFile(path.join(dir, 'metadata/csvw-metadata.json'), 'utf8'));
  assert.deepEqual(csvw.tableSchema.columns.slice(1, 3).map(c => c.datatype), ['dateTime', 'time']);
  assert.deepEqual(await readFile(path.join(dir, 'improved/dataset_improved.csv')), original);
  assert.equal((await get('/publication-metadata')).semanticMappingIntegrity.current, true);
  const rdf = await get('/instance-rdf/preview');
  assert.equal((await post('/instance-rdf/export', { revision: rdf.revision, actor: 'Exporter', confirmed: true })).status, 200);
  const url = job + '/instance-rdf/download?revision=' + rdf.revision;
  const downloaded = await fetch(url, { headers }); assert.equal(downloaded.status, 200);
  const graph = new Parser().parse(await downloaded.text());
  for (const [name, value, datatype] of [['stamp', stamp, 'dateTime'], ['clock', clock, 'time']]) {
    const literal = graph.find(q => q.subject.value.endsWith('/001') && q.predicate.value === 'https://example.test/' + name).object;
    assert.equal(literal.value, value); assert.equal(literal.datatype.value, 'http://www.w3.org/2001/XMLSchema#' + datatype);
  }
  const receipt = JSON.parse(await readFile(path.join(dir, 'metadata/instance-rdf', rdf.revision, 'evidence.json'), 'utf8'));
  assert.equal(receipt.preview.mappedColumns[0].datatype, 'dateTime');
  assert.equal((await review(await check(1, 'https://example.test/stamp'), 'removed')).status, 200);
  assert.equal((await fetch(url, { headers })).status, 409);
  assert.equal((await get('/row-subject-model/properties')).activeAssignments.length, 1);
});

for (const mode of ['single', 'multiple', 'conditional']) test(`review imported assignments with ${mode} classes, retain lexical CSV and publication evidence`, async t => {
  const multiClass = mode !== 'single';
  const dataDir = await mkdtemp(path.join(os.tmpdir(), 'sodpub-property-review-'));
  const { app, close } = await createSodpubApiApp({ dataDir, autoApprove: false });
  const server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
  t.after(async () => {
    await new Promise(resolve => server.close(resolve)); await close();
    assert.equal(path.dirname(dataDir), path.resolve(os.tmpdir())); assert.ok(path.basename(dataDir).startsWith('sodpub-property-review-'));
    await rm(dataDir, { recursive: true, force: true });
  });
  const headers = { Authorization: 'Bearer imported-property-test', 'x-sodpub-role': 'data-steward' };
  const base = `http://127.0.0.1:${server.address().port}/api/jobs`;
  const upload = new FormData(); upload.append('title', 'Imported property fixture');
  upload.append('file', new Blob(['id,name\n001,Alice\n002,Bob\n']), 'fixture.csv');
  const created = await fetch(base, { method: 'POST', headers, body: upload }); assert.equal(created.status, 201);
  const jobId = (await created.json()).jobId, job = base + '/' + jobId, dir = path.join(dataDir, jobId, 'sodpub-output');
  const post = async (route, body, role = 'data-steward') => {
    const response = await fetch(job + route, { method: 'POST', headers: { ...headers, 'x-sodpub-role': role, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return { status: response.status, body: await response.json() };
  };
  const get = async route => (await fetch(job + route, { headers })).json();
  const bytes = file => readFile(path.join(dir, file));
  const json = async file => JSON.parse((await bytes(file)).toString('utf8'));
  assert.equal((await post('/review', { acceptAll: true })).status, 200);
  const original = await bytes('improved/dataset_improved.csv');
  const source = { baseIRI: 'https://example.test/', turtle: `@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#>. @prefix owl: <http://www.w3.org/2002/07/owl#>. @prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
    <Record> a owl:Class. <Tagged> a owl:Class. <id> a owl:DatatypeProperty; rdfs:domain <Record>${multiClass ? ", <Tagged>" : ""}; rdfs:range xsd:string.
    <flag> a owl:DatatypeProperty; rdfs:domain <Record>; rdfs:range xsd:boolean.` };
  const ontology = (await post('/ontologies/preview', source)).body;
  assert.equal((await post('/ontologies/import', { ...source, importId: ontology.importId, sourceName: 'fixture.ttl', actor: 'Importer', confirmed: true })).status, 200);
  const definition = { columnIndex: 0, iriPrefix: 'https://example.test/rows/', ontologyImportId: ontology.importId, classIRI: 'https://example.test/Record', ...(mode === 'conditional' ? { conditionalClasses: ['001', '002'].map((equals, i) => ({ columnIndex: 0, equals, classIRI: 'https://example.test/Tagged', and: [{ columnIndex: 1, equals: i === 0 ? 'Alice' : 'Bob' }] })) } : multiClass ? { additionalClassIRIs: ['https://example.test/Tagged'] } : {}) };
  const row = (await post('/row-subject-model/preview', definition)).body;
  assert.equal((await post('/row-subject-model/save', { ...definition, revision: row.revision, actor: 'Reviewer', rationale: 'Each row is a record', confirmed: true })).status, 200);
  const approveMetadata = async () => {
    const state = await get('/publication-metadata');
    const saved = await post('/publication-metadata/update', { actor: 'Reviewer', rationale: 'Review current publication metadata', draftRevision: state.draftRevision,
      license: 'http://dcat-ap.de/def/licenses/cc-by/4.0', publisher: 'Example office', themes: ['TRAN'], reviewed: true });
    assert.equal(saved.status, 200);
    const validation = await post('/metadata-materialization/run', { draftRevision: saved.body.draftRevision });
    assert.equal(validation.status, 200, JSON.stringify(validation.body));
    assert.equal(validation.body.approvalState.readyForHarvesting, true, JSON.stringify(validation.body));
  };
  await approveMetadata();
  const payload = async (propertyIRI, action) => {
    const context = await get('/row-subject-model/properties');
    const checked = await post('/row-subject-model/check-property', { revision: context.revision, columnIndex: 0, propertyIRI });
    assert.equal(checked.status, 200);
    return { columnIndex: 0, propertyIRI, assessmentRevision: checked.body.assessmentRevision, action, actor: 'Reviewer', rationale: 'Checked record identifiers', confirmed: true };
  };
  const route = '/row-subject-model/review-property';
  assert.equal((await post(route, {}, 'operator')).status, 403);
  const invalid = await payload('https://example.test/flag', 'accepted');
  assert.equal((await post(route, invalid)).status, 400);
  const beforeRejected = await bytes('metadata/csvw-metadata.json');
  assert.equal((await post(route, { ...invalid, action: 'rejected' })).status, 200);
  assert.deepEqual(await bytes('metadata/csvw-metadata.json'), beforeRejected);
  assert.equal((await post(route, invalid)).status, 409);
  const accept = await payload('https://example.test/id', 'accepted');
  assert.equal((await post(route, { ...accept, confirmed: false })).status, 400);
  const results = await Promise.all([post(route, accept), post(route, accept)]);
  assert.deepEqual(results.map(r => r.status).sort(), [200, 409], JSON.stringify(results));
  let csvw = await json('metadata/csvw-metadata.json');
  assert.equal(csvw.tableSchema.columns[0].propertyUrl, 'https://example.test/id'); assert.equal(csvw.tableSchema.columns[0].datatype, 'string');
  assert.deepEqual(await bytes('improved/dataset_improved.csv'), original);
  assert.equal((await get('/row-subject-model')).stale, false);
  const metadata = await get('/publication-metadata');
  assert.equal(metadata.draft.reviewed, false); assert.equal(metadata.semanticMappingIntegrity.current, true, JSON.stringify(metadata.semanticMappingIntegrity));
  assert.equal(metadata.approvalState.readyForHarvesting, false);
  assert.equal((await fetch(job + '/instance-rdf/preview')).status, 401);
  assert.equal((await post('/instance-rdf/export', {}, 'operator')).status, 403);
  const rdf = await get('/instance-rdf/preview');
  assert.equal(rdf.subjects, 2); assert.equal(rdf.triples, multiClass ? 6 : 4);
  assert.deepEqual(rdf.excludedColumns, [{ columnIndex: 1, name: 'name' }]);
  const exportInput = { revision: rdf.revision, actor: 'Exporter', confirmed: true };
  assert.equal((await post('/instance-rdf/export', { ...exportInput, confirmed: false })).status, 400);
  assert.equal((await post('/instance-rdf/export', { ...exportInput, revision: 'a'.repeat(64) })).status, 409);
  const exported = await post('/instance-rdf/export', exportInput);
  assert.equal(exported.status, 200, JSON.stringify(exported.body)); assert.equal(exported.body.alreadyExported, false);
  const evidenceFile = `metadata/instance-rdf/${rdf.revision}/evidence.json`;
  const evidenceBefore = await bytes(evidenceFile);
  assert.equal((await post('/instance-rdf/export', { ...exportInput, actor: 'Second exporter' })).body.alreadyExported, true);
  assert.deepEqual(await bytes(evidenceFile), evidenceBefore);
  const downloadUrl = job + '/instance-rdf/download?revision=' + rdf.revision;
  const download = await fetch(downloadUrl, { headers }); assert.equal(download.status, 200);
  assert.match(download.headers.get('content-type'), /text\/turtle/);
  const turtle = await download.text(), graph = new Parser().parse(turtle);
  assert.equal(graph.length, multiClass ? 6 : 4); assert.ok(graph.some(q => q.subject.value.endsWith('/001') && q.object.value === '001'));
  const rdfFile = `metadata/instance-rdf/${rdf.revision}/instances.ttl`;
  await writeFile(path.join(dir, rdfFile), 'damaged');
  assert.equal((await fetch(downloadUrl, { headers })).status, 400);
  await writeFile(path.join(dir, rdfFile), turtle);
  assert.equal((await fetch(job + '/instance-rdf/download?revision=../bad', { headers })).status, 400);
  await approveMetadata();
  assert.equal((await fetch(downloadUrl, { headers })).status, 409);
  assert.equal(await bytes(rdfFile).then(b => b.toString('utf8')), turtle);
  assert.equal((await get('/publication-metadata')).semanticMappingIntegrity.current, true);
  assert.equal((await json('approval/final-publication-decision.json')).readyForPublication, false);
  assert.equal((await json('package-refresh/package-refresh-status.json')).stale, true);
  const mapping = await get('/semantic-mappings'); assert.equal(mapping.importedMappingCount, 1);
  assert.equal((await post('/semantic-mappings', { revision: mapping.revision, decisions: mapping.decisions, actor: 'Other', rationale: 'Should not overwrite', confirmed: true })).status, 409);
  const changedDefinition = { ...definition, iriPrefix: 'https://example.test/changed/' };
  const preview = (await post('/row-subject-model/preview', changedDefinition)).body;
  assert.equal((await post('/row-subject-model/save', { ...changedDefinition, revision: preview.revision, actor: 'Other', rationale: 'Different subjects', confirmed: true })).status, 409);
  const ontologyFile = `metadata/ontology-imports/${ontology.importId}.json`, retained = await bytes(ontologyFile);
  await writeFile(path.join(dir, ontologyFile), '{}');
  assert.equal((await get('/publication-metadata')).semanticMappingIntegrity.current, false);
  await writeFile(path.join(dir, ontologyFile), retained);
  assert.equal((await get('/publication-metadata')).semanticMappingIntegrity.current, true);
  assert.equal((await post(route, await payload('https://example.test/id', 'removed'))).status, 200);
  csvw = await json('metadata/csvw-metadata.json');
  assert.equal(csvw.tableSchema.columns[0].propertyUrl, undefined); assert.equal(csvw.tableSchema.columns[0].datatype, 'string');
  assert.equal((await get('/semantic-mappings')).importedMappingCount, 0);
  assert.equal((await fetch(job + '/instance-rdf/preview', { headers })).status, 409);
  assert.equal((await get('/publication-metadata')).semanticMappingIntegrity.current, true);
  assert.deepEqual((await json('metadata/imported-property-reviews.json')).reviews.map(r => r.action), ['rejected', 'accepted', 'removed']);
  assert.deepEqual(await bytes('improved/dataset_improved.csv'), original);
});
