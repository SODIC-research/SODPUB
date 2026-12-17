import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { Parser } from 'n3';
import { composeInstanceRdf } from './composedRdf.js';
import { COMPOSED_RDF_LIMITS, isComposedRdfPreview, normalizeComposedRdfPolicy, type ComposedRdfPreview } from './composedRdfContract.js';
import { sameLocalOperationCompositionSelection } from './localOperationComposition.js';

const first = '11111111-1111-4111-8111-111111111111', second = '22222222-2222-4222-8222-222222222222';
function input(jobId: string, subject: string, target?: string) {
  const turtle = `<https://example.test/${subject}> <http://www.w3.org/1999/02/22-rdf-syntax-ns#type> <https://example.test/Record> .\n`
    + (target ? `<https://example.test/${subject}> <https://example.test/link> <https://example.test/${target}> .\n` : '');
  return { jobId, turtle, revision: 'a'.repeat(64), turtleSha256: createHash('sha256').update(turtle).digest('hex'), triples: target ? 2 : 1, subjects: 1, allSubjects: 1 };
}
test('composition preserves source graphs, includes isolated subjects and deterministically sorts input jobs', async () => {
  const sources = [input(first, 'a', 'outside'), input(second, 'b')];
  const result = await composeInstanceRdf(first, [...sources].reverse());
  assert.equal(result.nquads, (await composeInstanceRdf(first, sources)).nquads);
  const quads = new Parser({ format: 'N-Quads' }).parse(result.nquads);
  assert.equal(quads.length, 3);
  assert.deepEqual([...new Set(quads.filter(q => q.subject.value.endsWith('/a')).map(q => q.graph.value))], ['urn:sodpub:graph:job:' + first]);
  assert.equal(result.report.externalTargets, 1); assert.equal(result.report.topology.isolatedEntities, 1);
  assert.equal(result.report.topology.groups, 2); assert.equal(result.report.exportable, true);
  assert.equal((await composeInstanceRdf(first, sources, { connected: true })).report.exportable, false);
});
test('composition detects cross-source resource cycles separately from subject ownership collisions', async () => {
  const cycle = await composeInstanceRdf(first, [input(first, 'a', 'b'), input(second, 'b', 'a')], { acyclic: true, connected: true });
  assert.equal(cycle.report.topology.cyclicGroups, 1); assert.equal(cycle.report.topology.groups, 1);
  assert.equal(cycle.report.policyPassed, false); assert.equal(cycle.report.exportable, false);
  const collision = await composeInstanceRdf(first, [input(first, 'same'), input(second, 'same')]);
  assert.equal(collision.report.collisions, 1); assert.equal(collision.report.policyPassed, true); assert.equal(collision.report.exportable, false);
});
test('composition rejects wrong component hashes and duplicate or unsupported selections', async () => {
  await assert.rejects(() => composeInstanceRdf(first, [{ ...input(first, 'a'), turtleSha256: '0'.repeat(64) }, input(second, 'b')]), /checksum/);
  await assert.rejects(() => composeInstanceRdf(first, [input(first, 'a'), input(first, 'b')]));
  await assert.rejects(() => composeInstanceRdf(first, [input(first, 'a'), input(second, 'b')], { automaticClosure: true }));
});

test('closed local scope requires complete validation evidence and distinguishes external RDF resources', async () => {
  const sources = [input(first, 'a', 'external-resource'), input(second, 'b')], policy = { closedLocalTargets: true };
  const extra = '33333333-3333-4333-8333-333333333333';
  await assert.rejects(() => composeInstanceRdf(first, sources, policy), /Complete local target scope/);
  await assert.rejects(() => composeInstanceRdf(first, sources, policy, [first]), /Complete local target scope/);
  const open = await composeInstanceRdf(first, sources, policy, [first, second, extra]);
  assert.equal(open.report.exportable, false); assert.equal(open.report.policyPassed, false);
  const closed = await composeInstanceRdf(first, sources, policy, [first, second]);
  assert.equal(closed.report.exportable, true); assert.equal(closed.report.externalTargets, 1);
  assert.deepEqual(normalizeComposedRdfPolicy({ closedLocalTargets: false }), {});
  assert.equal(sameLocalOperationCompositionSelection({ jobIds: [first, second], policy: {} }, { jobIds: [first, second], policy: { closedLocalTargets: true } }), false);
  // A client cannot turn an open selection into an exportable closed observation by changing only its flags.
  const preview = { schemaVersion: 'sodpub-composed-rdf-preview-1', methodVersion: 'sodpub-composed-rdf-1', jobId: first,
    jobIds: [first, second], validationJobIds: [first, second, extra], observedAt: new Date().toISOString(), revision: 'a'.repeat(64),
    components: open.components, policy: open.policy, report: open.report, nquadsSha256: 'b'.repeat(64), bytes: Buffer.byteLength(open.nquads), sample: '',
    limitations: { selection: 'explicit-local-jobs', namedGraphs: 'source-job-provenance', targetTraversal: 'not-performed', domainApproval: 'not-granted', retention: 'not-stored' } } as ComposedRdfPreview;
  assert.equal(isComposedRdfPreview(preview), true);
  preview.report = { ...preview.report, policyPassed: true, exportable: true };
  assert.equal(isComposedRdfPreview(preview), false);
});

test('expanded selections preserve all twelve graphs and still reject excess rather than truncating', async () => {
  const sources = Array.from({ length: COMPOSED_RDF_LIMITS.datasets }, (_, i) => input(i.toString(16).padStart(8, '0') + '-1111-4111-8111-111111111111', 'item-' + i));
  const result = await composeInstanceRdf(sources[0].jobId, sources, { closedLocalTargets: true }, sources.map(source => source.jobId));
  assert.equal(result.components.length, 12); assert.equal(result.report.exportable, true);
  const collision = await composeInstanceRdf(sources[0].jobId, sources.map(source => input(source.jobId, 'shared')));
  assert.equal(collision.report.collisionExamples[0].graphIRIs.length, 12); assert.equal(collision.report.exportable, false);
  await assert.rejects(() => composeInstanceRdf(sources[0].jobId, [...sources, input(first, 'excess')]));
});
