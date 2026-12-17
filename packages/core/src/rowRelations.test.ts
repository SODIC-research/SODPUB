import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCsvBuffer } from './csv.js';
import { inspectOntology } from './ontologyInspection.js';
import { inspectRowRelation } from './rowRelations.js';
const definition = { columnIndex: 0, iriPrefix: 'https://example.test/rows/', ontologyImportId: 'a'.repeat(64), classIRI: 'https://example.test/Record' };
function property(domain = '<Record>', range = '<Record>', types = 'owl:ObjectProperty') {
  return inspectOntology(`@prefix owl: <http://www.w3.org/2002/07/owl#>. @prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#>.
    <related> a ${types}; rdfs:domain ${domain}; rdfs:range ${range}.`, 'https://example.test/').properties[0];
}
const parse = (source: string) => parseCsvBuffer(Buffer.from(source));

test('unique targets count all repeated references, retain first-row evidence and leave legacy policies unchanged', () => {
  const csv = parse('id,parent\n001,\n002,001\n003,001\n004,002\n005,002\n' + Array.from({ length: 25 }, (_, i) => `extra${i},001`).join('\n'));
  const report = inspectRowRelation(csv, definition, 1, property(), undefined, undefined, { uniqueTargets: true });
  assert.equal(report.methodVersion, 'sodpub-row-relation-check-5');
  assert.equal(report.status, 'constraint-violations');
  assert.deepEqual(report.constraintViolations, { missing: 0, selfReferences: 0, reusedTargets: 2, repeatedReferences: 27 });
  assert.equal(report.constraintFindings?.length, 20);
  assert.deepEqual(report.constraintFindings?.slice(0, 2), [
    { row: 3, reason: 'target-reused', firstRow: 2 }, { row: 5, reason: 'target-reused', firstRow: 4 }
  ]);
  for (const policy of [{}, { required: true }, { forbidSelfReferences: true }, { required: true, forbidSelfReferences: true }]) {
    assert.deepEqual(inspectRowRelation(csv, definition, 1, property(), undefined, undefined, { ...policy, uniqueTargets: false }),
      inspectRowRelation(csv, definition, 1, property(), undefined, undefined, policy));
  }
  assert.throws(() => inspectRowRelation(csv, definition, 1, property(), undefined, undefined, { uniqueTargets: 1 }), /Invalid reference policy/);
  const cycle = inspectRowRelation(parse('id,parent\n001,002\n002,001\n'), definition, 1, property(), undefined, undefined,
    { uniqueTargets: true, required: true, forbidSelfReferences: true });
  assert.equal(cycle.status, 'compatible-within-scope');
  assert.deepEqual(cycle.referencePolicy, { required: true, forbidSelfReferences: true, uniqueTargets: true });
});

test('unique cross-dataset targets use full lexical tuples, allow unused targets and do not count empty or unresolved references', () => {
  const target = { csv: parse('area,id\n001,01\n001,02\n1,01\nunused,01\n'), definition: { ...definition, columnIndices: [0, 1], iriPrefix: 'https://example.test/targets/' } };
  const source = 'id,p,q\na,001,01\nb,001,02\nc,1,01\nd,,\ne,,\n';
  const valid = inspectRowRelation(parse(source), definition, 1, property(), [1, 2], target, { uniqueTargets: true });
  assert.equal(valid.methodVersion, 'sodpub-target-row-relation-check-4'); assert.equal(valid.status, 'compatible-within-scope');
  assert.equal(valid.constraintViolations?.reusedTargets, 0);
  const invalid = inspectRowRelation(parse(source + 'f,001,01\ng,missing,01\nh,missing,01\n'), definition, 1, property(), [1, 2], target, { uniqueTargets: true });
  assert.equal(invalid.status, 'unresolved-targets'); assert.equal(invalid.counts.unresolved, 2);
  assert.equal(invalid.constraintViolations?.reusedTargets, 1); assert.equal(invalid.constraintViolations?.repeatedReferences, 1);
  assert.deepEqual(invalid.constraintFindings, [{ row: 6, reason: 'target-reused', firstRow: 1 }]);
});

test('reference rules preserve legacy defaults and reject malformed input', () => {
  const csv = parse('id,parent\n001,001\n002,\n');
  const legacy = inspectRowRelation(csv, definition, 1, property());
  for (const policy of [{}, { required: false, forbidSelfReferences: false }]) {
    assert.deepEqual(inspectRowRelation(csv, definition, 1, property(), undefined, undefined, policy), legacy);
  }
  assert.equal(Object.hasOwn(legacy, 'referencePolicy'), false);
  for (const policy of [null, [], 'required', { required: 'true' }, { required: 1 }, { unknown: true }]) {
    assert.throws(() => inspectRowRelation(csv, definition, 1, property(), undefined, undefined, policy), /Invalid reference policy/);
  }
});

