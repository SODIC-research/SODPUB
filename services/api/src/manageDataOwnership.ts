import { inspectApiDataOwnership, recoverApiDataOwnership } from './dataOwnership.js';

// Offline only. This command is intentionally never invoked by API startup or Docker entrypoints.
async function main() {
  const [command, ...args] = process.argv.slice(2), options = new Map<string, string>();
  for (let i = 0; i < args.length; i += 2) {
    if (!args[i].startsWith('--') || args[i + 1] === undefined || options.has(args[i])) throw new Error('Invalid arguments');
    options.set(args[i], args[i + 1]);
  }
  if (!['inspect', 'recover'].includes(command) || !options.get('--data-dir') || [...options.keys()].some(key => !['--data-dir', '--revision', '--recovery-id', '--actor', '--rationale', '--all-processes-stopped'].includes(key))) {
    throw new Error('Usage: manageDataOwnership.js inspect --data-dir PATH | recover --data-dir PATH --revision SHA256 --recovery-id UUID --actor NAME --rationale TEXT --all-processes-stopped true');
  }
  if (command === 'inspect' && options.size !== 1) throw new Error('inspect accepts only --data-dir');
  const value = command === 'inspect' ? await inspectApiDataOwnership(options.get('--data-dir')!) : await recoverApiDataOwnership(options.get('--data-dir')!, {
    revision: options.get('--revision') ?? '', recoveryId: options.get('--recovery-id') ?? '', actor: options.get('--actor') ?? '', rationale: options.get('--rationale') ?? '', confirmedStopped: options.get('--all-processes-stopped') === 'true'
  });
  process.stdout.write(JSON.stringify(value, null, 2) + '\n');
}
main().catch(error => { process.stderr.write((error instanceof Error ? error.message : 'Data ownership command failed') + '\n'); process.exitCode = 1; });
