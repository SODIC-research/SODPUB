import path from 'node:path';
import {lstat,mkdir} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {SODPUB_VERSION,NATIVE_START_LIMITS as limits,NATIVE_START_PROTOCOL as protocol,NATIVE_START_CONFIGURATION as configurationNames,NATIVE_START_SCOPE as scope,NATIVE_CONTINUATION_LIMITS as continuationLimits,
  nativeContinuationCapacity,nativeContinuationLimits,
  isNativeRuntime,isNativeLaunch,isNativeInstallation,isNodeRuntimeCapsule,isNativeStartReport,preservationHash,preservationText,
  type NativeStartCode,type NativeStartReport,type NativeStartOwner,type NativeStartSource,type NativeStartRole} from '@sodpub/core';
import {verifyNativeRuntime} from './nativeRuntime.js';
import {inspectApiDataOwnership} from './dataOwnership.js';
import {reservePreservationOutput} from './installationPreservationFiles.js';
import {runtimeDirectory,runtimeNoClaims,runtimeJson,runtimeFile,runtimeWrite,runtimeEncode as encode} from './nodeRuntimeFiles.js';
import {nativeStartJournal,NativeStartError} from './nativeStartStorage.js';
import {nativeChild} from './nativeStartChild.js';
import {observeNativeStationary,verifyNativeStationary} from './nativeStationary.js';
import {inspectNativeContinuation,verifyNativeContinuation,observeContinuationState,sealNativeContinuation} from './nativeContinuation.js';
const proof=(v:{bytes:number;sha256:string})=>({bytes:v.bytes,sha256:v.sha256});
const same=(a:{bytes:number;sha256:string},b:{bytes:number;sha256:string})=>a.bytes===b.bytes&&a.sha256===b.sha256;
const stamp=()=>new Date().toISOString();
async function outputParent(output:string){
  let ancestor=await runtimeDirectory(path.dirname(path.resolve(output)));
  for(;;){for(const name of ['native-start-attempt.json','native-start.json','native-stop.json','native-runtime.json','native-runtime-attempt.json','native-installation.json','native-attempt.json']){
    try{await lstat(path.join(ancestor,name));}catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT')continue;throw error;}throw new NativeStartError('preflight-unavailable');}
    const next=path.dirname(ancestor);if(next===ancestor)return;ancestor=next;}
}
/** Starts the selected retained interpreter/application. This is not an inspection or a data-only command. */
export async function startNativeInstallation(options:{runtimeDirectory:string;runtimeSha256:string;assemblyDirectory:string;output:string;actor:string;rationale:string;confirmedStopped:boolean;signal:AbortSignal;
  previous?:{directory:string;manifestSha256:string};beforeSpawn?:(signal:AbortSignal)=>Promise<void>;onProgress?:(event:{type:string;code:NativeStartCode|null})=>void}){
  if(!options.confirmedStopped||!preservationHash(options.runtimeSha256)||options.previous&&(!preservationHash(options.previous.manifestSha256)||!preservationText(options.previous.directory))||!preservationText(options.actor,200)||options.actor.trim()!==options.actor||!preservationText(options.rationale,2000)||options.rationale.trim()!==options.rationale)throw new NativeStartError('preflight-unavailable');
  options.signal.throwIfAborted();
  const progress=(event:{type:string;code:NativeStartCode|null})=>{try{options.onProgress?.(event);}catch{/* A progress consumer cannot abandon owned child cleanup. */}};
  const preflightSignal=AbortSignal.any([options.signal,AbortSignal.timeout(continuationLimits.operationMs)]);
  const runtimeDirectoryPath=await runtimeDirectory(options.runtimeDirectory),assemblyDirectory=await runtimeDirectory(options.assemblyDirectory);await runtimeNoClaims(runtimeDirectoryPath);await runtimeNoClaims(assemblyDirectory);
  const raw=await runtimeJson(path.join(runtimeDirectoryPath,'native-runtime.json'),options.signal,limits.metadataBytes),runtime=raw.value;
  const launchRaw=await runtimeJson(path.join(runtimeDirectoryPath,'launch.json'),options.signal,limits.metadataBytes),launch=launchRaw.value;
  if(raw.sha256!==options.runtimeSha256||!isNativeRuntime(runtime)||runtime.assembly.directory!==assemblyDirectory||!same(launchRaw,runtime.launch)||!isNativeLaunch(launch))throw new NativeStartError('preflight-unavailable');
  await outputParent(options.output);
  const previous=options.previous?{directory:await runtimeDirectory(options.previous.directory),manifestSha256:options.previous.manifestSha256}:null;
  const directory=await reservePreservationOutput(options.output,[runtimeDirectoryPath,assemblyDirectory,...(previous?[previous.directory]:[])]),startupId=randomUUID(),startedAt=stamp();
  const source:NativeStartSource={runtimeDirectory:runtimeDirectoryPath,runtimeSha256:options.runtimeSha256,assemblyDirectory,assemblySha256:runtime.assembly.manifestSha256};
  const attempt=await runtimeWrite(path.join(directory,'native-start-attempt.json'),encode({schemaVersion:'sodpub-native-start-attempt-2',startupId,startedAt,actor:options.actor,rationale:options.rationale,source,previous,
    controller:{pid:process.pid,node:process.version,platform:process.platform,arch:process.arch,version:SODPUB_VERSION},scope}),limits.metadataBytes);
  for(const name of ['configuration','events','roles'])await mkdir(path.join(directory,name),{mode:0o700});
  let requested=false,reason:NativeStartCode|null=null,preflightComplete=false,startupSealed=false,monitor:ReturnType<typeof setInterval>|undefined,polling:Promise<void>|undefined;
  let releaseInterrupt:()=>void=()=>{};const interrupted=new Promise<void>(resolve=>{releaseInterrupt=resolve;});
  const requestStop=(code:NativeStartCode)=>{if(!requested){requested=true;reason=code;releaseInterrupt();progress({type:'stop-requested',code});}};
  const cancelled=()=>requestStop(startupSealed?'requested':'cancelled');options.signal.addEventListener('abort',cancelled,{once:true});if(options.signal.aborted)cancelled();
  const journal=nativeStartJournal(directory,startupId,requestStop);
  const children=(['api','frontend'] as const).map(role=>nativeChild({directory,role,definition:launch[role],journal,onFailure:requestStop,shouldStop:()=>requested,signal:options.signal}));
  let ownership:NativeStartOwner={state:'not-observed',id:null,pid:null,at:null},ownerId:string|null=null,gaps:NativeStartReport['gaps']=null;
  const configuration:NativeStartReport['configuration']=[];
  type StopResult={file:string;manifestSha256:string;report:NativeStartReport;continuation:Awaited<ReturnType<typeof sealNativeContinuation>>|{state:'not-eligible'|'unavailable';code:NativeStartCode|null}};
  let closing:Promise<StopResult>|undefined,stationarySha256:string|null=null;
  const observeOwner=async()=>{
    const at=stamp();
    try{
      const value=await inspectApiDataOwnership(runtime.definition.data.directory),record=value.owner.record,api=children[0].snapshot();
      try{await lstat(path.join(runtime.definition.data.directory,'.api-restore-in-progress.json'));return {state:'changed',id:null,pid:null,at} as NativeStartOwner;}
      catch(error){if((error as NodeJS.ErrnoException).code!=='ENOENT')throw error;}
      if(value.owner.state==='absent'&&value.maintenance.state==='absent')return {state:'absent',id:null,pid:null,at} as NativeStartOwner;
      if(value.maintenance.state==='absent'&&value.owner.state==='valid'&&record?.schemaVersion==='sodpub-api-data-owner-1'&&record.pid===api.pid&&record.version===SODPUB_VERSION&&(!ownerId||record.id===ownerId))return {state:'matching',id:record.id,pid:record.pid,at} as NativeStartOwner;
      return {state:'changed',id:record?.schemaVersion==='sodpub-api-data-owner-1'?record.id:null,pid:record?.pid??null,at} as NativeStartOwner;
    }catch{return {state:'unavailable',id:null,pid:null,at} as NativeStartOwner;}
  };
  const seal=async(phase:NativeStartReport['phase'],state:NativeStartReport['state'])=>{
    const eventHead=await journal.flush(),report:NativeStartReport={schemaVersion:'sodpub-native-start-report-1',startupId,phase,state,at:stamp(),actor:options.actor,rationale:options.rationale,
      source,attempt,configuration:[...configuration],eventHead,preflightComplete,reason,services:children.map(child=>child.snapshot()),ownership:{...ownership},gaps,scope};
    if(!isNativeStartReport(report))throw new NativeStartError('journal-unavailable');
    const file=phase==='startup'?'native-start.json':'native-stop.json',written=await runtimeWrite(path.join(directory,file),encode(report),limits.metadataBytes);
    return {file,manifestSha256:written.sha256,report};
  };
  const stop=()=>{
    requestStop('requested');if(closing)return closing;
    closing=(async()=>{
      if(monitor)clearInterval(monitor);
      // Frontend admission/proxies settle while the API still exists, then the API drains its writers.
      await children[1].stop();await children[0].stop();if(polling)await polling;
      if(preflightComplete&&children[0].snapshot().spawnObserved)ownership=await observeOwner();
      const services=children.map(child=>child.snapshot()),observed=services.filter(child=>child.spawnObserved);
      let clean=observed.length>0&&ownership.state==='absent'&&observed.every(child=>child.closed&&child.stopAcknowledged&&child.exit?.code===0&&child.exit.signal===null
        &&child.logs?.stdout.closed&&child.logs.stderr.closed&&!child.logs.stdout.error&&!child.logs.stderr.error);
      let continuation:StopResult['continuation']={state:'not-eligible',code:null},checkpoint:Awaited<ReturnType<typeof observeContinuationState>>|undefined;
      const checkpointSignal=AbortSignal.timeout(continuationLimits.operationMs);
      if(clean&&startup.report.state==='listening-observed'&&stationarySha256){
        progress({type:'stopped-state-checkpoint-started',code:null});
        try{checkpoint=await observeContinuationState({directory,stationarySha256,source},checkpointSignal);}
        catch{continuation={state:'unavailable',code:'checkpoint-unavailable'};if(reason==='requested')reason='checkpoint-unavailable';}
        ownership=await observeOwner();if(ownership.state!=='absent'){clean=false;checkpoint=undefined;continuation={state:'unavailable',code:'owner-unavailable'};}
      }
      const sealed=await seal('shutdown',observed.length===0?'no-child-observed':clean?'stopped-confirmed':'stop-unconfirmed');
      if(checkpoint){try{continuation=await sealNativeContinuation({directory,report:sealed,startupId,actor:options.actor,rationale:options.rationale,source,observed:checkpoint},checkpointSignal);}
        catch{continuation={state:'unavailable',code:'checkpoint-unavailable'};}}
      return {...sealed,continuation};
    })().finally(()=>{options.signal.removeEventListener('abort',cancelled);});return closing;
  };
  let startup:Awaited<ReturnType<typeof seal>>;
  try{
    await journal.append({type:'preflight-admitted'});if(requested)throw new NativeStartError('cancelled');
    if(previous){
      const selected=await inspectNativeContinuation(previous.directory,previous.manifestSha256,preflightSignal);
      if(selected.manifest.data.directory!==runtime.definition.data.directory)throw new NativeStartError('checkpoint-unavailable');
      await verifyNativeContinuation(selected,source,preflightSignal);gaps=selected.history.gaps;
      const selectedLimits=nativeContinuationLimits(nativeContinuationCapacity(selected.manifest));
      await mkdir(path.join(directory,'predecessor'),{mode:0o700});
      for(const [name,bytes,maximum]of [['native-continuation.json',selected.files.continuation,selectedLimits.manifestBytes],['native-stationary.json',selected.files.stationary,selectedLimits.treeBytes],['native-stop.json',selected.files.stop,limits.metadataBytes]]as const)
        await runtimeWrite(path.join(directory,'predecessor',name),bytes,maximum);
      stationarySha256=(await runtimeWrite(path.join(directory,'native-stationary.json'),selected.files.stationary,selectedLimits.treeBytes)).sha256;
    }else{
      const checked=await verifyNativeRuntime({directory:runtimeDirectoryPath,manifestSha256:options.runtimeSha256,assemblyDirectory,confirmedStopped:true,signal:preflightSignal});gaps=checked.gaps;
      const stationary=await observeNativeStationary(source,runtime.definition.data.directory,preflightSignal);
      await verifyNativeRuntime({directory:runtimeDirectoryPath,manifestSha256:options.runtimeSha256,assemblyDirectory,confirmedStopped:true,signal:preflightSignal});
      await verifyNativeStationary(stationary,preflightSignal);
      stationarySha256=(await runtimeWrite(path.join(directory,'native-stationary.json'),encode(stationary),nativeContinuationLimits(nativeContinuationCapacity(stationary)).treeBytes)).sha256;
    }
    const nativeRaw=await runtimeJson(path.join(assemblyDirectory,'native-installation.json'),preflightSignal,limits.metadataBytes),native=nativeRaw.value;
    if(nativeRaw.sha256!==runtime.assembly.manifestSha256||!isNativeInstallation(native))throw new NativeStartError('preflight-unavailable');
    const capsuleRaw=await runtimeJson(path.join(assemblyDirectory,'node-capsule/manifest.json'),preflightSignal,32*1024*1024),capsule=capsuleRaw.value;
    if(capsuleRaw.sha256!==native.nodeCapsule.manifestSha256||!isNodeRuntimeCapsule(capsule))throw new NativeStartError('preflight-unavailable');
    for(const [relative,role]of [['project/services/api/package.json','api'],['project/apps/frontend/package.json','frontend']]as const){
      const expected=capsule.tree.files.find(file=>file.path===relative);if(!expected)throw new NativeStartError('unsupported-supervision');
      const pkg=await runtimeJson(path.join(assemblyDirectory,'node',...relative.split('/')),preflightSignal,1024*1024),v=pkg.value;
      if(!same(pkg,expected)||!v||typeof v!=='object'||!('sodpubSupervisionContract'in v)||v.sodpubSupervisionContract!==protocol)throw new NativeStartError('unsupported-supervision');
      progress({type:role+'-contract-observed',code:null});
    }
    const pins={'native-runtime.json':proof(raw),'launch.json':runtime.launch,'native-runtime-request.json':runtime.request,'native-runtime-attempt.json':runtime.attempt,'host-environment.json':runtime.hostEnvironment,'empty.env':runtime.emptyEnvironment};
    for(const name of configurationNames){
      const input=await runtimeFile(path.join(runtimeDirectoryPath,name),preflightSignal,{maximum:limits.metadataBytes,retain:true});if(!same(input,pins[name]))throw new NativeStartError('preflight-unavailable');
      const copied=await runtimeWrite(path.join(directory,'configuration',name),input.data!,limits.metadataBytes);configuration.push({file:'configuration/'+name,proof:copied});
    }
    // Trusted orchestrators may add a continuity admission. It must settle before any child is admitted or spawned.
    await options.beforeSpawn?.(preflightSignal);
    preflightSignal.throwIfAborted();preflightComplete=true;await journal.append({type:'preflight-complete'});if(requested)throw new NativeStartError('cancelled');
    await children[0].start();await children[0].waitReady(interrupted);ownership=await observeOwner();
    if(ownership.state!=='matching')throw new NativeStartError(ownership.state==='unavailable'?'owner-unavailable':'owner-changed');ownerId=ownership.id;
    await journal.append({type:'owner-bound',role:'api',pid:children[0].snapshot().pid,session:children[0].snapshot().session,ownerId});
    monitor=setInterval(()=>{
      if(requested||polling)return;
      polling=(async()=>{const observed=await observeOwner();if(requested)return;ownership=observed;
        if(observed.state!=='matching'){const code:NativeStartCode=observed.state==='unavailable'?'owner-unavailable':'owner-changed';
          await journal.append({type:'observation-failed',role:'api',pid:children[0].snapshot().pid,session:children[0].snapshot().session,ownerId:observed.id,code});requestStop(code);}
      })().catch(()=>requestStop('owner-unavailable')).finally(()=>{polling=undefined;});
    },limits.ownershipMs);
    if(requested)throw new NativeStartError('cancelled');await children[1].start();await children[1].waitReady(interrupted);ownership=await observeOwner();
    if(ownership.state!=='matching')throw new NativeStartError('owner-changed');if(requested)throw new NativeStartError('cancelled');
    startup=await seal('startup','listening-observed');startupSealed=true;
  }catch(error){
    requestStop(error instanceof NativeStartError?error.code:options.signal.aborted?'cancelled':'preflight-unavailable');
    if(monitor)clearInterval(monitor);
    // Cleanup never starts another process, clears an API claim or treats a timeout as exit.
    await children[1].stop();await children[0].stop();if(polling)await polling;
    if(preflightComplete&&children[0].snapshot().spawnObserved)ownership=await observeOwner();
    try{startup=await seal('startup',reason==='cancelled'?'startup-cancelled':'startup-failed');}
    catch(sealError){options.signal.removeEventListener('abort',cancelled);throw sealError;}
  }
  const closed=(async()=>{await interrupted;return stop();})();void closed.catch(()=>undefined);
  return {directory,startup,closed,stop};
}
