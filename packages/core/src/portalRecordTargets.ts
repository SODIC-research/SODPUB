import { nativeStartUuid } from './nativeStartProtocol.js';
import { preservationHash } from './installationPreservationProtocol.js';
import { isVerifiedActor, type VerifiedActor } from './identity.js';
import { workbenchDraftJson } from './workbenchDrafts.js';
export const PORTAL_RECORD_LIMITS = { changes: 32, stateBytes: 16 * 1024 * 1024, planBytes: 4 * 1024 * 1024,
  requestBytes: 6 * 1024 * 1024, remoteBytes: 2 * 1024 * 1024, responseBytes: 256 * 1024, deadlineMs: 120000, readers: 2 } as const;
export type PortalRecordKind = 'ckan' | 'piveau';
export type PortalRecordProof = { bytes: number; sha256: string };
export type PortalRecordTarget = { kind: PortalRecordKind; url: string; scope: string; recordId: string; remoteId: string | null; configurationSha256: string };
export type PortalRecordBaseline = PortalRecordProof & { mediaType: 'application/json' | 'text/turtle'; body: string; ownerJobId: string };
export type PortalRecordPlan = { schemaVersion: 'sodpub-portal-record-plan-1'; jobId: string; parentJobId: string; attemptId: string; observedAt: string; revision: string;
  selectionRevision: string; versionRevision: string; sourceRevision: string; parentSourceRevision: string;
  originals: { source: PortalRecordProof; parent: PortalRecordProof };
  receipt: { request: PortalRecordProof; result: PortalRecordProof; metadata: PortalRecordProof | null };
  target: PortalRecordTarget; baseline: PortalRecordBaseline; scope: 'explicit-predecessor-record-update-no-approval-or-remote-mutation' };
export type PortalRecordChange = { schemaVersion: 'sodpub-portal-record-change-1'; changeId: string; kind: PortalRecordKind; expectedRevision: string;
  plan: PortalRecordPlan | null; actor: string; rationale: string; confirmed: true };
export type PortalRecordEntry = { request: PortalRecordChange; requestSha256: string; at: string; admittedRemote: PortalRecordProof | null; verifiedActor?: VerifiedActor; revision: string };
export type PortalRecordState = { schemaVersion: 'sodpub-portal-record-targets-1'; jobId: string; entries: PortalRecordEntry[] };
export type PortalRecordSummary = {changeId:string;kind:PortalRecordKind;at:string;actor:string;rationale:string;predecessorJobId:string|null;recordId:string|null;requestSha256:string;revision:string};
export type PortalRecordObservation = {schemaVersion:'sodpub-portal-record-targets-observation-1';jobId:string;observedAt:string;revision:string;changes:number;
  choices:{ckan:PortalRecordSummary|null;piveau:PortalRecordSummary|null};recent:PortalRecordSummary[];
  result:{changeId:string;requestSha256:string;reused:boolean;auditRecorded:boolean|null}|null};
