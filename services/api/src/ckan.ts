import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { rename, rm } from 'node:fs/promises';
import path from 'node:path';
import { createCkanMetadataPayload, type PublicationMetadataDraft } from '@sodpub/core';
import { metadataHash } from './officialMetadataValidation.js';
import { readFinalPublicationDecision, PublicationNotReadyError } from './signoff.js';
import { MetadataRevisionConflict, withMetadataLock } from './metadataMutation.js';
import { markPackageStale } from './packageRefresh.js';
import { validArchiveId } from './archivalFiles.js';
import { resolveCkanTarget, portalLicenseId, type PortalCkanSettings } from './portalTargets.js';
import type { PortalTargetBinding } from '@sodpub/core';
import type { PublicationPayloadReader } from './publicationPayloadFiles.js';
import { readManagedDistributionEvidenceUnlocked } from './publicDistribution.js';

import { resolvePortalRecord, withPortalRecordLock, retainPortalRecordAttempt, retainPortalBaseline, commitPortalBaselinePointer } from './portalRecordState.js';
import { ckanRecordProjection, portalBaseline, samePortalBaseline } from './portalRecordRemote.js';
import { compareCkanObservation } from './ckanObservationComparison.js';

const getConfig = () => ({
  baseUrl: process.env.CKAN_BASE_URL?.trim().replace(/\/+$/, '') ?? '',
  apiKey: process.env.CKAN_API_KEY?.trim() ?? '',
  ownerOrg: process.env.CKAN_OWNER_ORG?.trim() ?? '',
  licenseUri: process.env.CKAN_LICENSE_URI?.trim() ?? '',
  licenseId: process.env.CKAN_LICENSE_ID?.trim() ?? ''
});
/** Internal shared configuration capture; callers must never serialize credentials. */
export const captureCkanConfiguration = getConfig;
type Config = PortalCkanSettings;
export const captureSelectedCkanConfiguration = (jobDir: string) => resolveCkanTarget(jobDir, getConfig());
const previewSchemaVersion = 'sodpub-ckan-preview-3';
export const isCkanConfigured = () => Boolean(getConfig().baseUrl && getConfig().apiKey);

async function prepare(jobDir: string, config: Config, observedDecision?: Awaited<ReturnType<typeof readFinalPublicationDecision>>, portalTarget?: PortalTargetBinding, reader?: PublicationPayloadReader) {
  const read = (relative: string) => reader ? reader(relative) : readFile(path.join(jobDir, relative));
  const draftBytes = await read('metadata-stewardship/publication-metadata-draft.json');
  const draft = JSON.parse(draftBytes.toString('utf8')) as PublicationMetadataDraft;
  const mappedLicense = portalLicenseId(config, draft.license);
  const payload = createCkanMetadataPayload(draft, { ownerOrg: config.ownerOrg || undefined, licenseId: mappedLicense || undefined });
  const recordTarget = await resolvePortalRecord(jobDir, 'ckan', config, portalTarget);
  if (recordTarget) payload.packageCreateOrUpdate.name = recordTarget.binding.recordId;
  // Generated paths are the upload allowlist; legacy payload files are never execution inputs.
  const files = await Promise.all(payload.resources.map(async (resource) => {
    const bytes = await read(resource.localPath);
    return { resource, bytes, sha256: metadataHash(bytes) };
  }));
  const decision = observedDecision ?? await readFinalPublicationDecision(jobDir);
  const ledgerBytes = await read('approval/signoff-ledger.json');
  const blockingReasons = [...decision.blockingReasons];
  for (const link of payload.linkResources) {
    const hosting = await readManagedDistributionEvidenceUnlocked(jobDir, draft.jobId, link.url, reader);
    if (!['external', 'public-verified-retained', 'public-rdf-verified-retained'].includes(hosting)) blockingReasons.push('ckan-additional-distribution-hosting:' + link.distributionId + ':' + hosting);
    if (hosting === 'public-verified-retained' && link.mimetype !== 'text/csv') blockingReasons.push('ckan-additional-distribution-hosting:' + link.distributionId + ':csv-format-required');
    if (hosting === 'public-rdf-verified-retained' && link.mimetype !== 'text/turtle') blockingReasons.push('ckan-additional-distribution-hosting:' + link.distributionId + ':turtle-format-required');
  }
  const configured = Boolean(config.baseUrl && config.apiKey);
  let target: string | null = null;
  if (!configured) blockingReasons.push('ckan-not-configured');
  try {
    const url = new URL(config.baseUrl);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) throw new Error();
    target = config.baseUrl;
  } catch { blockingReasons.push('ckan-base-url-invalid'); }
  if (!config.ownerOrg) blockingReasons.push('ckan-owner-organization-required');
  if (!mappedLicense) blockingReasons.push('ckan-license-mapping-required');
  const resources = files.map(({ resource, bytes, sha256 }) => ({ ...resource, bytes: bytes.length, sha256 }));
  const sourceDraftSha256 = metadataHash(draftBytes);
  const linkResources = payload.linkResources;
  const revision = metadataHash(JSON.stringify({ schemaVersion: previewSchemaVersion, package: payload.packageCreateOrUpdate, resources, linkResources, sourceDraftSha256,
    signoffs: metadataHash(ledgerBytes), target: config.baseUrl, blockingReasons, ...(portalTarget ? { portalTarget } : {}), ...(recordTarget ? { recordTarget: recordTarget.binding } : {}) }));
  const preview = { schemaVersion: previewSchemaVersion, revision, sourceDraftSha256, configured,
    target, readyForPublication: blockingReasons.length === 0, blockingReasons,
    package: payload.packageCreateOrUpdate, resources, linkResources, ...(portalTarget ? { portalTarget } : {}), ...(recordTarget ? { recordTarget: recordTarget.binding } : {}) };
  return { preview, files, recordTarget, payload };
}

