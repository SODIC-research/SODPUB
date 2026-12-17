import { CSV_REVIEW_LIMITS as limits, csvReviewJobId, csvReviewRequestContent, csvReviewSuggestion, isCsvReviewSuggestion,
  isCsvReviewChangeRequest, isCsvReviewSubmitRequest, isCsvReviewWorkspaceObservation,
  type CsvReviewContext, type CsvReviewDraft, type CsvReviewSuggestion } from './csvReviewWorkspace.js';
import { CSV_REVIEW_RESUMPTION_LIMITS, type CsvReviewSnapshotFile } from './csvReviewResumption.js';
import { nativeStartUuid } from './nativeStartProtocol.js';
import { preservationHash } from './installationPreservationProtocol.js';
import { isVerifiedActor, type VerifiedActor } from './identity.js';
import { validateReviewDecisions } from './reviewDecisions.js';
import { checkpointDigest as hash, checkpointFileProof, readCheckpointBytes } from './pipeline/checkpointFiles.js';
import { createHash } from 'node:crypto';
import { SODPUB_VERSION } from './version.js';
import { captureReplaySoftware } from './reviewedReplay.js';

type Proof = { bytes: number; sha256: string };
type ObjectValue = Record<string, unknown>;
export type CsvReviewJournalInspectionInput = { snapshot: string; snapshotSha256: string; originalCsv: string; proposals: string; sealedSubmission?: string };
const object = (v: unknown): v is ObjectValue => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: ObjectValue, names: string[]) => Object.keys(v).length === names.length && names.every(k => Object.hasOwn(v, k));
const count = (v: unknown, maximum: number) => Number.isSafeInteger(v) && Number(v) >= 0 && Number(v) <= maximum;
const date = (v: unknown) => typeof v === 'string' && v.length <= 40 && Number.isFinite(Date.parse(v));
const fail = (code: string): never => { throw new Error('csv-review-inspection-' + code); };
const requireValue: (condition: unknown, code: string) => asserts condition = (condition, code) => { if (!condition) fail(code); };
const proof = (v: unknown, maximum: number): v is Proof => object(v) && exact(v, ['bytes', 'sha256']) && count(v.bytes, maximum) && preservationHash(v.sha256);
const sameProof = (a: Proof, b: Proof) => a.bytes === b.bytes && a.sha256 === b.sha256;
const owner = (v: VerifiedActor | null) => v?.principalId ?? null;
const actorMatches = (v: unknown, original: VerifiedActor | null) => (v === null || isVerifiedActor(v)) && owner(v as VerifiedActor | null) === owner(original);
function context(value: unknown): value is CsvReviewContext {
  return object(value) && exact(value, ['jobId', 'revision', 'suggestions', 'original', 'total', 'phase', 'policyCurrent', 'implementation'])
    && csvReviewJobId(value.jobId) && preservationHash(value.revision) && proof(value.suggestions, limits.sourceBytes) && proof(value.original, limits.csvBytes)
    && count(value.total, limits.suggestions) && ['awaiting_review', 'completed', 'processing'].includes(String(value.phase)) && typeof value.phase === 'string'
    && typeof value.policyCurrent === 'boolean' && preservationHash(value.implementation);
}
async function jsonFile(file: string, maximum: number, signal: AbortSignal, expected?: Proof | string) {
  signal.throwIfAborted(); const bytes = await readCheckpointBytes(file, maximum); signal.throwIfAborted();
  const observed = { bytes: bytes.length, sha256: hash(bytes) };
  if (expected !== undefined) requireValue(typeof expected === 'string' ? observed.sha256 === expected : sameProof(observed, expected), 'pinned-file-proof-mismatch');
  return { proof: observed, value: JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)) as unknown };
}
const checkedDecisions = (source: CsvReviewSuggestion[], value: unknown) => {
  try { return validateReviewDecisions(source.map(v => ({ ...v, accepted: false })), value); }
  catch { return fail('decision-values-invalid'); }
};

/** Read-only, complete offline replay of an externally pinned private snapshot and explicitly supplied original files.
 * No API/queue access, restore/import, CSV application, preserved-code execution or publication. */
