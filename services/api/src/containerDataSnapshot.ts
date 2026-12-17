import path from 'node:path';
import { mkdir, open } from 'node:fs/promises';
import {
  SODPUB_VERSION, CONTAINER_DATA_LIMITS as limits, CONTAINER_DATA_SCOPE as scope, SEMANTIC_REPLAY_LIMITS,
  CONTAINER_DATA_RESEARCH_SCOPE,containerDataCapacity,containerDataLimits,
  isContainerDataRequest, isContainerDataAttempt, isContainerDataPass, isContainerDataResult, isDeploymentStartupPlan,
  isDeploymentContainer, isDeploymentEngine, isStartupResources, workbenchDraftJson,
  type ContainerDataAttemptLegacy,type ContainerDataResultLegacy,type ContainerDataAttempt, type ContainerDataResult, type PreservationProof
} from '@sodpub/core';
import { inspectDeployment } from '../../../packages/core/dist/deploymentObservation.js';
import { observeDeploymentApiDataSetting } from '../../../packages/core/dist/deploymentDocker.js';
import { inspectDeploymentLifecycle, observeDeploymentLifecycle } from './deploymentLifecycle.js';
import { assertStartupOutputDisjoint } from './deploymentStartup.js';
import { readPreservationFile, writePreservationFile, reservePreservationOutput } from './installationPreservationFiles.js';
import { runtimeDirectory, runtimeJson, runtimeEncode as encode, runtimeDigest as hash } from './nodeRuntimeFiles.js';
import { containerDataHistoryInventory, copyContainerDataHistory } from './containerDataHistory.js';
import { captureSemanticReplaySoftware } from './semanticReplaySoftware.js';
import { streamContainerApiData } from './containerDataDocker.js';
import { createApiDataSnapshot, observeStableApiData } from './apiDataSnapshots.js';
import type { ContainerDataSink } from './containerDataTar.js';

export class ContainerDataSnapshotError extends Error {constructor(){super('container-data-snapshot-unconfirmed-keep-partial-output');}}
function fail():never{throw new ContainerDataSnapshotError();}
const same=(a:unknown,b:unknown)=>workbenchDraftJson(a)===workbenchDraftJson(b);
const proof=(v:PreservationProof)=>({bytes:v.bytes,sha256:v.sha256});
const stamp=()=>new Date().toISOString();
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);