export type PortalRecordBinding = { schemaVersion: 'sodpub-portal-record-binding-1'; kind: PortalRecordKind; jobId: string; selectionRevision: string; changeId: string;
  predecessorJobId: string; attemptId: string; recordId: string; remoteId: string | null; versionRevision: string; configurationSha256: string; baselineSha256: string };
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: Record<string, unknown>, names: string[]) => Object.keys(v).length === names.length && names.every(k => Object.hasOwn(v, k));
const text = (v: unknown, max: number) => typeof v === 'string' && !!v.trim() && v.length <= max && !/[\u0000-\u001f\u007f]/.test(v);
const date = (v: unknown) => typeof v === 'string' && v.length <= 40 && Number.isFinite(Date.parse(v));
const kind = (v: unknown): v is PortalRecordKind => v === 'ckan' || v === 'piveau';
const proof = (v: unknown, maximum: number = PORTAL_RECORD_LIMITS.remoteBytes): v is PortalRecordProof => object(v) && exact(v, ['bytes', 'sha256']) && Number.isSafeInteger(v.bytes) && Number(v.bytes) >= 0 && Number(v.bytes) <= maximum && preservationHash(v.sha256);
export const portalRecordId = (v: unknown): v is string => typeof v === 'string' && v.startsWith('sodpub-') && nativeStartUuid(v.slice(7));
export function isPortalRecordPlan(v: unknown): v is PortalRecordPlan {
  if (!object(v) || !exact(v, ['schemaVersion','jobId','parentJobId','attemptId','observedAt','revision','selectionRevision','versionRevision','sourceRevision','parentSourceRevision','originals','receipt','target','baseline','scope'])
    || v.schemaVersion !== 'sodpub-portal-record-plan-1' || !nativeStartUuid(v.jobId) || !nativeStartUuid(v.parentJobId) || v.jobId === v.parentJobId || !nativeStartUuid(v.attemptId) || !date(v.observedAt)
    || ![v.revision,v.selectionRevision,v.versionRevision,v.sourceRevision,v.parentSourceRevision].every(preservationHash)
    || !object(v.originals) || !exact(v.originals,['source','parent']) || !proof(v.originals.source,64*1024*1024) || !proof(v.originals.parent,64*1024*1024)
    || !object(v.receipt) || !exact(v.receipt,['request','result','metadata']) || !proof(v.receipt.request) || !proof(v.receipt.result) || v.receipt.metadata !== null && !proof(v.receipt.metadata)
    || !object(v.target) || !exact(v.target,['kind','url','scope','recordId','remoteId','configurationSha256']) || !kind(v.target.kind) || !text(v.target.url,2000) || !text(v.target.scope,200)
    || !portalRecordId(v.target.recordId) || !(v.target.remoteId === null || text(v.target.remoteId,200)) || !preservationHash(v.target.configurationSha256)
    || !object(v.baseline) || !exact(v.baseline,['mediaType','body','bytes','sha256','ownerJobId']) || typeof v.baseline.body !== 'string' || v.baseline.body.length > PORTAL_RECORD_LIMITS.remoteBytes
    || !Number.isSafeInteger(v.baseline.bytes) || Number(v.baseline.bytes) < 1 || Number(v.baseline.bytes) > PORTAL_RECORD_LIMITS.remoteBytes || !preservationHash(v.baseline.sha256)
    || !nativeStartUuid(v.baseline.ownerJobId) || ![v.jobId,v.parentJobId].includes(v.baseline.ownerJobId)) return false;
  return (v.target.kind === 'ckan' ? v.baseline.mediaType === 'application/json' && v.target.remoteId !== null && v.receipt.metadata === null
    : v.baseline.mediaType === 'text/turtle' && v.target.remoteId === null && v.receipt.metadata !== null)
    && v.scope === 'explicit-predecessor-record-update-no-approval-or-remote-mutation';
}
export function isPortalRecordChange(v: unknown): v is PortalRecordChange {
  return object(v) && exact(v,['schemaVersion','changeId','kind','expectedRevision','plan','actor','rationale','confirmed']) && v.schemaVersion === 'sodpub-portal-record-change-1'
    && nativeStartUuid(v.changeId) && kind(v.kind) && preservationHash(v.expectedRevision) && (v.plan === null || isPortalRecordPlan(v.plan) && v.plan.target.kind === v.kind && v.plan.selectionRevision === v.expectedRevision)
    && text(v.actor,200) && text(v.rationale,2000) && v.confirmed === true;
}
export function isPortalRecordState(v: unknown): v is PortalRecordState {
  return object(v) && exact(v,['schemaVersion','jobId','entries']) && v.schemaVersion === 'sodpub-portal-record-targets-1' && nativeStartUuid(v.jobId)
    && Array.isArray(v.entries) && v.entries.length <= PORTAL_RECORD_LIMITS.changes && new Set(v.entries.map(e=>e?.request?.changeId)).size === v.entries.length
    && v.entries.every(e=>object(e) && exact(e,['request','requestSha256','at','admittedRemote','revision',...(e.verifiedActor === undefined ? [] : ['verifiedActor'])])
      && isPortalRecordChange(e.request) && (e.request.plan === null || e.request.plan.jobId === v.jobId) && preservationHash(e.requestSha256) && date(e.at)
      && (e.admittedRemote === null ? e.request.plan === null : proof(e.admittedRemote) && e.request.plan !== null) && preservationHash(e.revision)
      && (e.verifiedActor === undefined || isVerifiedActor(e.verifiedActor) && e.request.actor === 'principal:'+e.verifiedActor.principalId));
}
export const portalRecordInitialContent = (jobId: string) => workbenchDraftJson({schemaVersion:'sodpub-portal-record-targets-1',jobId,entries:[]});
export const portalRecordPlanContent = (v: PortalRecordPlan) => { const {observedAt:_at,revision:_r,...rest}=v; return workbenchDraftJson(rest); };
export const portalRecordChangeContent = (v: PortalRecordChange) => workbenchDraftJson(v);
export const portalRecordEntryContent = (v: PortalRecordEntry) => { const {revision:_r,...rest}=v; return workbenchDraftJson(rest); };
export async function verifyPortalRecordHistory(value:unknown,digest:(content:string)=>Promise<string>,checkpoint:()=>void=()=>{}):Promise<string>{
  if(!isPortalRecordState(value))throw new Error('portal-record-state-invalid');let revision=await digest(portalRecordInitialContent(value.jobId));
  for(const entry of value.entries){checkpoint();const p=entry.request.plan;
    if(entry.request.expectedRevision!==revision||await digest(portalRecordChangeContent(entry.request))!==entry.requestSha256||await digest(portalRecordEntryContent(entry))!==entry.revision
      ||p&&(await digest(portalRecordPlanContent(p))!==p.revision||new TextEncoder().encode(p.baseline.body).length!==p.baseline.bytes||await digest(p.baseline.body)!==p.baseline.sha256))throw new Error('portal-record-state-invalid');
    revision=entry.revision;
  }checkpoint();return revision;
}
export function isPortalRecordBinding(v: unknown): v is PortalRecordBinding {
  return object(v) && exact(v,['schemaVersion','kind','jobId','selectionRevision','changeId','predecessorJobId','attemptId','recordId','remoteId','versionRevision','configurationSha256','baselineSha256'])
    && v.schemaVersion === 'sodpub-portal-record-binding-1' && kind(v.kind) && [v.jobId,v.changeId,v.predecessorJobId,v.attemptId].every(nativeStartUuid)
    && [v.selectionRevision,v.versionRevision,v.configurationSha256,v.baselineSha256].every(preservationHash) && portalRecordId(v.recordId)
    && (v.kind === 'ckan' ? text(v.remoteId,200) : v.remoteId === null);
}
export function isPortalRecordObservation(v:unknown):v is PortalRecordObservation{
  const summary=(s:unknown)=>object(s)&&exact(s,['changeId','kind','at','actor','rationale','predecessorJobId','recordId','requestSha256','revision'])&&nativeStartUuid(s.changeId)&&kind(s.kind)&&date(s.at)
    &&text(s.actor,200)&&text(s.rationale,2000)&&(s.predecessorJobId===null?s.recordId===null:nativeStartUuid(s.predecessorJobId)&&portalRecordId(s.recordId))&&preservationHash(s.requestSha256)&&preservationHash(s.revision);
  if(!object(v)||!exact(v,['schemaVersion','jobId','observedAt','revision','changes','choices','recent','result'])||v.schemaVersion!=='sodpub-portal-record-targets-observation-1'||!nativeStartUuid(v.jobId)||!date(v.observedAt)||!preservationHash(v.revision)
    ||!Number.isSafeInteger(v.changes)||Number(v.changes)<0||Number(v.changes)>PORTAL_RECORD_LIMITS.changes||!object(v.choices)||!exact(v.choices,['ckan','piveau'])
    ||!['ckan','piveau'].every(k=>{const s=(v.choices as Record<string,unknown>)[k];return s===null||summary(s)&&object(s)&&s.kind===k;})
    ||!Array.isArray(v.recent)||v.recent.length!==Math.min(Number(v.changes),5)||!v.recent.every(summary))return false;
  if(v.changes===0?(v.choices.ckan!==null||v.choices.piveau!==null):v.recent[0].revision!==v.revision)return false;
  const r=v.result;return r===null||object(r)&&exact(r,['changeId','requestSha256','reused','auditRecorded'])&&nativeStartUuid(r.changeId)&&preservationHash(r.requestSha256)&&typeof r.reused==='boolean'&&(r.auditRecorded===null||typeof r.auditRecorded==='boolean');
}
