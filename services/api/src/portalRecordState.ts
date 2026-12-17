import path from 'node:path';
import { mkdir,writeFile } from 'node:fs/promises';
import { PORTAL_RECORD_LIMITS as limits,isPortalRecordState,
  workbenchDraftJson,nativeStartUuid,verifyPortalRecordHistory,type PortalRecordKind,type PortalRecordEntry,type PortalRecordState,type PortalRecordBinding,type PortalRecordBaseline,type PortalTargetBinding } from '@sodpub/core';
import {runtimeJson,runtimeDirectory,runtimeDigest as hash} from './nodeRuntimeFiles.js';
import {readDatasetVersionContextFromLockedJob} from './datasetVersionLinks.js';
import {readCsvOriginalSourceFromLockedJob} from './csvOriginalSource.js';
import {writeDurableJson} from './durableJson.js';
export type PortalRecordSettings={baseUrl:string;apiKey:string;ownerOrg?:string;catalogue?:string};
export const portalRecordConfiguration=(kind:PortalRecordKind,settings:PortalRecordSettings,binding?:PortalTargetBinding)=>hash(workbenchDraftJson({kind,target:settings.baseUrl,scope:kind==='ckan'?settings.ownerOrg:settings.catalogue,profile:binding??null}));
export const portalRecordFile=(jobDir:string)=>path.join(jobDir,'connectors','portal-record-targets.json');
export async function readPortalRecordState(jobDir:string,signal=AbortSignal.timeout(limits.deadlineMs)){
  const jobId=path.basename(path.dirname(jobDir));if(!nativeStartUuid(jobId))throw new Error('portal-record-job-invalid');
  await runtimeDirectory(jobDir);
  let state:PortalRecordState,bytes:Buffer;
  try{const original=await runtimeJson(portalRecordFile(jobDir),signal,limits.stateBytes);state=original.value as PortalRecordState;bytes=original.data!;}
  catch(error){if((error as NodeJS.ErrnoException).code!=='ENOENT')throw error;state={schemaVersion:'sodpub-portal-record-targets-1',jobId,entries:[]};bytes=Buffer.from(JSON.stringify(state,null,2)+'\n');}
  if(!isPortalRecordState(state)||state.jobId!==jobId)throw new Error('portal-record-state-invalid');
  const revision=await verifyPortalRecordHistory(state,async content=>hash(content),()=>signal.throwIfAborted());return {state,revision,bytes};
}
export const selectedPortalRecord=(state:PortalRecordState,kind:PortalRecordKind)=>[...state.entries].reverse().find(e=>e.request.kind===kind)??null;
export async function resolvePortalRecord(jobDir:string,kind:PortalRecordKind,settings:PortalRecordSettings,targetBinding?:PortalTargetBinding){
  const loaded=await readPortalRecordState(jobDir),entry=selectedPortalRecord(loaded.state,kind),plan=entry?.request.plan;
  if(!entry||!plan)return null;
  if(plan.target.configurationSha256!==portalRecordConfiguration(kind,settings,targetBinding))throw new Error('portal-record-target-configuration-changed');
  const signal=AbortSignal.timeout(limits.deadlineMs),context=await readDatasetVersionContextFromLockedJob(jobDir,loaded.state.jobId,signal);
  if(context.revision!==plan.versionRevision||context.record?.request.parent?.jobId!==plan.parentJobId)throw new Error('portal-record-predecessor-changed');
  const source=await readCsvOriginalSourceFromLockedJob(path.dirname(path.dirname(jobDir)),loaded.state.jobId,signal);
  if(source.source.job.status!=='completed'||source.source.csv.sha256!==plan.originals.source.sha256||source.source.csv.bytes!==plan.originals.source.bytes||source.source.dialect.delimiter!==context.record.source.delimiter)throw new Error('portal-record-original-changed');
  const binding:PortalRecordBinding={schemaVersion:'sodpub-portal-record-binding-1',kind,jobId:loaded.state.jobId,selectionRevision:loaded.revision,changeId:entry.request.changeId,
    predecessorJobId:plan.parentJobId,attemptId:plan.attemptId,recordId:plan.target.recordId,remoteId:plan.target.remoteId,versionRevision:plan.versionRevision,
    configurationSha256:plan.target.configurationSha256,baselineSha256:plan.baseline.sha256};
  const baseline=await readOwnPortalBaseline(jobDir,binding)??plan.baseline;binding.baselineSha256=baseline.sha256;
  return {binding,entry,plan,baseline};
}
export type ResolvedPortalRecord=NonNullable<Awaited<ReturnType<typeof resolvePortalRecord>>>;
const mutexes=new Map<string,Promise<unknown>>();let waiting=0;
export async function withPortalRecordLock<T>(kind:PortalRecordKind,target:string,scope:string,recordId:string,action:()=>Promise<T>):Promise<T>{
  if(waiting>=64)throw new Error('portal-record-publication-busy');const key=workbenchDraftJson([kind,new URL(target).href.replace(/\/+$/,''),kind==='ckan'?null:scope,recordId]),deadline=Date.now()+limits.deadlineMs;waiting++;
  const next=(mutexes.get(key)??Promise.resolve()).catch(()=>undefined).then(()=>{if(Date.now()>deadline)throw new Error('portal-record-publication-wait-expired');return action();});mutexes.set(key,next);
  try{return await next;}finally{waiting--;if(mutexes.get(key)===next)mutexes.delete(key);}
}
async function readOwnPortalBaseline(jobDir:string,binding:PortalRecordBinding):Promise<PortalRecordBaseline|null>{
  const signal=AbortSignal.timeout(limits.deadlineMs),pointer=path.join(jobDir,'connectors','portal-record-baselines',binding.changeId+'.json');
  let selected:Record<string,unknown>;try{selected=(await runtimeJson(pointer,signal,4096)).value as Record<string,unknown>;}catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT')return null;throw error;}
  if(!selected||!nativeStartUuid(selected.attemptId)||typeof selected.sha256!=='string')throw new Error('portal-record-baseline-pointer-invalid');
  const directory=path.join(jobDir,'connectors',binding.kind+'-publications',selected.attemptId);
  const bytes=await runtimeJson(path.join(directory,'remote-baseline.json'),signal,limits.planBytes),value=bytes.value as {changeId:string;recordId:string;configurationSha256:string;baseline:PortalRecordBaseline};
  const result=(await runtimeJson(path.join(directory,'result.json'),signal,1024*1024)).value as {status:string;attemptId:string;remoteBaseline?:{bytes:number;sha256:string}};
  if(bytes.sha256!==selected.sha256||result.attemptId!==selected.attemptId||result.status!==(binding.kind==='ckan'?'completed':'accepted')||result.remoteBaseline?.sha256!==bytes.sha256||result.remoteBaseline.bytes!==bytes.bytes
    ||value.changeId!==binding.changeId||value.recordId!==binding.recordId||value.configurationSha256!==binding.configurationSha256||value.baseline?.ownerJobId!==binding.jobId
    ||Buffer.byteLength(value.baseline.body)!==value.baseline.bytes||hash(value.baseline.body)!==value.baseline.sha256)throw new Error('portal-record-baseline-invalid');
  return value.baseline;
}
export async function retainPortalRecordAttempt(directory:string,record:ResolvedPortalRecord|null){
  if(!record)return;
  const bytes=Buffer.from(JSON.stringify({schemaVersion:'sodpub-portal-record-attempt-1',selection:record.entry,binding:record.binding,baseline:record.baseline},null,2)+'\n');
  if(bytes.length>limits.stateBytes)throw new Error('portal-record-attempt-snapshot-limit');
  await writeFile(path.join(directory,'record-target.json'),bytes,{flag:'wx'});
}
export async function retainPortalBaseline(directory:string,record:ResolvedPortalRecord,baseline:PortalRecordBaseline){
  const body=Buffer.from(JSON.stringify({changeId:record.binding.changeId,recordId:record.binding.recordId,configurationSha256:record.binding.configurationSha256,baseline},null,2)+'\n');
  if(body.length>limits.planBytes)throw new Error('portal-record-baseline-limit');await writeFile(path.join(directory,'remote-baseline.json'),body,{flag:'wx'});return {bytes:body.length,sha256:hash(body)};
}
export async function commitPortalBaselinePointer(jobDir:string,record:ResolvedPortalRecord,attemptId:string,proof:{sha256:string}|null){
  if(!proof)return;try{const dir=path.join(jobDir,'connectors','portal-record-baselines');await mkdir(dir,{recursive:true});await runtimeDirectory(dir);
    await writeDurableJson(path.join(dir,record.binding.changeId+'.json'),{attemptId,sha256:proof.sha256});}catch{/* Remote acceptance remains separate; retained attempt still preserves the baseline. */}
}
