import path from 'node:path';
import { lstat, readdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { createPipelinePaths, loadManifest, SEMANTIC_REPLAY_VERSION as version, SEMANTIC_REPLAY_LIMITS as limits, SEMANTIC_REPLAY_ARTIFACTS,
  portalChangeId, portalDigest, isSemanticSoftware, semanticSoftwareContent, semanticSoftwareSummary, semanticReplayPlanContent, isSemanticReplayPlan, SEMANTIC_REPLAY_ARTIFACT_LIMITS,
  isSemanticReplayResult, type SemanticReplayPlan, type SemanticReplayResult } from '@sodpub/core';
import { requireArchiveDirectory, archiveDigest as digest } from './archivalFiles.js';
import { acquireApiDataOwnership, type ApiDataOwnership } from './dataOwnership.js';
import { verifyOwnedApiDataRestoration } from './apiDataSnapshots.js';
import { withTargetRelationLocks } from './targetRowRelations.js';
import { prepareInstanceRdfUnlocked, readRetainedInstanceRdfUnlocked } from './instanceRdf.js';
import { captureSemanticReplaySoftware } from './semanticReplaySoftware.js';
import { readPreservationFile, writePreservationFile, reservePreservationOutput } from './installationPreservationFiles.js';

export class SemanticReplayError extends Error { constructor(code = 'semantic-replay-unavailable') { super(code); } }
export type SemanticReplayInput = { snapshot: string; dataDir: string; manifestSha256: string; jobId: string; referenceRevision: string; policy: 'recorded' | 'current'; confirmedStopped: boolean };
const encode = (v: unknown) => Buffer.from(JSON.stringify(v, null, 2) + '\n');
const stamp = () => new Date().toISOString();
const contains = (a: string, b: string) => { const rel = path.relative(a, b); return rel === '' || rel !== '..' && !rel.startsWith('..' + path.sep) && !path.isAbsolute(rel); };
const check = async (owner: ApiDataOwnership, signal: AbortSignal) => { signal.throwIfAborted(); if (!await owner.check()) throw new SemanticReplayError('semantic-replay-ownership-unconfirmed'); };
async function noClaims(directory: string) {
  for (let current = directory;; current = path.dirname(current)) {
    for (const name of ['.api-owner.json', '.api-owner-maintenance.json', '.api-restore-in-progress.json']) {
      try { await lstat(path.join(current, name)); } catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') continue; throw error; }
      throw new SemanticReplayError('semantic-replay-offline-owner-required');
    }
    if (path.dirname(current) === current) return;
  }
}
async function roots(input: SemanticReplayInput) {
  if (input.confirmedStopped !== true || !portalDigest(input.manifestSha256) || !portalChangeId(input.jobId) || !portalDigest(input.referenceRevision)
    || !['recorded', 'current'].includes(input.policy)) throw new SemanticReplayError('semantic-replay-explicit-inputs-required');
  const snapshot = await requireArchiveDirectory(path.resolve(input.snapshot)), dataDir = await requireArchiveDirectory(path.resolve(input.dataDir));
  if (contains(snapshot, dataDir) || contains(dataDir, snapshot)) throw new SemanticReplayError('semantic-replay-inputs-overlap');
  await noClaims(snapshot); await noClaims(dataDir); return { snapshot, dataDir };
}
async function capture(input: SemanticReplayInput, locations: { snapshot: string; dataDir: string }, owner: ApiDataOwnership, signal: AbortSignal) {
  await check(owner, signal);
  const verification = await verifyOwnedApiDataRestoration(locations.snapshot, locations.dataDir, input.manifestSha256, owner, signal);
  const manifest = await loadManifest(locations.dataDir, input.jobId); if (manifest.jobId !== input.jobId || manifest.status !== 'completed') throw new SemanticReplayError('semantic-replay-completed-job-required');
  const jobDir = createPipelinePaths(locations.dataDir, input.jobId).jobDir;
  const reference = await readRetainedInstanceRdfUnlocked(jobDir, input.referenceRevision), p = reference.evidence.preview;
  const current = await captureSemanticReplaySoftware(signal);
  const plan: SemanticReplayPlan = { schemaVersion: version, observedAt: stamp(), revision: '', jobId: input.jobId, referenceRevision: input.referenceRevision,
    reference: { evidenceSha256: reference.evidenceSha256, turtleSha256: digest(reference.turtle), bytes: reference.turtle.length, triples: p.triples,
      methodVersion: p.methodVersion, sourceSha256: p.sourceSha256, csvwSha256: p.csvwSha256, graphPolicy: p.graphPolicy ?? null },
    snapshot: { snapshotId: verification.snapshotId, manifestSha256: verification.manifestSha256, restorationId: verification.restorationId, receiptSha256: verification.receiptSha256, files: verification.files, bytes: verification.bytes },
    policy: input.policy, originalSoftware: reference.software ? semanticSoftwareSummary(reference.software) : null, currentSoftware: semanticSoftwareSummary(current),
    softwareMatches: reference.software ? reference.software.identitySha256 === current.identitySha256 : null,
    scope: { source: 'complete-verified-restoration-before-first-start', comparison: 'exact-rdf-bytes-generator-revision-and-source-bindings',
      approvalsGranted: false, portalRequests: false, backgroundWorkReplayed: false, originalEvidenceRewritten: false, originalSoftwareExecuted: false } };
  plan.revision = digest(semanticReplayPlanContent(plan));
  if (!isSemanticReplayPlan(plan) || encode(plan).length > limits.receiptBytes) throw new SemanticReplayError('semantic-replay-plan-invalid');
  await check(owner, signal); return { plan, current, reference, jobDir };
}

/** Full snapshot/restoration inspection under a temporary normal owner, without running the RDF generator. */
export async function inspectSemanticReplay(input: SemanticReplayInput, signal: AbortSignal) {
  const locations = await roots(input), owner = await acquireApiDataOwnership(locations.dataDir);
  try { return (await capture(input, locations, owner, signal)).plan; }
  finally {
    if (!await owner.check()) throw new SemanticReplayError('semantic-replay-ownership-unconfirmed'); await owner.release();
  }
}

/** Recompute using trusted current modules only, from a complete pinned restored namespace into a NEW disjoint output. */
export async function runSemanticReplay(input: SemanticReplayInput & { planRevision: string; output: string; actor: string; rationale: string }, signal: AbortSignal) {
  if (!portalDigest(input.planRevision) || !input.actor.trim() || input.actor.length > 200 || !input.rationale.trim() || input.rationale.length > 2000
    || /[\u0000-\u001f\u007f]/.test(input.actor + input.rationale)) throw new SemanticReplayError('semantic-replay-confirmation-required');
  const locations = await roots(input), owner = await acquireApiDataOwnership(locations.dataDir);
  let generatedSettled = true, output: string | undefined, result: SemanticReplayResult | undefined, sourceOwnership: SemanticReplayResult['sourceOwnership'] = 'unconfirmed';
  let failure: unknown;
  try {
    const captured = await capture(input, locations, owner, signal), { plan, current, reference, jobDir } = captured;
    if (plan.revision !== input.planRevision) throw new SemanticReplayError('semantic-replay-plan-changed');
    if (input.policy === 'recorded' && plan.softwareMatches !== true) throw new SemanticReplayError('semantic-replay-recorded-software-required');
    const requested = path.resolve(input.output), parent = await requireArchiveDirectory(path.dirname(requested)), destination = path.join(parent, path.basename(requested));
    if (contains(locations.dataDir, destination) || contains(destination, locations.dataDir)) throw new SemanticReplayError('semantic-replay-output-overlaps-source');
    await check(owner, signal);
    // The data root is already owned here; its disjointness was checked explicitly above.
    // The shared reservation still enforces snapshot separation, protected code/tool trees and output/ancestor claims.
    output = await reservePreservationOutput(destination, [locations.snapshot]);
    const attemptId = randomUUID(), startedAt = stamp(), artifacts: SemanticReplayResult['artifacts'] = [];
    result = { schemaVersion: 'sodpub-semantic-replay-result-1', attemptId, planRevision: plan.revision, actor: input.actor.trim(), rationale: input.rationale.trim(), startedAt, finishedAt: startedAt,
      status: 'failed', jobId: input.jobId, referenceRevision: input.referenceRevision, policy: input.policy,
      originalSoftwareIdentitySha256: plan.originalSoftware?.identitySha256 ?? null, replaySoftwareIdentitySha256: current.identitySha256, originalSoftwareMatches: plan.softwareMatches,
      expected: plan.reference, actual: null, checks: { rdfBytes: null, revision: null, generator: null, triples: null, sourceBindings: null, restorationAfter: false, softwareAfter: false },
      sourceOwnership: 'unconfirmed', error: 'semantic-replay-incomplete', artifacts };
    const write = async (name: typeof SEMANTIC_REPLAY_ARTIFACTS[number], bytes: Buffer) => { const proof = await writePreservationFile(path.join(output!, name), bytes, SEMANTIC_REPLAY_ARTIFACT_LIMITS[name]); artifacts.push({ path: name, bytes: proof.bytes, sha256: proof.sha256 }); };
    await write('attempt.json', encode({ schemaVersion: 'sodpub-semantic-replay-attempt-1', attemptId, startedAt, actor: result.actor, rationale: result.rationale, plan,
      failureOwnership: 'retain-on-rejected-generator-lifetime-unconfirmed', softwareScope: current.scope }));
    await write('current-software.json', encode(current)); await write('reference-evidence.json', reference.evidenceBytes); await write('reference.ttl', reference.turtle);
    if (reference.softwareBytes) await write('reference-software.json', reference.softwareBytes);
    await check(owner, signal);
    const generated = await withTargetRelationLocks(jobDir, async () => {
      generatedSettled = false; const value = await prepareInstanceRdfUnlocked(jobDir, plan.reference.graphPolicy ?? undefined); generatedSettled = true; return value;
    });
    await check(owner, signal);
    const actual = generated.preview;
    result.actual = { revision: actual.revision, turtleSha256: digest(generated.turtle), bytes: Buffer.byteLength(generated.turtle), triples: actual.triples,
      methodVersion: actual.methodVersion, sourceSha256: actual.sourceSha256, csvwSha256: actual.csvwSha256, graphPolicyPassed: !plan.reference.graphPolicy || actual.exportable === true };
    await write('replayed.ttl', Buffer.from(generated.turtle)); await write('replayed-preview.json', encode(actual));
    const after = await verifyOwnedApiDataRestoration(locations.snapshot, locations.dataDir, input.manifestSha256, owner, signal);
    result.checks.restorationAfter = after.receiptSha256 === plan.snapshot.receiptSha256 && after.manifestSha256 === plan.snapshot.manifestSha256;
    result.checks.softwareAfter = (await captureSemanticReplaySoftware(signal)).identitySha256 === current.identitySha256;
    if (!result.checks.restorationAfter || !result.checks.softwareAfter) throw new SemanticReplayError('semantic-replay-inputs-changed');
    result.checks.rdfBytes = result.actual.turtleSha256 === plan.reference.turtleSha256 && result.actual.bytes === plan.reference.bytes;
    result.checks.revision = actual.revision === input.referenceRevision;
    result.checks.generator = actual.methodVersion === plan.reference.methodVersion;
    result.checks.triples = actual.triples === plan.reference.triples;
    result.checks.sourceBindings = actual.sourceSha256 === plan.reference.sourceSha256 && actual.csvwSha256 === plan.reference.csvwSha256;
    result.status = Object.values(result.checks).every(Boolean) && result.actual.graphPolicyPassed ? 'matched' : 'different'; result.error = null;
  } catch (error) {
    failure = error;
    if (result) { result.status = 'failed'; result.error = error instanceof SemanticReplayError ? error.message : signal.aborted ? 'semantic-replay-cancelled' : 'semantic-replay-failed'; }
  } finally {
    try {
      if (await owner.check()) {
        if (generatedSettled) { await owner.release(); sourceOwnership = 'released-after-settlement'; }
        else sourceOwnership = 'retained-after-generator-failure';
      }
    } catch { sourceOwnership = 'unconfirmed'; }
    if (sourceOwnership === 'unconfirmed') { failure = new SemanticReplayError('semantic-replay-ownership-unconfirmed'); if (result) { result.status = 'failed'; result.error = 'semantic-replay-ownership-unconfirmed'; } }
  }
  if (!result || !output) throw failure instanceof SemanticReplayError ? failure : new SemanticReplayError(signal.aborted ? 'semantic-replay-cancelled' : 'semantic-replay-failed');
  result.sourceOwnership = sourceOwnership; result.finishedAt = stamp();
  if (!isSemanticReplayResult(result) || encode(result).length > limits.receiptBytes) throw new SemanticReplayError('semantic-replay-result-unavailable');
  const proof = await writePreservationFile(path.join(output, 'result.json'), encode(result), limits.receiptBytes);
  return { schemaVersion: 'sodpub-semantic-replay-summary-1', status: result.status, attemptId: result.attemptId, planRevision: result.planRevision, resultSha256: proof.sha256,
    sourceOwnership, error: result.error, exactRdfBytes: result.checks.rdfBytes, fullSourceVerifiedAfter: result.checks.restorationAfter,
    originalSoftwareMatches: result.originalSoftwareMatches };
}

/** Portable result-byte inspection. Does not open the original namespace or assert it can still be replayed. */
export async function inspectSemanticReplayResult(directory: string, resultSha256: string, signal: AbortSignal) {
  if (!portalDigest(resultSha256)) throw new SemanticReplayError('semantic-replay-result-pin-required');
  const root = await requireArchiveDirectory(path.resolve(directory)); await noClaims(root);
  const read = (name: string, maximum: number) => readPreservationFile(path.join(root, name), maximum, signal, true, maximum);
  const raw = await read('result.json', limits.receiptBytes), value: unknown = JSON.parse(raw.bytes.toString('utf8'));
  if (raw.proof.sha256 !== resultSha256 || !isSemanticReplayResult(value)) throw new SemanticReplayError('semantic-replay-result-invalid');
  const entries = await readdir(root, { withFileTypes: true });
  const expected = new Set(['result.json', ...value.artifacts.map(a => a.path)]);
  if (entries.length !== expected.size || entries.some(e => !expected.has(e.name) || !e.isFile() || e.isSymbolicLink())) throw new SemanticReplayError('semantic-replay-result-layout-incomplete');
  const retained = new Map<string, Buffer>();
  for (const artifact of value.artifacts) {
    if (!(SEMANTIC_REPLAY_ARTIFACTS as readonly string[]).includes(artifact.path)) throw new SemanticReplayError('semantic-replay-result-invalid');
    const item = await read(artifact.path, SEMANTIC_REPLAY_ARTIFACT_LIMITS[artifact.path as keyof typeof SEMANTIC_REPLAY_ARTIFACT_LIMITS]);
    if (item.proof.bytes !== artifact.bytes || item.proof.sha256 !== artifact.sha256) throw new SemanticReplayError('semantic-replay-result-artifact-mismatch'); retained.set(artifact.path, item.bytes);
  }
  const attemptBytes = retained.get('attempt.json'); if (!attemptBytes) throw new SemanticReplayError('semantic-replay-attempt-unavailable');
  const attempt = JSON.parse(attemptBytes.toString('utf8'));
  if (attempt.schemaVersion !== 'sodpub-semantic-replay-attempt-1' || attempt.attemptId !== value.attemptId || attempt.actor !== value.actor || attempt.rationale !== value.rationale
    || attempt.startedAt !== value.startedAt || !isSemanticReplayPlan(attempt.plan) || digest(semanticReplayPlanContent(attempt.plan)) !== value.planRevision
    || attempt.plan.revision !== value.planRevision || attempt.plan.jobId !== value.jobId || attempt.plan.referenceRevision !== value.referenceRevision
    || attempt.plan.policy !== value.policy || attempt.plan.currentSoftware.identitySha256 !== value.replaySoftwareIdentitySha256
    || (attempt.plan.originalSoftware?.identitySha256 ?? null) !== value.originalSoftwareIdentitySha256 || attempt.plan.softwareMatches !== value.originalSoftwareMatches
    || JSON.stringify(attempt.plan.reference) !== JSON.stringify(value.expected)) throw new SemanticReplayError('semantic-replay-attempt-mismatch');
  const softwareBytes = retained.get('current-software.json');
  if (softwareBytes) { const software: unknown = JSON.parse(softwareBytes.toString('utf8'));
    if (!isSemanticSoftware(software) || digest(semanticSoftwareContent(software)) !== value.replaySoftwareIdentitySha256 || software.identitySha256 !== value.replaySoftwareIdentitySha256
      || JSON.stringify(semanticSoftwareSummary(software)) !== JSON.stringify(attempt.plan.currentSoftware)) throw new SemanticReplayError('semantic-replay-software-mismatch'); }
  const referenceEvidence = retained.get('reference-evidence.json'), referenceRdf = retained.get('reference.ttl'), replayRdf = retained.get('replayed.ttl');
  if (referenceEvidence && digest(referenceEvidence) !== value.expected.evidenceSha256 || referenceRdf && (digest(referenceRdf) !== value.expected.turtleSha256 || referenceRdf.length !== value.expected.bytes)
    || replayRdf && (!value.actual || digest(replayRdf) !== value.actual.turtleSha256 || replayRdf.length !== value.actual.bytes)) throw new SemanticReplayError('semantic-replay-result-proof-mismatch');
  if (value.status !== 'failed' && (!softwareBytes || !referenceEvidence || !referenceRdf || !replayRdf || !retained.has('replayed-preview.json'))) throw new SemanticReplayError('semantic-replay-result-layout-incomplete');
  const originalBytes = retained.get('reference-software.json');
  if (originalBytes) {
    const original: unknown = JSON.parse(originalBytes.toString('utf8'));
    if (!isSemanticSoftware(original) || digest(semanticSoftwareContent(original)) !== value.originalSoftwareIdentitySha256 || original.identitySha256 !== value.originalSoftwareIdentitySha256
      || JSON.stringify(semanticSoftwareSummary(original)) !== JSON.stringify(attempt.plan.originalSoftware)) throw new SemanticReplayError('semantic-replay-original-software-mismatch');
  }
  if (value.status !== 'failed' && value.originalSoftwareIdentitySha256 !== null && !originalBytes) throw new SemanticReplayError('semantic-replay-original-software-unavailable');
  if (referenceEvidence) {
    const e = JSON.parse(referenceEvidence.toString('utf8')), p = e.preview;
    if (e.schemaVersion !== 'sodpub-instance-rdf-export-1' || !p || p.revision !== value.referenceRevision || p.turtleSha256 !== value.expected.turtleSha256
      || p.bytes !== value.expected.bytes || p.triples !== value.expected.triples || p.methodVersion !== value.expected.methodVersion || p.sourceSha256 !== value.expected.sourceSha256 || p.csvwSha256 !== value.expected.csvwSha256
      || JSON.stringify(p.graphPolicy ?? null) !== JSON.stringify(value.expected.graphPolicy)
      || (originalBytes ? !e.software || e.software.path !== 'software.json' || e.software.sha256 !== digest(originalBytes) || e.software.identitySha256 !== value.originalSoftwareIdentitySha256 : value.status !== 'failed' && e.software !== undefined)) throw new SemanticReplayError('semantic-replay-reference-evidence-mismatch');
  }
  const previewBytes = retained.get('replayed-preview.json');
  if (previewBytes) {
    const p = JSON.parse(previewBytes.toString('utf8')), a = value.actual;
    if (!a || p.revision !== a.revision || p.turtleSha256 !== a.turtleSha256 || p.bytes !== a.bytes || p.triples !== a.triples || p.methodVersion !== a.methodVersion
      || p.sourceSha256 !== a.sourceSha256 || p.csvwSha256 !== a.csvwSha256 || JSON.stringify(p.graphPolicy ?? null) !== JSON.stringify(value.expected.graphPolicy)
      || (!!value.expected.graphPolicy ? p.exportable === true : true) !== a.graphPolicyPassed) throw new SemanticReplayError('semantic-replay-generated-preview-mismatch');
  }
  return { schemaVersion: 'sodpub-semantic-replay-result-inspection-1', status: value.status, attemptId: value.attemptId, resultSha256, files: expected.size,
    sourceOwnership: value.sourceOwnership, bytesVerified: true, sourceDataAndExecutableEnvironment: 'not-included-in-result-capsule', comparison: 'retained-local-replay-result-only' };
}
