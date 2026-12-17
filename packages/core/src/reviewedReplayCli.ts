import { inspectReviewedReplay } from './reviewedReplay.js';
import { runReviewedReplay } from './reviewedReplayRun.js';

async function main() {
  const [command, ...args] = process.argv.slice(2);
  if (command === '--help' || command === 'help') {
    console.log('node packages/core/dist/reviewedReplayCli.js inspect --package <extracted-sodpub-output>\nnode packages/core/dist/reviewedReplayCli.js run --package <extracted-sodpub-output> --output <new-directory> --manifest-sha256 <inspected-sha256>\nUses the current trusted matching build; never installs dependencies or executes preserved package code.'); return;
  }
  if (!['inspect', 'run'].includes(command)) throw new Error('Use inspect or run; see --help');
  const options = new Map<string, string>(), allowed = command === 'inspect' ? ['--package'] : ['--package', '--output', '--manifest-sha256'];
  if (args.length % 2) throw new Error('Provide complete named option/value pairs');
  for (let index = 0; index < args.length; index += 2) {
    const key = args[index], value = args[index + 1];
    if (!allowed.includes(key) || options.has(key) || !value || value.startsWith('--')) throw new Error('Unknown, duplicate or incomplete replay option');
    options.set(key, value);
  }
  const source = options.get('--package'); if (!source) throw new Error('Provide --package');
  if (command === 'inspect') {
    const value = await inspectReviewedReplay(source);
    console.log(JSON.stringify({ schemaVersion: 'sodpub-reviewed-replay-inspection-1', manifestSha256: value.manifestSha256, originalJobId: value.manifest.jobId,
      scope: value.manifest.scope, comparison: value.manifest.expectedComparison, proposalCount: value.proposalCount,
      decisions: value.manifest.decisions === null ? 'original-automatic-policy' : 'original-explicit-decisions',
      decisionCount: value.manifest.decisions?.length ?? null, sourceCsv: value.manifest.source, expectedCsv: value.manifest.expectedCsv,
      preservedSoftwareIdentitySha256: value.manifest.software.identitySha256, currentSoftwareIdentitySha256: value.currentSoftwareSha256,
      softwareMatches: value.softwareMatches, softwareFilesMatch: value.softwareFilesMatch, runtimeMatches: value.runtimeMatches,
      originalRuntime: value.manifest.software.runtime, currentRuntime: value.currentRuntime,
      executableEnvironment: 'not-fully-preserved', preservedCodeExecution: 'never-requested' }, null, 2)); return;
  }
  const output = options.get('--output'), pin = options.get('--manifest-sha256');
  if (!output || !pin) throw new Error('Run requires a new --output and explicit --manifest-sha256');
  const result = await runReviewedReplay(source, output, pin); console.log(JSON.stringify(result, null, 2));
  if (result.status !== 'matched') process.exitCode = 2;
}
void main().catch(error => { console.error(error instanceof Error ? error.message : 'Reviewed replay failed'); process.exitCode = 1; });
