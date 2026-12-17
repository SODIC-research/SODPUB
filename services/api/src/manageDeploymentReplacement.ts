import { startDeploymentReplacement } from './deploymentReplacement.js';
import { inspectDeploymentReplacement } from './deploymentReplacementInspection.js';
import { DeploymentReplacementError } from './deploymentReplacementData.js';
const usage = `Explicit same-version Docker candidate replacement. No automatic stop, cleanup, routing change, retry or rollback.
node services/api/dist/manageDeploymentReplacement.js start --request FILE --request-sha256 SHA --output NEW_DIRECTORY
node services/api/dist/manageDeploymentReplacement.js inspect --directory DIRECTORY --attempt-sha256 SHA [--result-sha256 SHA]
Start requires a pinned complete stopped-container API-data capture and a separately restored, strict before-first-start candidate in a different project on the same selected daemon.
The pinned request must explicitly acknowledge exclusive maintenance, stopped external writers, local bind-host operation and reviewed external state/routing.
Start reads the original stopped API data twice and runs the existing no-build/no-pull startup once. Retain all projects, data and incomplete journals.
Inspect checks local retained evidence only. It does not open original paths or query/start/stop Docker.`;
async function main() {
  const [command, ...args] = process.argv.slice(2); if (command === '--help' && !args.length) { process.stdout.write(usage + '\n'); return; }
  const flags: Record<string, string[]> = { start: ['--request', '--request-sha256', '--output'], inspect: ['--directory', '--attempt-sha256', '--result-sha256'] };
  if (!command || !Object.hasOwn(flags, command) || args.length % 2) throw new Error(usage);
  const values = new Map<string, string>(); for (let i = 0; i < args.length; i += 2) {
    if (!flags[command].includes(args[i]) || values.has(args[i]) || !args[i + 1] || args[i + 1].startsWith('--')) throw new Error(usage); values.set(args[i], args[i + 1]);
  }
  if ((command === 'start' ? flags.start : flags.inspect.slice(0, 2)).some(k => !values.has(k))) throw new Error(usage);
  const get = (key: string) => values.get(key)!, controller = new AbortController(), stop = () => { if (!controller.signal.aborted) controller.abort(); };
  const broken = () => { process.exitCode = 1; stop(); }; process.stdout.on('error', broken); process.stderr.on('error', broken);
  for (const name of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.on(name, stop);
  try {
    const result = command === 'inspect' ? await inspectDeploymentReplacement({ directory: get('--directory'), attemptSha256: get('--attempt-sha256'),
      resultSha256: values.get('--result-sha256'), signal: controller.signal }) : await startDeploymentReplacement({ requestFile: get('--request'),
      requestSha256: get('--request-sha256'), output: get('--output'), signal: controller.signal });
    if (command === 'start' && 'result' in result && result.result.state !== 'candidate-started-observed') process.exitCode = 1;
    // Private paths/identities are intentionally operator-visible; no child output or environment values are printed.
    process.stdout.write(JSON.stringify(result) + '\n');
  } finally { for (const name of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.off(name, stop); }
}
main().catch(error => { process.stderr.write(error instanceof Error && error.message === usage ? usage + '\n'
  : JSON.stringify({ error: error instanceof DeploymentReplacementError ? error.message : 'deployment-replacement-unconfirmed-keep-all-projects-and-partial-output' }) + '\n'); process.exitCode = 1; });
