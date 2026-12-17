import { installationMaterializationCapacity } from '@sodpub/core';
import { materializeInstallation, verifyInstallationMaterialization } from './installationMaterialization.js';
import { InstallationPreservationError } from './installationPreservationFiles.js';

const usage = 'Usage: node services/api/dist/manageInstallationMaterialization.js prepare --request FILE --request-sha256 SHA256 --output NEW_DIRECTORY --all-processes-stopped true | verify --directory DIRECTORY --manifest-sha256 SHA256 --all-processes-stopped true';
const controller = new AbortController(), stop = () => controller.abort();
process.once('SIGINT', stop); process.once('SIGTERM', stop);
async function main() {
  const [command, ...args] = process.argv.slice(2), allowed: Record<string, string[]> = {
    prepare: ['--request', '--request-sha256', '--output', '--all-processes-stopped'], verify: ['--directory', '--manifest-sha256', '--all-processes-stopped'] };
  if (!command || !Object.hasOwn(allowed, command) || args.length !== allowed[command].length * 2) throw new InstallationPreservationError(usage);
  const options = new Map<string, string>();
  for (let index = 0; index < args.length; index += 2) {
    if (!allowed[command].includes(args[index]) || options.has(args[index]) || !args[index + 1] || args[index + 1].startsWith('--')) throw new InstallationPreservationError(usage);
    options.set(args[index], args[index + 1]);
  }
  if (options.get('--all-processes-stopped') !== 'true') throw new InstallationPreservationError('Keep all processes using the selected target stopped and confirm the offline precondition explicitly.');
  if (command === 'prepare') {
    const result = await materializeInstallation({ requestFile: options.get('--request')!, requestSha256: options.get('--request-sha256')!, output: options.get('--output')!, confirmedStopped: true, signal: controller.signal });
    const capacity = installationMaterializationCapacity(result.materialization);
    console.log(JSON.stringify({ schemaVersion: capacity === 'research' ? 'sodpub-installation-materialization-result-2' : 'sodpub-installation-materialization-result-1',
      ...(capacity === 'research' ? { capacity } : {}), directory: result.directory, manifestSha256: result.manifestSha256,
      materializationId: result.materialization.materializationId, installationId: result.materialization.preservation.installationId,
      files: result.materialization.inventory.files.length, bytes: result.materialization.inventory.bytes, apiDataRestoration: result.materialization.apiData,
      gaps: result.materialization.gaps, imagesLoaded: false, servicesStarted: false }));
  } else {
    const result = await verifyInstallationMaterialization({ directory: options.get('--directory')!, manifestSha256: options.get('--manifest-sha256')!, confirmedStopped: true, signal: controller.signal });
    const capacity = installationMaterializationCapacity(result.materialization);
    console.log(JSON.stringify({ schemaVersion: result.schemaVersion, ...(capacity === 'research' ? { capacity } : {}), manifestSha256: result.manifestSha256, state: result.state,
      materializationId: result.materialization.materializationId, installationId: result.materialization.preservation.installationId,
      apiDataRestoration: result.materialization.apiData, gaps: result.materialization.gaps, imagesLoaded: false, servicesStarted: false }));
  }
}
try { await main(); } catch (error) {
  console.error(error instanceof InstallationPreservationError ? error.message : 'Installation preparation failed; keep incomplete output offline and inspect existing data ownership/restore barriers separately.'); process.exitCode = 1;
} finally { process.off('SIGINT', stop); process.off('SIGTERM', stop); }
