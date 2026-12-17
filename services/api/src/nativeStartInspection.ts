import path from 'node:path';
import {lstat} from 'node:fs/promises';
import {NATIVE_START_LIMITS as limits,NATIVE_START_CONFIGURATION as configurationNames,NATIVE_START_SCOPE as scope,
  isNativeStartReport,isNativeStartEvent,isNativeRuntime,isNativeLaunch,nativeEnvironmentMap,preservationHash,isNativeContinuation,isNativeStationary,
  NATIVE_CONTINUATION_CAPACITIES,nativeContinuationCapacity,nativeContinuationLimits,
  type NativeStartReport,type NativeStartRole,type NativeStartEvent,type PreservationProof} from '@sodpub/core';
import {runtimeDirectory,runtimeJson,runtimeFile,runtimeTopEntries} from './nodeRuntimeFiles.js';
import {NativeStartError} from './nativeStartStorage.js';
const same=(a:PreservationProof,b:PreservationProof)=>a.bytes===b.bytes&&a.sha256===b.sha256;
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const exact=(v:Record<string,unknown>,keys:string[])=>Object.keys(v).length===keys.length&&Object.keys(v).every(k=>keys.includes(k));
function fail():never{throw new NativeStartError('journal-unavailable');}
/** Pinned local history only. Never reopens original runtime/assembly/data paths or observes PIDs. */
export async function inspectNativeStart(options:{directory:string;report:'native-start.json'|'native-stop.json';reportSha256:string;signal:AbortSignal}){
  if(!preservationHash(options.reportSha256)||!['native-start.json','native-stop.json'].includes(options.report))fail();
  const directory=await runtimeDirectory(options.directory),local=(name:string)=>path.join(directory,...name.split('/'));
  const raw=await runtimeJson(local(options.report),options.signal,limits.metadataBytes),report=raw.value;
  if(raw.sha256!==options.reportSha256||!isNativeStartReport(report))fail();
  if(report.phase!==(options.report==='native-start.json'?'startup':'shutdown'))fail();
  const top=await runtimeTopEntries(directory,9),directories=['configuration','events','roles','predecessor'];
  for(const entry of top){
    if(entry.isSymbolicLink()||!(directories.includes(entry.name)?entry.isDirectory():['native-start-attempt.json','native-start.json','native-stop.json','native-stationary.json','native-continuation.json'].includes(entry.name)&&entry.isFile()))fail();
  }
  if(!['configuration','events','roles'].every(name=>top.some(entry=>entry.name===name)))fail();
  const attemptRaw=await runtimeJson(local('native-start-attempt.json'),options.signal,limits.metadataBytes),attempt=attemptRaw.value;
  if(!same(attemptRaw,report.attempt)||!object(attempt)||!exact(attempt,['schemaVersion','startupId','startedAt','actor','rationale','source','controller','scope',...(attempt.schemaVersion==='sodpub-native-start-attempt-2'?['previous']:[])])
    ||!['sodpub-native-start-attempt-1','sodpub-native-start-attempt-2'].includes(String(attempt.schemaVersion))||attempt.startupId!==report.startupId||attempt.actor!==report.actor||attempt.rationale!==report.rationale
    ||!object(attempt.source)||JSON.stringify(attempt.source)!==JSON.stringify(report.source)||!object(attempt.scope)||!exact(attempt.scope,Object.keys(scope))
    ||!Object.entries(scope).every(([k,value])=>object(attempt.scope)&&attempt.scope[k]===value)
    ||typeof attempt.startedAt!=='string'||!Number.isFinite(Date.parse(attempt.startedAt))||!object(attempt.controller)||!exact(attempt.controller,['pid','node','platform','arch','version'])
    ||!Number.isSafeInteger(attempt.controller.pid)||Number(attempt.controller.pid)<1||!['node','platform','arch','version'].every(k=>object(attempt.controller)&&typeof attempt.controller[k]==='string'))fail();
  if(attempt.schemaVersion==='sodpub-native-start-attempt-2'&&!(attempt.previous===null||object(attempt.previous)&&exact(attempt.previous,['directory','manifestSha256'])&&typeof attempt.previous.directory==='string'&&attempt.previous.directory.length>0&&preservationHash(attempt.previous.manifestSha256)))fail();
  if(top.some(entry=>entry.name==='predecessor')){
    const entries=await runtimeTopEntries(await runtimeDirectory(local('predecessor')),3);
    if(entries.some(entry=>!entry.isFile()||entry.isSymbolicLink()||!['native-continuation.json','native-stationary.json','native-stop.json'].includes(entry.name)))fail();
  }
  const configEntries=await runtimeTopEntries(await runtimeDirectory(local('configuration')),configurationNames.length);
  for(const entry of configEntries){if(!entry.isFile()||entry.isSymbolicLink()||!(configurationNames as readonly string[]).includes(entry.name))fail();}
  const configs=new Map<string,{value:unknown;proof:PreservationProof}>();
  for(const ref of report.configuration){
    const file=await runtimeFile(local(ref.file),options.signal,{maximum:limits.metadataBytes,retain:true});if(!same(file,ref.proof))fail();
    let value:unknown=null;if(ref.file!=='configuration/empty.env'){try{value=JSON.parse(file.data!.toString('utf8'));}catch{fail();}}
    else if(file.bytes!==0)fail();configs.set(ref.file.slice('configuration/'.length),{value,proof:file});
  }
  const runtimeEntry=configs.get('native-runtime.json'),launchEntry=configs.get('launch.json'),runtime=runtimeEntry?.value,launch=launchEntry?.value;
  if(report.preflightComplete){
    if(!runtimeEntry||!isNativeRuntime(runtime)||runtimeEntry.proof.sha256!==report.source.runtimeSha256||!launchEntry||!isNativeLaunch(launch)
      ||!same(launchEntry.proof,runtime.launch)||runtime.assembly.directory!==report.source.assemblyDirectory||runtime.assembly.manifestSha256!==report.source.assemblySha256)fail();
    const pins={'native-runtime-request.json':runtime.request,'native-runtime-attempt.json':runtime.attempt,'host-environment.json':runtime.hostEnvironment,'launch.json':runtime.launch,'empty.env':runtime.emptyEnvironment};
    for(const [name,pin]of Object.entries(pins)){const retained=configs.get(name);if(!retained||!same(retained.proof,pin))fail();}
  }
  let predecessor='not-selected';
  if(attempt.schemaVersion==='sodpub-native-start-attempt-2'&&object(attempt.previous)){
    predecessor='partial-inputs-not-verified';
    if(report.preflightComplete){
      const previousRaw=await runtimeJson(local('predecessor/native-continuation.json'),options.signal,NATIVE_CONTINUATION_CAPACITIES.research.manifestBytes),previous=previousRaw.value;
      if(previousRaw.sha256!==attempt.previous.manifestSha256||!isNativeContinuation(previous)||JSON.stringify(previous.source)!==JSON.stringify(report.source))fail();
      const capacity=nativeContinuationCapacity(previous),selectedLimits=nativeContinuationLimits(capacity);
      if(previousRaw.bytes>selectedLimits.manifestBytes)fail();
      const oldStop=await runtimeJson(local('predecessor/native-stop.json'),options.signal,limits.metadataBytes);
      const baseline=await runtimeJson(local('predecessor/native-stationary.json'),options.signal,selectedLimits.treeBytes);
      const ownBaseline=await runtimeFile(local('native-stationary.json'),options.signal,{maximum:selectedLimits.treeBytes});
      if(!same(oldStop,previous.stop.proof)||!isNativeStartReport(oldStop.value)||oldStop.value.state!=='stopped-confirmed'||oldStop.value.startupId!==previous.startupId
        ||JSON.stringify(oldStop.value.source)!==JSON.stringify(report.source)||!same(baseline,previous.stationary.proof)||!isNativeStationary(baseline.value)||nativeContinuationCapacity(baseline.value)!==capacity||!same(ownBaseline,previous.stationary.proof))fail();
      predecessor='retained-input-bindings-verified-prior-event-prefix-not-copied';
    }
  }
  const eventEntries=await runtimeTopEntries(await runtimeDirectory(local('events')),limits.events);
  if(eventEntries.some(entry=>!entry.isFile()||entry.isSymbolicLink()||!/^\d{6}\.json$/.test(entry.name)||Number(entry.name.slice(0,6))<1||Number(entry.name.slice(0,6))>limits.events))fail();
  const events:NativeStartEvent[]=[];let previous:string|null=null;
  for(let sequence=1;sequence<=report.eventHead.sequence;sequence++){
    const row=await runtimeJson(local('events/'+String(sequence).padStart(6,'0')+'.json'),options.signal,limits.eventBytes),event=row.value;
    if(!isNativeStartEvent(event)||event.startupId!==report.startupId||event.sequence!==sequence||event.previousSha256!==previous)fail();
    if(event.role){const service=report.services.find(v=>v.role===event.role);if(!service||event.session!==service.session||event.pid!==null&&event.pid!==service.pid)fail();}
    previous=row.sha256;events.push(event);
  }
  if(previous!==report.eventHead.sha256||events[0].type!=='preflight-admitted'||report.preflightComplete!==events.some(event=>event.type==='preflight-complete'))fail();
  if(report.ownership.state==='matching'&&!events.some(event=>event.type==='owner-bound'&&event.role==='api'&&event.ownerId===report.ownership.id&&event.pid===report.ownership.pid))fail();
  for(const service of report.services){
    const observed=(type:NativeStartEvent['type'])=>events.some(event=>event.role===service.role&&event.type===type);
    if(service.spawnAttempted&&!observed('spawn-admitted')||service.spawnObserved!==observed('spawned')||!!service.ready!==observed('ready')
      ||!!service.exit!==observed('exited')||!!service.stopRequestId!==observed('stop-requested')||service.stopAcknowledged!==observed('stop-acknowledged'))fail();
    for(const event of events.filter(e=>e.role===service.role&&['stop-requested','stop-sent','stop-acknowledged'].includes(e.type))){if(event.requestId!==service.stopRequestId)fail();}
  }
  const roleEntries=await runtimeTopEntries(await runtimeDirectory(local('roles')),2),logObservations=[],unreferencedRoleFiles:string[]=[];
  for(const entry of roleEntries){if(!['api','frontend'].includes(entry.name)||entry.isSymbolicLink()||!entry.isDirectory())fail();}
  for(const service of report.services){
    const role:NativeStartRole=service.role,exists=roleEntries.some(entry=>entry.name===role);
    if(!exists){if(service.environment||service.spawnAttempted||service.logs)fail();continue;}
    const entries=await runtimeTopEntries(await runtimeDirectory(local('roles/'+role)),3);
    if(entries.some(entry=>!['environment.json','stdout.log','stderr.log'].includes(entry.name)||!entry.isFile()||entry.isSymbolicLink()))fail();
    if(!service.environment&&entries.some(entry=>entry.name==='environment.json'))unreferencedRoleFiles.push('roles/'+role+'/environment.json');
    if(service.environment){
      const envRaw=await runtimeJson(local('roles/'+role+'/environment.json'),options.signal,limits.metadataBytes),env=envRaw.value;
      if(!same(envRaw,service.environment)||!object(env)||!exact(env,['schemaVersion','role','session','values'])||env.schemaVersion!=='sodpub-native-child-environment-1'||env.role!==role||env.session!==service.session||!object(env.values))fail();
      const {SODPUB_DEVELOPMENT_SESSION:session,...values}=env.values;
      if(session!==service.session||!nativeEnvironmentMap(values)||!isNativeLaunch(launch))fail();
      const expected=launch[role].environment;
      if(Object.keys(values).length!==Object.keys(expected).length||Object.entries(expected).some(([key,value])=>values[key]!==value))fail();
    }
    for(const stream of ['stdout','stderr']as const){
      const stored=service.logs?.[stream],file='roles/'+role+'/'+stream+'.log',exists=entries.some(entry=>entry.name===stream+'.log');
      if(stored){const actual=await runtimeFile(local(file),options.signal,{maximum:limits.logBytes});if(!same(actual,stored))fail();
        logObservations.push({role,stream,state:'retained-bytes-verified',closed:stored.closed,truncated:stored.truncated,error:stored.error,
          fullStream:!stored.truncated&&!stored.error&&stored.totalBytes===stored.bytes&&stored.totalSha256===stored.sha256?'matches-retained-bytes':'recorded-observation-only'});
      }else if(exists){const info=await lstat(local(file));if(!info.isFile()||info.isSymbolicLink()||info.size>limits.logBytes)fail();
        logObservations.push({role,stream,state:'unsealed-file-not-hashed',closed:false,truncated:null,error:null,fullStream:'not-verified'});}
    }
  }
  // A newer report, appended events and open/unreferenced files are not silently included in this pinned prefix.
  return {state:'pinned-history-prefix-verified',directory,reportFile:options.report,reportSha256:raw.sha256,startupId:report.startupId,recordedPhase:report.phase,recordedState:report.state,
    eventsVerified:events.length,laterEventsUnverified:eventEntries.filter(entry=>Number(entry.name.slice(0,6))>report.eventHead.sequence).length,
    unreferencedConfigurationFiles:configEntries.filter(entry=>!configs.has(entry.name)).map(entry=>entry.name),
    otherReportUnverified:top.some(entry=>entry.name===(options.report==='native-start.json'?'native-stop.json':'native-start.json')),
    predecessor,continuationFilesUnverified:top.filter(entry=>['native-stationary.json','native-continuation.json',...(predecessor.startsWith('retained-input')?[]:['predecessor'])].includes(entry.name)).map(entry=>entry.name),
    unreferencedRoleFiles,logs:logObservations,gaps:report.gaps,currentAvailability:'not-observed',originalSources:'not-reopened',processAction:'none',signature:'none'};
}
