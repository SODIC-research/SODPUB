import path from 'node:path';
import { lstat, mkdir } from 'node:fs/promises';
import { PORTAL_TARGETS_VERSION as version, PORTAL_TARGET_LIMITS as limits, isPortalProfile, portalHttpUrl, portalLicenseUri, portalId, portalChangeId,
  portalProfileContent, portalCatalogContent, portalTargetsContent, isPortalTargetsObservation, isPortalTargetChange, portalTargetChangeContent,
  isVerifiedActor, principalActor, type PortalKind, type PortalProfile, type PortalLicenseMapping, type PortalChoice, type PortalTargetBinding,
  type PortalTargetsObservation, type PortalTargetChange, type VerifiedActor } from '@sodpub/core';
import { archiveDigest as digest, readArchiveJson, requireArchiveDirectory } from './archivalFiles.js';
import { withMetadataLock } from './metadataMutation.js';
import { markPackageStale } from './packageRefresh.js';
import { writeDurableJson } from './durableJson.js';
import { authMode } from './auth.js';

export class PortalTargetError extends Error { constructor(public code: string, public status = 409) { super(code); } }
export type PortalCkanSettings = { baseUrl: string; apiKey: string; ownerOrg: string; licenseUri: string; licenseId: string; licenseMappings?: PortalLicenseMapping[]; downloadOrigins?: string[] };
export type PortalPiveauSettings = { baseUrl: string; apiKey: string; catalogue: string };
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: Record<string, unknown>, names: string[]) => Object.keys(v).every(k => names.includes(k));
const bounded = (v: unknown, max: number): v is string => typeof v === 'string' && !!v.trim() && v.length <= max && !/[\u0000-\u001f\u007f]/.test(v);
const secret = (name: string) => { const v = process.env[name]?.trim() ?? ''; return v.length <= 8192 && !/[\r\n]/.test(v) ? v : ''; };
const clean = (v: string | undefined, max: number) => bounded(v?.trim(), max) ? v!.trim() : '';
type Entry = { profile: PortalProfile; ckan?: PortalCkanSettings; piveau?: PortalPiveauSettings };
function profile(entry: Omit<PortalProfile, 'configurationSha256'>): PortalProfile {
  const value = { ...entry, configurationSha256: '' };
  value.configurationSha256 = digest(portalProfileContent(value));
  if (!isPortalProfile(value)) throw new PortalTargetError('portal-profile-invalid', 503); return value;
}
const canonicalOrigins = (v: unknown): v is string[] => Array.isArray(v) && v.length <= limits.origins && v.every(u => portalHttpUrl(u) && new URL(u).origin === u) && new Set(v).size === v.length;
const mappings = (v: unknown): v is PortalLicenseMapping[] => Array.isArray(v) && v.length > 0 && v.length <= limits.licenseMappings
  && v.every(m => object(m) && exact(m, ['uri', 'id']) && Object.keys(m).length === 2 && portalLicenseUri(m.uri) && bounded(m.id, 200)) && new Set(v.map(m => m.uri)).size === v.length;
