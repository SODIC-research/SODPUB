import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { previewOntology, saveOntologyImport } from '../services/api/dist/ontologyImports.js';
import { readRowSubjectModel, previewRowSubjectModel, saveRowSubjectModel, readRowPropertyOptions, checkRowProperty } from '../services/api/dist/rowSubjectModels.js';
import { MetadataRevisionConflict } from '../services/api/dist/metadataMutation.js';
import { readRowRelationOptions, previewRowRelation, reviewRowRelation } from '../services/api/dist/rowRelations.js';
import { previewInstanceRdf, exportInstanceRdf, downloadInstanceRdf, readInstanceRdfHistory } from '../services/api/dist/instanceRdf.js';
import { Parser } from 'n3';

async function fixture(t) {
  const job = await mkdtemp(path.join(tmpdir(), 'sodpub-row-model-'));
  t.after(async () => {
    assert.equal(path.dirname(job), path.resolve(tmpdir()));
    assert.ok(path.basename(job).startsWith('sodpub-row-model-'));
    await rm(job, { recursive: true, force: true });
  });
  await mkdir(path.join(job, 'metadata')); await mkdir(path.join(job, 'improved'));
  await writeFile(path.join(job, 'improved/dataset_improved.csv'), 'id,name\n001,A\n002,B\n');
  await writeFile(path.join(job, 'metadata/csvw-metadata.json'), JSON.stringify({ dialect: { delimiter: ',' }, tableSchema: { columns: [{ name: 'id' }, { name: 'name' }] } }));
  const source = { turtle: `<Record> a <http://www.w3.org/2002/07/owl#Class>.
    <identifier> a <http://www.w3.org/2002/07/owl#DatatypeProperty>;
      <http://www.w3.org/2000/01/rdf-schema#domain> <Record>;
      <http://www.w3.org/2000/01/rdf-schema#range> <http://www.w3.org/2001/XMLSchema#string>.
    <related> a <http://www.w3.org/2002/07/owl#ObjectProperty>;
      <http://www.w3.org/2000/01/rdf-schema#domain> <Record>;
      <http://www.w3.org/2000/01/rdf-schema#range> <Record>.`, baseIRI: 'https://example.test/' };
  const ontology = previewOntology(source);
  await saveOntologyImport(job, { ...source, importId: ontology.importId, confirmed: true, actor: 'Importer', sourceName: 'fixture.ttl' });
  const definition = { columnIndex: 0, iriPrefix: 'https://example.test/entities/', ontologyImportId: ontology.importId, classIRI: 'https://example.test/Record' };
  const saveInput = async () => ({ ...definition, revision: (await previewRowSubjectModel(job, definition)).revision, actor: 'Reviewer', rationale: 'One identified record per row', confirmed: true });
  return { job, definition, saveInput };
}

test('connected export policy includes isolated rows and retains checked evidence without overwriting old exports', async t => {
  const { job, saveInput } = await fixture(t);
  const csvFile = path.join(job, 'improved/dataset_improved.csv');
  const accept = async () => {
    const input = { revision: (await readRowRelationOptions(job)).revision, columnIndex: 1, propertyIRI: 'https://example.test/related' };
    const checked = await previewRowRelation(job, input);
    await reviewRowRelation(job, { ...input, assessmentRevision: checked.assessmentRevision, action: 'accepted', actor: 'Reviewer', rationale: 'Reviewed connectivity', confirmed: true });
  };
  await writeFile(csvFile, 'id,name\n001,002\n002,\n003,\n'); await saveRowSubjectModel(job, await saveInput()); await accept();
  const blocked = await previewInstanceRdf(job, { graphPolicy: { connected: true } });
  assert.equal(blocked.exportable, false); assert.equal(blocked.combinedRelations.connectivity.groups, 2);
  assert.equal(blocked.combinedRelations.connectivity.isolatedEntities, 1);
  const confirmation = { actor: 'Exporter', confirmed: true };
  await assert.rejects(() => exportInstanceRdf(job, { ...confirmation, revision: blocked.revision, graphPolicy: blocked.graphPolicy }), /connectivity/);
  await assert.rejects(() => readFile(path.join(job, 'metadata/instance-rdf', blocked.revision, 'evidence.json')), { code: 'ENOENT' });
  const plain = await previewInstanceRdf(job); await exportInstanceRdf(job, { ...confirmation, revision: plain.revision });
  const oldFile = path.join(job, 'metadata/instance-rdf', plain.revision, 'evidence.json'), oldBytes = await readFile(oldFile, 'utf8');
  await writeFile(csvFile, 'id,name\n001,002\n002,\n003,002\n'); await saveRowSubjectModel(job, await saveInput()); await accept();
  const policy = { acyclic: true, maxIncomingSources: 2, connected: true };
  const passing = await previewInstanceRdf(job, { graphPolicy: policy });
  assert.equal(passing.exportable, true); assert.equal(passing.graphPolicyAssessment.methodVersion, 'sodpub-combined-graph-policy-3');
  await assert.rejects(() => exportInstanceRdf(job, { ...confirmation, revision: passing.revision, graphPolicy: { acyclic: true, maxIncomingSources: 2 } }), MetadataRevisionConflict);
  await exportInstanceRdf(job, { ...confirmation, revision: passing.revision, graphPolicy: policy });
  assert.ok((await downloadInstanceRdf(job, passing.revision)).length);
  const history = await readInstanceRdfHistory(job);
  assert.equal(history.entries.find(e => e.revision === passing.revision).status, 'current');
  assert.deepEqual(history.entries.find(e => e.revision === passing.revision).graphPolicy, policy);
  assert.equal(history.entries.find(e => e.revision === plain.revision).status, 'stale');
  const receiptFile = path.join(job, 'metadata/instance-rdf', passing.revision, 'evidence.json'), original = await readFile(receiptFile, 'utf8');
  for (const field of ['policy', 'assessment', 'report']) {
    const receipt = JSON.parse(original);
    if (field === 'policy') delete receipt.preview.graphPolicy.connected;
    if (field === 'assessment') receipt.preview.graphPolicyAssessment.connectivity.groups = 2;
    if (field === 'report') delete receipt.preview.combinedRelations.connectivity;
    await writeFile(receiptFile, JSON.stringify(receipt));
    assert.equal((await readInstanceRdfHistory(job)).entries.find(e => e.revision === passing.revision).status, 'damaged');
    await assert.rejects(() => downloadInstanceRdf(job, passing.revision));
    await writeFile(receiptFile, original);
  }
  await saveRowSubjectModel(job, await saveInput());
  await assert.rejects(() => downloadInstanceRdf(job, passing.revision), MetadataRevisionConflict);
  assert.equal(await readFile(oldFile, 'utf8'), oldBytes); assert.equal(await readFile(receiptFile, 'utf8'), original);
});

