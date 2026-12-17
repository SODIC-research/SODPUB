import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const tasks = JSON.parse(readFileSync(new URL('./research-tasks.json', import.meta.url), 'utf8'));
const scripts = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).scripts;

// The catalog supports only Node entry points and references to npm scripts/tasks.
// Resolve the entire chain first; run argv arrays without passing user input to a shell.
export function planTask(name, catalog = tasks, npmScripts = scripts, ancestors = []) {
  if (!Object.hasOwn(catalog, name)) throw new Error(`Unknown research task: ${name}. Use npm run research to list tasks.`);
  if (ancestors.includes(name)) throw new Error(`Research task cycle: ${[...ancestors, name].join(' -> ')}`);
  return catalog[name].split(' && ').flatMap((command) => {
    const task = /^npm run research -- ([a-z0-9:-]+)$/.exec(command);
    if (task) return planTask(task[1], catalog, npmScripts, [...ancestors, name]);
    const npm = /^npm run ([a-z0-9:-]+)$/.exec(command);
    if (npm && npm[1] !== 'research' && Object.hasOwn(npmScripts, npm[1])) {
      return [{ kind: 'npm', name: npm[1] }];
    }
    if (/^node [a-zA-Z0-9_./-]+(?: [a-zA-Z0-9_./-]+)*$/.test(command)) {
      return [{ kind: 'node', args: command.slice(5).split(' ') }];
    }
    throw new Error(`Unsupported command in ${name}: ${command}`);
  });
}

export function runPlan(plan, { cwd = root, npmCli = process.env.npm_execpath, spawn = spawnSync } = {}) {
  if (plan.some((step) => step.kind === 'npm') && !npmCli) {
    throw new Error('Start this task with npm run research -- <task> so npm is available.');
  }
  for (const step of plan) {
    const args = step.kind === 'npm' ? [npmCli, 'run', step.name] : step.args;
    const result = spawn(process.execPath, args, { cwd, stdio: 'inherit', windowsHide: true });
    if (result.error) throw result.error;
    if (result.signal) throw new Error(`Research task interrupted by ${result.signal}`);
    if (result.status !== 0) return result.status ?? 1;
  }
  return 0;
}

function main(args) {
  if (!args.length || (args.length === 1 && ['--list', '--help'].includes(args[0]))) {
    console.log('Usage: npm run research -- <task> [--dry-run]\n');
    console.log('Research/report tasks (build first with npm run build):');
    console.log(Object.keys(tasks).join('\n'));
    console.log('\n--dry-run prints every step without executing it. Tasks keep their existing data/ output paths.');
    return 0;
  }
  if (args.length > 2 || (args.length === 2 && args[1] !== '--dry-run')) {
    throw new Error('Usage: npm run research -- <task> [--dry-run]');
  }
  const plan = planTask(args[0]);
  if (args[1] === '--dry-run') {
    for (const step of plan) console.log(step.kind === 'npm' ? `npm run ${step.name}` : `node ${step.args.join(' ')}`);
    return 0;
  }
  return runPlan(plan);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