function legacyEntries(): Entry[] {
  const ckan: PortalCkanSettings = { baseUrl: process.env.CKAN_BASE_URL?.trim().replace(/\/+$/, '') ?? '', apiKey: secret('CKAN_API_KEY'), ownerOrg: clean(process.env.CKAN_OWNER_ORG, 200),
    licenseUri: process.env.CKAN_LICENSE_URI?.trim() ?? '', licenseId: clean(process.env.CKAN_LICENSE_ID, 200) };
  let origins: string[] = [], validOrigins = true;
  try { const raw = process.env.CKAN_DOWNLOAD_ORIGINS?.trim() || '[]'; if (raw.length > 4096) throw new Error(); const parsed: unknown = JSON.parse(raw); if (!canonicalOrigins(parsed)) throw new Error(); origins = parsed; }
  catch { validOrigins = false; }
  const licenses = portalLicenseUri(ckan.licenseUri) && ckan.licenseId ? [{ uri: ckan.licenseUri, id: ckan.licenseId }] : [];
  ckan.downloadOrigins = origins;
  const piveau: PortalPiveauSettings = { baseUrl: process.env.PIVEAU_BASE_URL?.trim().replace(/\/+$/, '') ?? '', apiKey: secret('PIVEAU_API_KEY'), catalogue: process.env.PIVEAU_CATALOGUE_ID?.trim() ?? '' };
  const catalogue = /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(piveau.catalogue) ? piveau.catalogue : null;
  return [{ ckan, profile: profile({ id: 'legacy-ckan', label: 'CKAN (environment)', kind: 'ckan', target: portalHttpUrl(ckan.baseUrl) ? ckan.baseUrl : null,
    ownerOrg: ckan.ownerOrg || null, catalogue: null, licenseMappings: licenses, downloadOrigins: origins, credentialReferenceSha256: digest('CKAN_API_KEY'), keyConfigured: !!ckan.apiKey,
    complete: portalHttpUrl(ckan.baseUrl) && !!ckan.apiKey && !!ckan.ownerOrg && licenses.length > 0 && validOrigins, source: 'environment' }) },
  { piveau, profile: profile({ id: 'legacy-piveau', label: 'piveau (environment)', kind: 'piveau', target: portalHttpUrl(piveau.baseUrl) ? piveau.baseUrl : null,
    ownerOrg: null, catalogue, licenseMappings: [], downloadOrigins: [], credentialReferenceSha256: digest('PIVEAU_API_KEY'), keyConfigured: !!piveau.apiKey,
    complete: portalHttpUrl(piveau.baseUrl) && !!piveau.apiKey && catalogue !== null, source: 'environment' }) }];
}
/** Operator-owned local file. Never accept profile definitions or secret variable names from an HTTP body. */
async function loadCatalog() {
  const entries = legacyEntries(), configured = process.env.SODPUB_PORTAL_PROFILES_FILE?.trim();
  if (configured) {
    const file = path.resolve(configured), info = await lstat(file);
    if (info.nlink !== 1) throw new PortalTargetError('portal-profile-file-unsafe', 503);
    const read = await readArchiveJson(file, limits.configBytes), value = read.value;
    if (!object(value) || !exact(value, ['schemaVersion', 'profiles']) || value.schemaVersion !== version || !Array.isArray(value.profiles) || value.profiles.length > limits.profiles) throw new PortalTargetError('portal-profile-file-invalid', 503);
    for (const def of value.profiles) {
      if (!object(def) || !portalId(def.id) || def.id.startsWith('legacy-') || !bounded(def.label, 200) || !portalHttpUrl(def.baseUrl)
        || typeof def.apiKeyEnv !== 'string' || !/^[A-Z][A-Z0-9_]{0,79}$/.test(def.apiKeyEnv) || entries.some(e => e.profile.id === def.id)) throw new PortalTargetError('portal-profile-file-invalid', 503);
      const apiKey = secret(def.apiKeyEnv), baseUrl = def.baseUrl.replace(/\/+$/, ''), shared = { id: def.id, label: def.label, target: baseUrl,
        credentialReferenceSha256: digest(def.apiKeyEnv), keyConfigured: !!apiKey, source: 'operator-file' as const };
      if (def.kind === 'ckan') {
        const origins = def.downloadOrigins ?? [];
        if (!exact(def, ['id', 'label', 'kind', 'baseUrl', 'apiKeyEnv', 'ownerOrg', 'licenseMappings', 'downloadOrigins']) || !bounded(def.ownerOrg, 200) || !mappings(def.licenseMappings) || !canonicalOrigins(origins)) throw new PortalTargetError('portal-profile-file-invalid', 503);
        const ckan: PortalCkanSettings = { baseUrl, apiKey, ownerOrg: def.ownerOrg, licenseUri: '', licenseId: '', licenseMappings: def.licenseMappings, downloadOrigins: origins };
        entries.push({ ckan, profile: profile({ ...shared, kind: 'ckan', ownerOrg: def.ownerOrg, catalogue: null, licenseMappings: def.licenseMappings, downloadOrigins: origins, complete: !!apiKey }) });
      } else if (def.kind === 'piveau') {
        if (!exact(def, ['id', 'label', 'kind', 'baseUrl', 'apiKeyEnv', 'catalogue']) || typeof def.catalogue !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(def.catalogue)) throw new PortalTargetError('portal-profile-file-invalid', 503);
        entries.push({ piveau: { baseUrl, apiKey, catalogue: def.catalogue }, profile: profile({ ...shared, kind: 'piveau', ownerOrg: null, catalogue: def.catalogue, licenseMappings: [], downloadOrigins: [], complete: !!apiKey }) });
      } else throw new PortalTargetError('portal-profile-file-invalid', 503);
    }
  }
  const profiles = entries.map(e => e.profile), revision = digest(portalCatalogContent(profiles));
  return { entries, profiles, revision };
}
async function catalog() {
  try { return await loadCatalog(); }
  catch (error) { throw error instanceof PortalTargetError ? error : new PortalTargetError('portal-profile-file-unavailable', 503); }
}
/** Internal operator catalog capture. Runtime credentials must never be serialized or exposed by routes. */
export const capturePortalCatalog = catalog;
type Change = PortalTargetChange & { at: string; requestSha256: string; profile: PortalProfile; verifiedActor?: VerifiedActor };
type Selection = { schemaVersion: typeof version; jobId: string; choices: Record<PortalKind, PortalChoice | null>; changes: Change[] };
const empty = (jobId: string): Selection => ({ schemaVersion: version, jobId, choices: { ckan: null, piveau: null }, changes: [] });
const stateRevision = (state: Selection) => digest(JSON.stringify(state));
const stateFile = (jobDir: string) => path.join(jobDir, 'connectors', 'portal-target-selection.json');
async function readSelectionFile(jobDir: string, jobId: string) {
  if (!portalChangeId(jobId)) throw new PortalTargetError('portal-target-job-invalid', 400);
  await requireArchiveDirectory(jobDir);
  try { await requireArchiveDirectory(path.join(jobDir, 'connectors')); }
  catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return empty(jobId); throw error; }
  let value: unknown;
  try { const file = stateFile(jobDir); if ((await lstat(file)).nlink !== 1) throw new PortalTargetError('portal-target-state-unsafe', 503); value = (await readArchiveJson(file, limits.stateBytes)).value; }
  catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return empty(jobId); throw error; }
  if (!object(value) || !exact(value, ['schemaVersion', 'jobId', 'choices', 'changes']) || value.schemaVersion !== version || value.jobId !== jobId || !Array.isArray(value.changes) || value.changes.length > limits.changes) throw new PortalTargetError('portal-target-state-invalid', 503);
  let rebuilt = empty(jobId); const ids = new Set<string>();
  for (const raw of value.changes) {
    if (!object(raw) || !exact(raw, ['changeId', 'expectedRevision', 'catalogRevision', 'kind', 'profileId', 'configurationSha256', 'actor', 'rationale', 'confirmed', 'at', 'requestSha256', 'profile', 'verifiedActor'])) throw new PortalTargetError('portal-target-state-invalid', 503);
    const { at, requestSha256, profile: preserved, verifiedActor, ...request } = raw;
    if (!isPortalTargetChange(request) || ids.has(request.changeId) || request.expectedRevision !== stateRevision(rebuilt) || requestSha256 !== digest(portalTargetChangeContent(request))
      || !isPortalProfile(preserved) || preserved.id !== request.profileId || preserved.kind !== request.kind || preserved.configurationSha256 !== request.configurationSha256
      || preserved.configurationSha256 !== digest(portalProfileContent(preserved))
      || typeof at !== 'string' || at.length > 40 || !Number.isFinite(Date.parse(at)) || verifiedActor !== undefined && (!isVerifiedActor(verifiedActor) || request.actor !== principalActor(verifiedActor))) throw new PortalTargetError('portal-target-state-invalid', 503);
    ids.add(request.changeId);
    const change: Change = { ...request, at, requestSha256: requestSha256 as string, profile: preserved, ...(verifiedActor ? { verifiedActor: verifiedActor as VerifiedActor } : {}) };
    rebuilt = { ...rebuilt, choices: { ...rebuilt.choices, [request.kind]: { profileId: request.profileId, configurationSha256: request.configurationSha256 } }, changes: [...rebuilt.changes, change] };
  }
  if (JSON.stringify(value.choices) !== JSON.stringify(rebuilt.choices)) throw new PortalTargetError('portal-target-state-invalid', 503);
  return rebuilt;
}
async function readSelection(jobDir: string, jobId: string) {
  try { return await readSelectionFile(jobDir, jobId); }
  catch (error) { throw error instanceof PortalTargetError ? error : new PortalTargetError('portal-target-state-unavailable', 503); }
}
function observe(jobId: string, current: Selection, options: Awaited<ReturnType<typeof catalog>>, result: PortalTargetsObservation['result'] = null) {
  const value: PortalTargetsObservation = { schemaVersion: version, jobId, observedAt: new Date().toISOString(), revision: '', catalogRevision: options.revision, profiles: options.profiles,
    selectionRevision: stateRevision(current), choices: current.choices, changes: current.changes.length,
    recent: current.changes.slice(-limits.visibleChanges).reverse().map(c => ({ changeId: c.changeId, at: c.at, kind: c.kind, profileId: c.profileId,
      configurationSha256: c.configurationSha256, label: c.profile.label, target: c.profile.target, actor: c.actor, rationale: c.rationale, requestSha256: c.requestSha256 })), result,
    scope: { portalRequests: false, credentialsIncluded: false, metadataEdited: false, approvalsGranted: false, monitoring: 'default-environment-only' } };
  value.revision = digest(portalTargetsContent(value));
  if (!isPortalTargetsObservation(value) || Buffer.byteLength(JSON.stringify(value)) > limits.responseBytes) throw new PortalTargetError('portal-target-observation-invalid', 503); return value;
}
/** Internal caller owns the metadata lock. No remote requests or writes. */
export const readPortalTargetsFromLockedJob = async (jobDir: string, jobId: string) => observe(jobId, await readSelection(jobDir, jobId), await catalog());
export const readPortalTargets = (jobDir: string, jobId: string) => withMetadataLock(jobDir, () => readPortalTargetsFromLockedJob(jobDir, jobId));
/** One atomic state/history replacement. Same ID/intent reconciles; it never restores an earlier choice. */
export const changePortalTarget = (jobDir: string, jobId: string, input: unknown, verifiedActor?: VerifiedActor, guard?: () => void,
  audit?: (change: Change) => Promise<unknown>) => withMetadataLock(jobDir, async () => {
  if (!isPortalTargetChange(input)) throw new PortalTargetError('portal-target-request-invalid', 400);
  const request = { ...input, actor: input.actor.trim(), rationale: input.rationale.trim() }, requestSha256 = digest(portalTargetChangeContent(request));
  if (authMode() === 'principals' && (!isVerifiedActor(verifiedActor) || request.actor !== principalActor(verifiedActor))) throw new PortalTargetError('portal-target-personal-identity-required', 403);
  const current = await readSelection(jobDir, jobId), options = await catalog(), previous = current.changes.find(c => c.changeId === request.changeId);
  if (previous) {
    if (previous.requestSha256 !== requestSha256) throw new PortalTargetError('portal-target-change-conflict');
    return observe(jobId, current, options, { changeId: request.changeId, requestSha256, reused: true, auditRecorded: null });
  }
  if (request.expectedRevision !== stateRevision(current) || request.catalogRevision !== options.revision) throw new PortalTargetError('portal-target-revision-conflict');
  const selected = options.profiles.find(p => p.id === request.profileId && p.kind === request.kind);
  if (!selected?.complete || selected.configurationSha256 !== request.configurationSha256) throw new PortalTargetError('portal-target-profile-unavailable');
  if (current.changes.length >= limits.changes) throw new PortalTargetError('portal-target-history-limit', 413);
  guard?.();
  const change: Change = { ...request, at: new Date().toISOString(), requestSha256, profile: structuredClone(selected), ...(verifiedActor ? { verifiedActor } : {}) };
  const next: Selection = { ...current, choices: { ...current.choices, [request.kind]: { profileId: request.profileId, configurationSha256: request.configurationSha256 } }, changes: [...current.changes, change] };
  if (Buffer.byteLength(JSON.stringify(next)) > limits.stateBytes) throw new PortalTargetError('portal-target-history-limit', 413);
  await markPackageStale(jobDir, 'Portal target selection changed');
  await mkdir(path.join(jobDir, 'connectors'), { recursive: true }); await requireArchiveDirectory(path.join(jobDir, 'connectors'));
  await writeDurableJson(stateFile(jobDir), next);
  let auditRecorded = false; if (audit) { try { await audit(change); auditRecorded = true; } catch { /* Original selection/history is already committed. */ } }
  return observe(jobId, next, options, { changeId: request.changeId, requestSha256, reused: false, auditRecorded });
});
async function resolve(jobDir: string, kind: PortalKind) {
  const jobId = path.basename(path.dirname(jobDir)), state = await readSelection(jobDir, jobId), choice = state.choices[kind];
  if (!choice) return null; // Existing unselected jobs keep their original environment behavior without reading an optional catalog file.
  const options = await catalog(), selected = options.entries.find(e => e.profile.id === choice.profileId && e.profile.kind === kind);
  if (!selected?.profile.complete || selected.profile.configurationSha256 !== choice.configurationSha256) throw new PortalTargetError('portal-target-profile-changed');
  const binding: PortalTargetBinding = { ...choice, selectionRevision: stateRevision(state), label: selected.profile.label };
  return { ...selected, binding };
}
/** Internal already-locked source callers only; secrets never leave this result through a public route. */
export async function resolveCkanTarget(jobDir: string, legacy: PortalCkanSettings) { const value = await resolve(jobDir, 'ckan'); return value ? { settings: value.ckan!, binding: value.binding } : { settings: legacy, binding: undefined }; }
export async function resolvePiveauTarget(jobDir: string, legacy: PortalPiveauSettings) { const value = await resolve(jobDir, 'piveau'); return value ? { settings: value.piveau!, binding: value.binding } : { settings: legacy, binding: undefined }; }
export const portalLicenseId = (settings: PortalCkanSettings, uri: string | null) => uri ? settings.licenseMappings?.find(m => m.uri === uri)?.id ?? (settings.licenseUri === uri ? settings.licenseId : '') : '';
