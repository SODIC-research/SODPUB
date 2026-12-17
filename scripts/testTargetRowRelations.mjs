import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile, rm, symlink, rename } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { previewOntology, saveOntologyImport } from '../services/api/dist/ontologyImports.js';
import { previewRowSubjectModel, saveRowSubjectModel } from '../services/api/dist/rowSubjectModels.js';
import { readTargetRelationOptions, previewTargetRowRelation, reviewTargetRowRelation, readTargetRelationHistory } from '../services/api/dist/targetRowRelations.js';
import { previewInstanceRdf, exportInstanceRdf, downloadInstanceRdf, readInstanceRdfHistory } from '../services/api/dist/instanceRdf.js';
import { Parser } from 'n3';
import { MetadataRevisionConflict, withMetadataLock } from '../services/api/dist/metadataMutation.js';

async function fixture(t, reverse = false, multiClass = false) {
  const root = await mkdtemp(path.join(tmpdir(), 'sodpub-target-relations-'));
  t.after(async () => {
    assert.equal(path.dirname(root), path.resolve(tmpdir())); assert.ok(path.basename(root).startsWith('sodpub-target-relations-'));
    await rm(root, { recursive: true, force: true });
  });
  async function job(csv, names, className, columnIndices) {
    const id = randomUUID(), directory = path.join(root, id, 'sodpub-output');
    await mkdir(path.join(directory, 'metadata'), { recursive: true }); await mkdir(path.join(directory, 'improved'));
    await writeFile(path.join(root, id, 'manifest.json'), JSON.stringify({ jobId: id, status: 'completed' }));
    await writeFile(path.join(directory, 'improved/dataset_improved.csv'), csv);
    await writeFile(path.join(directory, 'metadata/csvw-metadata.json'), JSON.stringify({ tableSchema: { columns: names.map(name => ({ name })) } }));
    const source = { baseIRI: 'https://example.test/', turtle: `@prefix owl: <http://www.w3.org/2002/07/owl#>. @prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#>.
      <Record> a owl:Class. <Place> a owl:Class. <Tagged> a owl:Class. <Located> a owl:Class.
      <locatedAt> a owl:ObjectProperty; rdfs:domain <Record>${multiClass ? ', <Tagged>' : ''}; rdfs:range <Place>${multiClass ? ', <Located>' : ''}.
      <contains> a owl:ObjectProperty; rdfs:domain <Place>; rdfs:range <Record>.` };
    const ontology = previewOntology(source);
    await saveOntologyImport(directory, { ...source, importId: ontology.importId, sourceName: 'fixture.ttl', actor: 'Importer', confirmed: true });
    const definition = { columnIndex: 0, ...(columnIndices ? { columnIndices } : {}), iriPrefix: `https://example.test/${className}/`, classIRI: 'https://example.test/' + className, ontologyImportId: ontology.importId,
      ...(multiClass ? { additionalClassIRIs: ['https://example.test/' + (className === 'Record' ? 'Tagged' : 'Located')] } : {}) };
    const save = async () => saveRowSubjectModel(directory, { ...definition, revision: (await previewRowSubjectModel(directory, definition)).revision, actor: 'Reviewer', rationale: 'Reviewed row identity', confirmed: true });
    await save(); return { id, directory, definition, save };
  }
  const source = await job('id,area,place\nrecord1,001,01\nrecord2,001,02\n', ['id', 'area', 'place'], 'Record');
  const target = reverse ? await job('area,place,record\n001,02,record2\n001,01,record1\n', ['area', 'place', 'record'], 'Place', [0, 1])
    : await job('area,place\n001,02\n001,01\n', ['area', 'place'], 'Place', [0, 1]);
  const input = async () => ({ targetJobId: target.id, revision: (await readTargetRelationOptions(root, source.id, { targetJobId: target.id })).revision,
    columnIndex: 1, columnIndices: [1, 2], propertyIRI: 'https://example.test/locatedAt' });
  return { root, source, target, input };
}