test('joint incoming-source policy binds exact confirmation, receipts, history and current downloads', async t => {
  const { job, saveInput } = await fixture(t);
  await writeFile(path.join(job, 'improved/dataset_improved.csv'), 'id,name\n001,003\n002,003\n003,\n');
  await saveRowSubjectModel(job, await saveInput());
  const input = { revision: (await readRowRelationOptions(job)).revision, columnIndex: 1, propertyIRI: 'https://example.test/related' };
  const check = await previewRowRelation(job, input);
  await reviewRowRelation(job, { ...input, assessmentRevision: check.assessmentRevision, action: 'accepted', actor: 'Reviewer', rationale: 'Reviewed incoming links', confirmed: true });
  const blocked = await previewInstanceRdf(job, { graphPolicy: { maxIncomingSources: 1 } });
  assert.equal(blocked.exportable, false); assert.equal(blocked.graphPolicyAssessment.incomingSources.aboveMaximum, 1);
  const confirmation = { actor: 'Exporter', confirmed: true };
  await assert.rejects(() => exportInstanceRdf(job, { ...confirmation, revision: blocked.revision, graphPolicy: blocked.graphPolicy }), /incoming-source/);
  const passing = await previewInstanceRdf(job, { graphPolicy: { acyclic: true, maxIncomingSources: 2 } });
  assert.equal(passing.exportable, true);
  for (const graphPolicy of [undefined, { acyclic: true }, { acyclic: true, maxIncomingSources: 3 }, { maxIncomingSources: 2 }]) {
    await assert.rejects(() => exportInstanceRdf(job, { ...confirmation, revision: passing.revision, graphPolicy }), MetadataRevisionConflict);
  }
  await exportInstanceRdf(job, { ...confirmation, revision: passing.revision, graphPolicy: passing.graphPolicy });
  const receiptFile = path.join(job, 'metadata/instance-rdf', passing.revision, 'evidence.json');
  const original = await readFile(receiptFile, 'utf8');
  assert.ok((await downloadInstanceRdf(job, passing.revision)).length);
  const history = await readInstanceRdfHistory(job);
  assert.equal(history.total, 1); assert.equal(history.entries[0].status, 'current');
  assert.deepEqual(history.entries[0].graphPolicy, { acyclic: true, maxIncomingSources: 2 });
  for (const field of ['policy', 'assessment', 'report']) {
    const receipt = JSON.parse(original);
    if (field === 'policy') receipt.preview.graphPolicy.maxIncomingSources = 1;
    if (field === 'assessment') receipt.preview.graphPolicyAssessment.incomingSources.observedMaximum = 0;
    if (field === 'report') delete receipt.preview.combinedRelations.incomingSources;
    await writeFile(receiptFile, JSON.stringify(receipt));
    assert.equal((await readInstanceRdfHistory(job)).entries[0].status, 'damaged');
    await assert.rejects(() => downloadInstanceRdf(job, passing.revision));
    await writeFile(receiptFile, original);
  }
  await saveRowSubjectModel(job, await saveInput());
  await assert.rejects(() => downloadInstanceRdf(job, passing.revision), MetadataRevisionConflict);
  assert.equal(await readFile(receiptFile, 'utf8'), original);
});

test('combined export policy binds preview, blocks cycles, survives download and rejects damaged receipts', async t => {
  const { job, saveInput } = await fixture(t);
  assert.deepEqual(await readInstanceRdfHistory(job), { schemaVersion: 'sodpub-instance-rdf-history-1', total: 0, entries: [] });
  await assert.rejects(() => readFile(path.join(job, 'metadata/instance-rdf')), { code: 'ENOENT' });
  const csvFile = path.join(job, 'improved/dataset_improved.csv');
  const graphPolicy = { acyclic: true };
  const accept = async () => {
    const input = { revision: (await readRowRelationOptions(job)).revision, columnIndex: 1, propertyIRI: 'https://example.test/related' };
    const check = await previewRowRelation(job, input);
    await reviewRowRelation(job, { ...input, assessmentRevision: check.assessmentRevision, action: 'accepted', actor: 'Reviewer', rationale: 'Confirmed links', confirmed: true });
  };
  await writeFile(csvFile, 'id,name\n001,002\n002,001\n'); await saveRowSubjectModel(job, await saveInput()); await accept();
  const plain = await previewInstanceRdf(job), strict = await previewInstanceRdf(job, { graphPolicy });
  assert.notEqual(plain.revision, strict.revision); assert.equal(strict.exportable, false);
  const confirmation = { actor: 'Exporter', confirmed: true };
  await assert.rejects(() => exportInstanceRdf(job, { ...confirmation, revision: plain.revision, graphPolicy }), MetadataRevisionConflict);
  await assert.rejects(() => exportInstanceRdf(job, { ...confirmation, revision: strict.revision }), MetadataRevisionConflict);
  await assert.rejects(() => exportInstanceRdf(job, { ...confirmation, revision: strict.revision, graphPolicy }), /acyclic export policy/);
  await assert.rejects(() => previewInstanceRdf(job, { graphPolicy: { acyclic: 'true' } }), /Invalid/);
  await assert.rejects(() => readFile(path.join(job, 'metadata/instance-rdf', strict.revision, 'evidence.json')), { code: 'ENOENT' });
  await exportInstanceRdf(job, { ...confirmation, revision: plain.revision });
  assert.ok((await downloadInstanceRdf(job, plain.revision)).length > 0);
  await writeFile(csvFile, 'id,name\n001,002\n002,\n'); await saveRowSubjectModel(job, await saveInput()); await accept();
  const accepted = await previewInstanceRdf(job, { graphPolicy });
  assert.equal(accepted.exportable, true); assert.equal(accepted.graphPolicyAssessment.passed, true);
  await exportInstanceRdf(job, { ...confirmation, revision: accepted.revision, graphPolicy });
  const currentPlain = await previewInstanceRdf(job);
  await exportInstanceRdf(job, { ...confirmation, revision: currentPlain.revision });
  let history = await readInstanceRdfHistory(job);
  assert.equal(history.total, 3);
  assert.equal(history.entries.find(e => e.revision === plain.revision).status, 'stale');
  assert.equal(history.entries.find(e => e.revision === currentPlain.revision).status, 'current');
  const strictEntry = history.entries.find(e => e.revision === accepted.revision);
  assert.equal(strictEntry.status, 'current'); assert.deepEqual(strictEntry.graphPolicy, graphPolicy);
  assert.equal(strictEntry.actor, 'Exporter'); assert.equal(strictEntry.bytes, accepted.bytes);
  assert.equal(strictEntry.generator, accepted.methodVersion);
  const receiptFile = path.join(job, 'metadata/instance-rdf', accepted.revision, 'evidence.json'), bytes = await readFile(receiptFile, 'utf8');
  assert.deepEqual(JSON.parse(bytes).preview.graphPolicy, graphPolicy);
  assert.ok((await downloadInstanceRdf(job, accepted.revision)).length > 0);
  assert.equal((await exportInstanceRdf(job, { ...confirmation, revision: accepted.revision, graphPolicy })).alreadyExported, true);
  assert.deepEqual(await readInstanceRdfHistory(job), history);
  for (const damage of ['policy', 'assessment']) {
    const receipt = JSON.parse(bytes);
    if (damage === 'policy') receipt.preview.graphPolicy.acyclic = false; else receipt.preview.graphPolicyAssessment.passed = false;
    await writeFile(receiptFile, JSON.stringify(receipt));
    const damagedEntry = (await readInstanceRdfHistory(job)).entries.find(e => e.revision === accepted.revision);
    assert.deepEqual(damagedEntry, { revision: accepted.revision, status: 'damaged' });
    await assert.rejects(() => downloadInstanceRdf(job, accepted.revision), /Damaged/);
    await assert.rejects(() => exportInstanceRdf(job, { ...confirmation, revision: accepted.revision, graphPolicy }), /Damaged/);
    await writeFile(receiptFile, bytes);
  }
  const turtleFile = path.join(job, 'metadata/instance-rdf', accepted.revision, 'instances.ttl');
  const turtleBytes = await readFile(turtleFile);
  await writeFile(turtleFile, 'damaged');
  assert.equal((await readInstanceRdfHistory(job)).entries.find(e => e.revision === accepted.revision).status, 'damaged');
  await writeFile(turtleFile, turtleBytes);
  const csvBytes = await readFile(csvFile);
  await writeFile(csvFile, 'id,name\n003,\n');
  history = await readInstanceRdfHistory(job);
  assert.ok(history.entries.every(e => e.status === 'unassessed'));
  await writeFile(csvFile, csvBytes);
  await writeFile(csvFile, 'id,name\n001,002\n002,001\n'); await saveRowSubjectModel(job, await saveInput()); await accept();
  await assert.rejects(() => downloadInstanceRdf(job, accepted.revision), MetadataRevisionConflict);
  assert.equal(await readFile(receiptFile, 'utf8'), bytes);
});

