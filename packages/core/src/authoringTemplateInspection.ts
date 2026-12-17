import { AUTHORING_TEMPLATE_LIMITS as limits, isAuthoringAdoption, isAuthoringTemplate, applyMetadataTemplate, applyMappingTemplate } from './authoringTemplates.js';
import { workbenchDraftJson, type MetadataDraftData, type MappingDraftData } from './workbenchDrafts.js';
import { preservationHash } from './installationPreservationProtocol.js';
import { readCheckpointBytes, checkpointFileProof, checkpointDigest as hash } from './pipeline/checkpointFiles.js';
import { captureReplaySoftware } from './reviewedReplay.js';

/** Reconstruct one editor-input transition with current trusted code; no API reads or writes. */
export async function inspectAuthoringAdoption(file: string, expectedSha256: string, signal = AbortSignal.timeout(120000)) {
  if (!preservationHash(expectedSha256)) throw new Error('authoring-adoption-external-sha256-required');
  const software = await captureReplaySoftware(() => signal.throwIfAborted());
  const bytes = await readCheckpointBytes(file, limits.adoptionBytes);
  if (hash(bytes) !== expectedSha256) throw new Error('authoring-adoption-file-mismatch');
  const value: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  if (!isAuthoringAdoption(value)) throw new Error('authoring-adoption-invalid');
  const original = Buffer.from(value.source.file.base64, 'base64');
  if (original.length !== value.source.file.bytes || hash(original) !== value.source.file.sha256 || original.toString('base64') !== value.source.file.base64)
    throw new Error('authoring-adoption-template-bytes-mismatch');
  const template: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(original));
  if (!isAuthoringTemplate(template) || workbenchDraftJson(template) !== workbenchDraftJson(value.source.template)) throw new Error('authoring-adoption-template-content-mismatch');
  signal.throwIfAborted();
  let after: unknown, selected: number;
  if (value.target.kind === 'metadata' && 'fields' in value.selection && 'form' in value.before) {
    const result = applyMetadataTemplate(template, { ...value.before, actor: '', rationale: '' } as MetadataDraftData, value.selection.fields);
    const { actor: _actor, rationale: _rationale, ...input } = result; after = input; selected = value.selection.fields.length;
  } else if (value.target.kind === 'mapping' && 'pairs' in value.selection && 'decisions' in value.before) {
    const result = applyMappingTemplate(template, value.target.mapping, { ...value.before, actor: '', rationale: '' } as MappingDraftData, value.selection.pairs);
    after = { decisions: result.decisions, datatypeOverrides: result.datatypeOverrides }; selected = value.selection.pairs.length;
  } else throw new Error('authoring-adoption-kind-mismatch');
  const recomputed = workbenchDraftJson(after), recorded = workbenchDraftJson(value.after);
  signal.throwIfAborted();
  const currentFile = await checkpointFileProof(file, limits.adoptionBytes), currentSoftware = await captureReplaySoftware(() => signal.throwIfAborted());
  if (currentFile.bytes !== bytes.length || currentFile.sha256 !== expectedSha256 || currentSoftware.identitySha256 !== software.identitySha256) throw new Error('authoring-adoption-input-or-software-changed');
  signal.throwIfAborted();
  return { schemaVersion: 'sodpub-authoring-adoption-inspection-1', observedAt: new Date().toISOString(), status: recomputed === recorded ? 'matched' as const : 'different' as const,
    input: { bytes: bytes.length, sha256: expectedSha256 }, template: { bytes: original.length, sha256: value.source.file.sha256 }, kind: value.target.kind, selected,
    origin: value.source.template.origin, target: { jobId: value.target.jobId, contextRevision: value.target.contextRevision },
    beforeSha256: hash(workbenchDraftJson(value.before)), recordedAfterSha256: hash(recorded), recomputedAfterSha256: hash(recomputed),
    software: { identitySha256: software.identitySha256, runtime: software.runtime, files: software.files.map(({ path, bytes, sha256 }) => ({ path, bytes, sha256 })) },
    scope: { comparison: 'retained-editor-input-transition-only', sourceAndTargetAuthenticity: 'not-established', currentApiContext: 'not-assessed',
      historicalBrowserAction: 'not-independently-established', saving: 'not-performed', validation: 'not-performed', approval: 'not-granted', codeExecution: 'current-trusted-tool-only', mutation: 'none' } };
}
