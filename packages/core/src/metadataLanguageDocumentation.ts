import { METADATA_LANGUAGE_LIMITS as limits } from './metadataLanguages.js';
import { METADATA_DRAFT_FIELDS } from './workbenchDrafts.js';
import { metadataDistributionSchemas } from './metadataDistributions.js';

const rawText = (maxLength: number) => ({ type: 'string', maxLength });
const translationText = (maxLength: number) => ({ ...rawText(maxLength), pattern: '^$|\\S' });
export const metadataLanguageSchemas = {
  ...metadataDistributionSchemas,
  MetadataTranslation: { type: 'object', additionalProperties: false, required: ['language'], properties: {
    language: { ...rawText(limits.tag), minLength: 2, description: 'Intl-supported BCP 47 language/script/region/variant tag. Canonicalized to lowercase; extensions/private use are refused. Tags must be unique after canonicalization and differ from metadataLanguage.' },
    title: translationText(limits.title), description: translationText(limits.description),
    keywords: { type: 'array', maxItems: limits.keywords, items: { ...rawText(limits.keyword), minLength: 1, pattern: '^(?![\\s\\S]*[\\r\\n])[\\s\\S]*\\S[\\s\\S]*$' } }
  }, anyOf: [
    { required: ['title'], properties: { title: { minLength: 1, pattern: '\\S' } } },
    { required: ['description'], properties: { description: { minLength: 1, pattern: '\\S' } } },
    { required: ['keywords'], properties: { keywords: { minItems: 1 } } }
  ], description: 'One or more explicitly authored dataset texts in one language. No automatic translation, completeness or semantic accuracy claim. Aggregate normalized language options are bounded to 64 KiB UTF-8 JSON.' },
  MetadataLanguageForm: { type: 'object', additionalProperties: false, required: ['primaryLanguage', 'translations'], properties: {
    primaryLanguage: rawText(limits.tag), translations: { type: 'array', maxItems: limits.translations, items: { type: 'object', additionalProperties: false,
      required: ['language', 'title', 'description', 'keywords'], properties: { language: rawText(limits.tag), title: rawText(limits.title),
        description: rawText(limits.description), keywords: rawText(limits.keywords * (limits.keyword + 2)) } } }
  }, description: 'Unfinished editor input. Invalid/duplicate/empty language choices and texts may be rescued without approval. Keywords are newline-separated; a fresh semantic check is required before metadata save. Older checkpoints may omit this optional extension and preserve the current saved language data when restored.' }
};

export function publicationMetadataUpdateRequest() {
  const nullable = new Set(['license', 'landingPage', 'contactPoint', 'contactEmail', 'contactUrl', 'contactTelephone', 'temporalCoverage', 'spatialCoverage', 'temporalStart', 'temporalEnd']);
  return { required: true, content: { 'application/json': { schema: { type: 'object', required: ['actor', 'rationale'], properties: {
    ...Object.fromEntries(METADATA_DRAFT_FIELDS.map(field => [field, ['keywords', 'themes'].includes(field)
      ? { oneOf: [{ type: 'array', items: { type: 'string' } }, { type: 'string' }] } : { type: nullable.has(field) ? ['string', 'null'] : 'string' }])),
    metadataLanguage: { type: ['string', 'null'], maxLength: limits.tag, description: 'Optional language tag for primary title, description and keywords. Null/empty clears it. Omission preserves the current value. This does not declare dataset content language or use the UI locale.' },
    translations: { type: 'array', maxItems: limits.translations, items: { $ref: '#/components/schemas/MetadataTranslation' }, description: 'Explicit full replacement of additional language variants; [] clears them. Omission preserves saved variants.' },
    additionalDistributions: { type: 'array', maxItems: 5, items: { $ref: '#/components/schemas/MetadataDistribution' }, description: 'Explicit full replacement of additional externally hosted dataset representations; [] clears local metadata. Same dataset/license assertion, no upload/probe. New materialization, validation and signoffs required.' },
    metadataDistributionsVersion: { const: 'sodpub-metadata-distributions-1', description: 'Required when saved or requested additional representations are nonempty, including their removal. Prevents an unaware older client from reviewing metadata/license changes that also affect these representations.' },
    reviewed: { type: 'boolean' }, actor: { type: 'string', minLength: 1 }, rationale: { type: 'string', minLength: 1 },
    draftRevision: { type: 'string', pattern: '^[a-f0-9]{64}$', description: 'Current exact draft SHA-256. Required when saved/requested additional representations are nonempty, including removal; conflicts return 409 without writing. Other legacy callers may omit it.' }
  }, description: 'Patch the reviewed publication metadata draft under the job lock. Additional language texts are validated before writes. Updates make official validation/signoffs stale and require a new evidence package; saving never publishes to a portal.' } } } };
}
