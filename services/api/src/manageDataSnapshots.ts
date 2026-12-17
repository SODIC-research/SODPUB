import { previewApiDataSnapshot, createApiDataSnapshot, inspectApiDataSnapshot, restoreApiDataSnapshot, verifyApiDataRestoration, inspectApiDataRestoration } from './apiDataSnapshots.js';
import { isApiDataSnapshotCapacity } from '@sodpub/core';

const usage = `Offline API data snapshots (no external databases, configuration or live services).
Stop every API and maintenance process for the selected data directory first.
Parent output directories must exist; every output directory must be NEW.

node services/api/dist/manageDataSnapshots.js preview --data-dir PATH --all-processes-stopped true [--capacity standard|research]
node services/api/dist/manageDataSnapshots.js create --data-dir PATH --output NEW_PATH --revision SHA256 --actor NAME --rationale TEXT --all-processes-stopped true [--capacity standard|research]
node services/api/dist/manageDataSnapshots.js inspect --snapshot PATH [--manifest-sha256 SHA256]
node services/api/dist/manageDataSnapshots.js restore --snapshot PATH --output NEW_DATA_PATH --manifest-sha256 SHA256 --actor NAME --rationale TEXT --all-processes-stopped true
node services/api/dist/manageDataSnapshots.js verify-restore --snapshot PATH --data-dir PATH --manifest-sha256 SHA256 --all-processes-stopped true
node services/api/dist/manageDataSnapshots.js inspect-restore --data-dir PATH

Snapshots contain original data, private drafts, histories and potentially credentials stored inside the selected directory.
Standard keeps format 1 and the original 10,000-file / 2 GiB limits. Research explicitly uses format 2, up to 100,000 files / 32 GiB.
Use the same capacity for preview and create. Inspect/restore derive capacity from the pinned manifest; it cannot be overridden.
Keep snapshots private. No overwrite, merge, deletion, automatic ownership recovery or automatic API start is performed.
Interrupted output stays for inspection. Never clear a restore barrier to serve a partial copy; restore into another NEW directory.
`;
async function main() {
  const [command, ...args] = process.argv.slice(2);
  if (command === '--help' && !args.length) { process.stdout.write(usage); return; }
  const required: Record<string, string[]> = {
    preview: ['--data-dir', '--all-processes-stopped'],
    create: ['--data-dir', '--output', '--revision', '--actor', '--rationale', '--all-processes-stopped'],
    inspect: ['--snapshot'],
    restore: ['--snapshot', '--output', '--manifest-sha256', '--actor', '--rationale', '--all-processes-stopped'],
    'verify-restore': ['--snapshot', '--data-dir', '--manifest-sha256', '--all-processes-stopped'],
    'inspect-restore': ['--data-dir']
  };
  if (!Object.hasOwn(required, command) || args.length % 2) throw new Error(usage);
  const options = new Map<string, string>(), accepted = [...required[command], ...(command === 'inspect' ? ['--manifest-sha256'] : []), ...(['preview','create'].includes(command)?['--capacity']:[])];
  for (let i = 0; i < args.length; i += 2) {
    if (!accepted.includes(args[i]) || !args[i + 1] || options.has(args[i])) throw new Error(usage);
    options.set(args[i], args[i + 1]);
  }
  if (required[command].some(key => !options.has(key))) throw new Error(usage);
  const get = (key: string) => options.get(key)!, controller = new AbortController();
  const stop = () => controller.abort(); process.once('SIGINT', stop); process.once('SIGTERM', stop);
  try {
    const capacity=options.get('--capacity')??'standard';if(!isApiDataSnapshotCapacity(capacity))throw new Error(usage);
    const input = { actor: get('--actor'), rationale: get('--rationale'), confirmedStopped: get('--all-processes-stopped') === 'true', capacity };
    const value = command === 'preview' ? await previewApiDataSnapshot(get('--data-dir'), input.confirmedStopped, controller.signal,capacity)
      : command === 'create' ? await createApiDataSnapshot(get('--data-dir'), get('--output'), { ...input, revision: get('--revision') }, controller.signal)
      : command === 'restore' ? await restoreApiDataSnapshot(get('--snapshot'), get('--output'), { ...input, manifestSha256: get('--manifest-sha256') }, controller.signal)
      : command === 'verify-restore' ? await verifyApiDataRestoration(get('--snapshot'), get('--data-dir'), get('--manifest-sha256'), input.confirmedStopped, controller.signal)
      : command === 'inspect' ? await inspectApiDataSnapshot(get('--snapshot'), options.get('--manifest-sha256'), controller.signal)
      : await inspectApiDataRestoration(get('--data-dir'));
    process.stdout.write(JSON.stringify(value, null, 2) + '\n');
  } finally { process.removeListener('SIGINT', stop); process.removeListener('SIGTERM', stop); }
}
main().catch(error => {
  const code = error instanceof Error ? error.message : 'snapshot-unavailable';
  process.stderr.write(code === usage ? usage : JSON.stringify({ error: code }) + '\n'); process.exitCode = code === usage ? 2 : 1;
});
