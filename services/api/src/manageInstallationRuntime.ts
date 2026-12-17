import { renderInstallationRuntime, verifyInstallationRuntime, checkInstallationRuntime } from './installationRuntime.js';
import { InstallationPreservationError } from './installationPreservationFiles.js';

const usage = 'Usage: node services/api/dist/manageInstallationRuntime.js render --request FILE --request-sha256 SHA --output NEW_DIR --all-processes-stopped true --local-bind-host true | verify --request FILE --request-sha256 SHA --directory DIR --manifest-sha256 SHA --all-processes-stopped true --local-bind-host true | check --request FILE --request-sha256 SHA --directory DIR --manifest-sha256 SHA --output NEW_DIR --all-processes-stopped true --local-bind-host true';
const controller = new AbortController(), stop = () => controller.abort();
process.once('SIGINT', stop); process.once('SIGTERM', stop);
async function main() {
  const [command, ...args] = process.argv.slice(2), common = ['--request', '--request-sha256', '--all-processes-stopped', '--local-bind-host'];
  const allowed: Record<string, string[]> = { render: [...common, '--output'], verify: [...common, '--directory', '--manifest-sha256'], check: [...common, '--directory', '--manifest-sha256', '--output'] };
  if (!command || !Object.hasOwn(allowed, command) || args.length !== allowed[command].length * 2) throw new InstallationPreservationError(usage);
  const values = new Map<string, string>();
  for (let index = 0; index < args.length; index += 2) {
    if (!allowed[command].includes(args[index]) || values.has(args[index]) || !args[index + 1] || args[index + 1].startsWith('--')) throw new InstallationPreservationError(usage);
    values.set(args[index], args[index + 1]);
  }
  if (values.get('--all-processes-stopped') !== 'true' || values.get('--local-bind-host') !== 'true')
    throw new InstallationPreservationError('Confirm the stopped first-start target and that bind sources are on the selected daemon host.');
  const options = { requestFile: values.get('--request')!, requestSha256: values.get('--request-sha256')!, confirmedStopped: true, localBindHost: true, signal: controller.signal };
  if (command === 'render') {
    const result = await renderInstallationRuntime({ ...options, output: values.get('--output')! });
    console.log(JSON.stringify({ directory: result.directory, manifestSha256: result.manifestSha256, runtimeId: result.runtime.runtimeId,
      projectName: result.runtime.projectName, services: result.runtime.services.map(s => ({ name: s.name, role: s.role, imageId: s.image.id })),
      newDirectories: result.runtime.newDirectories, externalMounts: result.runtime.externalMounts.map(m => ({ service: m.service, target: m.target, kind: m.kind, state: m.state })),
      originalGaps: result.runtime.originalGaps, nativeComposeChecked: false, servicesStarted: false }));
  } else {
    const selected = { ...options, directory: values.get('--directory')!, manifestSha256: values.get('--manifest-sha256')! };
    if (command === 'verify') {
      const result = await verifyInstallationRuntime(selected);
      console.log(JSON.stringify({ runtimeId: result.runtime.runtimeId, manifestSha256: result.manifestSha256, state: 'before-first-start-inputs-matched', originalGaps: result.runtime.originalGaps, nativeComposeChecked: false, servicesStarted: false }));
    } else {
      const result = await checkInstallationRuntime({ ...selected, output: values.get('--output')! });
      console.log(JSON.stringify({ directory: result.directory, sha256: result.sha256, runtimeId: result.check.runtimeId, selectedConfigurationConfirmed: result.check.selectedConfigurationConfirmed,
        nativeModelMatches: result.check.nativeModelMatches, images: result.check.images, error: result.check.error, originalGaps: result.check.originalGaps, servicesStarted: false }));
      if (!result.check.selectedConfigurationConfirmed) process.exitCode = 2;
    }
  }
}
try { await main(); } catch (error) {
  console.error(error instanceof InstallationPreservationError ? error.message : 'Runtime recipe operation failed; retain private output. No image load/build/service start was requested.'); process.exitCode = 1;
} finally { process.off('SIGINT', stop); process.off('SIGTERM', stop); }