for (const mode of ['unique', 'coverage', 'cardinality']) test(`relationship rules (target rule: ${mode}) bind tokens, survive reload/export/removal and reject damaged histories`, async t => {
  const coverage = mode === 'coverage', cardinality = mode === 'cardinality';
  const { job, saveInput } = await fixture(t);
  await writeFile(path.join(job, 'improved/dataset_improved.csv'), 'id,name\n001,002\n002,001\n');
  await saveRowSubjectModel(job, await saveInput());
  const referencePolicy = { required: true, forbidSelfReferences: true, uniqueTargets: true, ...(coverage ? { requireAllTargets: true } : {}), ...(cardinality ? { targetCardinality: { min: 1, max: 1 } } : {}) };
  const input = { revision: (await readRowRelationOptions(job)).revision, columnIndex: 1, propertyIRI: 'https://example.test/related', referencePolicy };
  const checked = await previewRowRelation(job, input);
  const review = { ...input, assessmentRevision: checked.assessmentRevision, action: 'accepted', actor: 'Reviewer', rationale: 'Every row references a different record', confirmed: true };
  for (const policy of [undefined, { required: true }, { forbidSelfReferences: true }, { required: true, forbidSelfReferences: true }, ...(coverage ? [{ required: true, forbidSelfReferences: true, uniqueTargets: true }] : [])]) {
    await assert.rejects(() => reviewRowRelation(job, { ...review, referencePolicy: policy }), MetadataRevisionConflict);
  }
  if (cardinality) await assert.rejects(() => reviewRowRelation(job, { ...review, referencePolicy: { ...referencePolicy, targetCardinality: { min: 1, max: 2 } } }), MetadataRevisionConflict);
  await reviewRowRelation(job, review);
  const options = await readRowRelationOptions(job);
  assert.deepEqual(options.activeAssignments[0].referencePolicy, referencePolicy);
  assert.equal(options.activeAssignments[0].stale, false);
  assert.deepEqual(options.history[0].referencePolicy, referencePolicy);
  const preview = await previewInstanceRdf(job);
  assert.deepEqual(preview.relationColumns[0].referencePolicy, referencePolicy);
  if (cardinality) {
    assert.equal(preview.relationColumns[0].targetCardinality.withinBounds, 2);
    assert.equal(preview.relationColumns[0].targetCardinality.belowMinimum, 0);
  }
  if (coverage) assert.deepEqual(preview.relationColumns[0].targetCoverage, { totalTargets: 2, referencedTargets: 2, unreferencedTargets: 0 });
  await exportInstanceRdf(job, { revision: preview.revision, actor: 'Exporter', confirmed: true });
  assert.ok((await downloadInstanceRdf(job, preview.revision)).length > 0);
  const file = path.join(job, 'metadata/row-relation-reviews.json');
  const bytes = await readFile(file, 'utf8');
  const damaged = JSON.parse(bytes); delete damaged.reviews[0].referencePolicy;
  await writeFile(file, JSON.stringify(damaged));
  await assert.rejects(() => previewInstanceRdf(job), /Damaged relation reviews/);
  for (const malformed of ['null', 'false', '0']) {
    await writeFile(file, malformed);
    await assert.rejects(() => readRowRelationOptions(job), /Unknown relation review schema/);
  }
  await writeFile(file, bytes);
  await reviewRowRelation(job, { ...review, revision: options.revision, action: 'removed', referencePolicy: undefined });
  const removed = await readRowRelationOptions(job);
  assert.equal(removed.activeAssignments.length, 0);
  assert.deepEqual(removed.history[0].referencePolicy, referencePolicy);
  await assert.rejects(() => downloadInstanceRdf(job, preview.revision), MetadataRevisionConflict);
  const damagedRemoval = JSON.parse(await readFile(file, 'utf8')); delete damagedRemoval.reviews[1].referencePolicy;
  await writeFile(file, JSON.stringify(damagedRemoval));
  await assert.rejects(() => readRowRelationOptions(job), /Invalid relation removal history/);
});

