import {EVIDENCE_REQUIRED_ARTIFACT_PATHS} from './evidenceArtifactPaths.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdir, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { createPipelinePaths, prepareJobDirectories } from './fs.js';
import { checkpointDigest as digest, checkpointFileProof, readCheckpointBytes } from './pipeline/checkpointFiles.js';
import { assertReplayOfflinePath, captureReplaySoftware, inspectReviewedReplay, replayPackageFile, REVIEWED_REPLAY_LIMITS as limits } from './reviewedReplay.js';

const within = (root: string, candidate: string) => { const relative = path.relative(root, candidate); return !relative || !path.isAbsolute(relative) && relative !== '..' && !relative.startsWith('..' + path.sep); };
const sameProof = (a: { bytes: number; sha256: string }, b: { bytes: number; sha256: string }) => a.bytes === b.bytes && a.sha256 === b.sha256;
export async function runReviewedReplay(packageRoot: string, outputDirectory: string, manifestSha256: string) {
  if (!/^[a-f0-9]{64}$/.test(manifestSha256)) throw new Error('Pin the exact inspected replay manifest SHA-256');
  const source = await inspectReviewedReplay(packageRoot), output = path.resolve(outputDirectory), parent = path.dirname(output);
  if (source.manifestSha256 !== manifestSha256) throw new Error('Replay manifest differs from the explicit pin');
  if (!source.softwareFilesMatch) throw new Error('Recorded core/lock files differ from this trusted build; no replay was started');
  await assertReplayOfflinePath(source.root); await assertReplayOfflinePath(parent);
  if (within(source.root, output) || within(output, source.root)) throw new Error('Replay output must be separate from the original package');
  const workspace = fileURLToPath(new URL('../../../', import.meta.url));
  if (['packages', 'services', 'apps', 'node_modules', '.git', '.agents', '.codex', '.aws'].some(name => within(path.join(workspace, name), output))) throw new Error('Replay output cannot enter application, dependency or tool-state trees');
  const jobId = randomUUID(), paths = createPipelinePaths(output, jobId), startedAt = new Date().toISOString();
  await mkdir(output, { mode: 0o700 });
  const writeReceipt = (name: string, value: unknown) => writeFile(path.join(output, name), JSON.stringify(value, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  const binding = { schemaVersion: 'sodpub-reviewed-replay-attempt-1', sourceJobId: source.manifest.jobId, replayJobId: jobId,
    manifestSha256, softwareIdentitySha256: source.manifest.software.identitySha256, replaySoftwareIdentitySha256: source.currentSoftwareSha256,
    originalRuntime: source.manifest.software.runtime, replayRuntime: source.currentRuntime, runtimeMatches: source.runtimeMatches, startedAt,
    scope: source.manifest.scope, comparison: source.manifest.expectedComparison };
  try {
    await writeReceipt('replay-attempt.json', binding);
    await prepareJobDirectories(paths);
    {
      const bytes = await readCheckpointBytes(await replayPackageFile(source.root, EVIDENCE_REQUIRED_ARTIFACT_PATHS.originalCsv), limits.csv);
      if (!sameProof(source.manifest.source, { bytes: bytes.length, sha256: digest(bytes) })) throw new Error('Source changed before replay copy');
      await writeFile(paths.originalCsvPath, bytes, { flag: 'wx', mode: 0o600 });
    }
    if (!sameProof(source.manifest.source, await checkpointFileProof(paths.originalCsvPath, limits.csv))) throw new Error('Copied replay source differs');
    // The preserved software bundle remains data. Only the current trusted build
    // is imported after the inspected identity has matched.
    const { runInitialPipeline, completePipelineAfterReview } = await import('./pipeline.js');
    const input = { jobId, title: source.manifest.title, description: source.manifest.description, ...(source.manifest.evidenceProfile===undefined?{}:{evidenceProfile:source.manifest.evidenceProfile}),
      ...(source.manifest.dialectSelection === 'explicit' ? { delimiter: source.manifest.delimiter } : {}), originalCsvPath: paths.originalCsvPath, metadataDir: paths.metadataDir,
      provenanceDir: paths.provenanceDir, validationDir: paths.validationDir };
    await runInitialPipeline(input);
    const proposals = await readCheckpointBytes(path.join(paths.provenanceDir, 'suggestions.json'), limits.proposals);
    if (!sameProof(source.manifest.proposals, { bytes: proposals.length, sha256: digest(proposals) })) throw new Error('Regenerated proposals differ; retained decisions were not applied');
    await completePipelineAfterReview({ ...input, improvedCsvPath: paths.improvedCsvPath, reportDir: paths.reportDir,
      jobDir: paths.jobDir, packagePath: paths.packagePath, decisions: source.manifest.decisions,
      ...(source.manifest.reviewMode === 'unspecified' ? {} : { reviewMode: source.manifest.reviewMode }) });
    const actual = await inspectReviewedReplay(paths.jobDir), sourceAfter = await inspectReviewedReplay(source.root), softwareAfter = await captureReplaySoftware();
    if (sourceAfter.manifestSha256 !== manifestSha256 || !sourceAfter.softwareFilesMatch || !actual.softwareMatches
      || sourceAfter.currentSoftwareSha256 !== source.currentSoftwareSha256 || actual.currentSoftwareSha256 !== source.currentSoftwareSha256
      || softwareAfter.identitySha256 !== source.currentSoftwareSha256) throw new Error('Source or software/runtime changed during replay');
    const csvMatches = sameProof(source.manifest.expectedCsv, actual.manifest.expectedCsv);
    const reviewMatches = source.manifest.reviewedSuggestionsSha256 === actual.manifest.reviewedSuggestionsSha256;
    const result = { ...binding, schemaVersion: 'sodpub-reviewed-replay-result-1', finishedAt: new Date().toISOString(),
      status: csvMatches && reviewMatches ? 'matched' as const : 'different' as const,
      csvMatches, reviewedSuggestionsMatch: reviewMatches, expectedCsv: source.manifest.expectedCsv, actualCsv: actual.manifest.expectedCsv,
      originalReviewedSuggestionsSha256: source.manifest.reviewedSuggestionsSha256, replayReviewedSuggestionsSha256: actual.manifest.reviewedSuggestionsSha256,
      packageRelativePath: path.relative(output, paths.packagePath).split(path.sep).join('/'),
      exclusions: ['timestamps/job-identifiers', 'all-other-generated-artifact-equivalence', 'post-processing/reviews/publication', 'installed-dependency-byte-verification', 'empirical-effectiveness'] };
    await writeReceipt('replay-result.json', result); return result;
  } catch {
    await writeReceipt('replay-result.json', { ...binding, schemaVersion: 'sodpub-reviewed-replay-result-1', status: 'failed', finishedAt: new Date().toISOString(), reason: 'pipeline-or-bound-evidence-check-failed',
      partialOutput: 'retained-for-inspection', originalPackageMutation: 'none-requested' }).catch(() => undefined);
    throw new Error('Replay did not complete; partial output is retained for inspection. No source-package write or automatic retry was requested');
  }
}
