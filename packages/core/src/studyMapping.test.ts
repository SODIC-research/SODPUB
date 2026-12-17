import test from 'node:test';
import assert from 'node:assert/strict';
import { createMappingRatingSheet, captureStudyMappings, scoreStudyMappings, type MappingReference } from './studyMapping.js';
import { studyHash } from './studyBundle.js';

// Explicitly authored synthetic meanings, independent of generated candidates.
const bytes = Buffer.from('id,Bezeichnung,latitude,unknown,name,amount\nA1,Example,50.8,x,Alice,3\n');
function reference(): MappingReference {
  return { schemaVersion: 'sodpub-mapping-reference-1', datasetId: 'synthetic-mapping', sourceSha256: studyHash(bytes),
    scope: 'direct-column-property', evidenceKind: 'synthetic', assessors: ['fixture-R1', 'fixture-R2'], adjudication: 'Authored software fixture; no human assessment occurred.',
    targets: [
      { columnIndex: 0, sourceName: 'id', classification: 'assignable', acceptedPropertyIris: ['http://purl.org/dc/terms/identifier'], entityContext: 'Record identifier', evidence: 'Synthetic task defines this as record identity.' },
      { columnIndex: 1, sourceName: 'Bezeichnung', classification: 'assignable', acceptedPropertyIris: ['http://purl.org/dc/terms/title'], entityContext: 'Record title', evidence: 'Synthetic rubric permits title only.' },
      { columnIndex: 2, sourceName: 'latitude', classification: 'no-assignment', acceptedPropertyIris: [], entityContext: 'Record about an accident, not the place itself', evidence: 'Synthetic rubric requires a nested place; no direct coordinate property allowed.' },
      { columnIndex: 3, sourceName: 'unknown', classification: 'no-assignment', acceptedPropertyIris: [], entityContext: 'Auxiliary export flag', evidence: 'Synthetic rubric excludes direct resource properties for the helper flag.' },
      { columnIndex: 4, sourceName: 'name', classification: 'ambiguous', acceptedPropertyIris: [], entityContext: 'Referent not specified', evidence: 'Synthetic task intentionally leaves this meaning unresolved.' },
      { columnIndex: 5, sourceName: 'amount', classification: 'assignable', acceptedPropertyIris: ['https://example.org/amount'], entityContext: 'Synthetic measured amount', evidence: 'Invented fixture vocabulary; outside the curated catalog.' }
    ] };
}

test('mapping rating sheets are source-only, preserve duplicate/blank labels and cannot be scored as references', () => {
  const sheet = createMappingRatingSheet(Buffer.from('name,name,\nA,B,C\n'), 'D');
  assert.deepEqual(sheet.targets.map(t => [t.columnIndex, t.sourceName]), [[0, 'name'], [1, 'name'], [2, '']]);
  assert.ok(sheet.targets.every(t => t.classification === null && t.acceptedPropertyIris === null && t.entityContext === null && t.evidence === null));
  assert.equal(sheet.assessorId, null);
  assert.ok(!JSON.stringify(sheet).includes('candidates'));
  assert.throws(() => scoreStudyMappings(sheet, bytes, null), /reference schema/);
  for (const input of [Buffer.from('id\n'), Buffer.from([0xff]), Buffer.from('a,b\n1,2,3\n')]) assert.throws(() => createMappingRatingSheet(input, 'D'));
  assert.throws(() => createMappingRatingSheet(bytes, ''), /dataset ID/);
});

test('mapping capture is deterministic, binds exact bytes and checks values beyond the profile sample', () => {
  assert.deepEqual(captureStudyMappings(bytes, 'synthetic-mapping'), captureStudyMappings(bytes, 'synthetic-mapping'));
  assert.equal(captureStudyMappings(bytes, 'D').sourceSha256, studyHash(bytes));
  const result = captureStudyMappings(Buffer.from('latitude,note\n1,a\n2,b\n3,c\n4,d\n5,e\n999,f\n'), 'D');
  assert.deepEqual(result.columns[0].candidates, []);
});

