import { readFile, mkdir, writeFile, rename, rm } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { parseTurtle, term, type PublicationMetadataDraft } from '@sodpub/core';
import { metadataHash } from './officialMetadataValidation.js';
import { withMetadataLock, MetadataRevisionConflict } from './metadataMutation.js';
import { readFinalPublicationDecision, PublicationNotReadyError } from './signoff.js';
import { markPackageStale } from './packageRefresh.js';
import { validArchiveId } from './archivalFiles.js';
import { readManagedDistributionEvidenceUnlocked } from './publicDistribution.js';
import { resolvePiveauTarget } from './portalTargets.js';
import type { PortalTargetBinding } from '@sodpub/core';
import type { PublicationPayloadReader } from './publicationPayloadFiles.js';
import { normalizeAdditionalDistributions, METADATA_DISTRIBUTION_FORMATS, resource } from '@sodpub/core';

import { resolvePortalRecord, withPortalRecordLock, retainPortalRecordAttempt, retainPortalBaseline, commitPortalBaselinePointer, portalRecordConfiguration } from './portalRecordState.js';
import { readPortalRecordRemote, samePortalBaseline, samePortalRdf, PortalRecordReadError } from './portalRecordRemote.js';

const config = () => ({ baseUrl: process.env.PIVEAU_BASE_URL?.trim().replace(/\/+$/, '') ?? '',
  apiKey: process.env.PIVEAU_API_KEY?.trim() ?? '', catalogue: process.env.PIVEAU_CATALOGUE_ID?.trim() ?? '' });
