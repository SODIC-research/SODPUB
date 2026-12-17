import { isPublicDistributionTarget, type PublicDistributionTarget } from './publicDistribution.js';
export const PUBLIC_RDF_DISTRIBUTION_VERSION = 'sodpub-public-rdf-distribution-1' as const;
export const PUBLIC_RDF_DISTRIBUTION_LIMITS = { bytes: 16 * 1024 * 1024, previewBytes: 64 * 1024, targets: 1000, attempts: 100, deadlineMs: 180000 } as const;
export type PublicRdfSelection = { distributionId: string; exportRevision: string; evidenceSha256: string; turtleSha256: string };
export type PublicRdfOperationInput = PublicRdfSelection & { targetJobIds: string[] };
export type PublicRdfDistributionPreview = {
  schemaVersion: typeof PUBLIC_RDF_DISTRIBUTION_VERSION; jobId: string; observedAt: string; revision: string; selection: PublicRdfSelection;
  source: { bytes: number; triples: number; sha256: string; csvSha256: string; csvwSha256: string; modelRevision: string };
  targetJobIds: string[]; draftRevision: string; draftSha256: string; signoffsSha256: string;
  target: PublicDistributionTarget | null; metadata: null | { id: string; title: string; url: string; format: string };
  readyForPublication: boolean; blockingReasons: string[];
  scope: 'retained-turtle-current-export-check-one-conditional-put-separate-public-get-no-portal-transfer';
};
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: object, keys: string[]) => Object.keys(v).length === keys.length && keys.every(k => Object.hasOwn(v,k));
const sha = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
const uuid = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(v);
const count = (v: unknown, max: number) => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 && v <= max;
export function isPublicRdfSelection(v: unknown): v is PublicRdfSelection {
  return object(v) && exact(v,['distributionId','exportRevision','evidenceSha256','turtleSha256']) && uuid(v.distributionId) && [v.exportRevision,v.evidenceSha256,v.turtleSha256].every(sha);
}
export const publicRdfSelection = (v: PublicRdfSelection): PublicRdfSelection => ({ distributionId:v.distributionId,exportRevision:v.exportRevision,evidenceSha256:v.evidenceSha256,turtleSha256:v.turtleSha256 });
export const samePublicRdfSelection = (a: PublicRdfSelection | undefined,b: PublicRdfSelection | undefined) => a === undefined || b === undefined ? a === b : JSON.stringify(publicRdfSelection(a)) === JSON.stringify(publicRdfSelection(b));
export function isPublicRdfOperationInput(v: unknown, jobId: string): v is PublicRdfOperationInput {
  if (!object(v) || !exact(v,['distributionId','exportRevision','evidenceSha256','turtleSha256','targetJobIds']) || !isPublicRdfSelection(publicRdfSelection(v as PublicRdfOperationInput))) return false;
  return Array.isArray(v.targetJobIds) && v.targetJobIds.length <= 1000 && v.targetJobIds.every((id,i,list) => uuid(id) && id !== jobId && (!i || list[i-1] < id));
}
export function publicRdfDistributionContent(v: PublicRdfDistributionPreview) { const { observedAt:_at,revision:_revision,...content }=v;return JSON.stringify(content); }
export function isPublicRdfDistributionPreview(v: unknown): v is PublicRdfDistributionPreview {
  if (!object(v) || !exact(v,['schemaVersion','jobId','observedAt','revision','selection','source','targetJobIds','draftRevision','draftSha256','signoffsSha256','target','metadata','readyForPublication','blockingReasons','scope'])
    || v.schemaVersion !== PUBLIC_RDF_DISTRIBUTION_VERSION || !uuid(v.jobId) || typeof v.observedAt !== 'string' || v.observedAt.length > 40 || !Number.isFinite(Date.parse(v.observedAt))
    || !isPublicRdfSelection(v.selection) || ![v.revision,v.draftRevision,v.draftSha256,v.signoffsSha256].every(sha)
    || !isPublicRdfOperationInput({...v.selection,targetJobIds:v.targetJobIds},v.jobId) || !object(v.source)
    || !exact(v.source,['bytes','triples','sha256','csvSha256','csvwSha256','modelRevision']) || !count(v.source.bytes,PUBLIC_RDF_DISTRIBUTION_LIMITS.bytes) || !count(v.source.triples,100000)
    || ![v.source.sha256,v.source.csvSha256,v.source.csvwSha256,v.source.modelRevision].every(sha) || v.source.sha256 !== v.selection.turtleSha256
    || !(v.target===null || isPublicDistributionTarget(v.target,v.jobId,v.source.sha256,'instances.ttl'))
    || !(v.metadata===null || object(v.metadata) && exact(v.metadata,['id','title','url','format']) && v.metadata.id===v.selection.distributionId
      && typeof v.metadata.title==='string' && v.metadata.title.length<=200 && typeof v.metadata.url==='string' && v.metadata.url.length<=2000 && typeof v.metadata.format==='string' && v.metadata.format.length<=40)
    || !Array.isArray(v.blockingReasons) || v.blockingReasons.length>100 || !v.blockingReasons.every(r=>typeof r==='string'&&r.length>0&&r.length<=2000)
    || new Set(v.blockingReasons).size!==v.blockingReasons.length || typeof v.readyForPublication!=='boolean' || v.readyForPublication!==(v.blockingReasons.length===0)
    || v.scope!=='retained-turtle-current-export-check-one-conditional-put-separate-public-get-no-portal-transfer')return false;
  return !v.readyForPublication || v.target!==null && v.metadata!==null && v.metadata.url===v.target.publicUrl && v.metadata.format==='RDF_TURTLE';
}
/** Result fields preserve the old CSV contract and never label RDF bytes as CSV. */
export function isPublicDistributionOperationResult(v: unknown, rdf?: PublicRdfOperationInput) {
  if(!object(v))return false;
  const digest=rdf?v.publicRdfSha256:v.publicCsvSha256, bytes=rdf?v.publicRdfBytes:v.publicCsvBytes;
  return ['matched','different','unavailable'].includes(String(v.publicVerification)) && (digest===undefined)===(bytes===undefined)
    && (digest===undefined || sha(digest)&&count(bytes,rdf?PUBLIC_RDF_DISTRIBUTION_LIMITS.bytes:64*1024*1024))
    && (v.publicVerification!=='matched'||digest!==undefined&&(!rdf||digest===rdf.turtleSha256))
    && (rdf?v.publicCsvSha256===undefined&&v.publicCsvBytes===undefined:v.publicRdfSha256===undefined&&v.publicRdfBytes===undefined);
}
