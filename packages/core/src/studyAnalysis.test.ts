import test, { type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { freezeStudy, verifyStudy, createStudyObservationTemplate, studyHash, type StudyManifest } from './studyBundle.js';
import { analyzeStudy } from './studyAnalysis.js';

const cli = fileURLToPath(new URL('./studyCli.js', import.meta.url));
const json = (file: string, value: unknown) => writeFile(file, JSON.stringify(value, null, 2) + '\n', 'utf8');
async function fixture(t: TestContext) {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'sodpub-study-analysis-'));
  t.after(async () => {
    if (path.resolve(path.dirname(directory)) !== path.resolve(os.tmpdir()) || !path.basename(directory).startsWith('sodpub-study-analysis-')) throw new Error('Unexpected fixture directory');
    await rm(directory, { recursive: true, force: true });
  });
  const file = (name: string) => path.join(directory, name);
  await writeFile(file('protocol.txt'), 'Synthetic test protocol; no participants or independent judgments.');
  await writeFile(file('source-snapshot.txt'), 'Synthetic software snapshot, not a source release.');
  await writeFile(file('package-lock.json'), await readFile(new URL('../../../package-lock.json', import.meta.url)));
  const config: StudyManifest = { schemaVersion: 'sodpub-study-manifest-1', studyId: 'synthetic-analysis-test', evidenceKind: 'synthetic', allocationSeed: 'frozen-test-seed',
    protocolFile: 'protocol.txt', analysisPlanFile: 'protocol.txt', instrumentsFile: 'protocol.txt',
    software: { version: 'synthetic-test', sourceArchiveFile: 'source-snapshot.txt', dependencyLockFile: 'package-lock.json' },
    conditions: { A: { tools: [{ name: 'fixture-baseline', version: '1' }], instructionsFile: 'protocol.txt' },
      B: { tools: [{ name: 'fixture-portal', version: '1' }], instructionsFile: 'protocol.txt' },
      C: { tools: [{ name: 'fixture-sodpub-local', version: '1' }], instructionsFile: 'protocol.txt' } }, datasets: [] };
  for (let i = 1; i <= 6; i++) {
    const slot = 'D' + i;
    const source = `id,amount \n${slot}-a, 1 \n${slot}-b,2\n${slot}-c,03/04\n`;
    const reference = { schemaVersion: 'sodpub-study-reference-1', datasetId: 'synthetic-' + slot, sourceSha256: studyHash(source),
      assessors: ['synthetic-assessor-a', 'synthetic-assessor-b'], adjudication: 'Synthetic arithmetic fixture only.', rowIdColumn: 0,
      targets: [
        { kind: 'header', columnIndex: 0, before: 'id', classification: 'clean', acceptedValues: ['id'], evidence: 'Fixture' },
        { kind: 'header', columnIndex: 1, before: 'amount ', classification: 'defect', acceptedValues: ['amount'], origin: 'seeded', evidence: 'Fixture' },
        ...['a', 'b', 'c'].map((id) => ({ kind: 'cell', columnIndex: 0, rowId: slot + '-' + id, before: slot + '-' + id, classification: 'clean', acceptedValues: [slot + '-' + id], evidence: 'Fixture' })),
        { kind: 'cell', columnIndex: 1, rowId: slot + '-a', before: ' 1 ', classification: 'defect', acceptedValues: ['1'], origin: 'natural', evidence: 'Hypothetical natural defect in synthetic data' },
        { kind: 'cell', columnIndex: 1, rowId: slot + '-b', before: '2', classification: 'clean', acceptedValues: ['2'], evidence: 'Fixture' },
        { kind: 'cell', columnIndex: 1, rowId: slot + '-c', before: '03/04', classification: 'ambiguous', acceptedValues: [], evidence: 'Unresolved fixture date' }
      ] };
    await writeFile(file(slot + '.csv'), source);
    await json(file(slot + '.reference.json'), reference);
    config.datasets.push({ slot, datasetId: reference.datasetId, sourceFile: slot + '.csv', referenceFile: slot + '.reference.json', provenanceFile: 'protocol.txt' });
  }
  await json(file('study.json'), config);
  const frozen = await freezeStudy(file('study.json'));
  const study = await verifyStudy(frozen.file);
  const observations = createStudyObservationTemplate(study);
  const start = new Date(Date.parse(study.frozenAt) + 1000).toISOString();
  const end = new Date(Date.parse(start) + 120000).toISOString();
  const record = (index: number, status = 'completed') => ({ ...observations.runs[index], status,
    toolNamesAndVersions: config.conditions[observations.runs[index].condition as 'A' | 'B' | 'C'].tools,
    startedAt: start, endedAt: end, pauseSeconds: 20, activeReviewSeconds: 30,
    outcomeReason: status === 'completed' ? null : 'Synthetic interruption', noOutputReason: 'Synthetic no-output case' });
  const output = async (run: ReturnType<typeof record>, contents?: string) => {
    const source = contents ?? `id,amount\n${run.datasetSlot}-c,2000-03-04\n${run.datasetSlot}-b,9\n${run.datasetSlot}-a,1\n`;
    const name = run.runId + '.output.csv';
    await writeFile(file(name), source);
    return { ...run, noOutputReason: null, output: { file: name, sha256: studyHash(source) } };
  };
  const analyze = async (runs: unknown[], overrides = {}) => {
    await json(file('observations.json'), { ...observations, ...overrides, runs });
    return analyzeStudy(frozen.file, file('observations.json'));
  };
  return { directory, file, config, frozen, study, observations, record, output, analyze };
}

