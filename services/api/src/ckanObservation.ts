import { lstat } from 'node:fs/promises';
import path from 'node:path';
import { CKAN_OBSERVATION_VERSION, CKAN_OBSERVATION_LIMITS as limits, CKAN_OBSERVATION_PATHS as paths,
  createCkanMetadataPayload, ckanObservationContent, ckanObservationUrl, isCkanObservation, type PublicationMetadataDraft, type CkanObservation } from '@sodpub/core';
import { captureSelectedCkanConfiguration } from './ckan.js';
import { resolvePortalRecord } from './portalRecordState.js';
import { portalLicenseId, type PortalCkanSettings } from './portalTargets.js';
import { withMetadataLock } from './metadataMutation.js';
import { archiveDigest, hashArchiveFile, readArchiveJson, requireArchiveDirectory, validArchiveId } from './archivalFiles.js';
import { compareCkanObservation } from './ckanObservationComparison.js';
import { observePublicArtifact } from './publicArtifactObservation.js';

const active = new Set<string>();
export class CkanObservationBusy extends Error {}
function allowedOrigins(target: string, selected?: string[]) {
  if (selected !== undefined) {
    if (selected.length > limits.origins || selected.some(v => !ckanObservationUrl(v) || new URL(v).origin !== v)) throw new Error('ckan-download-origins-invalid');
    return new Set([new URL(target).origin, ...selected]);
  }
  const raw = process.env.CKAN_DOWNLOAD_ORIGINS?.trim() || '[]';
  if (raw.length > 4096) throw new Error('ckan-download-origins-invalid');
  const values: unknown = JSON.parse(raw);
  if (!Array.isArray(values) || values.length > limits.origins || values.some(v => !ckanObservationUrl(v) || new URL(v).origin !== v)) throw new Error('ckan-download-origins-invalid');
  return new Set([new URL(target).origin, ...values as string[]]);
}
async function captureSourceUnlocked(jobDir: string, jobId: string, settings: PortalCkanSettings, signal: AbortSignal, recordId?: string) {
    signal.throwIfAborted(); const root = await requireArchiveDirectory(jobDir);
    await requireArchiveDirectory(path.join(root, 'metadata-stewardship'));
    const draftFile = path.join(root, 'metadata-stewardship/publication-metadata-draft.json');
    if ((await lstat(draftFile)).nlink !== 1) throw new Error('ckan-observation-source-unsafe');
    const saved = await readArchiveJson(draftFile, 256 * 1024), draft = saved.value as PublicationMetadataDraft;
    if (!draft || draft.jobId !== jobId || typeof draft.title !== 'string' || typeof draft.description !== 'string' || typeof draft.publisher !== 'string'
      || !Array.isArray(draft.keywords) || !Array.isArray(draft.themes) || !draft.keywords.every(v => typeof v === 'string') || !draft.themes.every(v => typeof v === 'string')) throw new Error('ckan-observation-draft-invalid');
    const mappedLicense = portalLicenseId(settings, draft.license);
    const payload = createCkanMetadataPayload(draft, { ownerOrg: settings.ownerOrg || undefined, licenseId: mappedLicense || undefined });
    if (recordId) payload.packageCreateOrUpdate.name = recordId;
    if (payload.resources.length !== paths.length || payload.resources.some((r, i) => r.localPath !== paths[i])) throw new Error('ckan-observation-resource-contract-changed');
    const files: NonNullable<CkanObservation['source']>['files'] = []; let total = 0;
    for (const relative of paths) {
      signal.throwIfAborted(); await requireArchiveDirectory(path.join(root, relative.split('/')[0]));
      const file = path.join(root, relative); if ((await lstat(file)).nlink !== 1) throw new Error('ckan-observation-source-unsafe');
      const value = await hashArchiveFile(file, limits.csvBytes); total += value.bytes;
      if (total > limits.sourceBytes) throw new Error('ckan-observation-source-limit'); files.push({ path: relative, ...value });
    }
    return { payload, source: { capturedAt: new Date().toISOString(), draftSha256: saved.sha256, projectionSha256: archiveDigest(JSON.stringify(payload.packageCreateOrUpdate)),
      inventorySha256: archiveDigest(JSON.stringify(files)), files } };
}
function seal(value: CkanObservation) {
  value.observedAt = new Date().toISOString(); value.revision = archiveDigest(ckanObservationContent(value));
  if (!isCkanObservation(value) || Buffer.byteLength(JSON.stringify(value)) > limits.responseBytes) throw new Error('ckan-observation-contract-invalid');
  return value;
}
async function readJson(response: Response, signal: AbortSignal) {
  if (!response.body || !/^application\/(?:[a-z0-9.+-]*\+)?json(?:;|$)/i.test(response.headers.get('content-type') ?? '')) throw new Error('ckan-observation-response-invalid');
  const chunks: Uint8Array[] = [], reader = response.body.getReader(); let bytes = 0;
  try {
    for (;;) { signal.throwIfAborted(); const chunk = await reader.read(); if (chunk.done) break; bytes += chunk.value.byteLength;
      if (bytes > limits.remoteJsonBytes) throw new Error('ckan-observation-response-too-large'); chunks.push(chunk.value); }
  } finally { await reader.cancel().catch(() => undefined); reader.releaseLock(); }
  const body = Buffer.concat(chunks); return { value: JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(body)) as unknown, sha256: archiveDigest(body) };
}
/** Explicit selected-job read. Captures saved local bytes first, releases its lock, then queries only configured remote targets. */
export async function readCkanObservation(options: { jobDir: string; jobId: string; verifyCsv: boolean; signal: AbortSignal }) {
  if (!validArchiveId(options.jobId)) throw new Error('ckan-observation-job-invalid');
  if (active.has(options.jobDir) || active.size >= limits.concurrent) throw new CkanObservationBusy('ckan-observation-busy');
  active.add(options.jobDir);
  const signal = AbortSignal.any([options.signal, AbortSignal.timeout(limits.deadlineMs)]);
  try {
    const captured = await withMetadataLock(options.jobDir, async () => {
      const selected = await captureSelectedCkanConfiguration(options.jobDir);
      const recordTarget = await resolvePortalRecord(options.jobDir, 'ckan', selected.settings, selected.binding);
      if (!ckanObservationUrl(selected.settings.baseUrl) || !selected.settings.apiKey) return { ...selected, recordTarget, local: null };
      try { return { ...selected, recordTarget, local: await captureSourceUnlocked(options.jobDir, options.jobId, selected.settings, signal, recordTarget?.binding.recordId) }; }
      catch { signal.throwIfAborted(); return { ...selected, recordTarget, local: null }; }
    });
    const settings = captured.settings, target = ckanObservationUrl(settings.baseUrl) && settings.apiKey ? settings.baseUrl : null;
    const value: CkanObservation = { schemaVersion: CKAN_OBSERVATION_VERSION, jobId: options.jobId, observedAt: '', revision: '', target, portalTarget: captured.binding ?? null,
      ...(captured.recordTarget ? { recordTarget: captured.recordTarget.binding } : {}), packageName: captured.recordTarget?.binding.recordId ?? 'sodpub-' + options.jobId, status: 'not-configured', httpStatus: null, responseSha256: null, downloadPolicy: 'not-evaluated', source: null, package: null, resources: [], links: null,
      csv: { requested: options.verifyCsv, status: options.verifyCsv ? 'source-unavailable' : 'not-requested', observedAt: null, httpStatus: null, bytes: null, sha256: null },
      scope: { observationOnly: true, remoteWrites: false, approvalsGranted: false, attemptsChanged: false, source: 'saved-snapshot-before-network',
        csvAccess: 'unauthenticated-get-no-redirect', resourceByteScope: 'csv-only-if-requested', downloadOrigins: 'configured-origin-allowlist' } };
    signal.throwIfAborted(); if (!target) return seal(value);
    let permitted = new Set<string>();
    try { permitted = allowedOrigins(target, settings.downloadOrigins); value.downloadPolicy = 'valid'; }
    catch { value.downloadPolicy = 'invalid'; /* Keep metadata observation available, but authorize no file origin. */ }
    const local = captured.local;
    if (local) { value.source = local.source; if (options.verifyCsv) value.csv.status = 'package-unconfirmed'; }
    const apiSignal = AbortSignal.any([signal, AbortSignal.timeout(limits.apiMs)]); let response: Response | undefined;
    try {
      response = await fetch(`${target}/api/3/action/package_show?id=${encodeURIComponent(value.packageName)}`, { method: 'GET', headers: { Accept: 'application/json', Authorization: settings.apiKey },
        cache: 'no-store', redirect: 'error', signal: apiSignal });
      value.httpStatus = response.status;
      if (response.status === 404) value.status = 'not-found';
      else if ([401, 403].includes(response.status)) value.status = 'unauthorized';
      else if (!response.ok) value.status = 'unavailable';
      else {
        const parsed = await readJson(response, apiSignal); value.responseSha256 = parsed.sha256;
        const body = parsed.value as { success?: unknown; result?: unknown; error?: { __type?: unknown } } | null;
        if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('ckan-observation-response-invalid');
        if (body.success !== true) value.status = body.error?.__type === 'Not Found Error' ? 'not-found' : body.error?.__type === 'Authorization Error' ? 'unauthorized' : 'invalid-response';
        else {
          const comparison = compareCkanObservation(local?.payload ?? null, options.jobId, body.result, permitted, value.packageName);
          value.status = 'available'; value.package = comparison.package; value.resources = comparison.resources; value.links = comparison.links;
          if (options.verifyCsv) {
            const csv = value.resources[0];
            if (!local) value.csv.status = 'source-unavailable';
            else if (value.package.binding !== 'matched') value.csv.status = 'package-unconfirmed';
            else if (csv.binding !== 'matched') value.csv.status = 'resource-unconfirmed';
            else if (csv.urlState === 'origin-not-permitted') value.csv.status = 'origin-not-permitted';
            else if (csv.urlState !== 'permitted' || !comparison.csvUrl) value.csv.status = 'url-unavailable';
            else value.csv = { requested: true, ...await observePublicArtifact(comparison.csvUrl, local.source.files[0], { timeoutMs: limits.csvMs, maxBytes: limits.csvBytes, signal }) };
          }
        }
      }
    } catch { signal.throwIfAborted(); value.status = response?.ok ? 'invalid-response' : 'unavailable'; value.package = null; value.resources = []; value.links = null; }
    finally { await response?.body?.cancel().catch(() => undefined); }
    signal.throwIfAborted(); return seal(value);
  } finally { active.delete(options.jobDir); }
}
