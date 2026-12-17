import { inspectCurrentNodeRuntime, captureNodeRuntime, inspectNodeRuntimeCapsule, prepareNodeRuntime, verifyPreparedNodeRuntime } from './nodeRuntime.js';
import { NodeRuntimeError } from './nodeRuntimeFiles.js';
import type { BuildComponent } from '@sodpub/core';
const usage = `Private observed Node installation preservation. No package install, retained-code execution or service startup.
Declare all consumers/installers/watchers for this trusted code installation stopped, except this maintenance command.
Choose explicit build components and the actual API data directory; data/credentials/OS libraries remain separate inputs.

node services/api/dist/manageNodeRuntime.js inspect-current --components api,worker,frontend,monitor --api-data-dir PATH --all-processes-stopped true
node services/api/dist/manageNodeRuntime.js capture --components api,worker,frontend,monitor --api-data-dir PATH --all-processes-stopped true --revision SHA --output NEW_PATH --actor NAME --rationale TEXT
node services/api/dist/manageNodeRuntime.js inspect --capsule PATH --manifest-sha256 SHA
node services/api/dist/manageNodeRuntime.js prepare --capsule PATH --manifest-sha256 SHA --output NEW_PATH --actor NAME --rationale TEXT
node services/api/dist/manageNodeRuntime.js verify-prepared --capsule PATH --manifest-sha256 SHA --data-dir PREPARED_PATH --receipt-sha256 SHA

Capture preserves observed project/build inputs, installed dependency bytes, internal logical links and the current interpreter file.
Preparation requires matching platform/architecture and an absent disjoint output; no overwrite/retry/cleanup/startup.
Payloads are private and unredacted. Missing final manifests/receipts mean incomplete attempts.
`;
async function main() {
  const [command, ...args] = process.argv.slice(2); if (command === '--help' && !args.length) { process.stdout.write(usage); return; }
  const source = ['--components', '--api-data-dir', '--all-processes-stopped'];
  const required: Record<string, string[]> = { 'inspect-current': source, capture: [...source, '--revision', '--output', '--actor', '--rationale'],
    inspect: ['--capsule', '--manifest-sha256'], prepare: ['--capsule', '--manifest-sha256', '--output', '--actor', '--rationale'],
    'verify-prepared': ['--capsule', '--manifest-sha256', '--data-dir', '--receipt-sha256'] };
  if (!command || !Object.hasOwn(required, command) || args.length % 2) throw new Error(usage);
  const values = new Map<string, string>();
  for (let i = 0; i < args.length; i += 2) { if (!required[command].includes(args[i]) || !args[i + 1] || values.has(args[i])) throw new Error(usage); values.set(args[i], args[i + 1]); }
  if (required[command].some(key => !values.has(key))) throw new Error(usage);
  const get = (key: string) => values.get(key)!, controller = new AbortController(), stop = () => controller.abort(); process.once('SIGINT', stop); process.once('SIGTERM', stop);
  try {
    const input = { components: (get('--components') ?? '').split(',') as BuildComponent[], dataDir: get('--api-data-dir'), confirmedStopped: get('--all-processes-stopped') === 'true' };
    const value = command === 'inspect-current' ? await inspectCurrentNodeRuntime(input, controller.signal)
      : command === 'capture' ? await captureNodeRuntime({ ...input, revision: get('--revision'), output: get('--output'), actor: get('--actor'), rationale: get('--rationale') }, controller.signal)
      : command === 'inspect' ? await inspectNodeRuntimeCapsule(get('--capsule'), get('--manifest-sha256'), controller.signal)
      : command === 'prepare' ? await prepareNodeRuntime({ capsule: get('--capsule'), manifestSha256: get('--manifest-sha256'), output: get('--output'), actor: get('--actor'), rationale: get('--rationale') }, controller.signal)
      : await verifyPreparedNodeRuntime({ capsule: get('--capsule'), manifestSha256: get('--manifest-sha256'), directory: get('--data-dir'), receiptSha256: get('--receipt-sha256') }, controller.signal);
    process.stdout.write(JSON.stringify(value, null, 2) + '\n');
  } finally { process.removeListener('SIGINT', stop); process.removeListener('SIGTERM', stop); }
}
main().catch(error => { process.stderr.write(error instanceof Error && error.message === usage ? usage : JSON.stringify({ error: error instanceof NodeRuntimeError ? error.message : 'node-runtime-unavailable' }) + '\n'); process.exitCode = 1; });