for (const mode of ['unique', 'coverage', 'cardinality']) test(`target rules (target rule: ${mode}) bind previews, retained evidence and removal without a target`, async t => {
  const coverage = mode === 'coverage', cardinality = mode === 'cardinality';
  const { root, source, target, input } = await fixture(t);
  const referencePolicy = { required: true, forbidSelfReferences: true, uniqueTargets: true, ...(coverage ? { requireAllTargets: true } : {}), ...(cardinality ? { targetCardinality: { min: 1, max: 1 } } : {}) };
  const request = { ...await input(), referencePolicy };
  const checked = await previewTargetRowRelation(root, source.id, request);
  assert.equal(checked.assessment.methodVersion, cardinality ? 'sodpub-target-row-relation-check-9' : coverage ? 'sodpub-target-row-relation-check-8' : 'sodpub-target-row-relation-check-4');
  const review = { ...request, assessmentRevision: checked.assessmentRevision, action: 'accepted', actor: 'Reviewer', rationale: 'Mandatory place reference', confirmed: true };
  for (const policy of [undefined, { required: true }, { forbidSelfReferences: true }, { required: true, forbidSelfReferences: true }, ...(coverage ? [{ required: true, forbidSelfReferences: true, uniqueTargets: true }] : [])]) {
    await assert.rejects(() => reviewTargetRowRelation(root, source.id, { ...review, referencePolicy: policy }), MetadataRevisionConflict);
  }
  if (cardinality) await assert.rejects(() => reviewTargetRowRelation(root, source.id, { ...review, referencePolicy: { ...referencePolicy, targetCardinality: { min: 1, max: 2 } } }), MetadataRevisionConflict);
  await reviewTargetRowRelation(root, source.id, review);
  const options = await readTargetRelationOptions(root, source.id, { targetJobId: target.id });
  assert.deepEqual(options.activeAssignments[0].referencePolicy, referencePolicy);
  const preview = await previewInstanceRdf(source.directory);
  assert.deepEqual(preview.relationColumns[0].referencePolicy, referencePolicy);
  if (cardinality) {
    assert.equal(preview.relationColumns[0].targetCardinality.withinBounds, 2);
    assert.equal(preview.relationColumns[0].targetCardinality.belowMinimum, 0);
  }
  if (coverage) assert.deepEqual(preview.relationColumns[0].targetCoverage, { totalTargets: 2, referencedTargets: 2, unreferencedTargets: 0 });
  await exportInstanceRdf(source.directory, { revision: preview.revision, actor: 'Exporter', confirmed: true });
  const receipt = JSON.parse(await readFile(path.join(source.directory, 'metadata/instance-rdf', preview.revision, 'evidence.json'), 'utf8'));
  assert.deepEqual(receipt.preview.relationColumns[0].referencePolicy, referencePolicy);
  const file = path.join(source.directory, 'metadata/target-relation-reviews.json');
  const bytes = await readFile(file, 'utf8'), damaged = JSON.parse(bytes);
  delete damaged.reviews[0].referencePolicy; await writeFile(file, JSON.stringify(damaged));
  await assert.rejects(() => previewInstanceRdf(source.directory), /Damaged target relationship reviews/);
  await writeFile(file, bytes);
  await rename(path.dirname(target.directory), path.join(root, 'unavailable-target'));
  const exports = await readInstanceRdfHistory(source.directory);
  assert.equal(exports.total, 1); assert.equal(exports.entries[0].status, 'unassessed');
  assert.equal(exports.entries[0].revision, preview.revision); assert.equal(exports.entries[0].actor, 'Exporter');
  const history = await readTargetRelationHistory(root, source.id);
  await reviewTargetRowRelation(root, source.id, { ...review, revision: history.revision, action: 'removed', referencePolicy: undefined });
  const removed = await readTargetRelationHistory(root, source.id);
  assert.equal(removed.activeAssignments.length, 0); assert.deepEqual(removed.history[0].referencePolicy, referencePolicy);
  await assert.rejects(() => downloadInstanceRdf(source.directory, preview.revision), MetadataRevisionConflict);
});

