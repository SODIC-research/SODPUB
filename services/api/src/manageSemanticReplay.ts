import { inspectSemanticReplay, runSemanticReplay, inspectSemanticReplayResult, SemanticReplayError, type SemanticReplayInput } from './semanticReplay.js';
const usage = `Offline semantic RDF replay. No API/server, portal, task replay or approval.
Use a complete officially restored data copy BEFORE starting its API. Stop all processes for that copy first.
Only the current trusted tool is executed. Retained code inventories remain data.

node services/api/dist/manageSemanticReplay.js inspect --snapshot PATH --data-dir RESTORED_PATH --manifest-sha256 SHA --job-id UUID --rdf-revision SHA --software-policy recorded|current --all-processes-stopped true
node services/api/dist/manageSemanticReplay.js run --snapshot PATH --data-dir RESTORED_PATH --manifest-sha256 SHA --job-id UUID --rdf-revision SHA --software-policy recorded|current --all-processes-stopped true --plan-sha256 SHA --output NEW_PATH --actor NAME --rationale TEXT
node services/api/dist/manageSemanticReplay.js inspect-result --output PATH --result-sha256 SHA

recorded requires the original observed software files/runtime summary to match. current permits explicit comparison under changed/unrecorded software.
Run output must be new and disjoint. Partial results are preserved; a rejected generator retains source ownership for inspection.
Exit 0: inspect completed / exact replay matched. Exit 2: completed replay differed. Exit 1: failed/refused/incomplete.
`;
async function main() {
  const [command, ...args] = process.argv.slice(2); if (command === '--help' && !args.length) { process.stdout.write(usage); return; }
  const common = ['--snapshot', '--data-dir', '--manifest-sha256', '--job-id', '--rdf-revision', '--software-policy', '--all-processes-stopped'];
  const required = command === 'inspect' ? common : command === 'run' ? [...common, '--plan-sha256', '--output', '--actor', '--rationale'] : command === 'inspect-result' ? ['--output', '--result-sha256'] : null;
  if (!required || args.length % 2) throw new Error(usage);
  const options = new Map<string, string>();
  for (let i = 0; i < args.length; i += 2) { if (!required.includes(args[i]) || !args[i + 1] || options.has(args[i])) throw new Error(usage); options.set(args[i], args[i + 1]); }
  if (required.some(key => !options.has(key))) throw new Error(usage);
  const get = (key: string) => options.get(key)!, controller = new AbortController(), stop = () => controller.abort(); process.once('SIGINT', stop); process.once('SIGTERM', stop);
  try {
    if (command === 'inspect-result') { process.stdout.write(JSON.stringify(await inspectSemanticReplayResult(get('--output'), get('--result-sha256'), controller.signal), null, 2) + '\n'); return; }
    if (!['recorded', 'current'].includes(get('--software-policy'))) throw new Error(usage);
    const input: SemanticReplayInput = { snapshot: get('--snapshot'), dataDir: get('--data-dir'), manifestSha256: get('--manifest-sha256'), jobId: get('--job-id'), referenceRevision: get('--rdf-revision'),
      policy: get('--software-policy') as 'recorded' | 'current', confirmedStopped: get('--all-processes-stopped') === 'true' };
    const result = command === 'inspect' ? await inspectSemanticReplay(input, controller.signal)
      : await runSemanticReplay({ ...input, planRevision: get('--plan-sha256'), output: get('--output'), actor: get('--actor'), rationale: get('--rationale') }, controller.signal);
    process.stdout.write(JSON.stringify(result, null, 2) + '\n');
    if ('status' in result) process.exitCode = result.status === 'matched' ? 0 : result.status === 'different' ? 2 : 1;
  } finally { process.removeListener('SIGINT', stop); process.removeListener('SIGTERM', stop); }
}
main().catch(error => { process.stderr.write(error instanceof Error && error.message === usage ? usage : JSON.stringify({ error: error instanceof SemanticReplayError ? error.message : 'semantic-replay-unavailable' }) + '\n'); process.exitCode = 1; });