test('required and non-self rules check every row with bounded findings, without forbidding cycles', () => {
  const policy = { required: true, forbidSelfReferences: true };
  const csv = parse('id,parent\n001,002\n002,001\n003,003\n' + Array.from({ length: 25 }, (_, i) => `empty${i},`).join('\n'));
  const report = inspectRowRelation(csv, definition, 1, property(), undefined, undefined, policy);
  assert.equal(report.methodVersion, 'sodpub-row-relation-check-4');
  assert.equal(report.status, 'constraint-violations');
  assert.deepEqual(report.constraintViolations, { missing: 25, selfReferences: 1 });
  assert.equal(report.constraintFindings?.length, 20);
  assert.deepEqual(report.constraintFindings?.[0], { row: 3, reason: 'self-reference-forbidden' });
  assert.ok(!report.reasons.includes('empty-references')); assert.ok(!report.reasons.includes('self-references'));
  const cycle = inspectRowRelation(parse('id,parent\n001,002\n002,001\n'), definition, 1, property(), undefined, undefined, policy);
  assert.equal(cycle.status, 'compatible-within-scope');
  assert.deepEqual(cycle.constraintViolations, { missing: 0, selfReferences: 0 });
});

test('target rules compare actual IRIs and distinguish incomplete from entirely absent composite references', () => {
  const csv = parse('id,parent\n001,001\n002,\n');
  const target = { csv: parse('id\n001\n'), definition: { ...definition, iriPrefix: 'https://example.test/other/' } };
  const report = inspectRowRelation(csv, definition, 1, property(), undefined, target, { forbidSelfReferences: true });
  assert.equal(report.methodVersion, 'sodpub-target-row-relation-check-3');
  assert.equal(report.status, 'compatible-within-scope'); assert.equal(report.counts.selfReferences, 0);
  const overlap = inspectRowRelation(csv, definition, 1, property(), undefined, { ...target, definition }, { forbidSelfReferences: true });
  assert.equal(overlap.constraintViolations?.selfReferences, 1);
  const composite = inspectRowRelation(parse('id,p,q\na,,\nb,001,\nc,001,01\n'), definition, 1, property(), [1, 2],
    { csv: parse('area,id\n001,01\n'), definition: { ...definition, columnIndices: [0, 1] } }, { required: true });
  assert.equal(composite.counts.empty, 1); assert.equal(composite.counts.unresolved, 1);
  assert.equal(composite.constraintViolations?.missing, 1);
  assert.equal(composite.findings[0].reason, 'incomplete-reference');
});
test('exact identifier references preserve zeros and escaping, resolve forward links, cycles and self references', () => {
  const report = inspectRowRelation(parse('id,parent\n001,1\n1,001\na/b,a/b\nleaf,\n'), definition, 1, property());
  assert.equal(report.status, 'compatible-within-scope');
  assert.deepEqual(report.counts, { resolved: 3, empty: 1, unresolved: 0, selfReferences: 1 });
  assert.equal(report.examples[0].targetRow, 2); assert.equal(report.examples[0].targetIRI, 'https://example.test/rows/1');
  assert.equal(report.examples[1].targetIRI, 'https://example.test/rows/001');
  assert.equal(report.examples[2].targetIRI, 'https://example.test/rows/a%2Fb');
  assert.equal(report.assignmentsApplied, false); assert.equal(report.rdfGenerated, false);
});
test('unresolved targets include missing tokens, whitespace and unsplit lists; all rows are checked with bounded findings', () => {
  const csv = parse('id,parent\n' + Array.from({ length: 60 }, (_, i) => `${i},0`).join('\n') + '\n001,1\nextra,NA\nspace, 0\nlist,0;1\n' + Array.from({ length: 25 }, (_, i) => `bad${i},missing`).join('\n'));
  const report = inspectRowRelation(csv, definition, 1, property());
  assert.equal(report.status, 'unresolved-targets'); assert.equal(report.counts.resolved, 61);
  assert.equal(report.counts.unresolved, 28); assert.equal(report.findings.length, 20);
  assert.equal(report.findings[0].row, 62); assert.equal(report.findings[1].reason, 'whitespace-or-control');
  assert.equal(report.examples.length, 5);
  const zeros = inspectRowRelation(parse('id,parent\n001,1\n'), definition, 1, property());
  assert.equal(zeros.counts.unresolved, 1);
});
test('multiple or complex domains/ranges and ambiguous property types remain unproven', () => {
  const csv = parse('id,parent\n001,001\n');
  for (const p of [property('<Record>, <Other>'), property('<Record>', '<Other>'), property('[ a owl:Class ]'), property('<Record>', '[ a owl:Class ]'), property('<Record>', '<Record>', 'owl:ObjectProperty, owl:DatatypeProperty')]) {
    const report = inspectRowRelation(csv, definition, 1, p);
    assert.equal(report.status, 'needs-modeling'); assert.equal(report.counts.resolved, 1);
  }
  const p = property(); p.domains = []; p.ranges = [];
  assert.equal(inspectRowRelation(csv, definition, 1, p).status, 'needs-modeling');
});
test('empty references do not establish applicability; invalid models and column positions are rejected', () => {
  assert.equal(inspectRowRelation(parse('id,parent\n001,\n'), definition, 1, property()).status, 'needs-modeling');
  assert.throws(() => inspectRowRelation(parse('id,parent\n001,001\n001,001\n'), definition, 1, property()), /valid row/);
  for (const column of [-1, 2, 0.5]) assert.throws(() => inspectRowRelation(parse('id,parent\n001,001\n'), definition, column, property()), /column/);
});

