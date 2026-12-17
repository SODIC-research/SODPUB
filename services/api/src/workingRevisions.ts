import { copyFile, lstat, mkdir, open, readdir } from 'node:fs/promises';
import { constants } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { WORKING_REVISION_LIMITS as limits, SODPUB_VERSION, isWorkingRevisionIntent, isWorkingRevisionRecord, isWorkingRevisionSnapshot, workingRevisionUuid,
  type WorkingRevisionIntent, type WorkingRevisionRecord, type WorkingRevisionSnapshot, type WorkingRevisionSummary, type WorkingRevisionPage } from '@sodpub/core';
import { archiveDigest, archivalInventory, hashArchiveFile, readArchiveJson, requireArchiveDirectory } from './archivalFiles.js';
import { semanticComputationSnapshot } from './semanticComputation.js';

export class WorkingRevisionError extends Error {
  readonly status=503;
  constructor(public readonly code: string) { super(code); }
}
const missing=(error:unknown)=>(error as NodeJS.ErrnoException).code==='ENOENT';
async function directory(file:string,create=false) {
  if(create) await mkdir(file,{mode:0o700}).catch(error=>{if((error as NodeJS.ErrnoException).code!=='EEXIST')throw error;});
  await requireArchiveDirectory(file); return file;
}
async function locations(jobDir:string,create=false) {
  const lexicalRoot=path.dirname(path.resolve(jobDir));await requireArchiveDirectory(lexicalRoot);
  const output=await requireArchiveDirectory(jobDir),root=path.dirname(output),jobId=path.basename(root);
  if(path.basename(output)!=='sodpub-output'||!workingRevisionUuid(jobId)||path.basename(lexicalRoot)!==jobId)throw new WorkingRevisionError('working-revision-job-invalid');
  await requireArchiveDirectory(root);
  const store=path.join(root,'working-revisions');let fresh=false;
  if(create)try{await mkdir(store,{mode:0o700});fresh=true;}catch(error){if((error as NodeJS.ErrnoException).code!=='EEXIST')throw error;}
  await requireArchiveDirectory(store);
  return {output,jobId,store,attempts:await directory(path.join(store,'attempts'),fresh),blobs:await directory(path.join(store,'blobs'),fresh)};
}
async function immutable(file:string,value:unknown) {
  const bytes=Buffer.from(JSON.stringify(value,null,2)+'\n','utf8');
  if(bytes.length>limits.recordBytes)throw new WorkingRevisionError('working-revision-record-limit');
  const handle=await open(file,'wx',0o600);
  try {await handle.writeFile(bytes);await handle.sync();} finally {await handle.close();}
  return archiveDigest(bytes);
}
async function names(attempts:string) {
  const values=await readdir(attempts);
  if(values.length>limits.attempts||values.some(value=>!workingRevisionUuid(value)))throw new WorkingRevisionError('working-revision-attempt-limit');
  for(const value of values)await requireArchiveDirectory(path.join(attempts,value));
  return values;
}
async function usage(blobs:string) {
  const files=await readdir(blobs);let bytes=0;
  if(files.length>limits.blobEntries)throw new WorkingRevisionError('working-revision-blob-limit');
  for(const file of files) {
    if(!/^[a-f0-9]{64}$/.test(file))throw new WorkingRevisionError('working-revision-store-invalid');
    const info=await lstat(path.join(blobs,file));
    if(!info.isFile()||info.isSymbolicLink())throw new WorkingRevisionError('working-revision-store-invalid');
    bytes+=info.size;if(bytes>limits.retainedBytes)throw new WorkingRevisionError('working-revision-store-limit');
  }
  return {files:files.length,bytes};
}
type Locations=Awaited<ReturnType<typeof locations>>;
async function capture(paths:Locations,attempt:string,attemptId:string,phase:'before'|'after'):Promise<{snapshot:WorkingRevisionSnapshot;summary:WorkingRevisionSummary}> {
  const inventory=await archivalInventory(paths.output),budget=await usage(paths.blobs);
  for(const file of inventory.files) {
    const blob=path.join(paths.blobs,file.sha256);
    let exists=true;
    try {await lstat(blob);}catch(error){if(!missing(error))throw error;exists=false;}
    if(!exists) {
      if(++budget.files>limits.blobEntries||(budget.bytes+=file.bytes)>limits.retainedBytes)throw new WorkingRevisionError('working-revision-store-limit');
      const source=path.join(paths.output,...file.path.split('/')),info=await lstat(source);
      if(!info.isFile()||info.isSymbolicLink())throw new WorkingRevisionError('working-revision-source-invalid');
      await copyFile(source,blob,constants.COPYFILE_EXCL);
      const handle=await open(blob,'r+');try {await handle.sync();}finally{await handle.close();}
    }
    const actual=await hashArchiveFile(blob,limits.snapshotBytes);
    if(actual.bytes!==file.bytes||actual.sha256!==file.sha256)throw new WorkingRevisionError('working-revision-blob-different');
  }
  if((await archivalInventory(paths.output)).sha256!==inventory.sha256)throw new WorkingRevisionError('working-revision-source-changed');
  const snapshot:WorkingRevisionSnapshot={schemaVersion:'sodpub-working-snapshot-1',jobId:paths.jobId,attemptId,phase,observedAt:new Date().toISOString(),
    files:inventory.files,bytes:inventory.bytes,inventorySha256:inventory.sha256!};
  const snapshotSha256=await immutable(path.join(attempt,phase+'.json'),snapshot);
  return {snapshot,summary:{snapshotSha256,inventorySha256:snapshot.inventorySha256,files:snapshot.files.length,bytes:snapshot.bytes,observedAt:snapshot.observedAt}};
}
/** Caller holds the original job metadata lock. No original file is restored or overwritten by this journal. */
export async function withWorkingOutputRevision<T extends object>(jobDir:string,context:{expectedRevision?:unknown;operationId?:string},action:(markEffects:()=>Promise<void>)=>Promise<T>):Promise<T&{workingRevision:WorkingRevisionRecord}> {
  const paths=await locations(jobDir,true);
  if((await names(paths.attempts)).length>=limits.attempts)throw new WorkingRevisionError('working-revision-attempt-limit');
  if(context.operationId!==undefined&&!workingRevisionUuid(context.operationId))throw new WorkingRevisionError('working-revision-operation-invalid');
  const attemptId=randomUUID(),attempt=await directory(path.join(paths.attempts,attemptId),true),runtime=semanticComputationSnapshot();
  const expected=typeof context.expectedRevision==='string'&&/^[a-f0-9]{64}$/.test(context.expectedRevision)?context.expectedRevision:null;
  const intent:WorkingRevisionIntent={schemaVersion:'sodpub-working-revision-intent-1',jobId:paths.jobId,attemptId,action:'metadata-materialization',createdAt:new Date().toISOString(),
    operationId:context.operationId??null,expectedRevision:expected,expectation:context.expectedRevision===undefined?'absent':expected?'sha256':'invalid',
    software:{version:SODPUB_VERSION,coreSha256:runtime.coreSha256,controllerId:runtime.controllerId,parentPid:process.pid,node:process.version,platform:process.platform,arch:process.arch}};
  await immutable(path.join(attempt,'intent.json'),intent);
  const before=await capture(paths,attempt,attemptId,'before');
  await immutable(path.join(attempt,'prepared.json'),before.summary);
  let effects=false,failed=false,error:unknown,value:T|undefined;
  const markEffects=async()=>{if(!effects){await immutable(path.join(attempt,'effects.json'),{attemptId,at:new Date().toISOString()});effects=true;}};
  try {value=await action(markEffects);}catch(caught){failed=true;error=caught;}
  let record:WorkingRevisionRecord;
  try {
    const after=await capture(paths,attempt,attemptId,'after'),old=new Map(before.snapshot.files.map(file=>[file.path,file]));
    const current=new Map(after.snapshot.files.map(file=>[file.path,file]));
    record={schemaVersion:'sodpub-working-revision-1',intent,phase:failed?'failed':'succeeded',effects:effects?'possible':'not-started',before:before.summary,after:after.summary,
      finishedAt:new Date().toISOString(),changes:{added:after.snapshot.files.filter(file=>!old.has(file.path)).length,
        changed:after.snapshot.files.filter(file=>old.has(file.path)&&(old.get(file.path)!.sha256!==file.sha256||old.get(file.path)!.bytes!==file.bytes)).length,
        removed:before.snapshot.files.filter(file=>!current.has(file.path)).length}};
    await immutable(path.join(attempt,'result.json'),record);
  } catch(caught) {if(failed)throw error;throw new WorkingRevisionError('working-revision-final-observation-failed');}
  if(failed)throw error;
  return {...value!,workingRevision:record};
}
/** Small retained records only. Snapshot/blob integrity is checked separately on explicit inspection. */
export async function readWorkingRevisions(jobDir:string):Promise<WorkingRevisionPage> {
  const lexicalRoot=path.dirname(path.resolve(jobDir));await requireArchiveDirectory(lexicalRoot);
  const output=await requireArchiveDirectory(jobDir),jobId=path.basename(path.dirname(output));
  if(path.basename(output)!=='sodpub-output'||!workingRevisionUuid(jobId)||path.basename(lexicalRoot)!==jobId)throw new WorkingRevisionError('working-revision-job-invalid');
  try{await lstat(path.join(path.dirname(output),'working-revisions'));}catch(error){if(!missing(error))throw error;
    return {schemaVersion:'sodpub-working-revision-page-1',jobId,observedAt:new Date().toISOString(),items:[],issues:[],verification:'records-only',limits:{...limits}};
  }
  const paths=await locations(jobDir),items:WorkingRevisionRecord[]=[],issues:WorkingRevisionPage['issues']=[];
  for(const attemptId of await names(paths.attempts)) {
    try {
    const root=path.join(paths.attempts,attemptId),intent=(await readArchiveJson(path.join(root,'intent.json'),16384)).value;
    if(!isWorkingRevisionIntent(intent)||intent.attemptId!==attemptId||intent.jobId!==paths.jobId)throw new WorkingRevisionError('working-revision-record-invalid');
    let effects=false;
    try {const marker=(await readArchiveJson(path.join(root,'effects.json'),1024)).value as {attemptId?:unknown;at?:unknown};if(marker?.attemptId!==attemptId||typeof marker.at!=='string'||!Number.isFinite(Date.parse(marker.at)))throw new Error('invalid');effects=true;}
    catch(error){if(!missing(error))throw new WorkingRevisionError('working-revision-record-invalid');}
    let record:WorkingRevisionRecord={schemaVersion:'sodpub-working-revision-1',intent,phase:'incomplete',effects:effects?'possible':'not-started'};
    try {const prepared=(await readArchiveJson(path.join(root,'prepared.json'),4096)).value;record={...record,before:prepared as WorkingRevisionSummary};if(!isWorkingRevisionRecord(record))throw new Error('invalid');}
    catch(error){if(!missing(error))throw new WorkingRevisionError('working-revision-record-invalid');}
    try {
      const result=(await readArchiveJson(path.join(root,'result.json'),32768)).value;
      if(!isWorkingRevisionRecord(result)||result.phase==='incomplete'||JSON.stringify(result.intent)!==JSON.stringify(intent)
        ||JSON.stringify(result.before)!==JSON.stringify(record.before)||result.effects!==record.effects)throw new Error('invalid');
      record=result;
    }catch(error){if(!missing(error))throw new WorkingRevisionError('working-revision-record-invalid');}
    items.push(record);
    }catch{issues.push({attemptId,code:'record-unavailable'});}
  }
  items.sort((a,b)=>b.intent.createdAt.localeCompare(a.intent.createdAt)||b.intent.attemptId.localeCompare(a.intent.attemptId));
  return {schemaVersion:'sodpub-working-revision-page-1',jobId:paths.jobId,observedAt:new Date().toISOString(),items,issues,verification:'records-only',limits:{...limits}};
}
/** Explicit read-only whole-content inspection. No queue intent, output, approval or source is restored. */
export async function inspectWorkingRevision(jobDir:string,attemptId:string,signal:AbortSignal) {
  if(!workingRevisionUuid(attemptId))throw new WorkingRevisionError('working-revision-id-invalid');
  const paths=await locations(jobDir),page=await readWorkingRevisions(jobDir),record=page.items.find(item=>item.intent.attemptId===attemptId);
  if(!record)throw new WorkingRevisionError('working-revision-unavailable');
  const snapshots:WorkingRevisionSnapshot[]=[],checked=new Map<string,number>();
  for(const phase of ['before','after'] as const) {
    signal.throwIfAborted();
    const expected=record[phase];if(!expected)continue;
    const found=await readArchiveJson(path.join(paths.attempts,attemptId,phase+'.json'),limits.recordBytes),snapshot=found.value;
    if(!isWorkingRevisionSnapshot(snapshot)||snapshot.jobId!==paths.jobId||snapshot.attemptId!==attemptId||snapshot.phase!==phase
      ||found.sha256!==expected.snapshotSha256||archiveDigest(JSON.stringify(snapshot.files))!==snapshot.inventorySha256
      ||snapshot.inventorySha256!==expected.inventorySha256||snapshot.files.length!==expected.files||snapshot.bytes!==expected.bytes||snapshot.observedAt!==expected.observedAt)throw new WorkingRevisionError('working-revision-snapshot-different');
    for(const file of snapshot.files) {
      signal.throwIfAborted();if(checked.has(file.sha256)){if(checked.get(file.sha256)!==file.bytes)throw new WorkingRevisionError('working-revision-blob-different');continue;}
      const actual=await hashArchiveFile(path.join(paths.blobs,file.sha256),limits.snapshotBytes);
      if(actual.bytes!==file.bytes||actual.sha256!==file.sha256)throw new WorkingRevisionError('working-revision-blob-different');checked.set(file.sha256,file.bytes);
    }
    snapshots.push(snapshot);
  }
  if(snapshots.length===2){
    const before=new Map(snapshots[0].files.map(file=>[file.path,file])),after=new Map(snapshots[1].files.map(file=>[file.path,file]));
    const changes={added:snapshots[1].files.filter(file=>!before.has(file.path)).length,
      changed:snapshots[1].files.filter(file=>before.has(file.path)&&(before.get(file.path)!.sha256!==file.sha256||before.get(file.path)!.bytes!==file.bytes)).length,
      removed:snapshots[0].files.filter(file=>!after.has(file.path)).length};
    if(JSON.stringify(changes)!==JSON.stringify(record.changes))throw new WorkingRevisionError('working-revision-summary-different');
  }
  return {schemaVersion:'sodpub-working-revision-inspection-1',observedAt:new Date().toISOString(),record,snapshots,
    verification:{scope:'retained-snapshots-and-blobs',checkedBlobs:checked.size,currentJob:'not-compared',restored:false}};
}