export async function inspectCsvReviewJournal(input: CsvReviewJournalInspectionInput, signal: AbortSignal = AbortSignal.timeout(limits.readMs)) {
  requireValue(preservationHash(input.snapshotSha256), 'external-snapshot-pin-required');
  const software = await captureReplaySoftware(() => signal.throwIfAborted());
  const snapshot = await jsonFile(input.snapshot, CSV_REVIEW_RESUMPTION_LIMITS.snapshotBytes, signal, input.snapshotSha256), value = snapshot.value;
  requireValue(snapshot.proof.sha256 === input.snapshotSha256, 'snapshot-pin-mismatch');
  requireValue(object(value) && exact(value, ['schemaVersion', 'exportedAt', 'context', 'workspace', 'files'])
    && value.schemaVersion === 'sodpub-csv-review-snapshot-1' && date(value.exportedAt) && context(value.context)
    && isCsvReviewWorkspaceObservation(value.workspace) && Array.isArray(value.files) && value.files.length >= 1 && value.files.length <= limits.records + 4, 'snapshot-shape-invalid');
  const source = value.context, workspace = value.workspace, snapshotFiles = value.files;
  requireValue(workspace.jobId === source.jobId && workspace.sourceRevision === source.revision && workspace.decided + workspace.remaining === source.total
    && workspace.acknowledgement === null, 'snapshot-context-mismatch');
  const original = await checkpointFileProof(input.originalCsv, limits.csvBytes); signal.throwIfAborted();
  const proposals = await jsonFile(input.proposals, limits.sourceBytes, signal, source.suggestions);
  requireValue(sameProof(source.original, original) && sameProof(source.suggestions, proposals.proof), 'original-source-mismatch');
  requireValue(source.revision === hash(JSON.stringify([source.jobId, { bytes: proposals.proof.bytes, sha256: proposals.proof.sha256 }, { bytes: original.bytes, sha256: original.sha256 }])), 'source-revision-mismatch');
  requireValue(Array.isArray(proposals.value) && proposals.value.length === source.total, 'proposal-count-mismatch');
  const suggestions: CsvReviewSuggestion[] = [], ids = new Set<string>();
  for (const item of proposals.value) {
    signal.throwIfAborted(); requireValue(isCsvReviewSuggestion(item) && !ids.has(item.id), 'proposal-invalid-or-duplicate');
    ids.add(item.id); suggestions.push(csvReviewSuggestion(item));
  }
  const files = new Map<string, CsvReviewSnapshotFile>();
  for (const file of snapshotFiles) {
    requireValue(object(file) && exact(file, ['name', 'bytes', 'sha256', 'content']) && typeof file.name === 'string'
      && /^(intent\.json|changes\/[0-9]{8}\.json|submission\.json|dispatch-start\.json|dispatch-result\.json)$/.test(file.name)
      && typeof file.content === 'string' && preservationHash(file.sha256), 'file-shape-invalid');
    const maximum = file.name === 'submission.json' ? limits.submissionBytes : file.name.startsWith('changes/') ? limits.requestBytes + 65536 : 65536;
    requireValue(count(file.bytes, maximum) && file.content.length <= maximum && !files.has(file.name), 'file-size-or-duplicate');
    const raw = Buffer.from(file.content, 'utf8');
    requireValue(raw.length === file.bytes && hash(raw) === file.sha256, 'original-file-proof-mismatch');
    files.set(file.name, file as CsvReviewSnapshotFile); signal.throwIfAborted();
  }
  const read = (name: string) => {
    const file = files.get(name); requireValue(file, 'required-file-missing');
    // Original file parsing accepts a UTF-8 BOM while the outer snapshot retains its exact original text/hash.
    const parsed: unknown = JSON.parse(file.content.replace(/^\uFEFF/, ''));
    requireValue(object(parsed), 'original-json-object-required'); return parsed;
  };
  const intentFile = files.get('intent.json'); requireValue(intentFile, 'intent-missing');
  const intent = read('intent.json');
  requireValue(exact(intent, ['schemaVersion', 'workspaceId', 'jobId', 'sourceRevision', 'suggestions', 'original', 'total', 'at', 'actor', 'policy', 'requestSha256'])
    && intent.schemaVersion === 'sodpub-csv-review-intent-1' && intent.workspaceId === workspace.workspaceId && intent.jobId === source.jobId
    && intent.sourceRevision === source.revision && date(intent.at) && intent.total === source.total && proof(intent.suggestions, limits.sourceBytes)
    && proof(intent.original, limits.csvBytes) && sameProof(intent.suggestions, proposals.proof) && sameProof(intent.original, original)
    && (intent.actor === null || isVerifiedActor(intent.actor)) && object(intent.policy) && exact(intent.policy, ['implementation', 'engine'])
    && preservationHash(intent.policy.implementation) && ['local', 'zeebe'].includes(String(intent.policy.engine)) && typeof intent.policy.engine === 'string'
    && intent.requestSha256 === hash(csvReviewRequestContent(workspace.workspaceId, { sourceRevision: source.revision })), 'intent-invalid');
  const originalActor = intent.actor as VerifiedActor | null, drafts = new Map<string, CsvReviewDraft>();
  const requests = new Set<string>([workspace.workspaceId]); let revision = intentFile.sha256, journalBytes = intentFile.bytes;
  const orderedNames = ['intent.json'];
  for (let i = 0; i < workspace.records; i++) {
    signal.throwIfAborted(); const name = `changes/${String(i + 1).padStart(8, '0')}.json`, file = files.get(name);
    requireValue(file, 'journal-gap'); orderedNames.push(name); journalBytes += file.bytes; requireValue(journalBytes <= limits.journalBytes, 'journal-byte-limit');
    const record = read(name);
    requireValue(exact(record, ['schemaVersion', 'sequence', 'requestId', 'requestSha256', 'at', 'previous', 'actor', 'body'])
      && record.schemaVersion === 'sodpub-csv-review-change-1' && record.sequence === i + 1 && nativeStartUuid(record.requestId) && !requests.has(record.requestId)
      && date(record.at) && record.previous === revision && actorMatches(record.actor, originalActor) && isCsvReviewChangeRequest(record.body)
      && record.body.revision === revision && record.body.sourceRevision === source.revision && record.requestSha256 === hash(csvReviewRequestContent(record.requestId, record.body))
      && Buffer.byteLength(JSON.stringify(record.body)) <= limits.requestBytes, 'change-record-invalid');
    const body = record.body;
    requireValue(body.offset <= suggestions.length && body.drafts.length === Math.min(body.limit, suggestions.length - body.offset)
      && body.drafts.every((draft, index) => draft.suggestionId === suggestions[body.offset + index].id), 'change-page-mismatch');
    checkedDecisions(suggestions.slice(body.offset, body.offset + body.limit), body.drafts.filter(draft => draft.accepted !== null));
    for (const draft of body.drafts) drafts.set(draft.suggestionId, draft);
    requests.add(record.requestId); revision = file.sha256;
  }
  requireValue(revision === workspace.revision, 'journal-head-mismatch');
  for (const name of ['submission.json', 'dispatch-start.json', 'dispatch-result.json']) if (files.has(name)) orderedNames.push(name);
  requireValue(orderedNames.length === files.size && orderedNames.every((name, i) => name === (snapshotFiles[i] as CsvReviewSnapshotFile).name), 'journal-layout-mismatch');
  let accepted = 0, rejected = 0, explicitPending = 0, editedAccepted = 0, rationales = 0;
  const stateHash = createHash('sha256');
  for (const suggestion of suggestions) {
    signal.throwIfAborted(); const draft = drafts.get(suggestion.id);
    if (draft?.accepted === true) { accepted++; if (draft.newValue !== undefined && draft.newValue !== suggestion.newValue) editedAccepted++; }
    if (draft?.accepted === false) rejected++; if (draft?.accepted === null) explicitPending++;
    if (draft?.rationale.trim()) rationales++;
    stateHash.update(JSON.stringify([suggestion.id, draft ? [draft.accepted, draft.rationale, draft.newValue === undefined ? ['proposal'] : ['value', draft.newValue]] : null]) + '\n');
  }
  const decided = accepted + rejected;
  requireValue(decided === workspace.decided && source.total - decided === workspace.remaining, 'draft-count-mismatch');
  if (workspace.editable) requireValue(source.phase === 'awaiting_review' && source.policyCurrent && source.implementation === intent.policy.implementation, 'editable-observation-mismatch');
  const compiledFile = files.get('submission.json'), dispatchFile = files.get('dispatch-start.json'), resultFile = files.get('dispatch-result.json');
  let compiled: ObjectValue | null = null;
  if (compiledFile) {
    compiled = read('submission.json');
    requireValue(decided === source.total && exact(compiled, ['schemaVersion', 'workspaceId', 'jobId', 'requestId', 'requestSha256', 'at', 'body', 'header', 'binding', 'verifiedActor', 'decisions'])
      && compiled.schemaVersion === 'sodpub-csv-review-submission-1' && compiled.workspaceId === workspace.workspaceId && compiled.jobId === source.jobId
      && nativeStartUuid(compiled.requestId) && !requests.has(compiled.requestId) && date(compiled.at) && isCsvReviewSubmitRequest(compiled.body)
      && compiled.body.sourceRevision === source.revision && compiled.body.revision === revision && compiled.requestSha256 === hash(csvReviewRequestContent(compiled.requestId, compiled.body))
      && proof(compiled.header, 65536) && sameProof(compiled.header, intentFile) && actorMatches(compiled.verifiedActor, originalActor)
      && object(compiled.binding) && exact(compiled.binding, ['workspaceId', 'requestId', 'requestSha256', 'sourceRevision', 'journalRevision', 'decisionsSha256'])
      && compiled.binding.workspaceId === workspace.workspaceId && compiled.binding.requestId === compiled.requestId && compiled.binding.requestSha256 === compiled.requestSha256
      && compiled.binding.sourceRevision === source.revision && compiled.binding.journalRevision === revision && preservationHash(compiled.binding.decisionsSha256)
      && Array.isArray(compiled.decisions) && compiled.decisions.length === source.total && hash(JSON.stringify(compiled.decisions)) === compiled.binding.decisionsSha256, 'compiled-submission-invalid');
    const decisions = checkedDecisions(suggestions, suggestions.map(suggestion => {
      const draft = drafts.get(suggestion.id)!;
      return { suggestionId: suggestion.id, accepted: draft.accepted, rationale: draft.rationale,
        ...(draft.accepted && draft.newValue !== undefined && draft.newValue !== suggestion.newValue ? { newValue: draft.newValue } : {}) };
    }));
    requireValue(hash(JSON.stringify(decisions)) === compiled.binding.decisionsSha256 && workspace.submission.state !== 'none'
      && workspace.submission.requestId === compiled.requestId, 'compiled-draft-or-observation-mismatch');
  } else requireValue(!dispatchFile && !resultFile && workspace.submission.state === 'none', 'orphan-submission-controls');
  if (dispatchFile) {
    requireValue(compiled && compiledFile, 'orphan-dispatch'); const dispatch = read('dispatch-start.json');
    requireValue(exact(dispatch, ['schemaVersion', 'requestId', 'requestSha256', 'at', 'submission', 'actor']) && dispatch.schemaVersion === 'sodpub-csv-review-dispatch-1'
      && dispatch.requestId === compiled.requestId && dispatch.requestSha256 === compiled.requestSha256 && date(dispatch.at)
      && proof(dispatch.submission, limits.submissionBytes) && sameProof(dispatch.submission, compiledFile) && actorMatches(dispatch.actor, originalActor), 'dispatch-invalid');
    if (resultFile) {
      const result = read('dispatch-result.json');
      requireValue(exact(result, ['schemaVersion', 'workspaceId', 'requestId', 'at', 'dispatch', 'submissionSha256']) && result.schemaVersion === 'sodpub-csv-review-dispatched-1'
        && result.workspaceId === workspace.workspaceId && result.requestId === compiled.requestId && date(result.at) && proof(result.dispatch, 65536)
        && sameProof(result.dispatch, dispatchFile) && preservationHash(result.submissionSha256) && workspace.submission.state === 'accepted'
        && workspace.submission.admission === 'controller-return-retained' && workspace.submission.submissionSha256 === result.submissionSha256, 'dispatch-result-invalid');
    } else if (workspace.submission.state === 'accepted') requireValue(workspace.submission.admission === 'durable-submission-observed', 'durable-observation-mismatch');
  } else requireValue(!resultFile && (!compiled || workspace.submission.state === 'unconfirmed'), 'orphan-result-or-accepted-observation');
  let sealedProof: Proof | null = null;
  if (input.sealedSubmission !== undefined) {
    requireValue(compiled, 'sealed-receipt-without-compilation');
    const sealed = await jsonFile(input.sealedSubmission, limits.submissionBytes, signal, workspace.submission.submissionSha256 ?? undefined), receipt = sealed.value;
    requireValue(object(receipt) && exact(receipt, ['schemaVersion', 'jobId', 'submittedAt', 'mode', 'sourceSha256', 'preparedFiles', 'implementation', 'decisions', 'reviewWorkspace'])
      && receipt.schemaVersion === 'sodpub-review-submission-1' && receipt.jobId === source.jobId && date(receipt.submittedAt) && receipt.mode === 'individual-or-bulk'
      && receipt.sourceSha256 === original.sha256 && receipt.implementation === intent.policy.implementation && object(receipt.preparedFiles)
      && JSON.stringify(receipt.reviewWorkspace) === JSON.stringify(compiled.binding) && Array.isArray(receipt.decisions)
      && hash(JSON.stringify(receipt.decisions)) === (compiled.binding as ObjectValue).decisionsSha256
      && (workspace.submission.submissionSha256 === null || workspace.submission.submissionSha256 === sealed.proof.sha256), 'sealed-receipt-mismatch');
    sealedProof = sealed.proof;
  }
  const inputProofs = [{ file: input.snapshot, maximum: CSV_REVIEW_RESUMPTION_LIMITS.snapshotBytes, proof: snapshot.proof },
    { file: input.originalCsv, maximum: limits.csvBytes, proof: original }, { file: input.proposals, maximum: limits.sourceBytes, proof: proposals.proof },
    ...(input.sealedSubmission && sealedProof ? [{ file: input.sealedSubmission, maximum: limits.submissionBytes, proof: sealedProof }] : [])];
  for (const item of inputProofs) { signal.throwIfAborted(); requireValue(sameProof(await checkpointFileProof(item.file, item.maximum), item.proof), 'input-changed-during-inspection'); }
  const afterSoftware = await captureReplaySoftware(() => signal.throwIfAborted());
  requireValue(afterSoftware.identitySha256 === software.identitySha256, 'inspection-software-changed');
  signal.throwIfAborted();
  return { schemaVersion: 'sodpub-csv-review-inspection-1' as const, inspectedAt: new Date().toISOString(),
    method: 'complete-original-journal-replay-1' as const, tool: { version: SODPUB_VERSION, node: process.version, codeExecution: 'current-trusted-tool-only' as const },
    inspectionSoftware: { identitySha256: software.identitySha256, runtime: software.runtime,
      files: software.files.map(({ path, bytes, sha256 }) => ({ path, bytes, sha256 })), environmentPreservation: 'not-complete' as const },
    snapshot: snapshot.proof, originalCsv: original, proposals: proposals.proof, workspaceId: workspace.workspaceId, jobId: source.jobId,
    sourceRevision: source.revision, journalRevision: revision, journalRecords: workspace.records, journalBytes, originalImplementation: intent.policy.implementation,
    observedImplementation: source.implementation, originalEngine: intent.policy.engine, originalOwner: originalActor ? 'recorded-personal-account' : 'recorded-installation-shared',
    choices: { total: source.total, savedEntries: drafts.size, accepted, rejected, pending: source.total - decided, explicitPending,
      untouched: source.total - drafts.size, editedAccepted, withRationale: rationales, stateSha256: stateHash.digest('hex') },
    retainedControls: { compiled: !!compiledFile, dispatchStarted: !!dispatchFile, controllerResult: !!resultFile },
    historicalSubmissionObservation: workspace.submission, suppliedSealedReceipt: sealedProof,
    scope: { sources: 'exact-original-byte-proofs' as const, journal: 'complete-replayed' as const, authenticity: 'not-established' as const,
      currentServer: 'not-queried' as const, executionAdmission: 'not-assessed' as const, executionCompletion: 'not-assessed' as const,
      csvApplication: 'not-performed' as const, preparation: 'not-revalidated' as const, historicalPolicyImplementation: 'not-reexecuted' as const,
      decisionValidation: 'current-structure-and-edited-value-rationale-rules' as const, mutation: 'none' as const } };
}