/** Private local phase evidence. Reads captured bytes only; no Docker command or original host path is opened. */
export async function readContainerDataPhase(directory:string,attempt:ContainerDataAttempt,expected:PreservationProof,settingProof:PreservationProof,signal:AbortSignal){
  const raw=await runtimeJson(path.join(directory,'observation.json'),signal,4*1024*1024),v=raw.value;
  if(!same(proof(raw),expected)||!object(v)||v.schemaVersion!=='sodpub-deployment-lifecycle-observation-1'||v.operationId!==attempt.source.operationId
    ||v.action!=='stop'||v.error!==null||v.desiredStateObserved!==true||!object(v.attempt)||v.attempt.sha256!==attempt.source.attemptSha256||!object(v.current))fail();
  const current=await runtimeJson(path.join(directory,'current/observation.json'),signal,4*1024*1024),c=current.value;
  if(!same(proof(current),v.current)||!object(c)||c.error!==null||!object(c.capture)||typeof c.capture.sha256!=='string'
    ||!isDeploymentEngine(c.engineBefore)||!isDeploymentEngine(c.engineAfter)||c.engineBefore.id!==attempt.source.expectedEngineId||!same(c.engineBefore,c.engineAfter)
    ||!isStartupResources(c.resourcesBefore)||!isStartupResources(c.resourcesAfter)||!same(c.resourcesBefore,c.resourcesAfter))fail();
  const captured=(await inspectDeployment({manifestFile:path.join(directory,'current/capture/capture.json'),manifestSha256:c.capture.sha256,signal})).observation;
  const row=captured.containers.find(r=>r.selection.id==='api'),api=row?.after;
  if(!row||!api||!isDeploymentContainer(api)||!same(row.before,api)||api.id!==attempt.source.apiContainerId||api.compose.project!==attempt.source.projectName||api.compose.service!=='api'
    ||api.state.running||api.state.status!=='exited'||api.state.exitCode!==0||api.state.paused||api.state.restarting||api.state.dead||api.state.oomKilled||api.privileged
    ||row.build.state!=='captured'||row.build.summary?.component!=='api'||row.build.summary.mode!=='docker'||row.build.summary.version!==attempt.version||row.findings.length)fail();
  const mounts=api.mounts.filter(m=>m.destination==='/app/data');
  if(mounts.length!==1||!['bind','volume'].includes(mounts[0].type)||!mounts[0].readWrite)fail();
  const setting=await runtimeJson(path.join(directory,'api-setting.json'),signal,65536),s=setting.value;
  if(!same(proof(setting),settingProof)||!object(s)||Object.keys(s).length!==5||s.schemaVersion!=='sodpub-container-api-setting-1'||s.containerId!==api.id
    ||s.dataDirectory!=='/app/data'||s.source!=='explicit-single-container-environment'||typeof s.at!=='string'||!Number.isFinite(Date.parse(s.at)))fail();
  return {api,build:row.build.summary,engine:c.engineAfter,resources:c.resourcesAfter};
}
/** Two complete archive passes. Only private new output is written; the original container is never executed or modified. */
export async function captureContainerDataSnapshot(options:{requestFile:string;requestSha256:string;output:string;signal:AbortSignal}){
  const signal=AbortSignal.any([options.signal,AbortSignal.timeout(limits.operationMs)]),requestFile=path.resolve(options.requestFile),requestBase=await runtimeDirectory(path.dirname(requestFile));
  const raw=await runtimeJson(requestFile,signal,limits.requestBytes),request=raw.value;
  if(raw.sha256!==options.requestSha256||!isContainerDataRequest(request))fail();
  const capacity=containerDataCapacity(request),selectedLimits=containerDataLimits(capacity);
  const source=await runtimeDirectory(path.resolve(requestBase,request.lifecycle.directory));
  const selected=await inspectDeploymentLifecycle({directory:source,attemptSha256:request.lifecycle.attemptSha256,resultSha256:request.lifecycle.resultSha256,signal});
  if(selected.plan.action!=='stop'||selected.plan.leaveMonitorUnchanged||selected.result?.state!=='stopped-observed'||selected.plan.version!==SODPUB_VERSION
    ||selected.plan.bindings.find(b=>b.service==='api')?.containerId!==request.apiContainerId)fail();
  const parent=await runtimeJson(path.join(source,'parent/attempt.json'),signal,4*1024*1024);
  if(!isDeploymentStartupPlan(parent.value)||parent.sha256!==selected.plan.parent.sha256)fail();
  await assertStartupOutputDisjoint(path.join(source,'parent'),parent.value,options.output,signal);
  const history=await containerDataHistoryInventory(source,signal),historyBytes=encode(history),software=await captureSemanticReplaySoftware(signal),softwareBytes=encode(software);
  const directory=await reservePreservationOutput(options.output,[requestFile,source]);
  const initialAttempt:ContainerDataAttemptLegacy={schemaVersion:'sodpub-container-data-attempt-1',captureId:request.captureId,at:stamp(),actor:request.actor,rationale:request.rationale,version:SODPUB_VERSION,
    request:proof(raw),requestBase,source:{directory:source,attemptSha256:request.lifecycle.attemptSha256,resultSha256:request.lifecycle.resultSha256,operationId:selected.plan.operationId,
      dockerContext:selected.plan.dockerContext,projectName:selected.plan.projectName,expectedEngineId:selected.plan.expectedEngineId,apiContainerId:request.apiContainerId},
    history:{bytes:historyBytes.length,sha256:hash(historyBytes)},software:{file:'controller-software.json',proof:{bytes:softwareBytes.length,sha256:hash(softwareBytes)},identitySha256:software.identitySha256},scope};
  const attempt:ContainerDataAttempt=capacity==='research'?{...initialAttempt,schemaVersion:'sodpub-container-data-attempt-2',capacity:'research',scope:CONTAINER_DATA_RESEARCH_SCOPE}:initialAttempt;
  if(!isContainerDataAttempt(attempt))fail();
  const attemptProof=await writePreservationFile(path.join(directory,'attempt.json'),encode(attempt),limits.metadataBytes);
  await writePreservationFile(path.join(directory,'request.json'),raw.data!,limits.requestBytes);
  await writePreservationFile(path.join(directory,'history.json'),historyBytes,limits.inventoryBytes);
  await writePreservationFile(path.join(directory,'controller-software.json'),softwareBytes,SEMANTIC_REPLAY_LIMITS.softwareJsonBytes);
  await copyContainerDataHistory(source,path.join(directory,'source'),history,signal);
  const initialResult:ContainerDataResultLegacy={schemaVersion:'sodpub-container-data-result-1',captureId:request.captureId,at:stamp(),attempt:attemptProof,state:'incomplete',passes:[],observations:[],snapshot:null,
    contentComparison:'not-assessed',sourceComparison:'not-assessed',controllerSoftwareUnchanged:null,error:null,scope};
  const result:ContainerDataResult=capacity==='research'?{...initialResult,schemaVersion:'sodpub-container-data-result-2',capacity:'research',scope:CONTAINER_DATA_RESEARCH_SCOPE}:initialResult;
  const phase=async(name:'before'|'between'|'after')=>{
    const current=await observeDeploymentLifecycle({directory:path.join(directory,'source'),attemptSha256:request.lifecycle.attemptSha256,output:path.join(directory,name),signal});
    if(current.observation.error||!current.observation.desiredStateObserved||current.observation.action!=='stop')fail();
    const dataDirectory=await observeDeploymentApiDataSetting(attempt.source.dockerContext,attempt.source.apiContainerId,signal);
    const setting=await writePreservationFile(path.join(directory,name,'api-setting.json'),encode({schemaVersion:'sodpub-container-api-setting-1',containerId:attempt.source.apiContainerId,
      dataDirectory,source:'explicit-single-container-environment',at:stamp()}),65536);
    const expected={bytes:(await readPreservationFile(path.join(directory,name,'observation.json'),4*1024*1024,signal)).proof.bytes,sha256:current.sha256};
    const view=await readContainerDataPhase(path.join(directory,name),attempt,expected,setting,signal);
    result.observations.push({phase:name,proof:expected,setting});return view;
  };
  try{
    const before=await phase('before');
    const payload=path.join(directory,'captured-data');await mkdir(payload,{mode:0o700});
    const sink:ContainerDataSink={directory:async relative=>{await mkdir(path.join(payload,...relative.split('/')),{mode:0o700});},file:async(relative,bytes)=>{
      const held=await open(path.join(payload,...relative.split('/')),'wx',0o600);let offset=0;
      return {write:async part=>{if(offset+part.length>bytes)fail();let at=0;while(at<part.length){signal.throwIfAborted();const written=await held.write(part,at,part.length-at,offset);
        if(!written.bytesWritten)fail();at+=written.bytesWritten;offset+=written.bytesWritten;}},close:async()=>{try{if(offset!==bytes)fail();await held.sync();}finally{await held.close();}}};
    }};
    const first=await streamContainerApiData(attempt.source.dockerContext,attempt.source.apiContainerId,signal,sink,capacity);
    if(!isContainerDataPass(first)||containerDataCapacity(first)!==capacity)fail();
    result.passes.push({file:'pass-1.json',proof:await writePreservationFile(path.join(directory,'pass-1.json'),encode(first),selectedLimits.inventoryBytes)});
    const between=await phase('between');result.sourceComparison=same(before,between)?'matched':'different';if(result.sourceComparison!=='matched')fail();
    const second=await streamContainerApiData(attempt.source.dockerContext,attempt.source.apiContainerId,signal,undefined,capacity);
    if(!isContainerDataPass(second)||containerDataCapacity(second)!==capacity)fail();
    result.passes.push({file:'pass-2.json',proof:await writePreservationFile(path.join(directory,'pass-2.json'),encode(second),selectedLimits.inventoryBytes)});
    result.contentComparison=first.revision===second.revision&&same(first.inventory,second.inventory)?'matched':'different';if(result.contentComparison!=='matched')fail();
    const after=await phase('after');result.sourceComparison=same(before,after)?'matched':'different';if(result.sourceComparison!=='matched')fail();
    if((await containerDataHistoryInventory(source,signal)).sha256!==history.sha256||(await containerDataHistoryInventory(path.join(directory,'source'),signal)).sha256!==history.sha256
      ||!same(proof(await runtimeJson(requestFile,signal,limits.requestBytes)),proof(raw)))fail();
    result.controllerSoftwareUnchanged=(await captureSemanticReplaySoftware(signal)).identitySha256===software.identitySha256;if(!result.controllerSoftwareUnchanged)fail();
    // Preserve the ordinary snapshot's actual ownership semantics: normalize the checked private copy through its existing producer.
    // The Docker source itself has stopped-container/two-stream consistency, never an invented local owner claim.
    const staged=await observeStableApiData(payload,true,signal,capacity);if(staged.revision!==first.revision||!same(staged.inventory,first.inventory))fail();
    const checked=await createApiDataSnapshot(payload,path.join(directory,'snapshot'),{revision:first.revision,actor:request.actor,rationale:request.rationale,confirmedStopped:true,capacity},signal);
    result.snapshot={directory:'snapshot',manifestSha256:checked.manifestSha256,sourceRevision:first.revision,files:first.inventory.files.length,bytes:first.inventory.bytes};result.state='captured';
  }catch{result.error=signal.aborted?'interrupted':'unconfirmed';}
  result.at=stamp();if(!isContainerDataResult(result))fail();
  const saved=await writePreservationFile(path.join(directory,'result.json'),encode(result),limits.metadataBytes);
  await writePreservationFile(path.join(directory,'result.sha256'),Buffer.from(saved.sha256+'  result.json\n'),128);
  return {directory,resultSha256:saved.sha256,result};
}