test('relationship rules block incompatible acceptance while retaining explicit rejection', async t => {
  const { job, saveInput } = await fixture(t);
  await writeFile(path.join(job, 'improved/dataset_improved.csv'), 'id,name\n001,001\n002,\n');
  await saveRowSubjectModel(job, await saveInput());
  const input = { revision: (await readRowRelationOptions(job)).revision, columnIndex: 1, propertyIRI: 'https://example.test/related', referencePolicy: { required: true, forbidSelfReferences: true } };
  const checked = await previewRowRelation(job, input);
  assert.equal(checked.assessment.status, 'constraint-violations');
  const review = { ...input, assessmentRevision: checked.assessmentRevision, action: 'accepted', actor: 'Reviewer', rationale: 'Constraints violated', confirmed: true };
  await assert.rejects(() => reviewRowRelation(job, review), /does not pass/);
  await reviewRowRelation(job, { ...review, action: 'rejected' });
  const options = await readRowRelationOptions(job);
  assert.equal(options.activeAssignments.length, 0); assert.deepEqual(options.history[0].referencePolicy, input.referencePolicy);
});

for (const numeric of [false, true]) test(`conditional ${numeric ? 'numeric' : 'text'} classes bind rules to model reviews, row checks and RDF evidence`, async t => {
  const { job, definition } = await fixture(t);
  const source = { baseIRI: 'https://example.test/', turtle: `@prefix owl: <http://www.w3.org/2002/07/owl#>. @prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#>.
    <Record> a owl:Class. <Special> a owl:Class.
    <related> a owl:ObjectProperty; rdfs:domain <Record>; rdfs:range <Special>.
    <value> a owl:DatatypeProperty; rdfs:domain <Special>; rdfs:range <http://www.w3.org/2001/XMLSchema#string>.` };
  const ontology = previewOntology(source);
  await saveOntologyImport(job, { ...source, importId: ontology.importId, sourceName: 'conditional.ttl', actor: 'Importer', confirmed: true });
  await writeFile(path.join(job, 'improved/dataset_improved.csv'), numeric ? 'id,name,parent\n001,18,001\n002,17,001\n' : 'id,name,parent\n001,A,001\n002,B,001\n');
  await writeFile(path.join(job, 'metadata/csvw-metadata.json'), JSON.stringify({ tableSchema: { columns: ['id', 'name', 'parent'].map(name => ({ name })) } }));
  const rule = { columnIndex: 1, ...(numeric ? { numericRange: { min: '18' } } : { equals: 'A' }), classIRI: 'https://example.test/Special', and: [{ columnIndex: 2, equals: '001' }] };
  const changedRule = { ...rule, ...(numeric ? { numericRange: { max: '17' } } : { equals: 'B' }) };
  const model = { ...definition, ontologyImportId: ontology.importId, conditionalClasses: [rule] };
  await assert.rejects(() => previewRowSubjectModel(job, { ...model, conditionalClasses: [{ ...rule, classIRI: 'https://example.test/Unknown' }] }), /declared class/);
  const checked = await previewRowSubjectModel(job, model);
  const input = { ...model, revision: checked.revision, actor: 'Reviewer', rationale: 'Only A records are special', confirmed: true };
  await assert.rejects(() => saveRowSubjectModel(job, { ...input, conditionalClasses: [changedRule] }), MetadataRevisionConflict);
  await assert.rejects(() => saveRowSubjectModel(job, { ...input, conditionalClasses: [{ ...rule, and: [{ columnIndex: 2, equals: '002' }] }] }), MetadataRevisionConflict);
  await saveRowSubjectModel(job, input);
  const state = await readRowSubjectModel(job);
  assert.equal(state.stale, false); assert.deepEqual(state.current.model.definition.conditionalClasses, [rule]);
  const propertyOptions = await readRowPropertyOptions(job);
  const property = await checkRowProperty(job, { revision: propertyOptions.revision, columnIndex: 1, propertyIRI: 'https://example.test/value' });
  assert.equal(property.assessment.domainMismatchRows, 1);
  const relationInput = { revision: (await readRowRelationOptions(job)).revision, columnIndex: 2, propertyIRI: 'https://example.test/related' };
  const link = await previewRowRelation(job, relationInput);
  assert.equal(link.assessment.status, 'compatible-within-scope');
  await reviewRowRelation(job, { ...relationInput, assessmentRevision: link.assessmentRevision, action: 'accepted', actor: 'Reviewer', rationale: 'Both reference the special record', confirmed: true });
  const rdf = await previewInstanceRdf(job); assert.equal(rdf.triples, 5);
  assert.deepEqual(rdf.conditionalClassMatches[0], { ...rule, matchedRows: 1, ...(numeric ? { numericInvalidRows: 0, numericFindings: [] } : {}) });
  await exportInstanceRdf(job, { revision: rdf.revision, actor: 'Exporter', confirmed: true });
  const graph = new Parser().parse((await downloadInstanceRdf(job, rdf.revision)).toString());
  assert.deepEqual(graph.filter(q => q.object.value === rule.classIRI).map(q => q.subject.value), [definition.iriPrefix + '001']);
  const changed = { ...model, conditionalClasses: [changedRule] };
  await saveRowSubjectModel(job, { ...input, ...changed, revision: (await previewRowSubjectModel(job, changed)).revision });
  await assert.rejects(() => previewInstanceRdf(job), MetadataRevisionConflict);
  await assert.rejects(() => downloadInstanceRdf(job, rdf.revision), MetadataRevisionConflict);
  const next = await previewRowRelation(job, { ...relationInput, revision: (await readRowRelationOptions(job)).revision });
  assert.equal(next.assessment.typeMismatchCounts.target, 2);
});

