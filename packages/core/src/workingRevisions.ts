/** Private working-output history. It is not publication approval, a signature or automatic restoration. */
export const WORKING_REVISION_LIMITS = { attempts: 200, files: 10000, blobEntries: 20000,
  snapshotBytes: 512 * 1024 * 1024, retainedBytes: 1024 * 1024 * 1024, recordBytes: 8 * 1024 * 1024 } as const;
export type WorkingRevisionFile = { path: string; bytes: number; sha256: string };
export type WorkingRevisionSnapshot = { schemaVersion: 'sodpub-working-snapshot-1'; jobId: string; attemptId: string;
  phase: 'before' | 'after'; observedAt: string; files: WorkingRevisionFile[]; bytes: number; inventorySha256: string };
export type WorkingRevisionSummary = { snapshotSha256: string; inventorySha256: string; files: number; bytes: number; observedAt: string };
export type WorkingRevisionIntent = { schemaVersion: 'sodpub-working-revision-intent-1'; jobId: string; attemptId: string;
  action: 'metadata-materialization'; createdAt: string; operationId: string | null; expectedRevision: string | null;
  expectation: 'absent' | 'sha256' | 'invalid'; software: { version: string; coreSha256: string; controllerId: string; parentPid: number;
    node: string; platform: string; arch: string } };
export type WorkingRevisionRecord = { schemaVersion: 'sodpub-working-revision-1'; intent: WorkingRevisionIntent;
  phase: 'incomplete' | 'succeeded' | 'failed'; effects: 'not-started' | 'possible'; before?: WorkingRevisionSummary;
  after?: WorkingRevisionSummary; finishedAt?: string; changes?: { added: number; changed: number; removed: number } };
export type WorkingRevisionPage = { schemaVersion: 'sodpub-working-revision-page-1'; jobId: string; observedAt: string;
  items: WorkingRevisionRecord[]; issues: Array<{attemptId:string;code:'record-unavailable'}>; verification: 'records-only'; limits: typeof WORKING_REVISION_LIMITS };
export type WorkingRevisionInspection = {schemaVersion:'sodpub-working-revision-inspection-1';observedAt:string;record:WorkingRevisionRecord;snapshots:WorkingRevisionSnapshot[];
  verification:{scope:'retained-snapshots-and-blobs';checkedBlobs:number;currentJob:'not-compared';restored:false}};
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
export const workingRevisionUuid = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(v);
const hash = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
const time = (v: unknown) => typeof v === 'string' && v.length <= 40 && Number.isFinite(Date.parse(v));
const count = (v: unknown, max: number) => Number.isSafeInteger(v) && Number(v) >= 0 && Number(v) <= max;
const keys = (v: Record<string, unknown>, allowed: string[]) => Object.keys(v).every(key => allowed.includes(key));
const summary = (v: unknown): v is WorkingRevisionSummary => object(v) && keys(v,['snapshotSha256','inventorySha256','files','bytes','observedAt'])
  && hash(v.snapshotSha256) && hash(v.inventorySha256) && count(v.files,WORKING_REVISION_LIMITS.files) && count(v.bytes,WORKING_REVISION_LIMITS.snapshotBytes) && time(v.observedAt);
