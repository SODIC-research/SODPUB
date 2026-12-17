import { changeDeploymentLifecycle, inspectDeploymentLifecycle, observeDeploymentLifecycle } from './deploymentLifecycle.js';
import { InstallationPreservationError } from './installationPreservationFiles.js';
const usage = 'Usage: node services/api/dist/manageDeploymentLifecycle.js stop|resume --request FILE --request-sha256 SHA --output NEW_DIR --exclusive-project-writer true --external-api-processes-stopped true | inspect --directory JOURNAL --attempt-sha256 SHA [--result-sha256 SHA] | observe --directory JOURNAL --attempt-sha256 SHA --output NEW_DIR';
const controller = new AbortController(), stop = () => controller.abort();
process.once('SIGINT', stop); process.once('SIGTERM', stop);
async function main() {
  const [command, ...args] = process.argv.slice(2), mutation = ['--request', '--request-sha256', '--output', '--exclusive-project-writer', '--external-api-processes-stopped'];
  const allowed: Record<string, string[]> = { stop: mutation, resume: mutation, inspect: ['--directory', '--attempt-sha256', '--result-sha256'], observe: ['--directory', '--attempt-sha256', '--output'] };
  if (!command || !Object.hasOwn(allowed, command) || args.length % 2) throw new InstallationPreservationError(usage);
  const values = new Map<string, string>();
  for (let index = 0; index < args.length; index += 2) {
    if (!allowed[command].includes(args[index]) || values.has(args[index]) || !args[index + 1] || args[index + 1].startsWith('--')) throw new InstallationPreservationError(usage);
    values.set(args[index], args[index + 1]);
  }
  if (allowed[command].some(key => key !== '--result-sha256' && !values.has(key))) throw new InstallationPreservationError(usage);
  if (command === 'stop' || command === 'resume') {
    if (values.get('--exclusive-project-writer') !== 'true' || values.get('--external-api-processes-stopped') !== 'true') throw new InstallationPreservationError('Confirm exclusive project writing and stopped external API/maintenance processes sharing these data.');
    const result = await changeDeploymentLifecycle({ requestFile: values.get('--request')!, requestSha256: values.get('--request-sha256')!, output: values.get('--output')!, expectedAction: command,
      exclusiveProjectWriter: true, externalApiProcessesStopped: true, signal: controller.signal, onAttempt: value => { console.log(JSON.stringify({ phase: 'attempt-recorded-before-container-action', ...value })); } });
    console.log(JSON.stringify({ directory: result.directory, attemptSha256: result.attemptSha256, resultSha256: result.resultSha256, action: result.plan.action, state: result.result.state,
      desiredStateObserved: result.result.desiredStateObserved, rows: result.result.rows.map(r => ({ service: r.service, containerId: r.containerId, state: r.state, cliCompleted: r.cliCompleted, error: r.error })),
      error: result.result.error, originalGaps: result.plan.originalGaps }));
    if (result.result.state === 'incomplete') process.exitCode = 2;
  } else if (command === 'inspect') {
    const result = await inspectDeploymentLifecycle({ directory: values.get('--directory')!, attemptSha256: values.get('--attempt-sha256')!, resultSha256: values.get('--result-sha256'), signal: controller.signal });
    console.log(JSON.stringify({ state: result.state, resultPin: result.resultPin, resultSha256: result.resultSha256, action: result.plan.action, result: result.result, originalGaps: result.plan.originalGaps }));
  } else {
    const result = await observeDeploymentLifecycle({ directory: values.get('--directory')!, attemptSha256: values.get('--attempt-sha256')!, output: values.get('--output')!, signal: controller.signal });
    console.log(JSON.stringify({ directory: result.directory, sha256: result.sha256, action: result.observation.action, desiredStateObserved: result.observation.desiredStateObserved, error: result.observation.error, originalGaps: result.observation.originalGaps }));
    if (!result.observation.desiredStateObserved) process.exitCode = 2;
  }
}
try { await main(); } catch (error) {
  console.error(error instanceof InstallationPreservationError ? error.message : 'Deployment lifecycle operation failed; retain private journal and inspect current effects before another explicit request.'); process.exitCode = 1;
} finally { process.off('SIGINT', stop); process.off('SIGTERM', stop); }