for (const cardinality of [false, true]) test(`adding an unused target invalidates constrained exports (cardinality=${cardinality}) and blocks acceptance until reviewed`, async t => {
  const { root, source, target, input } = await fixture(t);
  const referencePolicy = cardinality ? { targetCardinality: { min: 1, max: 1 } } : { requireAllTargets: true };
  await accept(root, source, { ...await input(), referencePolicy });
  const preview = await previewInstanceRdf(source.directory);
  await exportInstanceRdf(source.directory, { revision: preview.revision, actor: 'Exporter', confirmed: true });
  const artifact = path.join(source.directory, 'metadata/instance-rdf', preview.revision, 'evidence.json');
  const historical = await readFile(artifact);
  await writeFile(path.join(target.directory, 'improved/dataset_improved.csv'), 'area,place\n001,02\n001,01\n001,03\n');
  await target.save();
  await assert.rejects(() => previewInstanceRdf(source.directory), MetadataRevisionConflict);
  await assert.rejects(() => downloadInstanceRdf(source.directory, preview.revision), MetadataRevisionConflict);
  const request = { ...await input(), referencePolicy };
  const checked = await previewTargetRowRelation(root, source.id, request);
  assert.equal(checked.assessment.status, 'constraint-violations');
  if (cardinality) {
    assert.equal(checked.assessment.targetCardinality.belowMinimum, 1);
    assert.deepEqual(checked.assessment.targetCardinality.findings, [{ targetRow: 3, targetIRI: 'https://example.test/Place/001/03', references: 0, reason: 'below-minimum' }]);
  } else assert.deepEqual(checked.assessment.targetCoverage, { totalTargets: 3, referencedTargets: 2, unreferencedTargets: 1,
    findings: [{ targetRow: 3, targetIRI: 'https://example.test/Place/001/03' }] });
  const review = { ...request, assessmentRevision: checked.assessmentRevision, action: 'accepted', actor: 'Reviewer', rationale: 'New target remains unused', confirmed: true };
  await assert.rejects(() => reviewTargetRowRelation(root, source.id, review), /does not pass/);
  await assert.rejects(() => reviewTargetRowRelation(root, source.id, { ...review, referencePolicy: {} }), MetadataRevisionConflict);
  assert.deepEqual(await readFile(artifact), historical);
  const history = await readTargetRelationHistory(root, source.id);
  await reviewTargetRowRelation(root, source.id, { ...review, revision: history.revision, action: 'removed' });
  const rejectedRequest = { ...await input(), referencePolicy };
  const rejectedCheck = await previewTargetRowRelation(root, source.id, rejectedRequest);
  await reviewTargetRowRelation(root, source.id, { ...review, ...rejectedRequest, assessmentRevision: rejectedCheck.assessmentRevision, action: 'rejected' });
  assert.equal((await readTargetRelationHistory(root, source.id)).activeAssignments.length, 0);
});

test('reused targets cannot be accepted under unique-target rules; relaxing the rule requires a new preview', async t => {
  const { root, source, input } = await fixture(t);
  await writeFile(path.join(source.directory, 'improved/dataset_improved.csv'), 'id,area,place\nrecord1,001,01\nrecord2,001,01\n');
  await source.save();
  const request = { ...await input(), referencePolicy: { uniqueTargets: true } };
  const checked = await previewTargetRowRelation(root, source.id, request);
  assert.equal(checked.assessment.status, 'constraint-violations');
  assert.deepEqual(checked.assessment.constraintFindings, [{ row: 2, reason: 'target-reused', firstRow: 1 }]);
  const review = { ...request, assessmentRevision: checked.assessmentRevision, action: 'accepted', actor: 'Reviewer', rationale: 'Many records refer to one place', confirmed: true };
  await assert.rejects(() => reviewTargetRowRelation(root, source.id, review), /does not pass/);
  await assert.rejects(() => reviewTargetRowRelation(root, source.id, { ...review, referencePolicy: {} }), MetadataRevisionConflict);
  await reviewTargetRowRelation(root, source.id, { ...review, action: 'rejected' });
  assert.deepEqual((await readTargetRelationHistory(root, source.id)).history[0].referencePolicy, { uniqueTargets: true });
  await accept(root, source, await input());
  assert.equal((await previewInstanceRdf(source.directory)).emittedRelations, 2);
});

