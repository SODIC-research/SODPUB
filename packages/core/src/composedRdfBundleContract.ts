import { COMPOSED_RDF_LIMITS } from './composedRdfContract.js';
import { COMPOSED_RDF_RETENTION_LIMITS, isComposedRdfRetainedEntry, type ComposedRdfRetainedEntry } from './composedRdfRetention.js';
import { isComposedRdfJobId } from './composedRdfContract.js';

export const COMPOSED_RDF_BUNDLE_VERSION = 'sodpub-composed-rdf-bundle-1';
export const COMPOSED_RDF_BUNDLE_LIMITS = { bytes: 18 * 1024 * 1024, manifestBytes: 128 * 1024, readmeBytes: 8192, files: 5 } as const;
export const COMPOSED_RDF_BUNDLE_PATHS = ['manifest.json', 'data/instances.nq', 'metadata/observation.json', 'provenance/receipt.json', 'README.txt'] as const;
export type ComposedRdfBundlePath = typeof COMPOSED_RDF_BUNDLE_PATHS[number];
export const COMPOSED_RDF_BUNDLE_FILE_LIMITS: Record<ComposedRdfBundlePath, number> = {
  'manifest.json': COMPOSED_RDF_BUNDLE_LIMITS.manifestBytes, 'data/instances.nq': COMPOSED_RDF_LIMITS.outputBytes,
  'metadata/observation.json': COMPOSED_RDF_LIMITS.previewBytes, 'provenance/receipt.json': COMPOSED_RDF_RETENTION_LIMITS.receiptBytes,
  'README.txt': COMPOSED_RDF_BUNDLE_LIMITS.readmeBytes
};
export const COMPOSED_RDF_BUNDLE_MEDIA: Record<ComposedRdfBundlePath, string> = {
  'manifest.json': 'application/json', 'data/instances.nq': 'application/n-quads', 'metadata/observation.json': 'application/json',
  'provenance/receipt.json': 'application/json', 'README.txt': 'text/plain'
};
/** Fixed ASCII paths, no ZIP extensions/comments. Excludes payload bytes. */
export const COMPOSED_RDF_BUNDLE_ZIP_OVERHEAD = 22 + COMPOSED_RDF_BUNDLE_PATHS.reduce((sum, path) => sum + 76 + 2 * path.length, 0);
export type ComposedRdfBundleFile = { path: ComposedRdfBundlePath; mediaType: string; bytes: number; sha256: string };
export type ComposedRdfBundleManifest = {
  schemaVersion: typeof COMPOSED_RDF_BUNDLE_VERSION; format: 'zip-stored-1'; jobId: string; revision: string; receiptSha256: string;
  payloadBytes: number; files: ComposedRdfBundleFile[];
  semantics: { sourceStatus: 'historical-not-revalidated'; approval: 'not-granted'; sourceFiles: 'not-included'; signature: 'not-provided' };
};
export type ComposedRdfBundlePins = { jobId?: string; revision?: string; receiptSha256?: string; bundleSha256?: string };
export type ComposedRdfBundleInspection = {
  schemaVersion: 'sodpub-composed-rdf-bundle-inspection-1'; bundleVersion: typeof COMPOSED_RDF_BUNDLE_VERSION;
  jobId: string; bytes: number; bundleSha256: string; manifestSha256: string; entry: ComposedRdfRetainedEntry; files: ComposedRdfBundleFile[];
  verification: { layout: 'stored-zip-checked'; crc32: 'matched'; payloadSha256: 'matched'; receipt: 'matched';
    expectedReceipt: 'matched' | 'not-provided'; expectedBundle: 'matched' | 'not-provided';
    sourceStatus: 'historical-not-revalidated'; rdfSemantics: 'not-reassessed'; authenticity: 'not-attested' };
};
export class ComposedRdfBundleError extends Error {
  constructor(public code: 'bundle-limit' | 'bundle-format' | 'bundle-integrity' | 'bundle-pin' | 'bundle-contract') { super(code); }
}
export const isComposedRdfBundleHash = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const keys = (v: Record<string, unknown>, allowed: string[]) => Object.keys(v).every(key => allowed.includes(key));
function files(v: unknown, paths: readonly ComposedRdfBundlePath[]): v is ComposedRdfBundleFile[] {
  return Array.isArray(v) && v.length === paths.length && v.every((file, index) => object(file) && keys(file, ['path', 'mediaType', 'bytes', 'sha256'])
    && file.path === paths[index] && file.mediaType === COMPOSED_RDF_BUNDLE_MEDIA[paths[index]] && isComposedRdfBundleHash(file.sha256)
    && Number.isSafeInteger(file.bytes) && Number(file.bytes) > 0 && Number(file.bytes) <= COMPOSED_RDF_BUNDLE_FILE_LIMITS[paths[index]]);
}
export function isComposedRdfBundleManifest(v: unknown): v is ComposedRdfBundleManifest {
  return object(v) && keys(v, ['schemaVersion', 'format', 'jobId', 'revision', 'receiptSha256', 'payloadBytes', 'files', 'semantics'])
    && v.schemaVersion === COMPOSED_RDF_BUNDLE_VERSION && v.format === 'zip-stored-1' && isComposedRdfJobId(v.jobId)
    && isComposedRdfBundleHash(v.revision) && isComposedRdfBundleHash(v.receiptSha256) && files(v.files, COMPOSED_RDF_BUNDLE_PATHS.slice(1))
    && v.payloadBytes === v.files.reduce((sum, file) => sum + file.bytes, 0)
    && v.files[2].sha256 === v.receiptSha256 && object(v.semantics) && keys(v.semantics, ['sourceStatus', 'approval', 'sourceFiles', 'signature'])
    && v.semantics.sourceStatus === 'historical-not-revalidated' && v.semantics.approval === 'not-granted'
    && v.semantics.sourceFiles === 'not-included' && v.semantics.signature === 'not-provided';
}
export function isComposedRdfBundlePins(v: unknown): v is ComposedRdfBundlePins {
  return object(v) && keys(v, ['jobId', 'revision', 'receiptSha256', 'bundleSha256']) && (v.jobId === undefined || isComposedRdfJobId(v.jobId))
    && ['revision', 'receiptSha256', 'bundleSha256'].every(key => v[key] === undefined || isComposedRdfBundleHash(v[key]));
}
export function isComposedRdfBundleInspection(v: unknown): v is ComposedRdfBundleInspection {
  if (!object(v) || !keys(v, ['schemaVersion', 'bundleVersion', 'jobId', 'bytes', 'bundleSha256', 'manifestSha256', 'entry', 'files', 'verification'])
    || v.schemaVersion !== 'sodpub-composed-rdf-bundle-inspection-1' || v.bundleVersion !== COMPOSED_RDF_BUNDLE_VERSION || !isComposedRdfJobId(v.jobId)
    || !isComposedRdfBundleHash(v.bundleSha256) || !isComposedRdfBundleHash(v.manifestSha256) || !isComposedRdfRetainedEntry(v.entry)
    || !v.entry.jobIds.includes(v.jobId) || !files(v.files, COMPOSED_RDF_BUNDLE_PATHS)
    || v.bytes !== COMPOSED_RDF_BUNDLE_ZIP_OVERHEAD + v.files.reduce((sum, file) => sum + file.bytes, 0) || Number(v.bytes) > COMPOSED_RDF_BUNDLE_LIMITS.bytes
    || v.files[0].sha256 !== v.manifestSha256 || v.files[1].sha256 !== v.entry.nquadsSha256 || v.files[1].bytes !== v.entry.bytes
    || v.files[2].sha256 !== v.entry.observationSha256 || v.files[2].bytes !== v.entry.observationBytes
    || v.files[3].sha256 !== v.entry.receiptSha256 || v.files[3].bytes !== v.entry.receiptBytes || !object(v.verification)) return false;
  const r = v.verification;
  return keys(r, ['layout', 'crc32', 'payloadSha256', 'receipt', 'expectedReceipt', 'expectedBundle', 'sourceStatus', 'rdfSemantics', 'authenticity'])
    && r.layout === 'stored-zip-checked' && r.crc32 === 'matched' && r.payloadSha256 === 'matched' && r.receipt === 'matched'
    && ['matched', 'not-provided'].includes(String(r.expectedReceipt)) && ['matched', 'not-provided'].includes(String(r.expectedBundle))
    && r.sourceStatus === 'historical-not-revalidated' && r.rdfSemantics === 'not-reassessed' && r.authenticity === 'not-attested';
}