test('cycle rules require exact preview tokens, reject cycles and survive retained export/removal', async t => {
  const { job, saveInput } = await fixture(t);
  await writeFile(path.join(job, 'improved/dataset_improved.csv'), 'id,name\n001,002\n002,001\n');
  await saveRowSubjectModel(job, await saveInput());
  const input = { revision: (await readRowRelationOptions(job)).revision, columnIndex: 1, propertyIRI: 'https://example.test/related', referencePolicy: { acyclic: true } };
  const checked = await previewRowRelation(job, input);
  const decision = { ...input, assessmentRevision: checked.assessmentRevision, action: 'accepted', actor: 'Reviewer', rationale: 'Hierarchy must terminate', confirmed: true };
  await assert.rejects(() => reviewRowRelation(job, decision), /does not pass/);
  await assert.rejects(() => reviewRowRelation(job, { ...decision, referencePolicy: {} }), MetadataRevisionConflict);
  await reviewRowRelation(job, { ...decision, action: 'rejected' });
  assert.deepEqual((await readRowRelationOptions(job)).history[0].referencePolicy, { acyclic: true });
  await writeFile(path.join(job, 'improved/dataset_improved.csv'), 'id,name\n001,002\n002,\n');
  await saveRowSubjectModel(job, await saveInput());
  const updated = { ...input, revision: (await readRowRelationOptions(job)).revision };
  const next = await previewRowRelation(job, updated);
  await reviewRowRelation(job, { ...decision, ...updated, assessmentRevision: next.assessmentRevision });
  const options = await readRowRelationOptions(job);
  assert.equal(options.activeAssignments[0].stale, false); assert.deepEqual(options.activeAssignments[0].referencePolicy, { acyclic: true });
  const rdf = await previewInstanceRdf(job);
  assert.deepEqual(rdf.relationColumns[0].referencePolicy, { acyclic: true });
  await exportInstanceRdf(job, { revision: rdf.revision, actor: 'Exporter', confirmed: true });
  assert.ok((await downloadInstanceRdf(job, rdf.revision)).length);
  await reviewRowRelation(job, { ...decision, revision: options.revision, action: 'removed', referencePolicy: undefined });
  assert.deepEqual((await readRowRelationOptions(job)).history[0].referencePolicy, { acyclic: true });
});

test('model review retains source binding/history without changing CSVW or CSV', async t => {
  const { job, definition, saveInput } = await fixture(t);
  const csv = await readFile(path.join(job, 'improved/dataset_improved.csv'));
  const csvw = await readFile(path.join(job, 'metadata/csvw-metadata.json'));
  assert.equal((await readRowSubjectModel(job)).current, null);
  const input = await saveInput();
  await assert.rejects(() => saveRowSubjectModel(job, { ...input, confirmed: false }));
  await assert.rejects(() => saveRowSubjectModel(job, { ...input, iriPrefix: 'https://changed.test/' }), MetadataRevisionConflict);
  await saveRowSubjectModel(job, input);
  let state = await readRowSubjectModel(job);
  assert.equal(state.stale, false); assert.equal(state.historyCount, 1);
  assert.equal(state.current.model.examples[0].subjectIRI, definition.iriPrefix + '001');
  await saveRowSubjectModel(job, { ...await saveInput(), actor: 'Second reviewer' });
  state = await readRowSubjectModel(job);
  assert.equal(state.historyCount, 2);
  const saved = JSON.parse(await readFile(path.join(job, 'metadata/row-subject-model.json'), 'utf8'));
  assert.deepEqual(saved.reviews.map(r => r.actor), ['Reviewer', 'Second reviewer']);
  assert.deepEqual(await readFile(path.join(job, 'improved/dataset_improved.csv')), csv);
  assert.deepEqual(await readFile(path.join(job, 'metadata/csvw-metadata.json')), csvw);
});

test('multiple classes require declarations in the selected import, bind confirmation and invalidate reviewed relationships after type removal', async t => {
  const { job } = await fixture(t);
  const before = await Promise.all(['metadata/csvw-metadata.json', 'improved/dataset_improved.csv'].map(f => readFile(path.join(job, f))));
  const source = { baseIRI: 'https://example.test/', turtle: `@prefix owl: <http://www.w3.org/2002/07/owl#>. @prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#>.
    <Entity> a owl:Class. <Tagged> a owl:Class. <Located> a owl:Class.
    <label> a owl:DatatypeProperty; rdfs:domain <Entity>, <Tagged>; rdfs:range <http://www.w3.org/2001/XMLSchema#string>.
    <link> a owl:ObjectProperty; rdfs:domain <Tagged>; rdfs:range <Entity>, <Tagged>.` };
  const ontology = previewOntology(source);
  await saveOntologyImport(job, { ...source, importId: ontology.importId, confirmed: true, actor: 'Importer', sourceName: 'multiple.ttl' });
  const single = { columnIndex: 0, iriPrefix: 'https://example.test/entities/', ontologyImportId: ontology.importId, classIRI: 'https://example.test/Entity' };
  const multiple = { ...single, additionalClassIRIs: ['https://example.test/Tagged'] };
  const save = async definition => saveRowSubjectModel(job, { ...definition, revision: (await previewRowSubjectModel(job, definition)).revision, actor: 'Reviewer', rationale: 'Explicit reviewed types', confirmed: true });
  await save(single);
  await assert.rejects(() => previewRowSubjectModel(job, { ...single, additionalClassIRIs: ['https://example.test/Record'] }), /declared class/); // Only in the other import.
  const preview = await previewRowSubjectModel(job, multiple);
  await assert.rejects(() => saveRowSubjectModel(job, { ...multiple, additionalClassIRIs: ['https://example.test/Located'], revision: preview.revision, actor: 'Reviewer', rationale: 'Different types', confirmed: true }), MetadataRevisionConflict);
  await save(multiple);
  assert.deepEqual((await readRowSubjectModel(job)).current.model.definition.additionalClassIRIs, multiple.additionalClassIRIs);
  const options = await readRowPropertyOptions(job);
  const property = await checkRowProperty(job, { revision: options.revision, columnIndex: 1, propertyIRI: 'https://example.test/label' });
  assert.equal(property.assessment.status, 'compatible-within-scope'); assert.equal(property.assessment.methodVersion, 'sodpub-ontology-applicability-2');
  const relations = await readRowRelationOptions(job);
  const request = { revision: relations.revision, columnIndex: 0, propertyIRI: 'https://example.test/link' };
  const checked = await previewRowRelation(job, request);
  assert.equal(checked.assessment.methodVersion, 'sodpub-row-relation-check-3');
  await reviewRowRelation(job, { ...request, assessmentRevision: checked.assessmentRevision, action: 'accepted', actor: 'Reviewer', rationale: 'Reviewed self reference', confirmed: true });
  const rdf = await previewInstanceRdf(job); assert.equal(rdf.triples, 6); assert.deepEqual(rdf.classIRIs, [single.classIRI, ...multiple.additionalClassIRIs]);
  await exportInstanceRdf(job, { revision: rdf.revision, actor: 'Reviewer', confirmed: true });
  const beforeRdf = await downloadInstanceRdf(job, rdf.revision);
  await save(single);
  const changed = await readRowRelationOptions(job); assert.equal(changed.activeAssignments[0].stale, true);
  await assert.rejects(() => downloadInstanceRdf(job, rdf.revision), MetadataRevisionConflict);
  assert.deepEqual(await readFile(path.join(job, 'metadata/instance-rdf', rdf.revision, 'instances.ttl')), beforeRdf);
  await reviewRowRelation(job, { ...request, revision: changed.revision, action: 'removed', actor: 'Reviewer', rationale: 'Type removed', confirmed: true });
  assert.equal((await readRowRelationOptions(job)).activeAssignments.length, 0);
  assert.deepEqual(await Promise.all(['metadata/csvw-metadata.json', 'improved/dataset_improved.csv'].map(f => readFile(path.join(job, f)))), before);
});