test('conditional target classes are checked per matched row and target rule changes invalidate current exports', async t => {
  const { root, source, target, input } = await fixture(t, false, true);
  delete target.definition.additionalClassIRIs;
  target.definition.conditionalClasses = ['01', '02'].map(equals => ({ columnIndex: 0, equals: '001', classIRI: 'https://example.test/Located', and: [{ columnIndex: 1, equals }] }));
  await target.save();
  const request = await input(), checked = await previewTargetRowRelation(root, source.id, request);
  assert.equal(checked.assessment.methodVersion, 'sodpub-target-row-relation-check-6');
  assert.equal(checked.assessment.status, 'compatible-within-scope');
  await accept(root, source, request);
  const rdf = await previewInstanceRdf(source.directory);
  assert.deepEqual(rdf.targetEvidence[0].target.review.model.definition.conditionalClasses, target.definition.conditionalClasses);
  await exportInstanceRdf(source.directory, { revision: rdf.revision, actor: 'Exporter', confirmed: true });
  target.definition.conditionalClasses = [{ columnIndex: 0, equals: '001', classIRI: 'https://example.test/Located', and: [{ columnIndex: 1, equals: '01' }] }];
  await target.save();
  await assert.rejects(() => downloadInstanceRdf(source.directory, rdf.revision), MetadataRevisionConflict);
  const changed = await previewTargetRowRelation(root, source.id, await input());
  assert.equal(changed.assessment.status, 'needs-modeling');
  assert.deepEqual(changed.assessment.typeFindings, [{ row: 2, targetRow: 1, side: 'target', missingClassIRIs: ['https://example.test/Located'] }]);
});

test('target previews bind both reviewed contexts and do not mutate either dataset or package status', async t => {
  const { root, source, target, input } = await fixture(t);
  const files = ['metadata/csvw-metadata.json', 'metadata/row-subject-model.json', 'improved/dataset_improved.csv', 'package-refresh/package-refresh-status.json'];
  const read = () => Promise.all([source, target].flatMap(job => files.map(file => readFile(path.join(job.directory, file)))));
  const before = await read(), request = await input();
  const preview = await previewTargetRowRelation(root, source.id, request);
  assert.equal(preview.previewOnly, true); assert.equal(preview.assessment.status, 'compatible-within-scope');
  await assert.rejects(() => previewTargetRowRelation(root, source.id, { ...request, referencePolicy: { acyclic: true } }), /only within one dataset/);
  assert.deepEqual(await previewTargetRowRelation(root, source.id, { ...request, referencePolicy: { acyclic: false } }), preview);
  assert.equal(preview.assessment.examples[0].targetIRI, 'https://example.test/Place/001/01');
  assert.deepEqual(await read(), before);
  await assert.rejects(() => previewTargetRowRelation(root, source.id, { ...request, propertyIRI: 'https://example.test/unknown' }), /source ontology/);
  await target.save();
  await assert.rejects(() => previewTargetRowRelation(root, source.id, request), MetadataRevisionConflict);
  const refreshed = await input(); await source.save();
  await assert.rejects(() => previewTargetRowRelation(root, source.id, refreshed), MetadataRevisionConflict);
  await writeFile(path.join(target.directory, 'improved/dataset_improved.csv'), 'area,place\n001,03\n');
  await assert.rejects(() => readTargetRelationOptions(root, source.id, { targetJobId: target.id }), MetadataRevisionConflict);
});

async function accept(root, source, request) {
  const preview = await previewTargetRowRelation(root, source.id, request);
  return reviewTargetRowRelation(root, source.id, { ...request, assessmentRevision: preview.assessmentRevision,
    action: 'accepted', actor: 'Link reviewer', rationale: 'Exact reviewed place reference', confirmed: true });
}

