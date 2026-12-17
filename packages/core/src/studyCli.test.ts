import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import os from "node:os";
import path from "node:path";

const fixture = fileURLToPath(new URL("../../../examples/research/", import.meta.url));
const cli = fileURLToPath(new URL("./studyCli.js", import.meta.url));
const run = (output: string) => spawnSync(process.execPath, [cli, "score", path.join(fixture, "reference.json"), path.join(fixture, "original.csv"), output], { encoding: "utf8" });

test('mapping CLI runs the synthetic example, binds files and refuses corrupt or overwritten evidence', async (t) => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'sodpub-study-cli-'));
  t.after(async () => {
    if (path.dirname(directory) !== os.tmpdir() || !path.basename(directory).startsWith('sodpub-study-cli-')) throw new Error('Unexpected fixture directory');
    await rm(directory, { recursive: true, force: true });
  });
  const invoke = (...args: string[]) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });
  const source = path.join(fixture, 'mapping-source.csv');
  const reference = path.join(fixture, 'mapping-reference.json');
  const sheet = path.join(directory, 'sheet.json');
  const capture = path.join(directory, 'capture.json');
  const report = path.join(directory, 'report.json');
  const generated = invoke('init-mapping-ratings', source, 'synthetic-mapping', sheet);
  assert.equal(generated.status, 0, generated.stderr);
  assert.ok(JSON.parse(await readFile(sheet, 'utf8')).targets.every((target: { classification: unknown }) => target.classification === null));
  assert.equal(invoke('init-mapping-ratings', source, 'synthetic-mapping', sheet).status, 2);
  const captured = invoke('capture-mappings', source, 'synthetic-mapping', capture);
  assert.equal(captured.status, 0, captured.stderr);
  const captureBytes = await readFile(capture);
  assert.equal(invoke('capture-mappings', source, 'synthetic-mapping', capture).status, 2);
  assert.deepEqual(await readFile(capture), captureBytes);
  const scored = invoke('score-mappings', reference, source, capture, report);
  assert.equal(scored.status, 0, scored.stderr);
  const reportBytes = await readFile(report);
  const result = JSON.parse(reportBytes.toString('utf8'));
  assert.equal(result.evidenceKind, 'synthetic');
  assert.equal(result.rates.candidatePrecision, 0.5);
  assert.equal(result.rates.assignableCoverage, 2 / 3);
  assert.match(result.referenceSha256, /^[a-f0-9]{64}$/);
  assert.match(result.captureSha256, /^[a-f0-9]{64}$/);
  assert.equal(invoke('score-mappings', reference, source, capture, report).status, 2);
  assert.deepEqual(await readFile(report), reportBytes);
  const replay = path.join(directory, 'replay.json');
  assert.equal(invoke('score-mappings', reference, source, capture, replay).status, 0);
  assert.deepEqual(await readFile(replay), reportBytes);
  const absent = path.join(directory, 'absent.json');
  assert.equal(invoke('score-mappings', reference, source, '--no-capture', absent).status, 0);
  assert.equal(JSON.parse(await readFile(absent, 'utf8')).rates, null);
  const failed = path.join(directory, 'failed.json');
  assert.equal(invoke('score-mappings', reference, source, path.join(directory, 'missing.json'), failed).status, 2);
  await writeFile(capture, 'null');
  assert.equal(invoke('score-mappings', reference, source, capture, failed).status, 2);
  await writeFile(capture, Buffer.from([0xff]));
  assert.equal(invoke('score-mappings', reference, source, capture, failed).status, 2);
  await assert.rejects(readFile(failed), { code: 'ENOENT' });
});

test("study CLI creates blank ratings without overwriting evidence or accepting invalid ID positions", async (t) => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "sodpub-study-cli-"));
  t.after(async () => {
    if (path.dirname(directory) !== os.tmpdir() || !path.basename(directory).startsWith("sodpub-study-cli-")) throw new Error("Unexpected fixture directory");
    await rm(directory, { recursive: true, force: true });
  });
  const output = path.join(directory, 'ratings.json');
  const generate = (column: string) => spawnSync(process.execPath, [cli, 'init-ratings', path.join(fixture, 'original.csv'), 'synthetic-practice', column, output], { encoding: 'utf8' });
  for (const bad of ['', '-1', '0.5', 'Infinity', '0x0', '1e0', '99']) assert.equal(generate(bad).status, 2);
  const result = generate('0');
  assert.equal(result.status, 0, result.stderr);
  const bytes = await readFile(output);
  const sheet = JSON.parse(bytes.toString('utf8'));
  assert.equal(sheet.schemaVersion, 'sodpub-study-rating-sheet-1');
  assert.equal(sheet.datasetId, 'synthetic-practice');
  assert.ok(sheet.targets.length > 0);
  assert.ok(sheet.targets.every((target: { classification: unknown }) => target.classification === null));
  assert.equal(generate('0').status, 2);
  assert.deepEqual(await readFile(output), bytes);
});

test("study CLI scores the independently specified synthetic fixture and binds all file hashes", () => {
  const child = run(path.join(fixture, "mixed-output.csv"));
  assert.equal(child.status, 0, child.stderr);
  const result = JSON.parse(child.stdout);
  assert.equal(result.status, "scored");
  assert.equal(result.scores.overall.repairPrecision, 2 / 3);
  assert.equal(result.scores.overall.introducedErrors, 1);
  assert.match(result.referenceSha256, /^[a-f0-9]{64}$/);
  assert.match(result.outputSha256, /^[a-f0-9]{64}$/);
});

test("study CLI distinguishes retained failure from an unreadable input path", async (t) => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "sodpub-study-cli-"));
  t.after(async () => {
    if (path.dirname(directory) !== os.tmpdir() || !path.basename(directory).startsWith("sodpub-study-cli-")) throw new Error("Unexpected fixture directory");
    await rm(directory, { recursive: true, force: true });
  });
  const missingOutput = run("--no-output");
  assert.equal(missingOutput.status, 1, missingOutput.stderr);
  assert.equal(JSON.parse(missingOutput.stdout).scores, null);
  assert.equal(run(path.join(directory, "does-not-exist.csv")).status, 2);
  const malformed = path.join(directory, "malformed.csv");
  await writeFile(malformed, "id,amount\na,1,extra\n");
  const failed = run(malformed);
  assert.equal(failed.status, 1, failed.stderr);
  const result = JSON.parse(failed.stdout);
  assert.equal(result.status, "unscorable");
  assert.match(result.reason, /fields/);
  assert.match(result.outputSha256, /^[a-f0-9]{64}$/);
});
