import path from 'node:path';
import {mkdir,readdir} from 'node:fs/promises';
import {PORTAL_RECORD_LIMITS as limits,isPortalRecordPlan,isPortalRecordChange,isPortalRecordState,portalRecordPlanContent,portalRecordChangeContent,portalRecordEntryContent,
  portalRecordId,nativeStartUuid,principalActor,isVerifiedActor,type PortalRecordPlan,type PortalRecordChange,type PortalRecordKind,type PortalRecordEntry,type VerifiedActor} from '@sodpub/core';
import {runtimeJson,runtimeFile,runtimeDirectory,runtimeDigest as hash} from './nodeRuntimeFiles.js';
import {readDatasetVersionContextFromLockedJob} from './datasetVersionLinks.js';
import {readCsvOriginalSourceFromLockedJob} from './csvOriginalSource.js';
import {readPortalRecordState,selectedPortalRecord,portalRecordConfiguration,portalRecordFile,withPortalRecordLock} from './portalRecordState.js';
import {readPortalRecordRemote,samePortalBaseline,portalBaseline} from './portalRecordRemote.js';
import {captureSelectedCkanConfiguration} from './ckan.js';
import {captureSelectedPiveauConfiguration} from './piveau.js';
import {withMetadataLock,withMetadataLocks} from './metadataMutation.js';
import {writeDurableJson} from './durableJson.js';
import {markPackageStale} from './packageRefresh.js';
import {authMode} from './auth.js';
export class PortalRecordError extends Error{constructor(readonly code:string,readonly status=409){super(code);}}
const job=(dataDir:string,jobId:string)=>{if(!nativeStartUuid(jobId))throw new PortalRecordError('portal-record-job-invalid',400);return path.join(path.resolve(dataDir),jobId,'sodpub-output');};
export async function portalRecordObservation(jobDir:string,result:unknown=null,signal=AbortSignal.timeout(limits.deadlineMs)){
  const loaded=await readPortalRecordState(jobDir,signal),summary=(entry:PortalRecordEntry)=>({changeId:entry.request.changeId,kind:entry.request.kind,at:entry.at,actor:entry.request.actor,rationale:entry.request.rationale,
    predecessorJobId:entry.request.plan?.parentJobId??null,recordId:entry.request.plan?.target.recordId??null,requestSha256:entry.requestSha256,revision:entry.revision});
  const c=selectedPortalRecord(loaded.state,'ckan'),p=selectedPortalRecord(loaded.state,'piveau');
  return {schemaVersion:'sodpub-portal-record-targets-observation-1',jobId:loaded.state.jobId,observedAt:new Date().toISOString(),revision:loaded.revision,changes:loaded.state.entries.length,
    choices:{ckan:c?summary(c):null,piveau:p?summary(p):null},recent:loaded.state.entries.slice(-5).reverse().map(summary),result};
}
async function attemptId(jobDir:string,kind:PortalRecordKind,selected:string|undefined,signal:AbortSignal){
  if(selected){if(!nativeStartUuid(selected))throw new PortalRecordError('portal-record-attempt-invalid',400);return selected;}
  const root=path.join(jobDir,'connectors',kind+'-publications');await runtimeDirectory(root);const entries=await readdir(root,{withFileTypes:true});
  if(entries.length>100)throw new PortalRecordError('portal-record-choose-exact-attempt');
  const eligible:Array<{id:string;at:string}>=[];
  for(const entry of entries){signal.throwIfAborted();if(!entry.isDirectory()||!nativeStartUuid(entry.name))throw new PortalRecordError('portal-record-choose-exact-attempt');
    const value=(await runtimeJson(path.join(root,entry.name,'result.json'),signal,1024*1024)).value as {attemptId:string;timestamp:string;status:string};
    if(value.attemptId!==entry.name||typeof value.timestamp!=='string'||!Number.isFinite(Date.parse(value.timestamp)))throw new PortalRecordError('portal-record-choose-exact-attempt');
    if(value.status===(kind==='ckan'?'completed':'accepted'))eligible.push({id:entry.name,at:value.timestamp});
  }
  eligible.sort((a,b)=>Date.parse(b.at)-Date.parse(a.at));
  if(!eligible.length||eligible[1]&&Date.parse(eligible[1].at)===Date.parse(eligible[0].at))throw new PortalRecordError('portal-record-choose-exact-attempt');return eligible[0].id;
}
async function buildLocked(dataDir:string,jobId:string,parentJobId:string,kind:PortalRecordKind,selectedAttempt:string|undefined,signal:AbortSignal){
  const ownDir=job(dataDir,jobId),parentDir=job(dataDir,parentJobId),loaded=await readPortalRecordState(ownDir,signal),version=await readDatasetVersionContextFromLockedJob(ownDir,jobId,signal);
  if(version.record?.request.parent?.jobId!==parentJobId)throw new PortalRecordError('portal-record-declared-predecessor-required');
  const own=await readCsvOriginalSourceFromLockedJob(dataDir,jobId,signal),parent=await readCsvOriginalSourceFromLockedJob(dataDir,parentJobId,signal);
  if(own.source.job.status!=='completed'||parent.source.job.status!=='completed')throw new PortalRecordError('portal-record-completed-jobs-required');
  if(own.source.csv.sha256!==version.record.source.csv.sha256||own.source.csv.bytes!==version.record.source.csv.bytes||own.source.dialect.delimiter!==version.record.source.delimiter
    ||parent.source.csv.sha256!==version.record.parent?.source.csv.sha256||parent.source.csv.bytes!==version.record.parent.source.csv.bytes||parent.source.dialect.delimiter!==version.record.parent.source.delimiter)throw new PortalRecordError('portal-record-declared-source-changed');
  const id=await attemptId(parentDir,kind,selectedAttempt,signal),directory=path.join(parentDir,'connectors',kind+'-publications',id);
  const request=await runtimeJson(path.join(directory,'request.json'),signal,1024*1024),result=await runtimeJson(path.join(directory,'result.json'),signal,1024*1024);
  const r=request.value as any,s=result.value as any;
  if(s.attemptId!==id||s.revision!==r.revision||s.status!==(kind==='ckan'?'completed':'accepted'))throw new PortalRecordError('portal-record-successful-receipt-required');
  const resolved=kind==='ckan'?await captureSelectedCkanConfiguration(ownDir):await captureSelectedPiveauConfiguration(ownDir),settings=resolved.settings;
  const scope=kind==='ckan'?(settings as {ownerOrg:string}).ownerOrg:(settings as {catalogue:string}).catalogue;
  if(!settings.apiKey||r.target!==settings.baseUrl)throw new PortalRecordError('portal-record-destination-mismatch');
  let recordId:string,remoteId:string|null=null,metadata:{bytes:number;sha256:string}|null=null;
  if(kind==='ckan'){
    if(r.package?.owner_org!==scope||r.package?.extras?.filter((e:any)=>e.key==='sodpub_job_id'&&e.value===parentJobId).length!==1||typeof s.remotePackageId!=='string'
      ||!Array.isArray(r.resources)||r.resources.length!==6||r.resources.some((f:any)=>s.steps?.filter((step:any)=>step.localPath===f.localPath&&['resource_create','resource_patch'].includes(step.action)).length!==1))throw new PortalRecordError('portal-record-ckan-receipt-invalid');
    recordId=r.package.name;remoteId=s.remotePackageId;
  }else{
    if(r.catalogue!==scope||s.catalogue!==scope||s.target!==r.target||s.originalId!==r.originalId)throw new PortalRecordError('portal-record-piveau-receipt-invalid');
    recordId=r.originalId;const file=await runtimeFile(path.join(directory,'metadata.ttl'),signal,{maximum:limits.remoteBytes,retain:true});metadata={bytes:file.bytes,sha256:file.sha256};
    if(file.bytes!==r.bytes||file.sha256!==r.sha256||portalBaseline(new TextDecoder('utf-8',{fatal:true}).decode(file.data),'text/turtle').ownerJobId!==parentJobId)throw new PortalRecordError('portal-record-piveau-metadata-invalid');
  }
  if(!portalRecordId(recordId))throw new PortalRecordError('portal-record-managed-identity-required');
  const target={kind,url:settings.baseUrl,scope,recordId,remoteId,configurationSha256:portalRecordConfiguration(kind,settings,resolved.binding)};
  const baseline=await readPortalRecordRemote(target,settings.apiKey,signal);
  const previouslyOwned=loaded.state.entries.some(e=>e.request.plan?.target.kind===kind&&e.request.plan.target.recordId===recordId&&e.request.plan.target.url===target.url&&e.request.plan.target.scope===scope);
  if(baseline.ownerJobId!==parentJobId&&!(baseline.ownerJobId===jobId&&previouslyOwned))throw new PortalRecordError('portal-record-current-owner-mismatch');
  const plan:PortalRecordPlan={schemaVersion:'sodpub-portal-record-plan-1',jobId,parentJobId,attemptId:id,observedAt:new Date().toISOString(),revision:'',selectionRevision:loaded.revision,
    versionRevision:version.revision,sourceRevision:own.source.revision,parentSourceRevision:parent.source.revision,originals:{source:own.source.csv,parent:parent.source.csv},
    receipt:{request:{bytes:request.bytes,sha256:request.sha256},result:{bytes:result.bytes,sha256:result.sha256},metadata},target,baseline,
    scope:'explicit-predecessor-record-update-no-approval-or-remote-mutation'};
  plan.revision=hash(portalRecordPlanContent(plan));if(!isPortalRecordPlan(plan)||Buffer.byteLength(JSON.stringify(plan))>limits.planBytes)throw new PortalRecordError('portal-record-plan-limit',413);
  return {plan,settings,loaded};
}
export async function previewPortalRecord(dataDir:string,jobId:string,kind:PortalRecordKind,selectedAttempt:string|undefined,signal:AbortSignal){
  const ownDir=job(dataDir,jobId),initial=await withMetadataLock(ownDir,()=>readDatasetVersionContextFromLockedJob(ownDir,jobId,signal)),parentId=initial.record?.request.parent?.jobId;
  if(!parentId)throw new PortalRecordError('portal-record-declared-predecessor-required');
  return withMetadataLocks([ownDir,job(dataDir,parentId)],async()=>{signal.throwIfAborted();const value=await buildLocked(dataDir,jobId,parentId,kind,selectedAttempt,signal);
    if(value.plan.versionRevision!==initial.revision)throw new PortalRecordError('portal-record-predecessor-changed');return value.plan;});
}
export async function changePortalRecord(dataDir:string,jobId:string,input:unknown,signal:AbortSignal,verifiedActor:VerifiedActor|undefined,guard:()=>void,audit:(entry:PortalRecordEntry)=>Promise<unknown>){
  if(!isPortalRecordChange(input)||Buffer.byteLength(JSON.stringify(input))>limits.requestBytes||input.plan&&input.plan.jobId!==jobId)throw new PortalRecordError('portal-record-request-invalid',400);
  if(authMode()==='principals'&&(!isVerifiedActor(verifiedActor)||input.actor!==principalActor(verifiedActor)))throw new PortalRecordError('portal-record-actor-required',403);
  const ownDir=job(dataDir,jobId),parentId=input.plan?.parentJobId,requestSha256=hash(portalRecordChangeContent(input));
  return withMetadataLocks([ownDir,...(parentId?[job(dataDir,parentId)]:[])],async()=>{
    signal.throwIfAborted();const loaded=await readPortalRecordState(ownDir,signal),old=loaded.state.entries.find(e=>e.request.changeId===input.changeId);
    if(old){if(old.requestSha256!==requestSha256)throw new PortalRecordError('portal-record-change-conflict');return portalRecordObservation(ownDir,{changeId:input.changeId,requestSha256,reused:true,auditRecorded:null});}
    if(loaded.revision!==input.expectedRevision)throw new PortalRecordError('portal-record-selection-changed');if(loaded.state.entries.length>=limits.changes)throw new PortalRecordError('portal-record-history-limit',413);guard();
    const commit=async(admittedRemote:PortalRecordEntry['admittedRemote'])=>{
      signal.throwIfAborted();guard();const entry:PortalRecordEntry={request:structuredClone(input),requestSha256,at:new Date().toISOString(),admittedRemote,...(verifiedActor?{verifiedActor}:{}),revision:''};
      entry.revision=hash(portalRecordEntryContent(entry));const state={...loaded.state,entries:[...loaded.state.entries,entry]};
      if(!isPortalRecordState(state)||Buffer.byteLength(JSON.stringify(state,null,2))>limits.stateBytes)throw new PortalRecordError('portal-record-history-limit',413);
      await markPackageStale(ownDir,'Explicit predecessor portal record selection changed');const dir=path.join(ownDir,'connectors');await mkdir(dir,{recursive:true});await runtimeDirectory(dir);await writeDurableJson(portalRecordFile(ownDir),state);
      let auditRecorded=false;try{await audit(entry);auditRecorded=true;}catch{/* Original state is already committed. */}
      return portalRecordObservation(ownDir,{changeId:input.changeId,requestSha256,reused:false,auditRecorded});
    };
    if(!input.plan){const source=await readCsvOriginalSourceFromLockedJob(dataDir,jobId,signal);if(source.source.job.status!=='completed')throw new PortalRecordError('portal-record-completed-jobs-required');return commit(null);}
    const selected=input.plan;
    return withPortalRecordLock(input.kind,selected.target.url,selected.target.scope,selected.target.recordId,async()=>{
      const fresh=await buildLocked(dataDir,jobId,parentId!,input.kind,selected.attemptId,signal);
      const bound={...fresh.plan,baseline:selected.baseline};
      if(hash(portalRecordPlanContent(selected))!==selected.revision||hash(portalRecordPlanContent(bound))!==selected.revision||!samePortalBaseline(selected.baseline,fresh.plan.baseline))throw new PortalRecordError('portal-record-plan-changed');
      return commit({bytes:fresh.plan.baseline.bytes,sha256:fresh.plan.baseline.sha256});
    });
  });
}
