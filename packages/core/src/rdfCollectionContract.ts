import { isComposedRdfJobId } from './composedRdfContract.js';
import { COMPOSED_RDF_BUNDLE_LIMITS, isComposedRdfBundleHash, isComposedRdfBundleInspection, type ComposedRdfBundleInspection } from './composedRdfBundleContract.js';

export const RDF_COLLECTION_VERSION = 'sodpub-rdf-collection-1';
export const RDF_COLLECTION_LIMITS = { members: 8, bytes: 32 * 1024 * 1024, manifestBytes: 128 * 1024 } as const;
export type RdfCollectionSelection = { revision: string; receiptSha256: string }[];
export type RdfCollectionManifest = {
  schemaVersion: typeof RDF_COLLECTION_VERSION; jobId: string;
  members: { path: string; revision: string; receiptSha256: string; bundleSha256: string; bytes: number }[];
  semantics: { sourceStatus: 'historical-not-revalidated'; approval: 'not-granted'; graphMerge: 'not-performed'; signature: 'not-provided' };
};
export type RdfCollectionInspection = {
  schemaVersion: 'sodpub-rdf-collection-inspection-1'; jobId: string; bytes: number; collectionSha256: string; manifestSha256: string;
  manifest: RdfCollectionManifest; members: ComposedRdfBundleInspection[];
  verification: { layout: 'stored-zip-checked'; members: 'individually-checked'; expectedCollection: 'matched' | 'not-provided';
    sourceStatus: 'historical-not-revalidated'; authenticity: 'not-attested' };
};
export const rdfCollectionMemberPath = (index: number) => 'compositions/' + String(index + 1).padStart(3, '0') + '.zip';
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const keys = (v: Record<string, unknown>, names: string[]) => Object.keys(v).length === names.length && names.every(name => Object.hasOwn(v, name));
export function normalizeRdfCollectionSelection(value: unknown): RdfCollectionSelection {
  if (!Array.isArray(value) || value.length < 2 || value.length > RDF_COLLECTION_LIMITS.members
    || !value.every(item => object(item) && keys(item, ['revision', 'receiptSha256']) && isComposedRdfBundleHash(item.revision) && isComposedRdfBundleHash(item.receiptSha256))
    || new Set(value.map(item => item.revision)).size !== value.length) throw new Error('Invalid collection selection');
  return value.map(item => ({ revision: item.revision as string, receiptSha256: item.receiptSha256 as string }))
    .sort((a, b) => a.revision < b.revision ? -1 : a.revision > b.revision ? 1 : 0);
}
export function isRdfCollectionManifest(v: unknown): v is RdfCollectionManifest {
  if (!object(v) || !keys(v, ['schemaVersion', 'jobId', 'members', 'semantics']) || v.schemaVersion !== RDF_COLLECTION_VERSION || !isComposedRdfJobId(v.jobId)
    || !Array.isArray(v.members)) return false;
  try {
    const selection = normalizeRdfCollectionSelection(v.members.map(item => ({ revision: item?.revision, receiptSha256: item?.receiptSha256 })));
    if (!v.members.every((item, index) => object(item) && keys(item, ['path', 'revision', 'receiptSha256', 'bundleSha256', 'bytes'])
      && item.path === rdfCollectionMemberPath(index) && item.revision === selection[index].revision && isComposedRdfBundleHash(item.bundleSha256)
      && Number.isSafeInteger(item.bytes) && Number(item.bytes) > 0 && Number(item.bytes) <= COMPOSED_RDF_BUNDLE_LIMITS.bytes)) return false;
  } catch { return false; }
  return object(v.semantics) && keys(v.semantics, ['sourceStatus', 'approval', 'graphMerge', 'signature'])
    && v.semantics.sourceStatus === 'historical-not-revalidated' && v.semantics.approval === 'not-granted'
    && v.semantics.graphMerge === 'not-performed' && v.semantics.signature === 'not-provided';
}
export function isRdfCollectionInspection(v: unknown): v is RdfCollectionInspection {
  if (!object(v) || !keys(v, ['schemaVersion', 'jobId', 'bytes', 'collectionSha256', 'manifestSha256', 'manifest', 'members', 'verification'])
    || v.schemaVersion !== 'sodpub-rdf-collection-inspection-1' || !isRdfCollectionManifest(v.manifest) || v.jobId !== v.manifest.jobId
    || !isComposedRdfBundleHash(v.collectionSha256) || !isComposedRdfBundleHash(v.manifestSha256)
    || !Number.isSafeInteger(v.bytes) || Number(v.bytes) < 1 || Number(v.bytes) > RDF_COLLECTION_LIMITS.bytes
    || !Array.isArray(v.members) || v.members.length !== v.manifest.members.length) return false;
  const manifest = v.manifest;
  if (Number(v.bytes) <= manifest.members.reduce((sum, item) => sum + item.bytes, 0)) return false;
  if (!v.members.every((item, index) => isComposedRdfBundleInspection(item) && item.jobId === v.jobId && item.entry.revision === manifest.members[index].revision
    && item.entry.receiptSha256 === manifest.members[index].receiptSha256 && item.bundleSha256 === manifest.members[index].bundleSha256 && item.bytes === manifest.members[index].bytes
    && item.verification.expectedReceipt === 'matched' && item.verification.expectedBundle === 'matched')) return false;
  return object(v.verification) && keys(v.verification, ['layout', 'members', 'expectedCollection', 'sourceStatus', 'authenticity'])
    && v.verification.layout === 'stored-zip-checked' && v.verification.members === 'individually-checked'
    && ['matched', 'not-provided'].includes(String(v.verification.expectedCollection))
    && v.verification.sourceStatus === 'historical-not-revalidated' && v.verification.authenticity === 'not-attested';
}

