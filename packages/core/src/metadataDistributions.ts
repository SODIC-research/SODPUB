/** Explicit descriptions of externally hosted representations. No upload, URL probe or equivalence inference. */
export const METADATA_DISTRIBUTIONS_VERSION = 'sodpub-metadata-distributions-1' as const;
export const METADATA_DISTRIBUTION_LIMITS = { entries: 5, title: 200, description: 1000, url: 2000, bytes: 64 * 1024 } as const;
// Codes observed in the retained official file-type vocabulary (vocab-9.rdf).
export const METADATA_DISTRIBUTION_FORMATS = { CSV: 'text/csv', JSON: 'application/json', RDF_TURTLE: 'text/turtle',
  JSON_LD: 'application/ld+json', RDF_N_QUADS: 'application/n-quads', GEOJSON: 'application/geo+json' } as const;
export type MetadataDistributionForm = { id: string; title: string; description: string; url: string; format: string };
export type MetadataDistribution = Omit<MetadataDistributionForm, 'format'> & { format: keyof typeof METADATA_DISTRIBUTION_FORMATS };
export type MetadataDistributionOptions = { additionalDistributions?: MetadataDistribution[] };
export type MetadataDistributionLink = { distributionId: string; name: string; description: string; format: MetadataDistribution['format']; mimetype: string; url: string };
export function isMetadataDistributionLinks(value: unknown): value is MetadataDistributionLink[] {
  try {
    if (!Array.isArray(value) || value.some(v => !v || typeof v !== 'object' || Object.keys(v).length !== 6)) return false;
    const normalized = normalizeAdditionalDistributions(value.map(v => ({ id: v.distributionId, title: v.name, description: v.description, format: v.format, url: v.url })));
    return value.every((entry,index) => { const d = normalized[index]; return entry.distributionId === d.id && entry.name === d.title && entry.description === d.description
      && entry.format === d.format && entry.mimetype === METADATA_DISTRIBUTION_FORMATS[d.format] && entry.url === d.url; });
  } catch { return false; }
}
const rawSchema = { type: 'object', additionalProperties: false, required: ['id', 'title', 'description', 'url', 'format'], properties: {
  id: { type: 'string', format: 'uuid', pattern: '^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$' },
  title: { type: 'string', maxLength: 200 }, description: { type: 'string', maxLength: 1000 }, url: { type: 'string', maxLength: 2000 }, format: { type: 'string', maxLength: 40 } } };
export const metadataDistributionSchemas = {
  MetadataDistributionForm: rawSchema,
  MetadataDistribution: { ...rawSchema, properties: { ...rawSchema.properties, title: { ...rawSchema.properties.title, minLength: 1, pattern: '\\S' },
    url: { ...rawSchema.properties.url, format: 'uri', description: 'Canonical absolute HTTP(S), without credentials, query or fragment. No availability/byte/equivalence claim.' },
    format: { enum: Object.keys(METADATA_DISTRIBUTION_FORMATS) } }, description: 'Explicit representation of the same dataset, inheriting its reviewed license. Stable ID; max five distinct IDs/URLs and 64 KiB normalized JSON. Omission preserves saved entries, [] clears local metadata. Existing CKAN links remain until separately managed.' }
};
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const uuid = (v: unknown) => typeof v === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(v);
export function isMetadataDistributionForm(v: unknown): v is MetadataDistributionForm[] {
  return Array.isArray(v) && v.length <= METADATA_DISTRIBUTION_LIMITS.entries && new Set(v.map(e => e?.id)).size === v.length
    && v.every(e => object(e) && Object.keys(e).length === 5 && uuid(e.id)
      && [['title', 200], ['description', 1000], ['url', 2000], ['format', 40]].every(([k,n]) => typeof e[k as string] === 'string' && (e[k as string] as string).length <= Number(n)));
}
export function normalizeAdditionalDistributions(value: unknown, primaryUrl?: string): MetadataDistribution[] {
  if (value === undefined) return [];
  if (!isMetadataDistributionForm(value)) throw new Error('metadataDistributions.invalid');
  const normalizedUrl = (text: string) => {
    if (!text || /[\s\u0000-\u001f\u007f]/.test(text)) throw new Error('metadataDistributions.urlInvalid');
    let url: URL; try { url = new URL(text); } catch { throw new Error('metadataDistributions.urlInvalid'); }
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.href.includes('?') || url.href.includes('#') || url.href.length > 2000) throw new Error('metadataDistributions.urlInvalid');
    return url.href;
  };
  const urls = new Set<string>();
  if (primaryUrl) { try { urls.add(normalizedUrl(primaryUrl)); } catch { /* Primary local/legacy URL keeps its existing policy. */ } }
  const result = value.map(entry => {
    if (!entry.title.trim() || /[\u0000-\u001f\u007f]/.test(entry.title) || !Object.hasOwn(METADATA_DISTRIBUTION_FORMATS, entry.format)) throw new Error('metadataDistributions.invalid');
    const url = normalizedUrl(entry.url); if (urls.has(url)) throw new Error('metadataDistributions.duplicateUrl'); urls.add(url);
    return { id: entry.id, title: entry.title.trim(), description: entry.description, url, format: entry.format as MetadataDistribution['format'] };
  }).sort((a,b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  if (new TextEncoder().encode(JSON.stringify(result)).length > METADATA_DISTRIBUTION_LIMITS.bytes) throw new Error('metadataDistributions.invalid');
  return result;
}
