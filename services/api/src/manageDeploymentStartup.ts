import { startDeployment, inspectDeploymentStartup, observeDeploymentStartup } from './deploymentStartup.js';
import { InstallationPreservationError } from './installationPreservationFiles.js';
const usage = 'Usage: node services/api/dist/manageDeploymentStartup.js start --request FILE --request-sha256 SHA --output NEW_DIR --all-processes-stopped true --local-bind-host true --exclusive-project-writer true | inspect --directory JOURNAL --attempt-sha256 SHA [--result-sha256 SHA] | observe --directory JOURNAL --attempt-sha256 SHA --output NEW_DIR';
const controller = new AbortController(), stop = () => controller.abort();
process.once('SIGINT', stop); process.once('SIGTERM', stop);
async function main() {
  const [command, ...args] = process.argv.slice(2), allowed: Record<string, string[]> = {
    start: ['--request', '--request-sha256', '--output', '--all-processes-stopped', '--local-bind-host', '--exclusive-project-writer'],
    inspect: ['--directory', '--attempt-sha256', '--result-sha256'], observe: ['--directory', '--attempt-sha256', '--output'] };
  if (!command || !Object.hasOwn(allowed, command) || args.length % 2) throw new InstallationPreservationError(usage);
  const values = new Map<string, string>();
  for (let index = 0; index < args.length; index += 2) {
    if (!allowed[command].includes(args[index]) || values.has(args[index]) || !args[index + 1] || args[index + 1].startsWith('--')) throw new InstallationPreservationError(usage);
    values.set(args[index], args[index + 1]);
  }
  if (allowed[command].some(key => key !== '--result-sha256' && !values.has(key))) throw new InstallationPreservationError(usage);
  if (command === 'start') {
    if (['--all-processes-stopped', '--local-bind-host', '--exclusive-project-writer'].some(key => values.get(key) !== 'true')) throw new InstallationPreservationError('Explicit stopped-target, local-bind-host and exclusive project-writer declarations are required.');
    const result = await startDeployment({ requestFile: values.get('--request')!, requestSha256: values.get('--request-sha256')!, output: values.get('--output')!,
      confirmedStopped: true, localBindHost: true, exclusiveProjectWriter: true, signal: controller.signal,
      onAttempt: value => { console.log(JSON.stringify({ phase: 'attempt-recorded-before-startup', ...value })); } });
    console.log(JSON.stringify({ directory: result.directory, attemptSha256: result.attemptSha256, resultSha256: result.resultSha256, outcome: result.result.outcome,
      state: result.result.state, cliCompleted: result.result.cliCompleted, exitCode: result.result.exitCode, observedReady: result.result.observedReady, error: result.result.error, originalGaps: result.plan.originalGaps }));
    if (result.result.state !== 'started-observed') process.exitCode = 2;
  } else if (command === 'inspect') {
    const result = await inspectDeploymentStartup({ directory: values.get('--directory')!, attemptSha256: values.get('--attempt-sha256')!, resultSha256: values.get('--result-sha256'), signal: controller.signal });
    console.log(JSON.stringify({ state: result.state, resultPin: result.resultPin, attemptSha256: result.attemptSha256, resultSha256: result.resultSha256,
      result: result.result, originalGaps: result.plan.originalGaps }));
  } else {
    const result = await observeDeploymentStartup({ directory: values.get('--directory')!, attemptSha256: values.get('--attempt-sha256')!, output: values.get('--output')!, signal: controller.signal });
    console.log(JSON.stringify({ directory: result.directory, sha256: result.sha256, selectedServicesConfirmed: result.observation.selectedServicesConfirmed,
      observed: result.observation.observed, error: result.observation.error, originalGaps: result.observation.originalGaps }));
    if (!result.observation.selectedServicesConfirmed) process.exitCode = 2;
  }
}
try { await main(); } catch (error) {
  console.error(error instanceof InstallationPreservationError ? error.message : 'Deployment startup operation failed. Retain private journal; inspect unknown effects before another action.'); process.exitCode = 1;
} finally { process.off('SIGINT', stop); process.off('SIGTERM', stop); }