test('mapping scores distinguish candidate precision, catalog limits, abstention and unknown meanings', () => {
  const score = scoreStudyMappings(reference(), bytes, captureStudyMappings(bytes, 'synthetic-mapping'));
  assert.equal(score.status, 'scored');
  assert.deepEqual(score.counts, { totalColumns: 6, evaluatedColumns: 5, ambiguousColumns: 1, ambiguousProposedColumns: 1,
    assignableColumns: 3, inCatalogAssignableColumns: 2, outOfCatalogAssignableColumns: 1, noAssignmentColumns: 2,
    proposedColumns: 3, assessedCandidates: 4, correctCandidates: 2, coveredAssignableColumns: 2,
    abstainedAssignableColumns: 1, noAssignmentAbstentions: 1, noAssignmentViolations: 1, singletonColumns: 2, correctSingletonColumns: 1 });
  assert.deepEqual(score.rates, { candidatePrecision: 0.5, proposalCoverage: 3 / 5, assignableCoverage: 2 / 3,
    inCatalogAssignableCoverage: 1, noAssignmentAbstentionRate: 0.5, singletonPrecision: 0.5 });
  assert.equal(score.columns![4].correctCandidates, null);
  assert.equal(score.columns![4].covered, null);
  const reversed = reference(); reversed.targets.reverse();
  assert.deepEqual(scoreStudyMappings(reversed, bytes, captureStudyMappings(bytes, 'synthetic-mapping')), score);
});

test('multiple admissible properties are alternatives, not multiple required assignments', () => {
  const ref = reference(); ref.targets[1].acceptedPropertyIris.push('https://schema.org/name');
  const result = scoreStudyMappings(ref, bytes, captureStudyMappings(bytes, ref.datasetId));
  assert.equal(result.counts!.correctCandidates, 3);
  assert.equal(result.rates!.candidatePrecision, 3 / 4);
  assert.equal(result.rates!.assignableCoverage, 2 / 3);
});

test('missing capture differs from true abstention and undefined denominators stay null', () => {
  const missing = scoreStudyMappings(reference(), bytes, null);
  assert.equal(missing.status, 'no-capture'); assert.equal(missing.rates, null);
  const empty = captureStudyMappings(bytes, 'synthetic-mapping'); empty.columns.forEach(c => c.candidates = []);
  const abstained = scoreStudyMappings(reference(), bytes, empty);
  assert.equal(abstained.rates!.candidatePrecision, null);
  assert.equal(abstained.rates!.assignableCoverage, 0);
  assert.equal(abstained.rates!.noAssignmentAbstentionRate, 1);
  const ambiguous = reference(); ambiguous.targets.forEach(t => { t.classification = 'ambiguous'; t.acceptedPropertyIris = []; });
  const result = scoreStudyMappings(ambiguous, bytes, empty);
  assert.ok(Object.values(result.rates!).every(value => value === null));
  assert.equal(result.counts!.evaluatedColumns, 0);
});

test('mapping references reject incomplete, source-mismatched and contradictory judgments', () => {
  const mutations: Array<(r: MappingReference) => void> = [
    r => { r.targets.pop(); }, r => { r.targets[1].columnIndex = 0; }, r => { r.targets[0].sourceName = 'renamed'; },
    r => { r.assessors = ['R1', 'R1']; }, r => { r.adjudication = ''; }, r => { r.targets[0].entityContext = ''; },
    r => { r.targets[0].evidence = ''; }, r => { r.targets[0].acceptedPropertyIris = []; },
    r => { r.targets[2].acceptedPropertyIris = ['https://schema.org/latitude']; },
    r => { r.targets[0].acceptedPropertyIris = ['javascript:bad']; },
    r => { r.targets[0].acceptedPropertyIris.push(r.targets[0].acceptedPropertyIris[0]); }
  ];
  for (const mutate of mutations) { const ref = reference(); mutate(ref); assert.throws(() => scoreStudyMappings(ref, bytes, null)); }
  assert.throws(() => scoreStudyMappings(reference(), Buffer.concat([bytes, Buffer.from('\n')]), null));
});

test('capture validation rejects wrong identities, versions, catalogs, coordinates and candidates', () => {
  const capture = () => captureStudyMappings(bytes, 'synthetic-mapping');
  const mutations: Array<(c: ReturnType<typeof capture>) => void> = [
    c => { c.datasetId = 'other'; }, c => { c.sourceSha256 = '0'.repeat(64); }, c => { c.method = 'unsupported'; },
    c => { c.catalogVersion = 'unsupported'; }, c => { c.catalogSha256 = '0'.repeat(64); }, c => { c.catalog.pop(); },
    c => { c.columns.pop(); }, c => { c.columns[1].columnIndex = 0; }, c => { c.columns[0].sourceName = 'renamed'; },
    c => { c.columns[0].candidates.push(c.columns[0].candidates[0]); },
    c => { c.columns[0].candidates[0].propertyIri = 'https://schema.org/name'; }
  ];
  for (const mutate of mutations) { const value = structuredClone(capture()); mutate(value); assert.throws(() => scoreStudyMappings(reference(), bytes, value)); }
});
