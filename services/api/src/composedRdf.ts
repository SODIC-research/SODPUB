import path from 'node:path';
import { COMPOSED_RDF_VERSION, COMPOSED_RDF_LIMITS as limits, normalizeComposedRdfJobs, normalizeComposedRdfPolicy, ComposedRdfBuildError,
  workbenchDraftJson, isComposedRdfPreview, SemanticComputationAdmissionError, type ComposedRdfPreview } from '@sodpub/core';
import { archiveDigest, archiveJobPaths, readArchiveJson, requireArchiveDirectory } from './archivalFiles.js';
import { MetadataRevisionConflict, withMetadataLocks } from './metadataMutation.js';
import { readTargetRelationReviews } from './targetRelationReviews.js';
import { prepareInstanceRdfUnlocked } from './instanceRdf.js';
import { computeComposedInstanceRdf as composeInstanceRdf } from './semanticComputation.js';

export class ComposedRdfError extends Error {
  constructor(public code: string, public status = 422, public jobId?: string) { super(code); }
}
export type PreparedComposedRdf = { preview: ComposedRdfPreview; output: Buffer };
export async function checkedComposedRdfJob(dataDir: string, jobId: string) {
  try {
    const paths = await archiveJobPaths(dataDir, jobId);
    if (path.relative(paths.jobDir, await requireArchiveDirectory(paths.jobDir)) !== '') throw new ComposedRdfError('composed-source-unavailable', 409, jobId);
    const { value } = await readArchiveJson(path.join(paths.root, 'manifest.json'), 1024 * 1024);
    const manifest = value as { jobId?: unknown; status?: unknown };
    if (manifest?.jobId !== jobId || manifest.status !== 'completed') throw new ComposedRdfError('composed-csv-review-required', 409, jobId);
    return { ...paths, jobId };
  } catch (error) { throw error instanceof ComposedRdfError ? error : new ComposedRdfError('composed-source-unavailable', 503, jobId); }
}
const checkedJob = checkedComposedRdfJob;

/** Outermost lock boundary: discover direct validation dependencies, lock in global order, then recheck. */
async function withComposition<T>(dataDir: string, jobId: string, selection: unknown, action: (sources: Awaited<ReturnType<typeof checkedJob>>[], validationJobIds: string[]) => Promise<T>) {
  let ids: string[];
  try { ids = normalizeComposedRdfJobs(jobId, selection); } catch { throw new ComposedRdfError('composed-selection-invalid'); }
  const sources: Awaited<ReturnType<typeof checkedJob>>[] = [], discovered = new Map<string, string>(), all = new Set(ids);
  for (const id of ids) {
    const source = await checkedJob(dataDir, id), history = await readTargetRelationReviews(source.lockDir);
    sources.push(source); discovered.set(id, history.revision);
    for (const entry of history.active) all.add(entry.targetJobId);
  }
  if (all.size > limits.lockJobs) throw new ComposedRdfError('composed-dependency-limit', 413);
  const validationJobIds = [...all].sort(), checked = await Promise.all(validationJobIds.map(id => checkedJob(dataDir, id)));
  return withMetadataLocks(checked.map(job => job.lockDir), async () => {
    for (const id of validationJobIds) await checkedJob(dataDir, id);
    for (const source of sources) if ((await readTargetRelationReviews(source.lockDir)).revision !== discovered.get(source.jobId)) {
      throw new ComposedRdfError('composed-context-changed', 409, source.jobId);
    }
    return action(sources, validationJobIds);
  });
}