test('property checks require a current reviewed model and revision and do not mutate evidence', async t => {
  const { job, saveInput } = await fixture(t);
  await assert.rejects(() => readRowPropertyOptions(job), MetadataRevisionConflict);
  await saveRowSubjectModel(job, await saveInput());
  const files = ['metadata/row-subject-model.json', 'metadata/csvw-metadata.json', 'package-refresh/package-refresh-status.json'];
  const before = await Promise.all(files.map(file => readFile(path.join(job, file))));
  const options = await readRowPropertyOptions(job);
  const input = { columnIndex: 0, propertyIRI: 'https://example.test/identifier', revision: options.revision };
  const report = await checkRowProperty(job, input);
  assert.equal(report.assessment.status, 'compatible-within-scope');
  assert.equal(report.assessment.counts.valid, 2);
  await assert.rejects(() => checkRowProperty(job, { ...input, propertyIRI: 'https://example.test/unknown' }), /Choose a property/);
  await assert.rejects(() => checkRowProperty(job, { ...input, columnIndex: 2 }), /Invalid column/);
  assert.deepEqual(await Promise.all(files.map(file => readFile(path.join(job, file)))), before);
  await saveRowSubjectModel(job, { ...await saveInput(), actor: 'Other reviewer' });
  await assert.rejects(() => checkRowProperty(job, input), MetadataRevisionConflict);
  await writeFile(path.join(job, 'improved/dataset_improved.csv'), 'id,name\n003,C\n');
  await assert.rejects(() => readRowPropertyOptions(job), MetadataRevisionConflict);
});

test('relation previews resolve exact identifiers without writes and reject stale contexts', async t => {
  const { job, saveInput } = await fixture(t);
  await assert.rejects(() => readRowRelationOptions(job), MetadataRevisionConflict);
  await writeFile(path.join(job, 'improved/dataset_improved.csv'), 'id,name\n001,002\n002,001\n');
  await saveRowSubjectModel(job, await saveInput());
  const files = ['metadata/row-subject-model.json', 'metadata/csvw-metadata.json', 'package-refresh/package-refresh-status.json', 'improved/dataset_improved.csv'];
  const before = await Promise.all(files.map(file => readFile(path.join(job, file))));
  const options = await readRowRelationOptions(job);
  assert.deepEqual(options.properties.map(p => p.iri), ['https://example.test/related']);
  const input = { columnIndex: 1, propertyIRI: 'https://example.test/related', revision: options.revision };
  const report = await previewRowRelation(job, input);
  assert.equal(report.assessment.status, 'compatible-within-scope');
  assert.equal(report.assessment.counts.resolved, 2);
  assert.equal(report.assessment.examples[0].targetIRI, 'https://example.test/entities/002');
  assert.equal(report.assessment.assignmentsApplied, false);
  assert.equal(report.assessment.rdfGenerated, false);
  await assert.rejects(() => previewRowRelation(job, { ...input, propertyIRI: 'https://example.test/identifier' }), /Choose an object property/);
  await assert.rejects(() => previewRowRelation(job, { ...input, columnIndex: 2 }), /Invalid reference column/);
  assert.deepEqual(await Promise.all(files.map(file => readFile(path.join(job, file)))), before);
  await saveRowSubjectModel(job, { ...await saveInput(), actor: 'Other reviewer' });
  await assert.rejects(() => previewRowRelation(job, input), MetadataRevisionConflict);
  await writeFile(path.join(job, 'improved/dataset_improved.csv'), 'id,name\n003,001\n');
  await assert.rejects(() => readRowRelationOptions(job), MetadataRevisionConflict);
});

