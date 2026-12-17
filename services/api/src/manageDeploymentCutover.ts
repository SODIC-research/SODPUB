import { freezeDeploymentCutover, activateDeploymentCutover } from './deploymentCutover.js';
import { inspectDeploymentCutover } from './deploymentCutoverInspection.js';
import { readFreezeControlPrefix } from './deploymentCutoverPrefix.js';
import { readActivationHistory, admissionPins } from './activationAdoptionEvidence.js';
import { adoptDeploymentActivation } from './activationAdoption.js';
import { inspectActivationAdoption } from './activationAdoptionInspection.js';
const usage = `Explicit two-phase Docker cutover. No automatic retry, rollback, cleanup, cross-version migration or external-state restoration.
node services/api/dist/manageDeploymentCutover.js freeze|activate --request FILE --request-sha256 SHA --output NEW_DIRECTORY
node services/api/dist/manageDeploymentCutover.js inspect --directory DIRECTORY --attempt-sha256 SHA [--result-sha256 SHA]
node services/api/dist/manageDeploymentCutover.js preview-freeze --directory DIRECTORY --attempt-sha256 SHA [--result-sha256 SHA]
node services/api/dist/manageDeploymentCutover.js continue-freeze --request VERSION_2_FILE --request-sha256 SHA --output NEW_DIRECTORY
node services/api/dist/manageDeploymentCutover.js preview-activation --directory ORIGINAL_ACTIVATION_DIRECTORY --attempt-sha256 SHA [--result-sha256 SHA]
node services/api/dist/manageDeploymentCutover.js adopt-activation --request ADOPTION_FILE --request-sha256 SHA --output NEW_DIRECTORY
node services/api/dist/manageDeploymentCutover.js inspect-activation --directory ADOPTION_DIRECTORY --attempt-sha256 SHA [--result-sha256 SHA]
Freeze requests gateway maintenance/drain, stops exact original containers and captures their API data. Prepare the new candidate separately.
Activate binds that complete frozen parent, runs strict replacement, checks current containers/public frontend build and requests observed routing activation.
Inspection reads retained local evidence only, including full snapshot payloads. Preview selects immediate old control bytes, not child success or process exit.
Continue-freeze requires all previous controllers stopped, an exact selected incomplete predecessor and live held maintenance; it runs a new controlled stop and fresh capture.
Adopt-activation binds historical first-start admission and fresh exact container/mount/build evidence without restoring data or starting services again.
Its explicit modes activate, finish-original and observe separate a new gateway change, the exact original intent and read-only active-route observation.
Keep all incomplete outputs and inspect current routing on uncertainty; a late failure does not prove maintenance.`;
async function main() {
  const [command, ...args] = process.argv.slice(2); if (command === '--help' && !args.length) { process.stdout.write(usage + '\n'); return; }
  const mutation = ['--request', '--request-sha256', '--output'], inspection = ['--directory', '--attempt-sha256', '--result-sha256'];
  const flags: Record<string, string[]> = { freeze: mutation, activate: mutation, 'continue-freeze': mutation, 'adopt-activation': mutation,
    inspect: inspection, 'inspect-activation': inspection, 'preview-freeze': inspection, 'preview-activation': inspection };
  if (!command || !Object.hasOwn(flags, command) || args.length % 2) throw new Error(usage);
  const values = new Map<string, string>(); for (let i = 0; i < args.length; i += 2) {
    if (!flags[command].includes(args[i]) || values.has(args[i]) || !args[i + 1] || args[i + 1].startsWith('--')) throw new Error(usage); values.set(args[i], args[i + 1]); }
  if (flags[command].some(k => k !== '--result-sha256' && !values.has(k))) throw new Error(usage);
  const get = (key: string) => values.get(key)!, controller = new AbortController(), stop = () => controller.abort(), broken = () => { process.exitCode = 1; stop(); };
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.on(signal, stop); process.stdout.on('error', broken); process.stderr.on('error', broken);
  try {
    if (command === 'preview-activation') {
      const selected = await readActivationHistory({ directory: get('--directory'), attemptSha256: get('--attempt-sha256'), resultSha256: values.get('--result-sha256'), signal: controller.signal });
      process.stdout.write(JSON.stringify({ schemaVersion: 'sodpub-activation-adoption-preview-1', directory: selected.prefix.directory,
        predecessor: { attemptSha256: selected.prefix.manifest.attemptSha256, prefixSha256: selected.prefix.manifest.revision, resultSha256: selected.prefix.manifest.resultSha256 },
        admission: admissionPins(selected), previousCutoverId: selected.prefix.request.cutoverId, completeControlStages: selected.prefix.manifest.completeStages,
        unconfirmedTail: selected.prefix.manifest.unconfirmedTail, resultState: selected.prefix.manifest.resultState,
        candidate: { projectName: selected.replacement.candidate.projectName, services: selected.replacement.startup.plan.services.map(s => ({ service: s.name, role: s.role, imageId: s.image.id })) },
        gateway: { configSha256: selected.prefix.request.gateway.configSha256, originalMaintenanceHead: selected.prefix.request.gateway.expectedHead, targetId: selected.target.id, targetOrigin: selected.target.origin },
        scope: 'retained-admission-and-payloads-only-not-controller-exit-current-containers-data-or-routing' }) + '\n'); return;
    }
    if (command === 'preview-freeze') {
      const selected = await readFreezeControlPrefix({ directory: get('--directory'), attemptSha256: get('--attempt-sha256'), resultSha256: values.get('--result-sha256'), signal: controller.signal });
      process.stdout.write(JSON.stringify({ schemaVersion: 'sodpub-freeze-prefix-preview-1', directory: selected.directory,
        attemptSha256: selected.manifest.attemptSha256, prefixSha256: selected.manifest.revision, resultSha256: selected.manifest.resultSha256,
        previousCutoverId: selected.request.cutoverId, originalStopRequestSha256: selected.request.predecessor.sha256,
        declaredResultState: selected.declaredState, resultState: selected.manifest.resultState, completeControlStages: selected.manifest.completeStages,
        unconfirmedTail: selected.manifest.unconfirmedTail, scope: selected.manifest.scope }) + '\n'); return;
    }
    const result = command === 'inspect-activation' ? await inspectActivationAdoption({ directory: get('--directory'), attemptSha256: get('--attempt-sha256'), resultSha256: values.get('--result-sha256'), signal: controller.signal })
      : command === 'adopt-activation' ? await adoptDeploymentActivation({ requestFile: get('--request'), requestSha256: get('--request-sha256'), output: get('--output'), signal: controller.signal })
      : command === 'inspect' ? await inspectDeploymentCutover({ directory: get('--directory'), attemptSha256: get('--attempt-sha256'), resultSha256: values.get('--result-sha256'), signal: controller.signal })
      : await (command === 'activate' ? activateDeploymentCutover : freezeDeploymentCutover)({ requestFile: get('--request'), requestSha256: get('--request-sha256'), output: get('--output'), signal: controller.signal,
        ...(command === 'continue-freeze' ? { continuation: true } : {}) });
    process.stdout.write(JSON.stringify(result) + '\n'); if ('result' in result && result.result.state === 'incomplete') process.exitCode = 1;
  } finally { for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.off(signal, stop); }
}
main().catch(e => { process.stderr.write(e instanceof Error && e.message === usage ? usage + '\n' : JSON.stringify({ error: 'deployment-cutover-unconfirmed-inspect-routing-and-retain-all-journals' }) + '\n'); process.exitCode = 1; });