test('freeze binds six distinct sources, references, allocation and runtime without inventing observations', async (t) => {
  const f = await fixture(t);
  assert.equal(f.frozen.plannedRuns, 36);
  assert.equal(f.study.frozen.runtime.node, process.versions.node);
  assert.equal(f.observations.runs.length, 36);
  const result = await f.analyze(f.observations.runs);
  assert.equal(result.evidenceKind, 'synthetic');
  assert.equal(result.status, 'no-observations');
  assert.equal(result.summary.notStarted, 36);
  assert.equal(result.summary.observed, 0);
  assert.equal(result.summary.repair.overall.counts.correctRepairs, null);
  assert.equal(result.summary.taskSeconds.median, null);
  assert.ok(result.byCondition.every((item) => item.planned === 12));
  await assert.rejects(freezeStudy(f.file('study.json')), /EEXIST/);
});

test('analysis recomputes repair arithmetic, retains failures and missing runs, and separates clustered views', async (t) => {
  const f = await fixture(t);
  const goodAndBad = await f.output(f.record(0));
  const unchanged = await f.output(f.record(1), await readFile(f.file(f.record(1).datasetSlot + '.csv'), 'utf8'));
  const failed = { ...f.record(2, 'failed'), pauseSeconds: null, activeReviewSeconds: null };
  const malformed = await f.output(f.record(3, 'timed-out'), 'id,amount\na,1,extra\n');
  const result = await f.analyze([goodAndBad, unchanged, failed, malformed]);
  assert.equal(result.status, 'partial');
  assert.equal(result.rows.length, 36);
  assert.equal(result.summary.missing, 32);
  assert.equal(result.summary.completed, 2);
  assert.equal(result.summary.failed, 1);
  assert.equal(result.summary.timedOut, 1);
  assert.equal(result.summary.scored, 2);
  assert.equal(result.summary.unscorable, 2);
  assert.equal(result.rows[0].repair!.scores!.overall.repairPrecision, 2 / 3);
  assert.equal(result.rows[0].repair!.scores!.overall.introducedErrors, 1);
  assert.equal(result.rows[0].repair!.scores!.overall.ambiguousChanges, 1);
  assert.equal(result.rows[1].repair!.scores!.overall.repairPrecision, null);
  assert.equal(result.rows[1].repair!.scores!.overall.repairRecall, 0);
  assert.equal(result.summary.repair.overall.repairRecall.median, 0.5);
  assert.equal(result.summary.repair.overall.repairRecall.defined, 2);
  assert.equal(result.summary.repair.overall.repairRecall.missing, 34);
  assert.equal(result.summary.repair.headers.counts.correctRepairs, 1);
  assert.equal(result.summary.repair.cells.counts.correctRepairs, 1);
  assert.equal(result.summary.repair.naturalDefects.counts.correctRepairs, 1);
  assert.equal(result.summary.repair.seededDefects.counts.correctRepairs, 1);
  assert.equal(result.rows[0].timing.taskSeconds, 100);
  assert.equal(result.rows[2].timing.taskSeconds, null);
  assert.equal(result.summary.taskSeconds.defined, 3);
  assert.equal(result.byParticipantCondition.length, 18);
  assert.equal(result.byDatasetCondition.length, 18);
  assert.equal(result.byTaskOrderCondition.length, 18);
  assert.deepEqual(await analyzeStudy(f.frozen.file, f.file('observations.json')), result);
});