/** Caller must hold the job metadata lock. No network requests or writes. */
export const readCkanPreviewFromLockedJob = async (jobDir: string, observedDecision?: Awaited<ReturnType<typeof readFinalPublicationDecision>>, reader?: PublicationPayloadReader) => {
  const resolved = await captureSelectedCkanConfiguration(jobDir); return (await prepare(jobDir, resolved.settings, observedDecision, resolved.binding, reader)).preview;
};
export const readCkanPreview = (jobDir: string) => withMetadataLock(jobDir, () => readCkanPreviewFromLockedJob(jobDir));

class CkanActionError extends Error {
  constructor(public action: string, public status: number, public errorType: string) {
    super('CKAN ' + action + ' failed (HTTP ' + status + ', ' + errorType + ').');
  }
}
async function action(config: Config, name: string, data: Record<string, unknown> | FormData) {
  const multipart = data instanceof FormData;
  const response = await fetch(config.baseUrl + '/api/3/action/' + name, {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(30_000),
    headers: { Authorization: config.apiKey, ...(!multipart ? { 'Content-Type': 'application/json' } : {}) },
    body: multipart ? data : JSON.stringify(data)
  });
  const body = await response.json().catch(() => null);
  if (!response.ok || body?.success !== true || !body.result || typeof body.result !== 'object' || Array.isArray(body.result)) {
    const knownTypes = ['Not Found Error', 'Authorization Error', 'Validation Error'];
    throw new CkanActionError(name, response.status, knownTypes.includes(body?.error?.__type) ? body.error.__type : 'InvalidResponse');
  }
  return body.result as Record<string, unknown>;
}