export const captureSelectedPiveauConfiguration = (jobDir: string) => resolvePiveauTarget(jobDir, config());
function httpUrl(value: string) {
  try { const url = new URL(value); return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password ? url : null; }
  catch { return null; }
}
async function prepare(jobDir: string, settings: ReturnType<typeof config>, observedDecision?: Awaited<ReturnType<typeof readFinalPublicationDecision>>, portalTarget?: PortalTargetBinding, reader?: PublicationPayloadReader) {
  const read = (relative: string) => reader ? reader(relative) : readFile(path.join(jobDir, relative));
  const [draftBytes, rdfBytes, ledgerBytes] = await Promise.all([
    read('metadata-stewardship/publication-metadata-draft.json'),
    read('metadata/dcat-ap-de.ttl'),
    read('approval/signoff-ledger.json')
  ]);
  const draft = JSON.parse(draftBytes.toString('utf8')) as PublicationMetadataDraft;
  const decision = observedDecision ?? await readFinalPublicationDecision(jobDir);
  const blockingReasons = [...decision.blockingReasons];
  const base = httpUrl(settings.baseUrl);
  const target = base && !base.search && !base.hash ? settings.baseUrl : null;
  if (!target) blockingReasons.push('piveau-url-required');
  if (!settings.apiKey) blockingReasons.push('piveau-key-required');
  const catalogue = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}$/.test(settings.catalogue) ? settings.catalogue : null;
  if (!catalogue) blockingReasons.push('piveau-catalogue-required');
  const distributionUrl = typeof draft.distributionUrl === 'string' && httpUrl(draft.distributionUrl) ? draft.distributionUrl : null;
  if (!distributionUrl) blockingReasons.push('piveau-distribution-url-required');
  const graph = parseTurtle(rdfBytes.toString('utf8'));
  const accessUrls = graph.getQuads(null, term('dcat', 'accessURL'), null, null).map(quad => quad.object.value);
  if (!distributionUrl || !accessUrls.includes(distributionUrl)) blockingReasons.push('piveau-distribution-rdf-mismatch');
  const additionalDistributions = normalizeAdditionalDistributions(draft.additionalDistributions, draft.distributionUrl);
  for (const extra of additionalDistributions) {
    const node = resource('distribution', draft.jobId, '/additional/' + extra.id);
    const property = (vocabulary: 'dcat' | 'dcterms', name: string, value: string) => graph.getQuads(node, term(vocabulary, name), null, null)
      .some(q => q.object.termType === 'NamedNode' && q.object.value === value);
    if (!graph.countQuads(resource('dataset', draft.jobId), term('dcat', 'distribution'), node, null)
      || !property('dcat', 'accessURL', extra.url) || !property('dcat', 'downloadURL', extra.url)
      || !property('dcat', 'mediaType', 'https://www.iana.org/assignments/media-types/' + METADATA_DISTRIBUTION_FORMATS[extra.format])
      || !property('dcterms', 'format', 'http://publications.europa.eu/resource/authority/file-type/' + extra.format)) blockingReasons.push('piveau-additional-distribution-rdf-mismatch:' + extra.id);
    const hosting = await readManagedDistributionEvidenceUnlocked(jobDir, draft.jobId, extra.url, reader);
    if (!['external', 'public-verified-retained', 'public-rdf-verified-retained'].includes(hosting)) blockingReasons.push('piveau-additional-distribution-hosting:' + extra.id + ':' + hosting);
    if (hosting === 'public-verified-retained' && extra.format !== 'CSV') blockingReasons.push('piveau-additional-distribution-hosting:' + extra.id + ':csv-format-required');
    if (hosting === 'public-rdf-verified-retained' && extra.format !== 'RDF_TURTLE') blockingReasons.push('piveau-additional-distribution-hosting:' + extra.id + ':turtle-format-required');
  }
  if (typeof draft.jobId !== 'string' || !/^[0-9a-f-]{36}$/i.test(draft.jobId)) throw new Error('Invalid dataset identity');
  const recordTarget = await resolvePortalRecord(jobDir, 'piveau', settings, portalTarget);
  const originalId = recordTarget?.binding.recordId ?? 'sodpub-' + draft.jobId;
  const distributionHosting = await readManagedDistributionEvidenceUnlocked(jobDir, draft.jobId, distributionUrl, reader);
  if (!['external', 'public-verified-retained'].includes(distributionHosting)) blockingReasons.push('piveau-managed-distribution-' + distributionHosting);
  const endpoint = target && catalogue ? `${target}/catalogues/${encodeURIComponent(catalogue)}/datasets/origin?originalId=${encodeURIComponent(originalId)}` : null;
  const details = { schemaVersion: 'sodpub-piveau-preview-2' as const, target, catalogue, originalId, endpoint,
    title: draft.title, distributionUrl, distributionHosting, accessUrls, additionalDistributions, rdfPath: 'metadata/dcat-ap-de.ttl', bytes: rdfBytes.length,
    sha256: metadataHash(rdfBytes), sourceDraftSha256: metadataHash(draftBytes), blockingReasons,
    readyForPublication: blockingReasons.length === 0, fileUpload: false as const, ...(portalTarget ? { portalTarget } : {}), ...(recordTarget ? { recordTarget: recordTarget.binding } : {}) };
  const revision = metadataHash(JSON.stringify({ ...details, signoffs: metadataHash(ledgerBytes) }));
  return { preview: { ...details, revision }, rdfBytes, recordTarget };
}
/** Caller must hold the job metadata lock. No network requests or writes. */
export const readPiveauPreviewFromLockedJob = async (jobDir: string, observedDecision?: Awaited<ReturnType<typeof readFinalPublicationDecision>>, reader?: PublicationPayloadReader) => {
  const resolved = await resolvePiveauTarget(jobDir, config()); return (await prepare(jobDir, resolved.settings, observedDecision, resolved.binding, reader)).preview;
};
export const readPiveauPreview = (jobDir: string) => withMetadataLock(jobDir, () => readPiveauPreviewFromLockedJob(jobDir));

