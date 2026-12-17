import { importInstallationImages, inspectImageImportJournal, observeImageImport } from './installationImageImport.js';
import { InstallationPreservationError } from './installationPreservationFiles.js';

const usage = 'Usage: node services/api/dist/manageInstallationImages.js import --request FILE --request-sha256 SHA256 --output NEW_DIRECTORY --all-processes-stopped true --exclusive-image-writer true | inspect --directory JOURNAL --attempt-sha256 SHA256 [--result-sha256 SHA256] | observe --directory JOURNAL --attempt-sha256 SHA256 --output NEW_DIRECTORY';
const controller = new AbortController(), stop = () => controller.abort();
process.once('SIGINT', stop); process.once('SIGTERM', stop);
async function main() {
  const [command, ...args] = process.argv.slice(2), required: Record<string, string[]> = {
    import: ['--request', '--request-sha256', '--output', '--all-processes-stopped', '--exclusive-image-writer'], inspect: ['--directory', '--attempt-sha256'], observe: ['--directory', '--attempt-sha256', '--output'] };
  if (!command || !Object.hasOwn(required, command) || args.length % 2) throw new InstallationPreservationError(usage);
  const optional = command === 'inspect' ? ['--result-sha256'] : [], allowed = [...required[command], ...optional], options = new Map<string, string>();
  for (let index = 0; index < args.length; index += 2) {
    if (!allowed.includes(args[index]) || options.has(args[index]) || !args[index + 1] || args[index + 1].startsWith('--')) throw new InstallationPreservationError(usage);
    options.set(args[index], args[index + 1]);
  }
  if (required[command].some(key => !options.has(key))) throw new InstallationPreservationError(usage);
  if (command === 'import') {
    if (options.get('--all-processes-stopped') !== 'true' || options.get('--exclusive-image-writer') !== 'true') throw new InstallationPreservationError('Keep the materialized target offline and other daemon image writers stopped before explicitly confirming both preconditions.');
    const result = await importInstallationImages({ requestFile: options.get('--request')!, requestSha256: options.get('--request-sha256')!, output: options.get('--output')!, confirmedStopped: true, exclusiveImageWriter: true, signal: controller.signal,
      onAttempt: value => console.log(JSON.stringify({ phase: 'attempt-created-before-load', ...value })) });
    console.log(JSON.stringify({ phase: 'import-result', directory: result.directory, attemptSha256: result.attemptSha256, resultSha256: result.resultSha256, state: result.result.state,
      images: result.result.rows.map(row => ({ imageId: row.imageId, state: row.state, loadStarted: row.loadStarted, cliCompleted: row.cliCompleted })), gaps: result.plan.gaps, servicesStarted: false }));
    process.exitCode = result.result.state === 'complete' ? 0 : 2;
  } else if (command === 'inspect') {
    const result = await inspectImageImportJournal({ directory: options.get('--directory')!, attemptSha256: options.get('--attempt-sha256')!, resultSha256: options.get('--result-sha256'), signal: controller.signal });
    console.log(JSON.stringify({ schemaVersion: 'sodpub-image-import-journal-inspection-1', state: result.state, attemptSha256: result.attemptSha256,
      resultSha256: result.resultSha256 ?? null, resultPin: result.resultPin, recordedImportState: result.result?.state ?? null,
      rows: result.result?.rows.map(row => ({ imageId: row.imageId, state: row.state })) ?? null, steps: result.steps, gaps: result.plan.gaps, dockerContacted: false }));
  } else {
    const result = await observeImageImport({ directory: options.get('--directory')!, attemptSha256: options.get('--attempt-sha256')!, output: options.get('--output')!, signal: controller.signal });
    console.log(JSON.stringify({ schemaVersion: 'sodpub-image-import-observation-result-1', directory: result.directory, sha256: result.sha256,
      engineStable: result.observation.engineStable, allSelectedMatched: result.observation.allSelectedMatched, expectedImages: result.observation.expectedImages,
      rows: result.observation.rows.map(row => ({ imageId: row.imageId, state: row.state })), error: result.observation.error, gaps: result.observation.originalGaps, originalImportOutcomeChanged: false }));
    if (!result.observation.allSelectedMatched) process.exitCode = 2;
  }
}
try { await main(); } catch (error) {
  console.error(error instanceof InstallationPreservationError ? error.message : 'Image import/observation failed; retain the journal, inspect current daemon state and avoid an automatic retry.'); process.exitCode = 1;
} finally { process.off('SIGINT', stop); process.off('SIGTERM', stop); }