test('relationship decisions retain provenance, invalidate RDF revisions and allow stale removals without CSVW edits', async t => {
  const { job, saveInput } = await fixture(t);
  await writeFile(path.join(job, 'improved/dataset_improved.csv'), 'id,name\n001,002\n002,001\n');
  await saveRowSubjectModel(job, await saveInput());
  const originals = await Promise.all(['improved/dataset_improved.csv', 'metadata/csvw-metadata.json', 'metadata/row-subject-model.json'].map(file => readFile(path.join(job, file))));
  const input = async (columnIndex = 1) => {
    const options = await readRowRelationOptions(job);
    const preview = await previewRowRelation(job, { revision: options.revision, columnIndex, propertyIRI: 'https://example.test/related' });
    return { revision: options.revision, assessmentRevision: preview.assessmentRevision, columnIndex, propertyIRI: 'https://example.test/related', action: 'accepted', actor: 'Relation reviewer', rationale: 'Reviewed record links including cycles', confirmed: true };
  };
  const first = await input();
  await assert.rejects(() => reviewRowRelation(job, { ...first, confirmed: false }), /confirmation|decision/);
  await assert.rejects(() => reviewRowRelation(job, { ...first, assessmentRevision: '0'.repeat(64) }), MetadataRevisionConflict);
  await reviewRowRelation(job, { ...first, action: 'rejected' });
  assert.equal((await readRowRelationOptions(job)).activeAssignments.length, 0);
  await assert.rejects(() => reviewRowRelation(job, first), MetadataRevisionConflict);
  const next = await input();
  const concurrent = await Promise.allSettled([reviewRowRelation(job, next), reviewRowRelation(job, next)]);
  assert.equal(concurrent.filter(r => r.status === 'fulfilled').length, 1);
  assert.equal(concurrent.filter(r => r.status === 'rejected' && r.reason instanceof MetadataRevisionConflict).length, 1);
  assert.deepEqual(await Promise.all(['improved/dataset_improved.csv', 'metadata/csvw-metadata.json', 'metadata/row-subject-model.json'].map(file => readFile(path.join(job, file)))), originals);
  let options = await readRowRelationOptions(job);
  assert.equal(options.historyCount, 2); assert.equal(options.activeAssignments[0].stale, false);
  await assert.rejects(async () => reviewRowRelation(job, { ...await input(), action: 'rejected' }), /Remove an active/);
  const rdf = await previewInstanceRdf(job);
  assert.equal(rdf.emittedRelations, 2); assert.equal(rdf.triples, 4); assert.equal(rdf.applicationSha256, null);
  await exportInstanceRdf(job, { revision: rdf.revision, confirmed: true, actor: 'Exporter' });
  const triples = new Parser().parse((await downloadInstanceRdf(job, rdf.revision)).toString('utf8'));
  const edges = triples.filter(q => q.predicate.value === 'https://example.test/related');
  assert.equal(edges.length, 2); assert.ok(edges.every(q => q.object.termType === 'NamedNode'));
  assert.equal(edges[0].object.value, 'https://example.test/entities/002');
  assert.equal((await exportInstanceRdf(job, { revision: rdf.revision, confirmed: true, actor: 'Retry' })).alreadyExported, true);
  // A CSVW-only change must also require a new relationship review.
  await writeFile(path.join(job, 'metadata/csvw-metadata.json'), JSON.stringify({ dialect: { delimiter: ',' }, tableSchema: { columns: [{ name: 'id', datatype: 'string' }, { name: 'name' }] } }));
  await saveRowSubjectModel(job, await saveInput());
  assert.equal((await readRowRelationOptions(job)).activeAssignments[0].stale, true);
  await assert.rejects(() => previewInstanceRdf(job), MetadataRevisionConflict);
  await reviewRowRelation(job, await input());
  await assert.rejects(() => downloadInstanceRdf(job, rdf.revision), MetadataRevisionConflict);
  assert.equal((await previewInstanceRdf(job)).emittedRelations, 2);
  // Dropping the reference column makes it unselectable but must not trap the user.
  await writeFile(path.join(job, 'improved/dataset_improved.csv'), 'id\n001\n002\n');
  await writeFile(path.join(job, 'metadata/csvw-metadata.json'), JSON.stringify({ tableSchema: { columns: [{ name: 'id' }] } }));
  await saveRowSubjectModel(job, await saveInput());
  options = await readRowRelationOptions(job);
  assert.equal(options.activeAssignments[0].stale, true);
  await reviewRowRelation(job, { ...first, revision: options.revision, action: 'removed', rationale: 'Reference column removed' });
  options = await readRowRelationOptions(job);
  assert.equal(options.activeAssignments.length, 0); assert.equal(options.historyCount, 4);
  assert.equal(options.history[0].action, 'removed');
  await assert.rejects(() => previewInstanceRdf(job), MetadataRevisionConflict);
});

test('invalid relationship acceptance and damaged retained evidence cannot produce RDF', async t => {
  const { job, saveInput } = await fixture(t);
  await saveRowSubjectModel(job, await saveInput());
  const options = await readRowRelationOptions(job);
  const checked = await previewRowRelation(job, { revision: options.revision, columnIndex: 1, propertyIRI: 'https://example.test/related' });
  assert.equal(checked.assessment.status, 'unresolved-targets');
  const input = { revision: options.revision, assessmentRevision: checked.assessmentRevision, columnIndex: 1, propertyIRI: 'https://example.test/related', action: 'accepted', actor: 'Reviewer', rationale: 'Missing target identifiers', confirmed: true };
  await assert.rejects(() => reviewRowRelation(job, input), /does not pass/);
  assert.equal((await readRowRelationOptions(job)).historyCount, 0);
  await reviewRowRelation(job, { ...input, action: 'rejected' });
  await assert.rejects(() => previewInstanceRdf(job), MetadataRevisionConflict);
  const current = await readRowRelationOptions(job);
  const self = await previewRowRelation(job, { revision: current.revision, columnIndex: 0, propertyIRI: input.propertyIRI });
  await reviewRowRelation(job, { ...input, revision: current.revision, columnIndex: 0, assessmentRevision: self.assessmentRevision, rationale: 'Explicitly reviewed self links' });
  assert.equal((await previewInstanceRdf(job)).emittedRelations, 2);
  const file = path.join(job, 'metadata/row-relation-reviews.json');
  const record = JSON.parse(await readFile(file, 'utf8'));
  record.reviews.at(-1).assessment.counts.resolved = 999;
  await writeFile(file, JSON.stringify(record));
  assert.equal((await readRowRelationOptions(job)).activeAssignments[0].stale, true);
  await assert.rejects(() => previewInstanceRdf(job), MetadataRevisionConflict);
  await writeFile(file, '{}');
  await assert.rejects(() => readRowRelationOptions(job), /schema/);
});

test('composite models retain ordered keys, preserve legacy evidence and allow obsolete single-key relations to be removed', async t => {
  const { job, definition, saveInput } = await fixture(t);
  await saveRowSubjectModel(job, await saveInput());
  const legacy = await readRowSubjectModel(job);
  assert.equal(legacy.stale, false); assert.equal(legacy.current.model.methodVersion, 'sodpub-row-subject-model-1');
  assert.deepEqual(legacy.current.model.definition, definition);
  const relationOptions = await readRowRelationOptions(job);
  const relation = await previewRowRelation(job, { revision: relationOptions.revision, columnIndex: 0, propertyIRI: 'https://example.test/related' });
  await reviewRowRelation(job, { revision: relationOptions.revision, assessmentRevision: relation.assessmentRevision, columnIndex: 0, propertyIRI: 'https://example.test/related', action: 'accepted', actor: 'Reviewer', rationale: 'Self references reviewed', confirmed: true });
  const composite = { ...definition, columnIndices: [0, 1] };
  const preview = await previewRowSubjectModel(job, composite);
  const save = { ...composite, revision: preview.revision, actor: 'Reviewer', rationale: 'Explicit composite identifier', confirmed: true };
  await assert.rejects(() => saveRowSubjectModel(job, { ...save, columnIndex: 1, columnIndices: [1, 0] }), MetadataRevisionConflict);
  await saveRowSubjectModel(job, save);
  const state = await readRowSubjectModel(job);
  assert.equal(state.stale, false); assert.equal(state.current.model.methodVersion, 'sodpub-row-subject-model-2');
  assert.deepEqual(state.current.model.definition.columnIndices, [0, 1]);
  assert.equal(state.current.model.examples[0].subjectIRI, definition.iriPrefix + '001/A');
  const options = await readRowRelationOptions(job);
  assert.equal(options.supportsReferences, true); assert.deepEqual(options.identifierColumnIndices, [0, 1]);
  assert.equal(options.activeAssignments[0].stale, true);
  await assert.rejects(() => previewRowRelation(job, { revision: options.revision, columnIndex: 0, propertyIRI: 'https://example.test/related' }), /Reference columns/);
  await assert.rejects(() => previewInstanceRdf(job), MetadataRevisionConflict);
  await reviewRowRelation(job, { revision: options.revision, columnIndex: 0, propertyIRI: 'https://example.test/related', action: 'removed', actor: 'Reviewer', rationale: 'Single-column targets no longer apply', confirmed: true });
  assert.equal((await readRowRelationOptions(job)).activeAssignments.length, 0);
  const properties = await readRowPropertyOptions(job);
  assert.equal((await checkRowProperty(job, { revision: properties.revision, columnIndex: 0, propertyIRI: 'https://example.test/identifier' })).assessment.status, 'compatible-within-scope');
});