test('analysis refuses allocation, freeze, source, reference and actual-tool mismatches', async (t) => {
  const f = await fixture(t);
  const run = await f.output(f.record(0));
  for (const change of [
    { runId: 'unplanned' }, { participantId: 'someone-else' }, { datasetId: 'other' }, { datasetSlot: 'D9' },
    { condition: 'other' }, { taskOrder: 99 }, { sourceSha256: 'a'.repeat(64) }, { referenceSha256: 'b'.repeat(64) },
    { toolNamesAndVersions: [{ name: 'fixture', version: 'unexpected' }] }, { status: 'excluded-because-low-score' }
  ]) await assert.rejects(f.analyze([{ ...run, ...change }]), /Study evidence/);
  await assert.rejects(f.analyze([run, run]), /duplicate run ID/);
  await assert.rejects(f.analyze([run], { freezeSha256: 'c'.repeat(64) }), /freeze hash/);
  await assert.rejects(f.analyze([run], { evidenceKind: 'observed-pilot' }), /evidence kind/);
});

test('a fully recorded failed collection is complete without becoming successful or receiving zero scores', async (t) => {
  const f = await fixture(t);
  const result = await f.analyze(f.observations.runs.map((_, index) => f.record(index, 'failed')));
  assert.equal(result.status, 'complete-collection');
  assert.equal(result.summary.observed, 36);
  assert.equal(result.summary.completed, 0);
  assert.equal(result.summary.failed, 36);
  assert.equal(result.summary.unscorable, 36);
  assert.equal(result.summary.repair.overall.repairRecall.median, null);
  assert.equal(result.summary.repair.overall.counts.correctRepairs, null);
});

test('timing and failure reasons cannot silently become valid observations', async (t) => {
  const f = await fixture(t);
  const run = f.record(0, 'failed');
  for (const change of [
    { startedAt: '2020-01-01T00:00:00.000Z' }, { endedAt: '2026-02-30T10:00:00.000Z' },
    { startedAt: run.endedAt, endedAt: run.startedAt }, { pauseSeconds: 121 }, { pauseSeconds: -1 },
    { activeReviewSeconds: 101 }, { outcomeReason: null }, { noOutputReason: null }, { status: 'not-started' }
  ]) await assert.rejects(f.analyze([{ ...run, ...change }]), /Study evidence/);
  const zero = await f.analyze([{ ...run, endedAt: run.startedAt, pauseSeconds: 0, activeReviewSeconds: 0 }]);
  assert.equal(zero.rows[0].timing.taskSeconds, 0);
});

test('changed, unreadable and out-of-directory output evidence stops analysis; retained malformed output remains unscorable', async (t) => {
  const f = await fixture(t);
  const run = await f.output(f.record(0));
  await writeFile(f.file(run.output.file), 'tampered');
  await assert.rejects(f.analyze([run]), /output hash mismatch/);
  await assert.rejects(f.analyze([{ ...run, output: { file: 'missing.csv', sha256: run.output.sha256 } }]), /ENOENT/);
  for (const unsafe of ['../outside.csv', 'C:/outside.csv', 'sub/../../outside.csv', 'sub\\outside.csv'])
    await assert.rejects(f.analyze([{ ...run, output: { file: unsafe, sha256: run.output.sha256 } }]), /relative path/);
  const brokenIds = await f.output(f.record(0), 'id,amount\ndifferent,1\n');
  const result = await f.analyze([brokenIds]);
  assert.equal(result.rows[0].repair!.status, 'unscorable');
  assert.match(result.rows[0].repair!.reason!, /alignment IDs/);
});