test('retained target decisions export exact named links and immutable evidence without changing either CSV or CSVW', async t => {
  const { root, source, target, input } = await fixture(t);
  const files = ['improved/dataset_improved.csv', 'metadata/csvw-metadata.json', 'metadata/row-subject-model.json'];
  const unchanged = () => Promise.all([source, target].flatMap(job => files.map(file => readFile(path.join(job.directory, file)))));
  const before = await unchanged(), request = await input();
  const checked = await previewTargetRowRelation(root, source.id, request);
  const review = { ...request, assessmentRevision: checked.assessmentRevision, action: 'accepted', actor: 'Reviewer', rationale: 'Confirmed', confirmed: true };
  await assert.rejects(() => reviewTargetRowRelation(root, source.id, { ...review, confirmed: false }), /confirmation|Explicit/);
  await assert.rejects(() => reviewTargetRowRelation(root, source.id, { ...review, assessmentRevision: '0'.repeat(64) }), MetadataRevisionConflict);
  await assert.rejects(() => reviewTargetRowRelation(root, source.id, { ...review, columnIndex: 2, columnIndices: [2, 1] }), MetadataRevisionConflict);
  await reviewTargetRowRelation(root, source.id, review);
  await assert.rejects(() => reviewTargetRowRelation(root, source.id, review), MetadataRevisionConflict);
  const history = await readTargetRelationHistory(root, source.id);
  assert.equal(history.historyCount, 1); assert.equal(history.activeAssignments[0].targetJobId, target.id);
  const preview = await previewInstanceRdf(source.directory);
  assert.equal(preview.subjects, 2); assert.equal(preview.triples, 4); assert.equal(preview.emittedRelations, 2);
  assert.equal(preview.targetEvidence[0].target.review.model.definition.classIRI, target.definition.classIRI);
  assert.equal(preview.targetEvidence[0].target.sourceSha256.length, 64);
  const exported = await exportInstanceRdf(source.directory, { revision: preview.revision, actor: 'Exporter', confirmed: true });
  assert.equal(exported.alreadyExported, false);
  assert.equal((await exportInstanceRdf(source.directory, { revision: preview.revision, actor: 'Second exporter', confirmed: true })).alreadyExported, true);
  const triples = new Parser().parse((await downloadInstanceRdf(source.directory, preview.revision)).toString());
  const links = triples.filter(q => q.predicate.value === request.propertyIRI);
  assert.deepEqual(links.map(q => [q.subject.value, q.object.value, q.object.termType]), [
    ['https://example.test/Record/record1', 'https://example.test/Place/001/01', 'NamedNode'],
    ['https://example.test/Record/record2', 'https://example.test/Place/001/02', 'NamedNode']
  ]);
  assert.ok(triples.every(q => q.subject.value.startsWith(source.definition.iriPrefix)));
  const receipt = JSON.parse(await readFile(path.join(source.directory, 'metadata/instance-rdf', preview.revision, 'evidence.json'), 'utf8'));
  assert.equal(receipt.actor, 'Exporter'); assert.deepEqual(receipt.preview.targetEvidence, preview.targetEvidence);
  assert.deepEqual(await unchanged(), before);
});

test('source/target changes block export and current downloads; rechecking binds new snapshots and preserves old exports', async t => {
  const { root, source, target, input } = await fixture(t);
  await accept(root, source, await input());
  const old = await previewInstanceRdf(source.directory);
  await exportInstanceRdf(source.directory, { revision: old.revision, actor: 'Exporter', confirmed: true });
  const oldPath = path.join(source.directory, 'metadata/instance-rdf', old.revision, 'instances.ttl'), oldBytes = await readFile(oldPath);
  await target.save();
  await assert.rejects(() => previewInstanceRdf(source.directory), MetadataRevisionConflict);
  await assert.rejects(() => exportInstanceRdf(source.directory, { revision: old.revision, actor: 'Exporter', confirmed: true }), MetadataRevisionConflict);
  await assert.rejects(() => downloadInstanceRdf(source.directory, old.revision), MetadataRevisionConflict);
  await accept(root, source, await input());
  const renewed = await previewInstanceRdf(source.directory);
  assert.notEqual(renewed.revision, old.revision); assert.equal(renewed.turtleSha256, old.turtleSha256);
  await source.save();
  await assert.rejects(() => previewInstanceRdf(source.directory), MetadataRevisionConflict);
  await accept(root, source, await input());
  await previewInstanceRdf(source.directory);
  // Corrupt target import cannot silently remove links or return a previous export.
  await writeFile(path.join(target.directory, 'metadata/ontology-imports', target.definition.ontologyImportId + '.json'), '{}');
  await assert.rejects(() => previewInstanceRdf(source.directory), MetadataRevisionConflict);
  assert.deepEqual(await readFile(oldPath), oldBytes);
});

