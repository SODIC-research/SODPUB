import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { planTask, root, runPlan, tasks } from './research.mjs';

test('all research tasks resolve to existing source entry points and npm scripts', () => {
  for (const name of Object.keys(tasks)) {
    const plan = planTask(name);
    assert.ok(plan.length > 0, name);
    for (const step of plan.filter((item) => item.kind === 'node')) {
      const source = step.args[0].replace('/dist/', '/src/').replace(/\.js$/, '.ts');
      assert.ok(existsSync(path.join(root, source)) || existsSync(path.join(root, step.args[0])), `${name}: ${source}`);
    }
  }
});

test('nested tasks retain dependency order, repeated steps and output arguments', () => {
  const catalog = {
    first: 'npm run build && node report.mjs data data/report',
    both: 'npm run research -- first && npm run research -- first && node finish.mjs'
  };
  const first = [{ kind: 'npm', name: 'build' }, { kind: 'node', args: ['report.mjs', 'data', 'data/report'] }];
  assert.deepEqual(planTask('both', catalog, { build: 'build command' }), [...first, ...first, { kind: 'node', args: ['finish.mjs'] }]);
});

test('unknown tasks, cycles and unsupported commands fail before execution', () => {
  assert.throws(() => planTask('constructor'), /Unknown research task/);
  assert.throws(() => planTask('build'), /Unknown research task/);
  assert.throws(() => planTask('a', { a: 'npm run research -- b', b: 'npm run research -- a' }), /cycle/);
  assert.throws(() => planTask('a', { a: 'node valid.mjs && npm run missing' }, {}), /Unsupported command/);
  assert.throws(() => planTask('a', { a: 'node valid.mjs; echo unexpected' }), /Unsupported command/);
});

test('npm is invoked through Node with separate arguments on every platform', () => {
  const calls = [];
  const npmCli = path.join(root, 'path with spaces', 'npm-cli.js');
  assert.equal(runPlan([{ kind: 'npm', name: 'build' }], {
    npmCli,
    spawn: (...args) => { calls.push(args); return { status: 0 }; }
  }), 0);
  assert.equal(calls[0][0], process.execPath);
  assert.deepEqual(calls[0][1], [npmCli, 'run', 'build']);
  assert.equal(calls[0][2].cwd, root);
  assert.ok(!calls[0][2].shell);
  assert.throws(() => runPlan([{ kind: 'npm', name: 'build' }], { npmCli: null }), /npm run research/);
});

test('real child processes use the chosen working directory and stop at the first failure', () => {
  const directory = mkdtempSync(path.join(tmpdir(), 'sodpub research test '));
  try {
    const write = (text) => ({ kind: 'node', args: ['-e', `require('node:fs').appendFileSync('result.txt', ${JSON.stringify(text)})`] });
    const plan = [write('first'), { kind: 'node', args: ['-e', 'process.exit(7)'] }, write('should not run')];
    assert.equal(runPlan(plan, { cwd: directory }), 7);
    assert.equal(readFileSync(path.join(directory, 'result.txt'), 'utf8'), 'first');
  } finally {
    assert.equal(path.dirname(path.resolve(directory)), path.resolve(tmpdir()));
    rmSync(directory, { recursive: true, force: true });
  }
});

test('CLI lists tasks and previews commands from outside the repository without running them', () => {
  const invoke = (...args) => spawnSync(process.execPath, [path.join(root, 'scripts/research.mjs'), ...args], { cwd: tmpdir(), encoding: 'utf8' });
  const list = invoke();
  assert.equal(list.status, 0, list.stderr);
  for (const name of Object.keys(tasks)) assert.ok(list.stdout.split(/\r?\n/).includes(name), name);
  const preview = invoke('pilot:dataset-execution', '--dry-run');
  assert.equal(preview.status, 0, preview.stderr);
  assert.equal(preview.stdout.trim(), 'npm run build\nnode services/api/dist/pilotDatasetExecution.js examples/datasets/accidents-sample.csv data/pilot-dataset-execution');
  for (const args of [['not-a-task'], ['pilot:dataset-execution', '--unknown'], ['pilot:dataset-execution', '--dry-run', 'extra']]) {
    assert.equal(invoke(...args).status, 1, args.join(' '));
  }
});
