import path from 'node:path';
import {lstat,realpath} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import {SODPUB_VERSION,NATIVE_SERVICE_LIMITS as limits,NATIVE_SERVICE_SCOPE as scope,NATIVE_CONTROLLER_CONTRACT as contract,
  isNativeServiceRequest,isNativeServiceSelection,isNativeService,isNativeRuntime,isNativeLaunch,isNativeInstallation,isNodeRuntimeCapsule,preservationHash,isPreservationPath,
  type NativeServiceRequest,type NativeServiceSelection,type NativeService,type PreservationProof} from '@sodpub/core';
import {reservePreservationOutput} from './installationPreservationFiles.js';
import {runtimeDirectory,runtimeJson,runtimeFile,runtimeWrite,runtimeTopEntries,runtimeContains,runtimeEncode as encode,runtimeDigest as hash} from './nodeRuntimeFiles.js';
import {nativeServiceUnit,NativeServiceError} from './nativeServiceModel.js';
const proof=(v:PreservationProof)=>({bytes:v.bytes,sha256:v.sha256});
const same=(a:PreservationProof,b:PreservationProof)=>a.bytes===b.bytes&&a.sha256===b.sha256;
const equal=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
function fail(code='native-service-binding-unavailable'):never{throw new NativeServiceError(code);}
function limited(signal:AbortSignal){return AbortSignal.any([signal,AbortSignal.timeout(limits.operationMs)]);}
async function futureRun(input:string,base:string,roots:string[]){
  const proposed=path.resolve(base,input),parent=await runtimeDirectory(path.dirname(proposed)),output=path.join(parent,path.basename(proposed));
  if(!isPreservationPath(path.basename(output))||roots.some(root=>runtimeContains(root,output)||runtimeContains(output,root)))fail('native-service-run-output-overlap');
  await safeParent(output);
  try{await lstat(output);}catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT')return output;throw error;}return fail('native-service-run-output-exists');
}
/** Selected current metadata/entry observations only. Complete data/software admission belongs to the invoked controller later. */
async function selection(request:NativeServiceRequest,base:string,signal:AbortSignal){
  if(process.platform!=='linux')fail('native-service-linux-target-required');
  const runtimeDirectoryPath=await runtimeDirectory(path.resolve(base,request.runtime.directory)),assemblyDirectory=await runtimeDirectory(path.resolve(base,request.assemblyDirectory));
  if(runtimeContains(runtimeDirectoryPath,assemblyDirectory)||runtimeContains(assemblyDirectory,runtimeDirectoryPath))fail();
  const runtimeRaw=await runtimeJson(path.join(runtimeDirectoryPath,'native-runtime.json'),signal,limits.metadataBytes),runtime=runtimeRaw.value;
  if(runtimeRaw.sha256!==request.runtime.manifestSha256||!isNativeRuntime(runtime)||runtime.assembly.directory!==assemblyDirectory)fail();
  const launchRaw=await runtimeJson(path.join(runtimeDirectoryPath,'launch.json'),signal,limits.metadataBytes),launch=launchRaw.value;
  if(!same(launchRaw,runtime.launch)||!isNativeLaunch(launch))fail();
  const assemblyRaw=await runtimeJson(path.join(assemblyDirectory,'native-installation.json'),signal,limits.metadataBytes),assembly=assemblyRaw.value;
  if(assemblyRaw.sha256!==runtime.assembly.manifestSha256||!isNativeInstallation(assembly)||assembly.assemblyId!==runtime.assembly.assemblyId||assembly.binding.sourceSha256!==runtime.assembly.sourceSha256)fail();
  const capsuleRaw=await runtimeJson(path.join(assemblyDirectory,'node-capsule/manifest.json'),signal,32*1024**2),capsule=capsuleRaw.value;
  if(capsuleRaw.sha256!==assembly.nodeCapsule.manifestSha256||!isNodeRuntimeCapsule(capsule)||capsule.plan.context.platform!=='linux'||capsule.plan.context.arch!==process.arch||capsule.plan.context.version!==SODPUB_VERSION
    ||!['api','frontend'].every(role=>capsule.plan.builds.some(build=>build.component===role))||capsule.plan.builds.some(build=>build.sourceSha256!==assembly.binding.sourceSha256))fail();
  if(capsule.plan.context.node!==runtime.definition.parser.node)fail('native-service-recorded-node-context-mismatch');
  const observed=async(relative:string)=>{
    const expected=capsule.tree.files.find(file=>file.path===relative);if(!expected)return fail();
    const file=path.join(assemblyDirectory,'node',...relative.split('/')),actual=await runtimeFile(file,signal,{expected});return {path:file,proof:proof(actual),mode:actual.mode};
  };
  const executable=await observed('runtime/node'),entry=await observed('project/services/api/dist/manageNativeStart.js');
  if(!(executable.mode&0o111)||launch.api.executable!==executable.path||launch.frontend.executable!==executable.path)fail();
  const packageFile=await observed('project/services/api/package.json'),pkg=await runtimeJson(packageFile.path,signal,1024**2),value=pkg.value;
  if(!same(pkg,packageFile.proof)||!value||typeof value!=='object'||!('sodpubNativeControllerContract'in value)||value.sodpubNativeControllerContract!==contract||!('version'in value)||value.version!==SODPUB_VERSION)fail('native-service-controller-contract-required');
  // Resolve candidate parser paths without importing/executing it. The controller uses this same local resolution base later.
  const require=createRequire(entry.path),project=await runtimeDirectory(path.join(assemblyDirectory,'node/project'));
  const parserFile=async(name:string)=>{
    const actual=await realpath(require.resolve(name));if(!runtimeContains(project,actual))return fail('native-service-parser-outside-retained-project');
    return observed(path.relative(path.join(assemblyDirectory,'node'),actual).split(path.sep).join('/'));
  };
  const parserMain=await parserFile('dotenv'),parserPackage=await parserFile('dotenv/package.json');
  if(!same(parserMain.proof,runtime.definition.parser.main)||!same(parserPackage.proof,runtime.definition.parser.package))fail('native-service-recorded-parser-files-mismatch');
  const previous=request.previous?{directory:await runtimeDirectory(path.resolve(base,request.previous.directory)),manifestSha256:request.previous.manifestSha256}:null;
  const runOutput=await futureRun(request.runOutput,base,[runtimeDirectoryPath,assemblyDirectory,...(previous?[previous.directory]:[])]);
  const selected:NativeServiceSelection={source:{runtimeDirectory:runtimeDirectoryPath,runtimeSha256:runtimeRaw.sha256,assemblyDirectory,assemblySha256:assemblyRaw.sha256},runtimeId:runtime.runtimeId,assemblyId:assembly.assemblyId,
    runOutput,previous,executable:executable.path,entry:entry.path,files:[{path:executable.path,proof:executable.proof},{path:entry.path,proof:entry.proof}]};
  if(!isNativeServiceSelection(selected))fail();return selected;
}
const attemptValue=(v:Pick<NativeService,'serviceId'|'at'|'actor'|'rationale'|'requestBase'|'request'|'selection'>)=>({schemaVersion:'sodpub-native-service-attempt-1',serviceId:v.serviceId,at:v.at,actor:v.actor,rationale:v.rationale,requestBase:v.requestBase,request:v.request,selection:v.selection,scope});
async function safeParent(output:string){
  let cursor=await runtimeDirectory(path.dirname(path.resolve(output)));
  for(;;){for(const marker of ['native-service.json','native-service-attempt.json','native-start-attempt.json','native-start.json','native-stop.json','native-runtime.json','native-runtime-attempt.json','native-installation.json','native-attempt.json']){
    try{await lstat(path.join(cursor,marker));}catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT')continue;throw error;}fail('native-service-output-inside-prior-attempt');}
    const parent=path.dirname(cursor);if(parent===cursor)return;cursor=parent;}
}
export async function renderNativeService(options:{requestFile:string;requestSha256:string;output:string;signal:AbortSignal}){
  const signal=limited(options.signal);if(!preservationHash(options.requestSha256))fail();
  const requestFile=path.resolve(options.requestFile),base=path.dirname(requestFile),raw=await runtimeJson(requestFile,signal,limits.requestBytes),request=raw.value;
  if(raw.sha256!==options.requestSha256||!isNativeServiceRequest(request))fail();
  const selected=await selection(request,base,signal),unit=nativeServiceUnit(request,selected),file=request.unit.id+'.service';
  const proposed=path.join(await runtimeDirectory(path.dirname(path.resolve(options.output))),path.basename(path.resolve(options.output)));
  if(runtimeContains(proposed,selected.runOutput)||runtimeContains(selected.runOutput,proposed))fail('native-service-output-overlaps-run');
  await safeParent(proposed);
  const directory=await reservePreservationOutput(proposed,[requestFile,selected.source.runtimeDirectory,selected.source.assemblyDirectory,...(selected.previous?[selected.previous.directory]:[])]);
  const serviceId=randomUUID(),at=new Date().toISOString(),requestProof=await runtimeWrite(path.join(directory,'native-service-request.json'),raw.data!,limits.requestBytes);
  const attempt=await runtimeWrite(path.join(directory,'native-service-attempt.json'),encode(attemptValue({serviceId,at,actor:request.actor,rationale:request.rationale,requestBase:base,request:requestProof,selection:selected})),limits.metadataBytes);
  const unitProof=await runtimeWrite(path.join(directory,file),unit,limits.unitBytes),after=await selection(request,base,signal);
  if(!equal(selected,after)||!same(await runtimeFile(requestFile,signal,{maximum:limits.requestBytes}),raw))fail('native-service-inputs-changed');
  const value:NativeService={schemaVersion:'sodpub-native-service-1',serviceId,at,actor:request.actor,rationale:request.rationale,requestBase:base,request:requestProof,attempt,selection:selected,unit:{file,proof:unitProof},scope,state:'rendered-not-installed'};
  for(const [name,expected,maximum]of [['native-service-request.json',requestProof,limits.requestBytes],['native-service-attempt.json',attempt,limits.metadataBytes],[file,unitProof,limits.unitBytes]]as const)
    if(!same(await runtimeFile(path.join(directory,name),signal,{maximum}),expected))fail('native-service-output-changed');
  const entries=await runtimeTopEntries(directory,3);if(entries.length!==3||entries.some(entry=>!['native-service-request.json','native-service-attempt.json',file].includes(entry.name)||!entry.isFile()||entry.isSymbolicLink()))fail();
  if(!isNativeService(value))fail();signal.throwIfAborted();
  const written=await runtimeWrite(path.join(directory,'native-service.json'),encode(value),limits.metadataBytes);
  return {directory,serviceId,manifestSha256:written.sha256,unitFile:file,state:value.state,platform:'linux-systemd-250-or-later',action:selected.previous?'resume':'start',scope};
}
/** Local pinned history; never follows recorded source/candidate/run/previous paths or queries a service manager. */
export async function inspectNativeService(options:{directory:string;manifestSha256:string;signal:AbortSignal}){
  const signal=limited(options.signal);if(!preservationHash(options.manifestSha256))fail();
  const directory=await runtimeDirectory(options.directory),raw=await runtimeJson(path.join(directory,'native-service.json'),signal,limits.metadataBytes),value=raw.value;
  if(raw.sha256!==options.manifestSha256||!isNativeService(value))fail();
  const entries=await runtimeTopEntries(directory,4),expected=['native-service.json','native-service-request.json','native-service-attempt.json',value.unit.file];
  if(entries.length!==expected.length||entries.some(entry=>!expected.includes(entry.name)||!entry.isFile()||entry.isSymbolicLink()))fail();
  const requestRaw=await runtimeJson(path.join(directory,'native-service-request.json'),signal,limits.requestBytes),request=requestRaw.value;
  const attempt=await runtimeJson(path.join(directory,'native-service-attempt.json'),signal,limits.metadataBytes),unit=await runtimeFile(path.join(directory,value.unit.file),signal,{maximum:limits.unitBytes});
  if(!same(requestRaw,value.request)||!isNativeServiceRequest(request)||request.actor!==value.actor||request.rationale!==value.rationale||request.runtime.manifestSha256!==value.selection.source.runtimeSha256
    ||path.posix.resolve(value.requestBase,request.runtime.directory)!==value.selection.source.runtimeDirectory||path.posix.resolve(value.requestBase,request.assemblyDirectory)!==value.selection.source.assemblyDirectory
    ||path.posix.resolve(value.requestBase,request.runOutput)!==value.selection.runOutput||request.previous&&path.posix.resolve(value.requestBase,request.previous.directory)!==value.selection.previous?.directory
    ||(request.previous===null)!==(value.selection.previous===null)||request.previous&&request.previous.manifestSha256!==value.selection.previous?.manifestSha256||request.unit.id+'.service'!==value.unit.file
    ||!same(attempt,value.attempt)||!equal(attempt.value,attemptValue(value))||!same(unit,value.unit.proof)||hash(nativeServiceUnit(request,value.selection))!==unit.sha256)fail();
  return {state:'pinned-native-service-files-verified',directory,serviceId:value.serviceId,manifestSha256:raw.sha256,unitFile:value.unit.file,action:value.selection.previous?'resume':'start',
    currentSource:'not-opened',currentData:'not-opened',serviceManager:'not-queried',installedState:'not-observed',applicationReadiness:'not-observed',scope};
}