test('unavailable targets remain removable using only the exact source history revision', async t => {
  const { root, source, target, input } = await fixture(t);
  const request = await input(); await accept(root, source, request);
  const history = await readTargetRelationHistory(root, source.id);
  const removal = { ...request, revision: history.revision, action: 'removed', actor: 'Reviewer', rationale: 'Target withdrawn', confirmed: true };
  // Move only this fixture output within its verified temporary workspace.
  assert.equal(path.dirname(target.directory), path.join(root, target.id));
  await rename(target.directory, path.join(root, target.id, 'retained-output'));
  await assert.rejects(() => previewInstanceRdf(source.directory), MetadataRevisionConflict);
  assert.deepEqual(await readTargetRelationHistory(root, source.id), history);
  await assert.rejects(() => reviewTargetRowRelation(root, source.id, { ...removal, revision: '0'.repeat(64) }), MetadataRevisionConflict);
  await assert.rejects(() => reviewTargetRowRelation(root, source.id, { ...removal, columnIndices: [1, 0] }), /No matching/);
  await reviewTargetRowRelation(root, source.id, removal);
  const after = await readTargetRelationHistory(root, source.id);
  assert.equal(after.activeAssignments.length, 0); assert.equal(after.historyCount, 2);
  await assert.rejects(() => reviewTargetRowRelation(root, source.id, removal), MetadataRevisionConflict);
  await assert.rejects(() => previewInstanceRdf(source.directory), /reviewed assignments required/);
});

test('rejections remain inactive, concurrent confirmations have one winner and unresolved targets cannot be accepted', async t => {
  const { root, source, target, input } = await fixture(t);
  const request = await input(), checked = await previewTargetRowRelation(root, source.id, request);
  const review = { ...request, assessmentRevision: checked.assessmentRevision, action: 'rejected', actor: 'Reviewer', rationale: 'Not yet approved', confirmed: true };
  await reviewTargetRowRelation(root, source.id, review);
  assert.equal((await readTargetRelationHistory(root, source.id)).activeAssignments.length, 0);
  await assert.rejects(() => previewInstanceRdf(source.directory), MetadataRevisionConflict);
  const renewed = await input(), assessment = await previewTargetRowRelation(root, source.id, renewed);
  const acceptInput = { ...review, ...renewed, assessmentRevision: assessment.assessmentRevision, action: 'accepted' };
  const race = await Promise.allSettled([reviewTargetRowRelation(root, source.id, acceptInput), reviewTargetRowRelation(root, source.id, acceptInput)]);
  assert.equal(race.filter(r => r.status === 'fulfilled').length, 1);
  const failed = race.find(r => r.status === 'rejected'); assert.ok(failed.reason instanceof MetadataRevisionConflict);
  const active = await input(), activeCheck = await previewTargetRowRelation(root, source.id, active);
  await assert.rejects(() => reviewTargetRowRelation(root, source.id, { ...review, ...active, assessmentRevision: activeCheck.assessmentRevision }), /Remove an active/);
  await writeFile(path.join(target.directory, 'improved/dataset_improved.csv'), 'area,place\n001,03\n');
  await assert.rejects(() => previewInstanceRdf(source.directory), MetadataRevisionConflict);
  await target.save();
  const missing = await input(), missingCheck = await previewTargetRowRelation(root, source.id, missing);
  assert.equal(missingCheck.assessment.status, 'unresolved-targets');
  await assert.rejects(() => reviewTargetRowRelation(root, source.id, { ...acceptInput, ...missing, assessmentRevision: missingCheck.assessmentRevision }), /does not pass/);
  assert.equal((await readTargetRelationHistory(root, source.id)).historyCount, 2);
});

test('opposite accepted links do not recursively invalidate snapshots or deadlock concurrent exports', { timeout: 15000 }, async t => {
  const { root, source, target, input } = await fixture(t, true);
  await accept(root, source, await input());
  const options = await readTargetRelationOptions(root, target.id, { targetJobId: source.id });
  await accept(root, target, { targetJobId: source.id, revision: options.revision, columnIndex: 2, propertyIRI: 'https://example.test/contains' });
  const previews = await Promise.all([source, target].map(job => previewInstanceRdf(job.directory)));
  assert.deepEqual(previews.map(p => p.emittedRelations), [2, 2]);
  await Promise.all([source, target].map((job, i) => exportInstanceRdf(job.directory, { revision: previews[i].revision, actor: 'Exporter', confirmed: true })));
  await Promise.all([source, target].map((job, i) => downloadInstanceRdf(job.directory, previews[i].revision)));
});