test('manual ratings are retained with verified hashes without fabricating their outcomes', async (t) => {
  const f = await fixture(t);
  const run = f.record(0);
  await writeFile(f.file('ratings.json'), '{"unrated":true}');
  const evidence = { file: 'ratings.json', sha256: studyHash('{"unrated":true}') };
  const result = await f.analyze([{ ...run, supplementalEvidence: [evidence] }]);
  assert.deepEqual(result.rows[0].supplementalEvidence, [evidence]);
  assert.match(result.manualAssessment, /not automatically rated/);
  await writeFile(f.file('ratings.json'), '{"edited":true}');
  await assert.rejects(f.analyze([{ ...run, supplementalEvidence: [evidence] }]), /supplemental evidence hash mismatch/);
});

test('freeze verification detects changed evidence, altered manifests and runtime records', async (t) => {
  const f = await fixture(t);
  for (const name of ['protocol.txt', 'source-snapshot.txt', 'D1.csv', 'D1.reference.json', 'study.json']) {
    const before = await readFile(f.file(name));
    await writeFile(f.file(name), Buffer.concat([before, Buffer.from(' ')]));
    await assert.rejects(verifyStudy(f.frozen.file), /Study evidence|CSV record/);
    await writeFile(f.file(name), before);
  }
  const lock = JSON.parse(await readFile(f.frozen.file, 'utf8'));
  lock.runtime.node = '0.0.0';
  await json(f.frozen.file, lock);
  await assert.rejects(verifyStudy(f.frozen.file), /runtime changed/);
});

test('incomplete references and duplicated dataset snapshots cannot be frozen', async (t) => {
  const f = await fixture(t);
  const duplicate = structuredClone(f.config);
  duplicate.datasets[1].sourceFile = duplicate.datasets[0].sourceFile;
  const reference = JSON.parse(await readFile(f.file('D1.reference.json'), 'utf8'));
  reference.datasetId = duplicate.datasets[1].datasetId;
  await json(f.file('duplicate.reference.json'), reference);
  duplicate.datasets[1].referenceFile = 'duplicate.reference.json';
  await json(f.file('duplicate.json'), duplicate);
  await assert.rejects(freezeStudy(f.file('duplicate.json')), /distinct source snapshots/);
  reference.datasetId = f.config.datasets[0].datasetId;
  reference.targets.pop();
  await json(f.file('D1.reference.json'), reference);
  await assert.rejects(freezeStudy(f.file('study.json')), /every header and cell/);
});

test('CLI writes UTF-8 templates/reports without overwriting evidence and preserves execution exit codes', async (t) => {
  const f = await fixture(t);
  const run = (args: string[]) => spawnSync(process.execPath, [cli, ...args], { cwd: f.directory, encoding: 'utf8' });
  const templates = run(['init-runs', f.frozen.file, f.file('cli-observations.json')]);
  assert.equal(templates.status, 0, templates.stderr);
  assert.equal(run(['verify', f.frozen.file]).status, 0);
  const result = run(['analyze', f.frozen.file, f.file('cli-observations.json'), f.file('report.json')]);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).status, 'no-observations');
  const before = await readFile(f.file('report.json'));
  assert.equal(run(['analyze', f.frozen.file, f.file('cli-observations.json'), f.file('report.json')]).status, 2);
  assert.deepEqual(await readFile(f.file('report.json')), before);
  assert.equal(run(['analyze', f.frozen.file, f.file('missing.json'), f.file('should-not-exist.json')]).status, 2);
  assert.equal(run(['freeze', f.file('study.json')]).status, 2);
});
