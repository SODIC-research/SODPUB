const hash = { type: 'string', pattern: '^[a-f0-9]{64}$' }, uuid = { type: 'string', pattern: '^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$' };
const object = (properties: Record<string, unknown>, optional: string[] = []) => ({ type: 'object', additionalProperties: false,
  required: Object.keys(properties).filter(key => !optional.includes(key)), properties });
const ref = (name: string) => ({ $ref: '#/components/schemas/' + name });
const text = (maxLength: number) => ({ type: 'string', minLength: 1, maxLength });
const selection = { type: 'array', minItems: 2, maxItems: 8, uniqueItems: true, items: object({ jobId: uuid, revision: hash, receiptSha256: hash }),
  description: 'Two to eight exact historical anchor/revision/receipt tuples, unique by anchor/revision and canonicalized by anchor/revision. One or multiple anchors; existing versioned portable format is chosen accordingly.' };
const preview = object({ schemaVersion: { const: 'sodpub-rdf-collection-retention-preview-1' }, revision: hash, entries: ref('RetainedCollectionSelection'),
  format: { enum: ['sodpub-rdf-collection-1', 'sodpub-rdf-multi-anchor-collection-1'] }, collectionSha256: hash, manifestSha256: hash,
  bytes: { type: 'integer', minimum: 1, maximum: 32 * 1024 * 1024 }, semantics: object({ sourceStatus: { const: 'historical-not-revalidated' }, approval: { const: 'not-granted' }, graphMerge: { const: 'not-performed' }, signature: { const: 'not-provided' } }) });
export const retainedCollectionSchemas = {
  RetainedCollectionSelection: selection,
  RetainedCollectionPreview: preview,
  RetainedCollectionRequest: object({ collectionId: uuid, entries: ref('RetainedCollectionSelection'), previewRevision: hash,
    title: text(200), actor: text(200), rationale: text(2000), confirmed: { const: true } }),
  RetainedCollectionReceipt: object({ schemaVersion: { const: 'sodpub-rdf-collection-receipt-1' }, collectionId: uuid, createdAt: { type: 'string', format: 'date-time' },
    title: text(200), actor: text(200), rationale: text(2000), identityMode: { enum: ['local', 'shared-token', 'principals'] }, verifiedActor: ref('VerifiedActor'),
    requestSha256: hash, preview: ref('RetainedCollectionPreview'), retention: { const: 'application-append-only' } }, ['verifiedActor']),
  RetainedCollectionDetail: object({ schemaVersion: { const: 'sodpub-rdf-collection-detail-1' }, receipt: ref('RetainedCollectionReceipt'), receiptSha256: hash }),
  RetainedCollectionResult: object({ schemaVersion: { const: 'sodpub-rdf-collection-retained-1' }, receipt: ref('RetainedCollectionReceipt'), receiptSha256: hash,
    alreadyRetained: { type: 'boolean' }, auditRecorded: { type: ['boolean', 'null'], description: 'Separate post-commit audit result. Null means existing exact record reused; false does not undo retention or authorize repeating the action.' } }),
  RetainedCollectionHistory: object({ schemaVersion: { const: 'sodpub-rdf-collection-history-1' }, observedAt: { type: 'string', format: 'date-time' }, limit: { const: 20 },
    entries: { type: 'array', maxItems: 20, items: { oneOf: [object({ collectionId: uuid, status: { const: 'damaged' } }), object({ collectionId: uuid, status: { const: 'verified' },
      title: text(200), actor: text(200), identity: { enum: ['asserted', 'authenticated'] }, createdAt: { type: 'string', format: 'date-time' }, receiptSha256: hash, preview: ref('RetainedCollectionPreview') })] } },
    incomplete: { type: 'array', maxItems: 20, uniqueItems: true, items: uuid, description: 'Partial IDs, disjoint from committed IDs. Committed and partial entries together are capped at twenty; no truncation or automatic deletion.' } }),
  RetainedCollectionAttempt: { oneOf: [object({ schemaVersion: { const: 'sodpub-rdf-collection-attempt-1' }, collectionId: uuid,
    state: { enum: ['retained', 'partial-complete'] }, detail: ref('RetainedCollectionDetail') }), object({ schemaVersion: { const: 'sodpub-rdf-collection-attempt-1' }, collectionId: uuid,
    state: { enum: ['absent', 'partial-incomplete', 'damaged'] }, detail: { type: 'null' } })] }
};
export function retainedCollectionRequest(path: string) {
  const schema = path.endsWith('/preview') ? object({ entries: ref('RetainedCollectionSelection') })
    : path.endsWith('/finalize') ? object({ receiptSha256: hash, requestSha256: hash, actor: text(200), rationale: text(2000), confirmed: { const: true } }) : ref('RetainedCollectionRequest');
  return { required: true, content: { 'application/json': { schema } } };
}
export function retainedCollectionResponse(method: string, path: string) {
  if (!path.startsWith('/api/rdf-collections')) return undefined;
  return path.endsWith('/preview') ? 'RetainedCollectionPreview' : path.endsWith('/attempt') ? 'RetainedCollectionAttempt'
    : path.endsWith('/receipt') ? 'RetainedCollectionReceipt' : method === 'POST' ? 'RetainedCollectionResult'
    : path === '/api/rdf-collections' ? 'RetainedCollectionHistory' : path.endsWith('/download') ? undefined : 'RetainedCollectionDetail';
}