type PublishOptions = { dryRun?: boolean; revision?: unknown; actor?: unknown };
/** Internal entry point for retained operations already holding this job's mutation lock. */
export const publishToCkanUnlocked = async (jobDir: string, options?: PublishOptions, retainedAttemptId?: string, beforeRemoteEffect?: () => Promise<void>) => {
  if (retainedAttemptId !== undefined && !validArchiveId(retainedAttemptId)) throw new Error('Invalid retained publication attempt ID.');
  const resolved = await captureSelectedCkanConfiguration(jobDir), config = resolved.settings;
  const { preview, files, recordTarget, payload } = await prepare(jobDir, config, undefined, resolved.binding);
  const dryRun = options?.dryRun ?? true;
  const baseResult = { configured: preview.configured, dryRun, packageCreatedOrUpdated: false, resourcesUploaded: 0, resourcesLinked: 0,
    remotePackageName: preview.package.name, preview };
  if (dryRun) return baseResult;
  if (!preview.readyForPublication) throw new PublicationNotReadyError('Publication blocked: ' + preview.blockingReasons.join(', '));
  if (typeof options?.revision !== 'string' || options.revision !== preview.revision) {
    throw new MetadataRevisionConflict('CKAN preview changed. Reload /ckan/preview before publishing.');
  }

  return withPortalRecordLock('ckan', config.baseUrl, config.ownerOrg, preview.package.name, async () => {
  // Retain a snapshot before remote calls; partial failure is not successful publication.
  const attemptId = retainedAttemptId ?? randomUUID();
  const directory = path.join(jobDir, 'connectors', 'ckan-publications', attemptId);
  await markPackageStale(jobDir, 'CKAN publication attempt recorded');
  await mkdir(path.dirname(directory), { recursive: true });
  await mkdir(directory);
  await writeFile(path.join(directory, 'request.json'), JSON.stringify(preview, null, 2), { flag: 'wx' });
  await retainPortalRecordAttempt(directory, recordTarget);
  let remoteBaseline: { bytes: number; sha256: string } | null = null;
  const steps: Array<{ action: string; id: string; localPath?: string; distributionId?: string }> = [];
  let remotePackageId: string | null = null;
  const record = async (status: string, error?: string) => {
    const temporary = path.join(directory, 'result-' + randomUUID() + '.tmp');
    try {
      await writeFile(temporary, JSON.stringify({
        attemptId, timestamp: new Date().toISOString(), actor: typeof options?.actor === 'string' ? options.actor : null,
        revision: preview.revision, status, remotePackageId, steps, ...(resolved.binding ? { portalTarget: resolved.binding } : {}), ...(recordTarget ? { recordTarget: recordTarget.binding, remoteBaseline } : {}), ...(error ? { error } : {})
      }, null, 2), { flag: 'wx' });
      await rename(temporary, path.join(directory, 'result.json'));
    } finally { await rm(temporary, { force: true }); }
  };
  await record('running');
  try {
    let existing: Record<string, unknown> | null = null;
    try { existing = await action(config, 'package_show', { id: preview.package.name }); }
    catch (error) {
      if (!(error instanceof CkanActionError && error.status === 404 && error.errorType === 'Not Found Error')) throw error;
    }
    if (recordTarget) {
      if (!existing || existing.id !== recordTarget.binding.remoteId) throw new MetadataRevisionConflict('Selected predecessor CKAN record is missing or changed.');
      const projection = ckanRecordProjection(existing);
      if (!samePortalBaseline(recordTarget.baseline, portalBaseline(projection.body, 'application/json', projection.ownerJobId))) throw new MetadataRevisionConflict('Selected CKAN record changed after its explicit baseline. Refresh the record selection.');
      const selectedLinks = new Set(preview.linkResources.map(link => link.distributionId));
      if ((existing.resources as any[]).some(resource => resource.sodpub_distribution_id && !selectedLinks.has(resource.sodpub_distribution_id))) throw new MetadataRevisionConflict('Earlier managed additional distributions require explicit review or portal cleanup before this update.');
    }
    const remoteResources = Array.isArray(existing?.resources) ? existing.resources as Array<Record<string, unknown>> : [];
    const extraRows = Array.isArray(existing?.extras) ? existing.extras as Array<{ key: string; value: string }> : [];
    if (existing && (existing.name !== preview.package.name || ![preview.package.extras.find((item) => item.key === 'sodpub_job_id')?.value, ...(recordTarget ? [recordTarget.binding.predecessorJobId] : [])].includes(extraRows.find((item) => item.key === 'sodpub_job_id')?.value))) {
      throw new Error('Existing CKAN dataset is not identified as this SODPUB job. Manual migration is required.');
    }
    if (existing && existing.owner_org !== preview.package.owner_org && (existing.organization as { name?: string } | undefined)?.name !== preview.package.owner_org) {
      throw new Error('Existing CKAN dataset belongs to another organization. No automatic ownership transfer.');
    }
    for (const { resource } of files) {
      const matches = remoteResources.filter((item) => item.sodpub_path === resource.localPath);
      if (matches.length > 1 || matches.some((item) => typeof item.id !== 'string' || !item.id)) throw new Error('Invalid or ambiguous remote resource binding: ' + resource.localPath);
    }
    for (const link of preview.linkResources) {
      const matches = remoteResources.filter(item => item.sodpub_distribution_id === link.distributionId);
      if (matches.length > 1 || matches.some(item => typeof item.id !== 'string' || !item.id || item.sodpub_path || item.url_type === 'upload'
        || remoteResources.filter(other => other.id === item.id).length !== 1)) throw new Error('Invalid or ambiguous additional distribution binding: ' + link.distributionId);
    }
    const ownedKeys = new Set(preview.package.extras.map((item) => item.key));
    const packageData = { ...preview.package, extras: [...extraRows.filter((item) => !ownedKeys.has(item.key)), ...preview.package.extras] };
    if (existing && (typeof existing.id !== 'string' || !existing.id)) throw new Error('CKAN dataset has no valid ID.');
    const packageAction = existing ? 'package_patch' : 'package_create';
    await beforeRemoteEffect?.();
    const remote = await action(config, packageAction, existing ? { ...packageData, id: existing.id } : packageData);
    if (typeof remote.id !== 'string' || !remote.id) throw new Error('CKAN returned no dataset ID.');
    remotePackageId = remote.id;
    steps.push({ action: packageAction, id: remote.id }); await record('running');
    for (const { resource, bytes } of files) {
      const previous = remoteResources.find((item) => item.sodpub_path === resource.localPath);
      const form = new FormData();
      form.set('package_id', remotePackageId);
      if (previous) form.set('id', previous.id as string);
      for (const key of ['name', 'description', 'format', 'mimetype'] as const) form.set(key, resource[key]);
      form.set('sodpub_path', resource.localPath);
      form.set('upload', new Blob([new Uint8Array(bytes)], { type: resource.mimetype }), path.basename(resource.localPath));
      const resourceAction = previous ? 'resource_patch' : 'resource_create';
      const uploaded = await action(config, resourceAction, form);
      if (typeof uploaded.id !== 'string' || !uploaded.id) throw new Error('CKAN returned no resource ID.');
      steps.push({ action: resourceAction, id: uploaded.id, localPath: resource.localPath }); await record('running');
    }
    for (const link of preview.linkResources) {
      const previous = remoteResources.find(item => item.sodpub_distribution_id === link.distributionId);
      const resourceAction = previous ? 'resource_patch' : 'resource_create';
      const linked = await action(config, resourceAction, { package_id: remotePackageId, ...(previous ? { id: previous.id } : {}),
        name: link.name, description: link.description, format: link.format, mimetype: link.mimetype, url: link.url, sodpub_distribution_id: link.distributionId });
      if (typeof linked.id !== 'string' || !linked.id) throw new Error('CKAN returned no additional resource ID.');
      steps.push({ action: resourceAction, id: linked.id, distributionId: link.distributionId }); await record('running');
    }
    if (recordTarget) {
      try {
        const observed = await action(config, 'package_show', { id: remotePackageId });
        const projection = ckanRecordProjection(observed);
        const comparison = compareCkanObservation(payload, recordTarget.binding.jobId, observed, new Set([new URL(config.baseUrl).origin]));
        if (projection.ownerJobId === recordTarget.binding.jobId && observed.id === remotePackageId && comparison.package.binding === 'matched'
          && comparison.package.fields.every(f => f.status === 'matched') && comparison.resources.every(r => r.binding === 'matched' && r.metadata === 'matched')
          && comparison.links?.entries.every(r => r.status === 'matched'))
          remoteBaseline = await retainPortalBaseline(directory, recordTarget, portalBaseline(projection.body, 'application/json', projection.ownerJobId));
      } catch { /* Remote completion and a separately retained observation remain distinct. */ }
    }
    await record('completed');
    if (recordTarget) await commitPortalBaselinePointer(jobDir, recordTarget, attemptId, remoteBaseline);
    return { ...baseResult, packageCreatedOrUpdated: true, resourcesUploaded: files.length, resourcesLinked: preview.linkResources.length, remotePackageId, attemptId };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'CKAN publication failed.';
    await record('failed', message);
    throw new Error(message + ' Inspect connectors/ckan-publications/' + attemptId + '; completed remote steps may remain.');
  }
  });
};
export const publishToCkan = (jobDir: string, options?: PublishOptions) => withMetadataLock(jobDir, () => publishToCkanUnlocked(jobDir, options));