export function isWorkingRevisionIntent(v: unknown): v is WorkingRevisionIntent {
  if (!object(v) || !keys(v,['schemaVersion','jobId','attemptId','action','createdAt','operationId','expectedRevision','expectation','software'])
    || v.schemaVersion !== 'sodpub-working-revision-intent-1' || !workingRevisionUuid(v.jobId) || !workingRevisionUuid(v.attemptId)
    || v.action !== 'metadata-materialization' || !time(v.createdAt) || v.operationId !== null && !workingRevisionUuid(v.operationId)
    || (v.expectation!=='absent'&&v.expectation!=='sha256'&&v.expectation!=='invalid') || (v.expectation === 'sha256' ? !hash(v.expectedRevision) : v.expectedRevision !== null)
    || !object(v.software) || !keys(v.software,['version','coreSha256','controllerId','parentPid','node','platform','arch'])) return false;
  const s=v.software;
  return ['version','node','platform','arch'].every(key=>typeof s[key]==='string' && String(s[key]).length>0 && String(s[key]).length<=64)
    && hash(s.coreSha256) && workingRevisionUuid(s.controllerId) && count(s.parentPid,Number.MAX_SAFE_INTEGER) && Number(s.parentPid)>0;
}
export function isWorkingRevisionRecord(v: unknown): v is WorkingRevisionRecord {
  if (!object(v) || !keys(v,['schemaVersion','intent','phase','effects','before','after','finishedAt','changes']) || v.schemaVersion !== 'sodpub-working-revision-1'
    || !isWorkingRevisionIntent(v.intent) || (v.phase !== 'incomplete' && v.phase !== 'succeeded' && v.phase !== 'failed')
    || (v.effects !== 'not-started' && v.effects !== 'possible') || v.before !== undefined && !summary(v.before)) return false;
  if (v.phase === 'incomplete') return v.after === undefined && v.finishedAt === undefined && v.changes === undefined;
  const changes=v.changes;
  return summary(v.before) && summary(v.after) && time(v.finishedAt) && object(changes) && keys(changes,['added','changed','removed'])
    && ['added','changed','removed'].every(key=>count(changes[key],WORKING_REVISION_LIMITS.files));
}
export function isWorkingRevisionPage(v: unknown): v is WorkingRevisionPage {
  const bounds=object(v)&&object(v.limits)?v.limits:null;
  return object(v) && v.schemaVersion === 'sodpub-working-revision-page-1' && workingRevisionUuid(v.jobId) && time(v.observedAt)
    && v.verification === 'records-only' && bounds!==null && Object.entries(WORKING_REVISION_LIMITS).every(([key,value])=>bounds[key]===value)
    && Array.isArray(v.items) && v.items.length<=WORKING_REVISION_LIMITS.attempts && v.items.every(item=>isWorkingRevisionRecord(item)&&item.intent.jobId===v.jobId)
    && Array.isArray(v.issues) && v.items.length+v.issues.length<=WORKING_REVISION_LIMITS.attempts
    && v.issues.every(issue=>object(issue)&&workingRevisionUuid(issue.attemptId)&&issue.code==='record-unavailable')
    && new Set([...v.items.map(item=>item.intent.attemptId),...v.issues.map(issue=>issue.attemptId)]).size===v.items.length+v.issues.length;
}
export function isWorkingRevisionSnapshot(v: unknown): v is WorkingRevisionSnapshot {
  if (!object(v) || !keys(v,['schemaVersion','jobId','attemptId','phase','observedAt','files','bytes','inventorySha256'])
    || v.schemaVersion !== 'sodpub-working-snapshot-1' || !workingRevisionUuid(v.jobId) || !workingRevisionUuid(v.attemptId)
    || (v.phase!=='before'&&v.phase!=='after') || !time(v.observedAt) || !hash(v.inventorySha256) || !count(v.bytes,WORKING_REVISION_LIMITS.snapshotBytes)
    || !Array.isArray(v.files) || v.files.length>WORKING_REVISION_LIMITS.files) return false;
  let previous='',bytes=0;
  for (const row of v.files) {
    if (!object(row) || !keys(row,['path','bytes','sha256']) || typeof row.path!=='string' || !row.path || row.path.length>512
      || /[\\:\u0000-\u001f\u007f]/.test(row.path) || row.path.split('/').some(p=>!p||p==='.'||p==='..'||/[. ]$/.test(p))
      || row.path<=previous || !count(row.bytes,WORKING_REVISION_LIMITS.snapshotBytes) || !hash(row.sha256)) return false;
    previous=row.path; bytes+=Number(row.bytes);
  }
  return bytes===v.bytes;
}
export function isWorkingRevisionInspection(v:unknown):v is WorkingRevisionInspection {
  if(!object(v)||v.schemaVersion!=='sodpub-working-revision-inspection-1'||!time(v.observedAt)||!isWorkingRevisionRecord(v.record)
    ||!Array.isArray(v.snapshots)||v.snapshots.length>2||!object(v.verification)||v.verification.scope!=='retained-snapshots-and-blobs'
    ||v.verification.currentJob!=='not-compared'||v.verification.restored!==false||!count(v.verification.checkedBlobs,WORKING_REVISION_LIMITS.blobEntries))return false;
  const record=v.record;
  return v.snapshots.length===(record.before?1:0)+(record.after?1:0)&&new Set(v.snapshots.map(snapshot=>object(snapshot)?snapshot.phase:null)).size===v.snapshots.length
    &&v.snapshots.every(snapshot=>isWorkingRevisionSnapshot(snapshot)&&snapshot.jobId===record.intent.jobId&&snapshot.attemptId===record.intent.attemptId
      &&!!record[snapshot.phase]&&record[snapshot.phase]!.inventorySha256===snapshot.inventorySha256&&record[snapshot.phase]!.bytes===snapshot.bytes
      &&record[snapshot.phase]!.files===snapshot.files.length&&record[snapshot.phase]!.observedAt===snapshot.observedAt);
}