/** A separate format keeps existing single-anchor collections byte-compatible. */
export const RDF_MULTI_ANCHOR_COLLECTION_VERSION = 'sodpub-rdf-multi-anchor-collection-1';
export type RdfMultiAnchorCollectionSelection = { jobId: string; revision: string; receiptSha256: string }[];
export type RdfMultiAnchorCollectionManifest = {
  schemaVersion: typeof RDF_MULTI_ANCHOR_COLLECTION_VERSION; jobIds: string[];
  members: (RdfCollectionManifest['members'][number] & { jobId: string })[];
  semantics: RdfCollectionManifest['semantics'];
};
export type RdfMultiAnchorCollectionInspection = Omit<RdfCollectionInspection, 'schemaVersion' | 'jobId' | 'manifest'> & {
  schemaVersion: 'sodpub-rdf-multi-anchor-collection-inspection-1'; jobIds: string[]; manifest: RdfMultiAnchorCollectionManifest;
};
export type PortableRdfCollectionInspection = RdfCollectionInspection | RdfMultiAnchorCollectionInspection;
export function normalizeRdfMultiAnchorCollectionSelection(value: unknown): RdfMultiAnchorCollectionSelection {
  if (!Array.isArray(value) || value.length < 2 || value.length > RDF_COLLECTION_LIMITS.members
    || !value.every(item => object(item) && keys(item, ['jobId', 'revision', 'receiptSha256']) && isComposedRdfJobId(item.jobId)
      && isComposedRdfBundleHash(item.revision) && isComposedRdfBundleHash(item.receiptSha256))
    || new Set(value.map(item => item.jobId)).size < 2
    || new Set(value.map(item => item.jobId + '/' + item.revision)).size !== value.length) throw new Error('Invalid multi-anchor collection selection');
  return value.map(item => ({ jobId: item.jobId as string, revision: item.revision as string, receiptSha256: item.receiptSha256 as string }))
    .sort((a, b) => a.jobId < b.jobId ? -1 : a.jobId > b.jobId ? 1 : a.revision < b.revision ? -1 : a.revision > b.revision ? 1 : 0);
}
export function isRdfMultiAnchorCollectionManifest(v: unknown): v is RdfMultiAnchorCollectionManifest {
  if (!object(v) || !keys(v, ['schemaVersion', 'jobIds', 'members', 'semantics']) || v.schemaVersion !== RDF_MULTI_ANCHOR_COLLECTION_VERSION
    || !Array.isArray(v.jobIds) || !Array.isArray(v.members)) return false;
  try {
    const selection = normalizeRdfMultiAnchorCollectionSelection(v.members.map(item => ({ jobId: item?.jobId, revision: item?.revision, receiptSha256: item?.receiptSha256 })));
    if (JSON.stringify(v.jobIds) !== JSON.stringify([...new Set(selection.map(item => item.jobId))])
      || !v.members.every((item, index) => object(item) && keys(item, ['path', 'jobId', 'revision', 'receiptSha256', 'bundleSha256', 'bytes'])
        && item.path === rdfCollectionMemberPath(index) && item.jobId === selection[index].jobId && item.revision === selection[index].revision
        && isComposedRdfBundleHash(item.bundleSha256) && Number.isSafeInteger(item.bytes) && Number(item.bytes) > 0 && Number(item.bytes) <= COMPOSED_RDF_BUNDLE_LIMITS.bytes)) return false;
  } catch { return false; }
  return object(v.semantics) && keys(v.semantics, ['sourceStatus', 'approval', 'graphMerge', 'signature'])
    && v.semantics.sourceStatus === 'historical-not-revalidated' && v.semantics.approval === 'not-granted'
    && v.semantics.graphMerge === 'not-performed' && v.semantics.signature === 'not-provided';
}
export function isRdfMultiAnchorCollectionInspection(v: unknown): v is RdfMultiAnchorCollectionInspection {
  if (!object(v) || !keys(v, ['schemaVersion', 'jobIds', 'bytes', 'collectionSha256', 'manifestSha256', 'manifest', 'members', 'verification'])
    || v.schemaVersion !== 'sodpub-rdf-multi-anchor-collection-inspection-1' || !isRdfMultiAnchorCollectionManifest(v.manifest)
    || JSON.stringify(v.jobIds) !== JSON.stringify(v.manifest.jobIds)
    || !isComposedRdfBundleHash(v.collectionSha256) || !isComposedRdfBundleHash(v.manifestSha256)
    || !Number.isSafeInteger(v.bytes) || Number(v.bytes) < 1 || Number(v.bytes) > RDF_COLLECTION_LIMITS.bytes
    || !Array.isArray(v.members) || v.members.length !== v.manifest.members.length) return false;
  const manifest = v.manifest;
  if (Number(v.bytes) <= manifest.members.reduce((sum, item) => sum + item.bytes, 0)
    || !v.members.every((item, index) => isComposedRdfBundleInspection(item) && item.jobId === manifest.members[index].jobId
      && item.entry.revision === manifest.members[index].revision && item.entry.receiptSha256 === manifest.members[index].receiptSha256
      && item.bundleSha256 === manifest.members[index].bundleSha256 && item.bytes === manifest.members[index].bytes
      && item.verification.expectedReceipt === 'matched' && item.verification.expectedBundle === 'matched')) return false;
  return object(v.verification) && keys(v.verification, ['layout', 'members', 'expectedCollection', 'sourceStatus', 'authenticity'])
    && v.verification.layout === 'stored-zip-checked' && v.verification.members === 'individually-checked'
    && ['matched', 'not-provided'].includes(String(v.verification.expectedCollection))
    && v.verification.sourceStatus === 'historical-not-revalidated' && v.verification.authenticity === 'not-attested';
}