test('damaged target history never becomes an empty set of links', async t => {
  const { root, source, input } = await fixture(t);
  await accept(root, source, await input());
  const file = path.join(source.directory, 'metadata/target-relation-reviews.json');
  const good = await readFile(file);
  for (const corrupt of ['null', 'false', '0', '{}', JSON.stringify({ schemaVersion: 'sodpub-target-relation-reviews-1', reviews: null })]) {
    await writeFile(file, corrupt);
    await assert.rejects(() => readTargetRelationHistory(root, source.id), /schema|Damaged/);
    await assert.rejects(() => previewInstanceRdf(source.directory), /schema|Damaged/);
  }
  await writeFile(file, good);
  assert.equal((await previewInstanceRdf(source.directory)).emittedRelations, 2);
});

test('cross-dataset decisions bind all source and target classes and require new review after target type removal', async t => {
  const { root, source, target, input } = await fixture(t, false, true);
  const checked = await previewTargetRowRelation(root, source.id, await input());
  assert.equal(checked.assessment.methodVersion, 'sodpub-target-row-relation-check-2');
  await accept(root, source, await input());
  const rdf = await previewInstanceRdf(source.directory);
  assert.equal(rdf.triples, 6); assert.equal(rdf.emittedRelations, 2);
  assert.deepEqual(rdf.targetEvidence[0].targetClassIRIs, ['https://example.test/Place', 'https://example.test/Located']);
  await exportInstanceRdf(source.directory, { revision: rdf.revision, actor: 'Exporter', confirmed: true });
  delete target.definition.additionalClassIRIs;
  await target.save();
  await assert.rejects(() => downloadInstanceRdf(source.directory, rdf.revision), MetadataRevisionConflict);
  const changed = await previewTargetRowRelation(root, source.id, await input());
  assert.equal(changed.assessment.range, 'unproven');
  const unproven = await input();
  await assert.rejects(() => accept(root, source, unproven), /does not pass/);
  target.definition.additionalClassIRIs = ['https://example.test/Located']; await target.save();
  await accept(root, source, await input());
  assert.notEqual((await previewInstanceRdf(source.directory)).revision, rdf.revision);
});

test('target previews reject incomplete jobs, local path escapes, redirected outputs and corrupt ontology evidence', async t => {
  const { root, source, target } = await fixture(t);
  for (const targetJobId of [source.id, '../outside', 'https://example.test/data', target.id.toUpperCase()]) {
    await assert.rejects(() => readTargetRelationOptions(root, source.id, { targetJobId }));
  }
  await writeFile(path.join(root, target.id, 'manifest.json'), JSON.stringify({ jobId: target.id, status: 'review' }));
  await assert.rejects(() => readTargetRelationOptions(root, source.id, { targetJobId: target.id }), MetadataRevisionConflict);
  await writeFile(path.join(root, target.id, 'manifest.json'), JSON.stringify({ jobId: target.id, status: 'completed' }));
  const redirected = randomUUID(); await mkdir(path.join(root, redirected));
  await symlink(target.directory, path.join(root, redirected, 'sodpub-output'), 'junction');
  await assert.rejects(() => readTargetRelationOptions(root, source.id, { targetJobId: redirected }), /Redirected/);
  // Remove only the generated link, before this fixture's recursive root cleanup.
  await rm(path.join(root, redirected, 'sodpub-output'), { recursive: false });
  await writeFile(path.join(target.directory, 'metadata/ontology-imports', target.definition.ontologyImportId + '.json'), '{}');
  await assert.rejects(() => readTargetRelationOptions(root, source.id, { targetJobId: target.id }), MetadataRevisionConflict);
});

test('opposite preview directions acquire both locks in the same order', { timeout: 10000 }, async t => {
  const { root, source, target } = await fixture(t);
  let release; const barrier = new Promise(resolve => { release = resolve; });
  let entered; const enteredPromise = new Promise(resolve => { entered = resolve; });
  const held = withMetadataLock(source.directory, async () => { entered(); await barrier; });
  await enteredPromise;
  const previews = [readTargetRelationOptions(root, source.id, { targetJobId: target.id }), readTargetRelationOptions(root, target.id, { targetJobId: source.id })];
  release(); await held;
  const results = await Promise.all(previews);
  assert.equal(results[0].target.jobId, target.id); assert.equal(results[1].target.jobId, source.id);
});
