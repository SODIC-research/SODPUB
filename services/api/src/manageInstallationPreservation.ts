import { installationPreservationCapacity } from '@sodpub/core';
import { preserveInstallation, inspectInstallationPreservation } from './installationPreservation.js';
import { InstallationPreservationError } from './installationPreservationFiles.js';

const usage = 'Usage: node services/api/dist/manageInstallationPreservation.js create --request FILE --request-sha256 SHA256 --output NEW_DIRECTORY | inspect --directory DIRECTORY --manifest-sha256 SHA256';
const controller = new AbortController(), stop = () => controller.abort();
process.once('SIGINT', stop); process.once('SIGTERM', stop);
async function main() {
  const [command, ...args] = process.argv.slice(2), allowed: Record<string, string[]> = {
    create: ['--request', '--request-sha256', '--output'], inspect: ['--directory', '--manifest-sha256'] };
  if (!command || !Object.hasOwn(allowed, command) || args.length !== allowed[command].length * 2) throw new InstallationPreservationError(usage);
  const options = new Map<string, string>();
  for (let index = 0; index < args.length; index += 2) {
    if (!allowed[command].includes(args[index]) || options.has(args[index]) || !args[index + 1] || args[index + 1].startsWith('--')) throw new InstallationPreservationError(usage);
    options.set(args[index], args[index + 1]);
  }
  if (command === 'create') {
    const result = await preserveInstallation({ requestFile: options.get('--request')!, requestSha256: options.get('--request-sha256')!, output: options.get('--output')!, signal: controller.signal });
    const value = result.preservation, capacity = installationPreservationCapacity(value);
    console.log(JSON.stringify({ schemaVersion: capacity === 'research' ? 'sodpub-installation-preservation-result-2' : 'sodpub-installation-preservation-result-1',
      ...(capacity === 'research' ? { capacity } : {}), directory: result.directory, manifestSha256: result.manifestSha256,
      preservationId: value.preservationId, installationId: value.deployment.installationId, imageArchives: value.images.length,
      files: value.inventory.files.length, bytes: value.inventory.bytes, gaps: value.gaps, scope: 'selected-private-inputs-preserved; restoration-not-performed' }));
  } else {
    const result = await inspectInstallationPreservation({ directory: options.get('--directory')!, manifestSha256: options.get('--manifest-sha256')!, signal: controller.signal });
    const value = result.preservation, capacity = installationPreservationCapacity(value);
    console.log(JSON.stringify({ schemaVersion: result.schemaVersion, ...(capacity === 'research' ? { capacity } : {}), manifestSha256: result.manifestSha256, integrity: result.integrity,
      preservationId: value.preservationId, installationId: value.deployment.installationId, files: value.inventory.files.length,
      bytes: value.inventory.bytes, imageArchives: value.images.length, gaps: value.gaps, restoration: result.restoration }));
  }
}
try { await main(); } catch (error) {
  console.error(error instanceof InstallationPreservationError ? error.message : 'Installation preservation failed; retain any incomplete output for diagnosis.'); process.exitCode = 1;
} finally { process.off('SIGINT', stop); process.off('SIGTERM', stop); }
