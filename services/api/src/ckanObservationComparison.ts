import { CKAN_OBSERVATION_FIELDS as fields, CKAN_OBSERVATION_LIMITS as limits, CKAN_OBSERVATION_PATHS as paths, ckanObservationUrl,
  type CkanObservation, type CkanObservedResource, type createCkanMetadataPayload } from '@sodpub/core';
type Payload = ReturnType<typeof createCkanMetadataPayload>;
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const id = (v: unknown): v is string => typeof v === 'string' && !!v.trim() && v.length <= 2000 && !/[\u0000-\u001f\u007f]/.test(v);
type Comparison = { package: NonNullable<CkanObservation['package']>; resources: CkanObservedResource[]; links: CkanObservation['links']; csvUrl: string | null };
/** Strict owned-field/resource comparison; never infer byte equality from CKAN size/hash metadata. */
export function compareCkanObservation(expected: Payload | null, jobId: string, remote: unknown, allowedOrigins: ReadonlySet<string>, recordName?: string): Comparison {
  if (!object(remote) || !id(remote.id) || !id(remote.name) || !Array.isArray(remote.resources) || remote.resources.length > limits.resources
    || !remote.resources.every(object) || !Array.isArray(remote.extras) || remote.extras.length > limits.extras || !remote.extras.every(object)) throw new Error('ckan-observation-response-invalid');
  const resources = remote.resources, extras = remote.extras;
  const extraValues = (key: string) => extras.filter(e => e.key === key);
  const ownJob = extraValues('sodpub_job_id');
  const owner = expected?.packageCreateOrUpdate.owner_org;
  const ownerKnown = typeof owner === 'string' && !!owner && typeof remote.owner_org === 'string';
  const ownerMatches = ownerKnown && (remote.owner_org === owner || object(remote.organization) && remote.organization.name === owner);
  const binding = remote.name !== (expected?.packageCreateOrUpdate.name ?? recordName ?? 'sodpub-' + jobId) || ownJob.length === 1 && typeof ownJob[0].value === 'string' && ownJob[0].value !== jobId || ownerKnown && !ownerMatches
    ? 'different' as const : ownJob.length === 1 && ownJob[0].value === jobId && ownerMatches ? 'matched' as const : 'unavailable' as const;
  const expectedExtras = new Map(expected?.packageCreateOrUpdate.extras.map(e => [e.key, e.value]) ?? []);
  const compared = fields.map(field => {
    let status: 'matched' | 'different' | 'unavailable' = 'unavailable';
    if (expected) {
      const own = expected.packageCreateOrUpdate;
      if (field.startsWith('sodpub_')) {
        const matches = extraValues(field);
        if (matches.length === 1 && typeof matches[0].value === 'string' && expectedExtras.has(field)) status = matches[0].value === expectedExtras.get(field) ? 'matched' : 'different';
        else if (matches.length === 0 && expectedExtras.has(field)) status = 'different';
      } else if (field === 'tags') {
        if (Array.isArray(remote.tags) && remote.tags.length <= limits.tags && remote.tags.every(t => object(t) && typeof t.name === 'string' && t.name.length <= 100)) {
          const names = remote.tags.map(t => (t as { name: string }).name), unique = [...new Set(names)].sort();
          if (names.length === unique.length) status = JSON.stringify(unique) === JSON.stringify(own.tags.map(t => t.name).sort()) ? 'matched' : 'different';
        }
      } else if (field === 'owner_org') {
        if (own.owner_org !== null && typeof remote.owner_org === 'string') status = remote.owner_org === own.owner_org
          || object(remote.organization) && remote.organization.name === own.owner_org ? 'matched' : 'different';
      } else {
        const value = own[field as keyof typeof own];
        if (typeof value === 'string' && (typeof remote[field] === 'string' || remote[field] === null && ['url', 'maintainer', 'maintainer_email', 'license_id'].includes(field)))
          status = (remote[field] ?? '') === value ? 'matched' : 'different';
      }
    }
    return { field, status };
  });
  let csvUrl: string | null = null;
  const observed: CkanObservedResource[] = paths.map(localPath => {
    const matches = resources.filter(r => r.sodpub_path === localPath);
    const blank: CkanObservedResource = { path: localPath, binding: matches.length === 0 ? 'missing' : matches.length > 1 ? 'ambiguous' : 'invalid', remoteId: null,
      metadata: 'unavailable', differentFields: [], urlState: 'missing', url: null };
    if (matches.length !== 1 || !id(matches[0].id) || resources.filter(r => r.id === matches[0].id).length !== 1) return blank;
    const row = matches[0], local = expected?.resources.find(r => r.localPath === localPath);
    const differentFields: CkanObservedResource['differentFields'] = [];
    let complete = Boolean(local);
    for (const field of ['name', 'description', 'format', 'mimetype'] as const) {
      if (typeof row[field] !== 'string' || row[field].length > 2000) complete = false;
      else if (local && row[field] !== local[field]) differentFields.push(field);
    }
    const url = ckanObservationUrl(row.url) ? new URL(row.url).href : null;
    const urlState = row.url === null || row.url === undefined || row.url === '' ? 'missing' : !url ? 'invalid' : allowedOrigins.has(new URL(url).origin) ? 'permitted' : 'origin-not-permitted';
    if (localPath === paths[0] && urlState === 'permitted') csvUrl = url;
    return { path: localPath, binding: 'matched', remoteId: row.id as string, metadata: complete ? differentFields.length ? 'different' : 'matched' : 'unavailable',
      differentFields: complete ? differentFields : [], urlState, url };
  });
  const linkEntries: NonNullable<CkanObservation['links']>['entries'] = (expected?.linkResources ?? []).map(link => {
    const matches = resources.filter(r => r.sodpub_distribution_id === link.distributionId);
    const blank = { distributionId: link.distributionId, status: (matches.length === 0 ? 'missing' : matches.length > 1 ? 'ambiguous' : 'invalid') as 'missing' | 'ambiguous' | 'invalid', remoteId: null, differentFields: [] };
    if (matches.length !== 1 || !id(matches[0].id) || resources.filter(r => r.id === matches[0].id).length !== 1 || matches[0].sodpub_path || matches[0].url_type === 'upload') return blank;
    const row = matches[0], keys = ['name', 'description', 'format', 'mimetype', 'url'] as const;
    if (keys.some(k => typeof row[k] !== 'string' || (row[k] as string).length > 2000)) return blank;
    const differentFields = keys.filter(k => row[k] !== link[k]);
    return { distributionId: link.distributionId, status: differentFields.length ? 'different' as const : 'matched' as const, remoteId: row.id as string, differentFields };
  });
  const links = expected ? { entries: linkEntries, unselected: resources.filter(r => typeof r.sodpub_distribution_id === 'string' && r.sodpub_distribution_id.trim()
    && !expected.linkResources.some(l => l.distributionId === r.sodpub_distribution_id)).length } : null;
  return { package: { remoteId: remote.id, binding, fields: compared, ignoredExtras: extras.filter(e => !fields.includes(e.key as typeof fields[number])).length,
    otherResources: resources.filter(r => !paths.includes(r.sodpub_path as typeof paths[number])).length }, resources: observed, links, csvUrl };
}