/** Outermost selected/direct-target lock boundary; the callback must not reacquire metadata locks. */
export async function withPreparedComposedRdf<T>(dataDir: string, jobId: string, input: Record<string, unknown>, action: (result: PreparedComposedRdf) => Promise<T>) {
  let policy;
  try { policy = normalizeComposedRdfPolicy(input.policy); } catch { throw new ComposedRdfError('composed-policy-invalid'); }
  return withComposition(dataDir, jobId, input.jobIds, async (sources, validationJobIds) => {
    const inputs: Parameters<typeof composeInstanceRdf>[1] = []; let bytes = 0, statements = 0;
    for (const source of sources) {
      let current: Awaited<ReturnType<typeof prepareInstanceRdfUnlocked>>;
      try { current = await prepareInstanceRdfUnlocked(source.lockDir); }
      catch (error) {
        if (error instanceof SemanticComputationAdmissionError) throw error;
        throw new ComposedRdfError('composed-component-unavailable', 409, source.jobId);
      }
      bytes += current.preview.bytes; statements += current.preview.triples;
      if (bytes > limits.inputBytes || statements > limits.statements) throw new ComposedRdfError('composed-budget-exceeded', 413);
      inputs.push({ jobId: source.jobId, turtle: current.turtle, revision: current.preview.revision, turtleSha256: current.preview.turtleSha256,
        triples: current.preview.triples, subjects: current.preview.subjects, allSubjects: current.preview.allSubjects ?? current.preview.subjects });
    }
    let result: Awaited<ReturnType<typeof composeInstanceRdf>>;
    try { result = await composeInstanceRdf(jobId, inputs, policy, validationJobIds); }
    catch (error) { if (error instanceof SemanticComputationAdmissionError) throw error;
      throw error instanceof ComposedRdfBuildError && error.code === 'budget'
      ? new ComposedRdfError('composed-budget-exceeded', 413) : new ComposedRdfError('composed-component-invalid', 503); }
    const output = Buffer.from(result.nquads, 'utf8'), nquadsSha256 = archiveDigest(output);
    const content = { methodVersion: COMPOSED_RDF_VERSION as typeof COMPOSED_RDF_VERSION, jobId, jobIds: sources.map(source => source.jobId), validationJobIds,
      components: result.components, policy: result.policy, report: result.report, nquadsSha256, bytes: output.length };
    const preview: ComposedRdfPreview = { ...content, schemaVersion: 'sodpub-composed-rdf-preview-1', observedAt: new Date().toISOString(),
      revision: archiveDigest(workbenchDraftJson(content)), sample: result.nquads.split('\n').slice(0, 10).join('\n').slice(0, 4000),
      limitations: { selection: 'explicit-local-jobs', namedGraphs: 'source-job-provenance', targetTraversal: 'not-performed', domainApproval: 'not-granted', retention: 'not-stored' } };
    if (!isComposedRdfPreview(preview)) throw new ComposedRdfError('composed-observation-invalid', 503);
    if (Buffer.byteLength(JSON.stringify(preview)) > limits.previewBytes) throw new ComposedRdfError('composed-preview-limit', 413);
    return action({ preview, output });
  });
}
export async function previewComposedRdf(dataDir: string, jobId: string, input: Record<string, unknown>) {
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).some(key => !['jobIds', 'policy'].includes(key))) throw new ComposedRdfError('composed-request-invalid');
  return withPreparedComposedRdf(dataDir, jobId, input, async result => result.preview);
}
export async function downloadComposedRdf(dataDir: string, jobId: string, input: Record<string, unknown>) {
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).some(key => !['jobIds', 'policy', 'revision', 'confirmed'].includes(key))
    || input.confirmed !== true || typeof input.revision !== 'string' || !/^[a-f0-9]{64}$/.test(input.revision)) throw new ComposedRdfError('composed-confirmation-required');
  return withPreparedComposedRdf(dataDir, jobId, input, async result => {
    if (result.preview.revision !== input.revision) throw new ComposedRdfError('composed-context-changed', 409);
    if (!result.preview.report.exportable) throw new ComposedRdfError('composed-policy-or-identity-blocked', 409);
    return result;
  });
}
export const composedRdfFailure = (error: unknown) => error instanceof ComposedRdfError ? error
  : error instanceof MetadataRevisionConflict ? new ComposedRdfError('composed-context-changed', 409) : new ComposedRdfError('composed-source-unavailable', 503);
