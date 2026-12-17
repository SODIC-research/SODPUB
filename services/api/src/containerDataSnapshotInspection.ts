import path from 'node:path';
import { lstat } from 'node:fs/promises';
import { CONTAINER_DATA_LIMITS as limits, SEMANTIC_REPLAY_LIMITS, isContainerDataAttempt, isContainerDataRequest, isContainerDataResult, isContainerDataPass,
  containerDataCapacity,containerDataLimits,apiDataSnapshotRevisionInput,apiDataManifestCapacity,
  isSemanticSoftware, semanticSoftwareContent, isPreservationInventory, canonicalPreservationInventory, preservationHash, apiDataInventoryInput, workbenchDraftJson, type ContainerDataPass } from '@sodpub/core';
import { runtimeDirectory, runtimeJson, runtimeFile, runtimeTopEntries, runtimeDigest as hash } from './nodeRuntimeFiles.js';
import { inspectDeploymentLifecycle } from './deploymentLifecycle.js';
import { containerDataHistoryInventory } from './containerDataHistory.js';
import { readContainerDataPhase, ContainerDataSnapshotError } from './containerDataSnapshot.js';
import { inspectApiDataSnapshot } from './apiDataSnapshots.js';

function fail():never{throw new ContainerDataSnapshotError();}
const same=(a:unknown,b:unknown)=>workbenchDraftJson(a)===workbenchDraftJson(b);
const proof=(v:{bytes:number;sha256:string})=>({bytes:v.bytes,sha256:v.sha256});
/** Local retained files only. No daemon request, original source access, claim acquisition, extraction or application start. */
export async function inspectContainerDataSnapshot(options:{directory:string;attemptSha256:string;resultSha256?:string;signal:AbortSignal}){
  if(!preservationHash(options.attemptSha256)||options.resultSha256!==undefined&&!preservationHash(options.resultSha256))fail();
  const signal=AbortSignal.any([options.signal,AbortSignal.timeout(limits.operationMs)]),directory=await runtimeDirectory(options.directory);
  const read=(name:string,maximum:number=limits.metadataBytes)=>runtimeJson(path.join(directory,...name.split('/')),signal,maximum);
  const roots=await runtimeTopEntries(directory,14),dirs=['source','captured-data','snapshot','before','between','after'],files=['request.json','attempt.json','history.json','controller-software.json','result.json','result.sha256'];
  if(roots.some(e=>e.isSymbolicLink()||(dirs.includes(e.name)?!e.isDirectory():!files.includes(e.name)&&!/^pass-[12]\.json$/.test(e.name)||!e.isFile())))fail();
  const a=await read('attempt.json'),attempt=a.value,r=await read('request.json',limits.requestBytes),request=r.value;
  if(a.sha256!==options.attemptSha256||!isContainerDataAttempt(attempt)||!isContainerDataRequest(request)||!same(attempt.request,proof(r))||attempt.captureId!==request.captureId
    ||attempt.actor!==request.actor||attempt.rationale!==request.rationale||attempt.source.attemptSha256!==request.lifecycle.attemptSha256||attempt.source.resultSha256!==request.lifecycle.resultSha256
    ||attempt.source.apiContainerId!==request.apiContainerId||path.resolve(attempt.requestBase,request.lifecycle.directory)!==attempt.source.directory)fail();
  const capacity=containerDataCapacity(attempt),selectedLimits=containerDataLimits(capacity);
  if(containerDataCapacity(request)!==capacity)fail();
  try{await lstat(path.join(directory,'result.json'));}catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT'&&options.resultSha256===undefined)
    return {schemaVersion:capacity==='research'?'sodpub-container-data-inspection-2':'sodpub-container-data-inspection-1',...(capacity==='research'?{capacity}:{}),directory,attemptSha256:a.sha256,captureId:attempt.captureId,state:'no-final-result',snapshot:'not-confirmed',
      scope:'request-and-attempt-only; partial-payload-history-and-daemon-not-verified; no-action'};throw error;}
  const resultRaw=await read('result.json'),result=resultRaw.value;
  if(!isContainerDataResult(result)||containerDataCapacity(result)!==capacity||result.captureId!==attempt.captureId||!same(result.attempt,proof(a))||options.resultSha256!==undefined&&resultRaw.sha256!==options.resultSha256)fail();
  const checksum=await runtimeFile(path.join(directory,'result.sha256'),signal,{maximum:128,retain:true});if(checksum.data?.toString('utf8')!==resultRaw.sha256+'  result.json\n')fail();
  const historyRaw=await read('history.json',limits.inventoryBytes),history=historyRaw.value;
  if(!same(proof(historyRaw),attempt.history)||!isPreservationInventory(history)||history.sha256!==hash(canonicalPreservationInventory(history))
    ||(await containerDataHistoryInventory(path.join(directory,'source'),signal)).sha256!==history.sha256)fail();
  const source=await inspectDeploymentLifecycle({directory:path.join(directory,'source'),attemptSha256:attempt.source.attemptSha256,resultSha256:attempt.source.resultSha256,signal});
  if(source.plan.action!=='stop'||source.plan.leaveMonitorUnchanged||source.plan.operationId!==attempt.source.operationId||source.plan.dockerContext!==attempt.source.dockerContext
    ||source.plan.projectName!==attempt.source.projectName||source.plan.expectedEngineId!==attempt.source.expectedEngineId||source.plan.version!==attempt.version
    ||source.plan.bindings.find(b=>b.service==='api')?.containerId!==attempt.source.apiContainerId||source.result?.state!=='stopped-observed')fail();
  const softwareRaw=await read('controller-software.json',SEMANTIC_REPLAY_LIMITS.softwareJsonBytes),software=softwareRaw.value;
  if(!same(proof(softwareRaw),attempt.software.proof)||!isSemanticSoftware(software)||software.identitySha256!==attempt.software.identitySha256||hash(semanticSoftwareContent(software))!==software.identitySha256)fail();
  const passes:ContainerDataPass[]=[];
  for(const p of result.passes){const raw=await read(p.file,selectedLimits.inventoryBytes),v=raw.value;
    if(!same(proof(raw),p.proof)||!isContainerDataPass(v)||containerDataCapacity(v)!==capacity||v.revision!==hash(workbenchDraftJson(apiDataSnapshotRevisionInput(v.inventory,capacity))))fail();passes.push(v);}
  const comparison=passes.length===2?(passes[0].revision===passes[1].revision&&same(passes[0].inventory,passes[1].inventory)?'matched':'different'):'not-assessed';
  if(result.contentComparison!==comparison)fail();
  const observations:Awaited<ReturnType<typeof readContainerDataPhase>>[]=[];for(const p of result.observations)observations.push(await readContainerDataPhase(path.join(directory,p.phase),attempt,p.proof,p.setting,signal));
  const sourceComparison=observations.length<2?'not-assessed':observations.some(v=>!same(v,observations[0]))?'different':'matched';
  if(result.sourceComparison!==sourceComparison)fail();
  let snapshot=null;
  if(result.snapshot){
    const checked=await inspectApiDataSnapshot(path.join(directory,'snapshot'),result.snapshot.manifestSha256,signal);
    if(apiDataManifestCapacity(checked.manifest)!==capacity||!passes.length||checked.manifest.sourceRevision!==passes[0].revision||!same(apiDataInventoryInput(checked.manifest),passes[0].inventory)||checked.manifest.version!==attempt.version
      ||checked.manifest.actor!==attempt.actor||checked.manifest.rationale!==attempt.rationale||result.snapshot.sourceRevision!==passes[0].revision
      ||result.snapshot.files!==checked.manifest.files.length||result.snapshot.bytes!==checked.manifest.bytes)fail();
    snapshot={snapshotId:checked.manifest.snapshotId,manifestSha256:checked.manifestSha256,sourceRevision:checked.manifest.sourceRevision,files:checked.manifest.files.length,bytes:checked.manifest.bytes};
  }
  return {schemaVersion:capacity==='research'?'sodpub-container-data-inspection-2':'sodpub-container-data-inspection-1',...(capacity==='research'?{capacity}:{}),directory,attemptSha256:a.sha256,resultSha256:resultRaw.sha256,resultPin:options.resultSha256?'matched':'not-provided',captureId:attempt.captureId,
    state:result.state,snapshot,contentComparison:comparison,sourceComparison,passesVerified:passes.length,phaseObservationsVerified:observations.length,controllerSoftwareIdentity:software.identitySha256,
    scope:{retainedPayload:'ordinary-snapshot-contents-rehashed',stagingCopy:'retained-not-rechecked',originalPaths:'not-reopened',currentContainerOrDaemon:'not-observed',processAction:'none',signature:'none'}};
}