type PublishInput = { dryRun: boolean; revision?: unknown; actor?: unknown; confirmed?: unknown };
/** Internal entry point for retained operations already holding this job's mutation lock. */
export const publishToPiveauUnlocked = async (jobDir: string, input: PublishInput, retainedAttemptId?: string, beforeRemoteEffect?: () => Promise<void>) => {
  if (retainedAttemptId !== undefined && !validArchiveId(retainedAttemptId)) throw new Error('Invalid retained publication attempt ID.');
  const resolved = await resolvePiveauTarget(jobDir, config()), settings = resolved.settings;
  const { preview, rdfBytes, recordTarget } = await prepare(jobDir, settings, undefined, resolved.binding);
  if (input.dryRun) return { dryRun: true, preview };
  if (!preview.readyForPublication || !preview.endpoint) throw new PublicationNotReadyError('piveau publication prerequisites are not met. Refresh the preview.');
  if (input.revision !== preview.revision) throw new MetadataRevisionConflict('piveau preview changed. Refresh before publishing.');
  if (input.confirmed !== true || typeof input.actor !== 'string' || !input.actor.trim() || input.actor.length > 200) throw new Error('Confirmation and reviewer name are required.');
  const actor = input.actor.trim(), endpoint = preview.endpoint;
  return withPortalRecordLock('piveau', settings.baseUrl, settings.catalogue, preview.originalId, async () => {
  if (recordTarget) {
    const observed = await readPortalRecordRemote(recordTarget.plan.target, settings.apiKey, AbortSignal.timeout(15000));
    if (!samePortalBaseline(recordTarget.baseline, observed)) throw new MetadataRevisionConflict('Selected piveau record changed after its explicit baseline. Refresh the record selection.');
  } else {
    try {
      const observed = await readPortalRecordRemote({ kind: 'piveau', url: settings.baseUrl, scope: settings.catalogue, recordId: preview.originalId,
        remoteId: null, configurationSha256: portalRecordConfiguration('piveau', settings, resolved.binding) }, settings.apiKey, AbortSignal.timeout(15000));
      if (observed.ownerJobId !== path.basename(path.dirname(jobDir))) throw new MetadataRevisionConflict('This piveau record belongs to a different SODPUB job. Use explicit predecessor selection.');
    } catch (error) { if (!(error instanceof PortalRecordReadError && error.status === 404)) throw error; }
  }
  const attemptId = retainedAttemptId ?? randomUUID(), directory = path.join(jobDir, 'connectors', 'piveau-publications', attemptId);
  await markPackageStale(jobDir, 'piveau publication attempt recorded');
  await mkdir(path.dirname(directory), { recursive: true });
  await mkdir(directory);
  await writeFile(path.join(directory, 'request.json'), JSON.stringify({ ...preview, actor }, null, 2), { flag: 'wx' });
  await writeFile(path.join(directory, 'metadata.ttl'), rdfBytes, { flag: 'wx' });
  await retainPortalRecordAttempt(directory, recordTarget);
  let remoteBaseline: { bytes: number; sha256: string } | null = null;
  const record = async (status: string, httpStatus?: number) => {
    const result = { attemptId, actor, revision: preview.revision, timestamp: new Date().toISOString(), status, httpStatus: httpStatus ?? null,
      originalId: preview.originalId, target: preview.target, catalogue: preview.catalogue, fileUpload: false, ...(resolved.binding ? { portalTarget: resolved.binding } : {}), ...(recordTarget ? { recordTarget: recordTarget.binding, remoteBaseline } : {}) };
    const temporary = path.join(directory, randomUUID() + '.tmp');
    try { await writeFile(temporary, JSON.stringify(result, null, 2), { flag: 'wx' }); await rename(temporary, path.join(directory, 'result.json')); }
    finally { await rm(temporary, { force: true }); }
    return result;
  };
  await record('sending');
  await beforeRemoteEffect?.();
  let response: Response;
  try {
    response = await fetch(endpoint, { method: 'PUT', redirect: 'error', signal: AbortSignal.timeout(30_000),
      headers: { 'X-API-Key': settings.apiKey, 'Content-Type': 'text/turtle' }, body: new Uint8Array(rdfBytes) });
  } catch { return { dryRun: false, ...await record('uncertain') }; }
  await response.body?.cancel().catch(() => {});
  // HTTP acceptance does not establish completed indexing, metrics or current portal contents.
  const accepted = response.ok || response.status === 304;
  if (accepted && recordTarget) {
    try {
      const observed = await readPortalRecordRemote(recordTarget.plan.target, settings.apiKey, AbortSignal.timeout(15000));
      if (observed.ownerJobId === recordTarget.binding.jobId && samePortalRdf(new TextDecoder('utf-8', { fatal: true }).decode(rdfBytes), observed.body, true))
        remoteBaseline = await retainPortalBaseline(directory, recordTarget, observed);
    } catch { /* HTTP acceptance remains independent of a later checked snapshot. */ }
  }
  const outcome = await record(accepted ? 'accepted' : 'rejected', response.status);
  if (recordTarget && accepted) await commitPortalBaselinePointer(jobDir, recordTarget, attemptId, remoteBaseline);
  return { dryRun: false, ...outcome };
  });
};
export const publishToPiveau = (jobDir: string, input: PublishInput) => withMetadataLock(jobDir, () => publishToPiveauUnlocked(jobDir, input));