test('composite relationship decisions bind all ordered columns, coexist by tuple and survive explicit stale removal', async t => {
  const { job, definition } = await fixture(t);
  const csv = 'area,id,parentArea,parentId,otherId\n001,01,,,\n001,02,001,01,02\n002,01,001,02,01\n';
  await writeFile(path.join(job, 'improved/dataset_improved.csv'), csv);
  await writeFile(path.join(job, 'metadata/csvw-metadata.json'), JSON.stringify({ tableSchema: { columns: ['area', 'id', 'parentArea', 'parentId', 'otherId'].map(name => ({ name })) } }));
  const composite = { ...definition, columnIndices: [0, 1] };
  const save = async () => saveRowSubjectModel(job, { ...composite, revision: (await previewRowSubjectModel(job, composite)).revision, actor: 'Reviewer', rationale: 'Composite row identity', confirmed: true });
  await save();
  const decision = async columnIndices => {
    const options = await readRowRelationOptions(job);
    const input = { revision: options.revision, columnIndex: columnIndices[0], columnIndices, propertyIRI: 'https://example.test/related' };
    const report = await previewRowRelation(job, input);
    return { ...input, assessmentRevision: report.assessmentRevision, action: 'accepted', actor: 'Reviewer', rationale: 'Reviewed ordered target tuple', confirmed: true };
  };
  const first = await decision([2, 3]);
  await assert.rejects(() => reviewRowRelation(job, { ...first, columnIndices: [2, 4] }), MetadataRevisionConflict);
  await reviewRowRelation(job, first);
  await reviewRowRelation(job, await decision([2, 4]));
  let options = await readRowRelationOptions(job);
  assert.deepEqual(options.activeAssignments.map(a => a.columnIndices), [[2, 3], [2, 4]]);
  assert.ok(options.activeAssignments.every(a => !a.stale));
  const rdf = await previewInstanceRdf(job);
  assert.equal(rdf.emittedRelations, 4); assert.equal(rdf.triples, 7);
  await exportInstanceRdf(job, { revision: rdf.revision, actor: 'Exporter', confirmed: true });
  const triples = new Parser().parse((await downloadInstanceRdf(job, rdf.revision)).toString('utf8'));
  assert.ok(triples.some(q => q.subject.value.endsWith('/002/01') && q.object.value.endsWith('/001/02')));
  assert.equal(await readFile(path.join(job, 'improved/dataset_improved.csv'), 'utf8'), csv);
  const remove = { ...first, revision: options.revision, action: 'removed' };
  await assert.rejects(() => reviewRowRelation(job, { ...remove, columnIndices: undefined }), /No matching/);
  await assert.rejects(() => reviewRowRelation(job, { ...remove, columnIndex: 1 }), /No matching/);
  await reviewRowRelation(job, remove);
  options = await readRowRelationOptions(job);
  assert.deepEqual(options.activeAssignments.map(a => a.columnIndices), [[2, 4]]);
  await assert.rejects(() => downloadInstanceRdf(job, rdf.revision), MetadataRevisionConflict);
  await writeFile(path.join(job, 'improved/dataset_improved.csv'), 'area,id\n001,01\n001,02\n');
  await writeFile(path.join(job, 'metadata/csvw-metadata.json'), JSON.stringify({ tableSchema: { columns: [{ name: 'area' }, { name: 'id' }] } }));
  await save(); options = await readRowRelationOptions(job);
  assert.equal(options.activeAssignments[0].stale, true);
  await assert.rejects(() => previewInstanceRdf(job), MetadataRevisionConflict);
  await reviewRowRelation(job, { ...remove, revision: options.revision, columnIndices: [2, 4] });
  assert.equal((await readRowRelationOptions(job)).activeAssignments.length, 0);
});

test('only one concurrent save wins; changed CSV or ontology marks saved model stale', async t => {
  const { job, definition, saveInput } = await fixture(t);
  const input = await saveInput();
  const outcomes = await Promise.allSettled([saveRowSubjectModel(job, input), saveRowSubjectModel(job, input)]);
  assert.equal(outcomes.filter(o => o.status === 'fulfilled').length, 1);
  const old = await saveInput();
  await writeFile(path.join(job, 'improved/dataset_improved.csv'), 'id,name\n003,C\n');
  assert.equal((await readRowSubjectModel(job)).stale, true);
  await assert.rejects(() => saveRowSubjectModel(job, old), MetadataRevisionConflict);
  await saveRowSubjectModel(job, await saveInput());
  await writeFile(path.join(job, 'metadata/ontology-imports', definition.ontologyImportId + '.json'), '{}');
  assert.equal((await readRowSubjectModel(job)).stale, true);
  await assert.rejects(() => previewRowSubjectModel(job, definition), /declared class/);
});

test('invalid identifiers, unknown classes, damaged model evidence and redirected directories are refused', async t => {
  const { job, definition, saveInput } = await fixture(t);
  await assert.rejects(() => previewRowSubjectModel(job, { ...definition, classIRI: 'https://example.test/Unknown' }), /declared class/);
  await writeFile(path.join(job, 'improved/dataset_improved.csv'), 'id,name\n001,A\n001,B\n');
  assert.equal((await previewRowSubjectModel(job, definition)).model.valid, false);
  const invalid = await saveInput();
  await assert.rejects(() => saveRowSubjectModel(job, invalid), /unique/);
  await writeFile(path.join(job, 'metadata/row-subject-model.json'), '{}');
  await assert.rejects(() => readRowSubjectModel(job), /Damaged/);
  const separate = await fixture(t), outside = await fixture(t);
  // Replace only this generated fixture's empty model location with an external junction.
  const link = path.join(separate.job, 'metadata/row-subject-model.json');
  await symlink(outside.job, link, 'junction');
  await assert.rejects(() => readRowSubjectModel(separate.job), /Invalid model input/);
});
