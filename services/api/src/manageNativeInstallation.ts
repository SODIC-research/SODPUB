import { prepareNativeInstallation, verifyNativeInstallation, NativeInstallationError } from './nativeInstallation.js';
const usage = `Private combined Node/configuration/profile/data preparation; no install, retained-code execution or startup.
node services/api/dist/manageNativeInstallation.js prepare --request FILE --request-sha256 SHA --output NEW_DIRECTORY --all-processes-stopped true
node services/api/dist/manageNativeInstallation.js verify --directory DIRECTORY --manifest-sha256 SHA --all-processes-stopped true
Keep all consumers/watchers of the selected target stopped. Verification temporarily uses the existing data ownership protocol.
Partial outputs/claims are retained; no automatic cleanup, retry or recovery.`;
async function main() {
  const [command, ...args] = process.argv.slice(2);
  if (command === '--help' && !args.length) { process.stdout.write(usage + '\n'); return; }
  const allowed: Record<string, string[]> = { prepare: ['--request', '--request-sha256', '--output', '--all-processes-stopped'], verify: ['--directory', '--manifest-sha256', '--all-processes-stopped'] };
  if (!command || !Object.hasOwn(allowed, command) || args.length !== allowed[command].length * 2) throw new Error(usage);
  const values = new Map<string, string>();
  for (let i = 0; i < args.length; i += 2) {
    if (!allowed[command].includes(args[i]) || values.has(args[i]) || !args[i + 1] || args[i + 1].startsWith('--')) throw new Error(usage);
    values.set(args[i], args[i + 1]);
  }
  const controller = new AbortController(), stop = () => controller.abort(); process.once('SIGINT', stop); process.once('SIGTERM', stop);
  const get = (key: string) => values.get(key)!, confirmedStopped = get('--all-processes-stopped') === 'true';
  try {
    const result = command === 'prepare' ? await prepareNativeInstallation({ requestFile: get('--request'), requestSha256: get('--request-sha256'), output: get('--output'), confirmedStopped, signal: controller.signal })
      : await verifyNativeInstallation({ directory: get('--directory'), manifestSha256: get('--manifest-sha256'), confirmedStopped, signal: controller.signal });
    process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  } finally { process.removeListener('SIGINT', stop); process.removeListener('SIGTERM', stop); }
}
main().catch(error => { process.stderr.write(error instanceof Error && error.message === usage ? usage + '\n' : JSON.stringify({ error: error instanceof NativeInstallationError ? error.message : 'native-installation-unavailable-keep-partial-target-offline' }) + '\n'); process.exitCode = 1; });
