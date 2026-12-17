import { captureDeployment, compareDeployments, inspectDeployment, DeploymentObservationError } from './deploymentObservation.js';

const usage = 'Usage: node packages/core/dist/deploymentObservationCli.js capture --request FILE --request-sha256 SHA256 --output NEW_DIRECTORY | inspect --manifest CAPTURE_JSON --sha256 SHA256 | compare --before CAPTURE_JSON --before-sha256 SHA256 --after CAPTURE_JSON --after-sha256 SHA256';
const controller = new AbortController(), stop = () => controller.abort();
process.once('SIGINT', stop); process.once('SIGTERM', stop);
async function main() {
  const [command, ...args] = process.argv.slice(2), allowed: Record<string, string[]> = {
    capture: ['--request', '--request-sha256', '--output'], inspect: ['--manifest', '--sha256'], compare: ['--before', '--before-sha256', '--after', '--after-sha256'] };
  if (!command || !Object.hasOwn(allowed, command) || args.length !== allowed[command].length * 2) throw new DeploymentObservationError(usage);
  const options = new Map<string, string>();
  for (let index = 0; index < args.length; index += 2) {
    if (!allowed[command].includes(args[index]) || options.has(args[index]) || !args[index + 1] || args[index + 1].startsWith('--')) throw new DeploymentObservationError(usage);
    options.set(args[index], args[index + 1]);
  }
  const signal = controller.signal;
  if (command === 'capture') {
    const result = await captureDeployment({ requestFile: options.get('--request')!, requestSha256: options.get('--request-sha256')!, output: options.get('--output')!, signal });
    console.log(JSON.stringify({ schemaVersion: 'sodpub-deployment-capture-result-1', directory: result.directory, manifestSha256: result.manifestSha256,
      captureId: result.observation.captureId, state: result.observation.state, sourceAgreement: result.observation.sourceAgreement, containers: result.observation.containers.length }));
    process.exitCode = result.observation.state === 'complete' ? 0 : result.observation.state === 'partial' ? 2 : 1;
  } else if (command === 'inspect') {
    const result = await inspectDeployment({ manifestFile: options.get('--manifest')!, manifestSha256: options.get('--sha256')!, signal });
    console.log(JSON.stringify({ schemaVersion: 'sodpub-deployment-inspection-1', integrity: 'verified', manifestSha256: result.manifestSha256,
      captureId: result.observation.captureId, installationId: result.observation.installationId, observationState: result.observation.state,
      sourceAgreement: result.observation.sourceAgreement, containers: result.observation.containers.map(row => ({ id: row.selection.id, component: row.selection.component,
        observedStatus: row.after?.state.status ?? row.before?.state.status ?? null, findings: row.findings, buildState: row.build.state })) }));
  } else {
    const before = await inspectDeployment({ manifestFile: options.get('--before')!, manifestSha256: options.get('--before-sha256')!, signal });
    const after = await inspectDeployment({ manifestFile: options.get('--after')!, manifestSha256: options.get('--after-sha256')!, signal });
    console.log(JSON.stringify({ ...compareDeployments(before.observation, after.observation), beforeSha256: before.manifestSha256, afterSha256: after.manifestSha256 }));
  }
}
try { await main(); } catch (error) {
  console.error(error instanceof DeploymentObservationError ? error.message : 'Deployment observation failed; retain any incomplete output for inspection.'); process.exitCode = 1;
} finally { process.off('SIGINT', stop); process.off('SIGTERM', stop); }