test('composite references resolve exact ordered tuples and distinguish empty, incomplete and missing targets', () => {
  const csv = parse('area,id,parentArea,parentId\n001,01,,\n001,02,001,01\na/b,c,001,02\na,b/c,a/b,c\n1,01,1,01\npartial,01,001,\nmissing,01,001,1\nspace,01, 001,01\n');
  const composite = { ...definition, columnIndices: [0, 1] };
  const report = inspectRowRelation(csv, composite, 2, property(), [2, 3]);
  assert.equal(report.methodVersion, 'sodpub-row-relation-check-2');
  assert.deepEqual(report.counts, { resolved: 4, empty: 1, unresolved: 3, selfReferences: 1 });
  assert.equal(report.examples[2].sourceIRI, definition.iriPrefix + 'a/b%2Fc');
  assert.equal(report.examples[2].targetIRI, definition.iriPrefix + 'a%2Fb/c');
  assert.deepEqual(report.findings.map(f => f.reason), ['incomplete-reference', 'target-not-found', 'whitespace-or-control']);
  assert.deepEqual(report.columnIndices, [2, 3]);
  for (const indices of [undefined, null, [2], [2, 2], [3, 2], [2, 9], [2, '3']]) {
    assert.throws(() => inspectRowRelation(csv, composite, 2, property(), indices), /Reference columns/);
  }
  const reversed = inspectRowRelation(csv, composite, 3, property(), [3, 2]);
  assert.equal(reversed.counts.resolved, 0);
  const four = parse('a,b,c,d,p,q,r,s\n01,02,03,04,01,02,03,04\n');
  assert.equal(inspectRowRelation(four, { ...definition, columnIndices: [0, 1, 2, 3] }, 4, property(), [4, 5, 6, 7]).status, 'compatible-within-scope');
});

test('separate target models use target key order, class and prefix while preserving source row identities', () => {
  const csv = parse('id,area,place\nrecord1,001,01\nrecord2,001,02\nrecord3,,\nrecord4,001,\n');
  const target = { csv: parse('area,place\n001,02\n001,01\n'), definition: { ...definition, columnIndices: [0, 1], classIRI: 'https://example.test/Place', iriPrefix: 'https://example.test/places/' } };
  const report = inspectRowRelation(csv, definition, 1, property('<Record>', '<Place>'), [1, 2], target);
  assert.equal(report.methodVersion, 'sodpub-target-row-relation-check-1');
  assert.equal(report.domain, 'direct-match'); assert.equal(report.range, 'direct-match');
  assert.deepEqual(report.counts, { resolved: 2, empty: 1, unresolved: 1, selfReferences: 0 });
  assert.equal(report.targetRowCount, 2); assert.equal(report.overlappingSubjects, 0);
  assert.deepEqual(report.examples[0], { row: 1, targetRow: 2, sourceIRI: definition.iriPrefix + 'record1', targetIRI: 'https://example.test/places/001/01' });
  assert.equal(report.findings[0].reason, 'incomplete-reference');
  const valid = parse('id,area,place\nrecord1,001,01\n');
  assert.equal(inspectRowRelation(valid, definition, 1, property('<Record>', '<Place>'), [1, 2], target).status, 'compatible-within-scope');
  assert.equal(inspectRowRelation(valid, definition, 1, property(), [1, 2], target).status, 'needs-modeling');
  assert.throws(() => inspectRowRelation(valid, definition, 1, property(), [1, 2], { ...target, csv: parse('area,place\n001,01\n001,01\n') }), /valid target/);
});

test('overlapping source and target IRIs require identity review rather than silently passing', () => {
  const csv = parse('id,parent\n001,001\n');
  const report = inspectRowRelation(csv, definition, 1, property(), undefined, { csv, definition });
  assert.equal(report.status, 'needs-modeling'); assert.equal(report.overlappingSubjects, 1);
  assert.equal(report.counts.selfReferences, 1); assert.ok(report.reasons.includes('overlapping-subjects'));
});
