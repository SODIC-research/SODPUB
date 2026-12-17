import path from 'node:path';
import { lstat, mkdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { SODPUB_VERSION, NATIVE_RUNTIME_LIMITS as limits, NATIVE_RUNTIME_SCOPE as scope, isNativeRuntimeRequest, isNativeRuntime, isNativeLaunch,
  isNativeRuntimeDefinition, isNativeInstallation, isInstallationMaterialization, isNodeRuntimeCapsule, preservationHash, nativeHttpOrigin,
  type NativeRuntimeRequest, type NativeRuntime, type NativeRuntimeDefinition, type NativeLaunch, type NativeHostEnvironment } from '@sodpub/core';
import { verifyNativeInstallation } from './nativeInstallation.js';
import { readNativeInstallationInputs } from './nativeInstallationInputs.js';
import { captureNativeHostEnvironment, checkedNativeHostEnvironment, resolveNativeEnvironment } from './nativeRuntimeEnvironment.js';
import { reservePreservationOutput } from './installationPreservationFiles.js';
import { runtimeDirectory, runtimeNoClaims, runtimeJson, runtimeFile, runtimeWrite, runtimeTopEntries, runtimeEncode as encode } from './nodeRuntimeFiles.js';
export class NativeRuntimeError extends Error { constructor(code = 'native-runtime-unavailable') { super(code); } }
const fail = (code:string):never => {throw new NativeRuntimeError(code);};
const proof = (v:{bytes:number;sha256:string}) => ({bytes:v.bytes,sha256:v.sha256});
const equal = (a:unknown,b:unknown) => JSON.stringify(a)===JSON.stringify(b);
const stamp = () => new Date().toISOString();
function operation(confirmed:boolean,signal:AbortSignal) {if(confirmed!==true)fail('native-runtime-offline-confirmation-required');return AbortSignal.any([signal,AbortSignal.timeout(limits.operationMs)]);}
async function target(input:string,sha256:string,signal:AbortSignal) {
  const directory=await runtimeDirectory(input);await runtimeNoClaims(directory);
  const checked=await verifyNativeInstallation({directory,manifestSha256:sha256,confirmedStopped:true,signal});
  const inputs = await readNativeInstallationInputs(directory, sha256, signal);
  const raw = inputs.assemblyRaw, native = inputs.assembly;
  if(raw.sha256!==sha256||!isNativeInstallation(native)||native.assemblyId!==checked.assemblyId||!native.binding.selectedComponents.includes('frontend'))return fail('native-runtime-api-and-frontend-candidate-required');
  const childRaw = inputs.materializationRaw, child = inputs.materialization;
  const capsuleRaw=await runtimeJson(path.join(directory,'node-capsule/manifest.json'),signal,32*1024*1024),capsule=capsuleRaw.value;
  if(childRaw.sha256!==native.installation.manifestSha256||!isInstallationMaterialization(child)||capsuleRaw.sha256!==native.nodeCapsule.manifestSha256||!isNodeRuntimeCapsule(capsule)
    ||capsule.plan.context.platform!==process.platform||capsule.plan.context.arch!==process.arch||capsule.plan.context.version!==SODPUB_VERSION)return fail('native-runtime-child-or-platform-binding-mismatch');
  return {directory,native,child,capsule,gaps:checked.gaps};
}
type Target=Awaited<ReturnType<typeof target>>;
async function definition(request:NativeRuntimeRequest,selected:Target,output:string,host:NativeHostEnvironment,signal:AbortSignal) {
  const project=path.join(selected.directory,'node/project'),installation=path.join(selected.directory,'installation');
  const observed = async (relative:string) => {
    const expected=selected.capsule.tree.files.find(f=>f.path===relative);if(!expected)return fail('native-runtime-entry-file-not-retained');
    const file=path.join(selected.directory,'node',...relative.split('/')),actual=await runtimeFile(file,signal,{expected});return {path:file,proof:proof(actual),mode:actual.mode};
  };
  for(const [relative,contract] of [['project/services/api/package.json','sodpub-api-native-1'],['project/apps/frontend/package.json','sodpub-frontend-node-1']]) {
    const expected=await observed(relative),raw=await runtimeJson(expected.path,signal,1024*1024),v=raw.value;
    if(!equal(proof(raw),expected.proof)||!v||typeof v!=='object'||!('sodpubRuntimeContract' in v)||v.sodpubRuntimeContract!==contract||!('version'in v)||v.version!==SODPUB_VERSION)fail('native-runtime-declared-component-contract-required');
  }
  const executable=await observed(process.platform==='win32'?'runtime/node.exe':'runtime/node');
  if(process.platform!=='win32'&&!(executable.mode&0o111))fail('native-runtime-interpreter-not-executable');
  const apiEntry=await observed('project/services/api/dist/index.js'),frontendEntry=await observed('project/apps/frontend/server.mjs');
  await observed('project/apps/frontend/serverFiles.mjs');await observed('project/apps/frontend/dist/index.html');await observed('project/apps/frontend/dist/sodpub-runtime.js');
  if(request.data==='restored'&&!selected.child.apiData)fail('native-runtime-restored-api-data-missing');
  const dataDirectory=request.data==='restored'?await runtimeDirectory(path.join(installation,'api-data')):path.join(output,'state/api-data');
  let profile:NativeRuntimeDefinition['profile']=null;
  if(request.profileId!==null){
    const p=selected.child.profiles.find(p=>p.id===request.profileId);if(!p)return fail('native-runtime-default-profile-missing');
    const lock=await observed('project/infra/shacl/dcat-ap-de-3.0.lock.json');
    if(!equal(p.lock,lock.proof))fail('native-runtime-profile-lock-differs-from-retained-api');
    profile={id:p.id,directory:await runtimeDirectory(path.join(installation,...p.directory.split('/')))};
  }
  const resolved=await resolveNativeEnvironment({request,installationDirectory:installation,materialization:selected.child,dataDirectory,profile,emptyEnvironmentFile:path.join(output,'empty.env'),host},signal);
  const origin=nativeHttpOrigin(request.api.host,request.api.port);
  const files=(entry:typeof apiEntry)=>[{path:executable.path,proof:executable.proof},{path:entry.path,proof:entry.proof}];
  const launch:NativeLaunch={schemaVersion:'sodpub-native-launch-1',
    api:{role:'api',executable:executable.path,args:[apiEntry.path],cwd:path.join(project,'services/api'),environment:resolved.apiEnvironment,files:files(apiEntry)},
    frontend:{role:'frontend',executable:executable.path,args:[frontendEntry.path,'--host',request.frontend.host,'--port',String(request.frontend.port),'--api-origin',origin],
      cwd:path.join(project,'apps/frontend'),environment:resolved.frontendEnvironment,files:files(frontendEntry)}};
  const value:NativeRuntimeDefinition={data:{kind:request.data,directory:dataDirectory},profile,sources:resolved.sources,parser:resolved.parser,changes:resolved.changes};
  if(!isNativeLaunch(launch)||!isNativeRuntimeDefinition(value)||encode(launch).length>limits.metadataBytes)return fail('native-runtime-definition-limit-or-contract-mismatch');
  return {launch,definition:value};
}
async function safeParent(output:string,signal:AbortSignal) {
  let ancestor=await runtimeDirectory(path.dirname(path.resolve(output)));
  for(;;){signal.throwIfAborted();for(const marker of ['native-runtime.json','native-runtime-attempt.json','native-installation.json','native-attempt.json']){
    try{await lstat(path.join(ancestor,marker));}catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT')continue;throw error;}fail('native-runtime-output-inside-existing-candidate');}
    const next=path.dirname(ancestor);if(next===ancestor)return;ancestor=next;}
}
async function layout(directory:string,fresh:boolean,sealed=true) {
  const files=['native-runtime-request.json','native-runtime-attempt.json','host-environment.json','launch.json','empty.env',...(sealed?['native-runtime.json']:[])],top=await runtimeTopEntries(directory,files.length+1);
  if(top.length!==files.length+1||top.some(e=>e.isSymbolicLink()||(e.name==='state'?!e.isDirectory():!files.includes(e.name)||!e.isFile())))fail('native-runtime-output-layout-mismatch');
  const state=await runtimeTopEntries(path.join(directory,'state'),fresh?1:0);
  if(fresh){if(state.length!==1||state[0].name!=='api-data'||!state[0].isDirectory()||state[0].isSymbolicLink())fail('native-runtime-fresh-state-layout-mismatch');
    const data=path.join(directory,'state/api-data');await runtimeNoClaims(data);if((await runtimeTopEntries(data,0)).length)fail('native-runtime-fresh-data-already-used');}
}
const attemptValue=(v:Pick<NativeRuntime,'runtimeId'|'startedAt'|'actor'|'rationale'|'request'|'assembly'>)=>({schemaVersion:'sodpub-native-runtime-attempt-1',runtimeId:v.runtimeId,startedAt:v.startedAt,actor:v.actor,rationale:v.rationale,request:v.request,assembly:v.assembly,targetProcessesStopped:true,scope});
async function rootProofs(directory:string,value:NativeRuntime,signal:AbortSignal) {
  for(const [file,expected]of [['native-runtime-request.json',value.request],['native-runtime-attempt.json',value.attempt],['host-environment.json',value.hostEnvironment],['launch.json',value.launch],['empty.env',value.emptyEnvironment]]as const)
    if(!equal(proof(await runtimeFile(path.join(directory,file),signal,{maximum:limits.metadataBytes})),expected))fail('native-runtime-root-inputs-changed');
}
export async function renderNativeRuntime(options:{requestFile:string;requestSha256:string;output:string;confirmedStopped:boolean;signal:AbortSignal}) {
  const signal=operation(options.confirmedStopped,options.signal);if(!preservationHash(options.requestSha256))return fail('native-runtime-request-pin-required');
  const requestFile=path.resolve(options.requestFile),raw=await runtimeJson(requestFile,signal,limits.requestBytes),request=raw.value;
  if(raw.sha256!==options.requestSha256||!isNativeRuntimeRequest(request))return fail('native-runtime-request-invalid');
  const selected=await target(path.resolve(path.dirname(requestFile),request.installation.directory),request.installation.manifestSha256,signal),host=captureNativeHostEnvironment(request);
  const proposed=path.join(await runtimeDirectory(path.dirname(path.resolve(options.output))),path.basename(path.resolve(options.output)));
  await safeParent(proposed,signal);const before=await definition(request,selected,proposed,host,signal);
  const directory=await reservePreservationOutput(proposed,[requestFile,selected.directory]),runtimeId=randomUUID(),startedAt=stamp();
  const assembly={directory:selected.directory,manifestSha256:request.installation.manifestSha256,assemblyId:selected.native.assemblyId,sourceSha256:selected.native.binding.sourceSha256};
  const requestProof=await runtimeWrite(path.join(directory,'native-runtime-request.json'),raw.data!,limits.requestBytes);
  const attempt=await runtimeWrite(path.join(directory,'native-runtime-attempt.json'),encode(attemptValue({runtimeId,startedAt,actor:request.actor,rationale:request.rationale,request:requestProof,assembly})),limits.metadataBytes);
  const hostProof=await runtimeWrite(path.join(directory,'host-environment.json'),encode(host),limits.metadataBytes);
  const emptyEnvironment=await runtimeWrite(path.join(directory,'empty.env'),Buffer.alloc(0),0);
  const launchProof=await runtimeWrite(path.join(directory,'launch.json'),encode(before.launch),limits.metadataBytes);
  await mkdir(path.join(directory,'state'),{mode:0o700});if(request.data==='fresh')await mkdir(path.join(directory,'state/api-data'),{mode:0o700});
  const after=await target(selected.directory,request.installation.manifestSha256,signal),resolved=await definition(request,after,directory,host,signal);
  if(!equal(before,resolved)||!equal(host,captureNativeHostEnvironment(request))||(await runtimeFile(requestFile,signal,{maximum:limits.requestBytes})).sha256!==options.requestSha256)fail('native-runtime-inputs-changed');
  const value:NativeRuntime={schemaVersion:'sodpub-native-runtime-1',runtimeId,startedAt,finishedAt:stamp(),actor:request.actor,rationale:request.rationale,assembly,
    request:requestProof,attempt,hostEnvironment:hostProof,launch:launchProof,emptyEnvironment,definition:resolved.definition,scope,state:'configured-not-started'};
  if(!isNativeRuntime(value))return fail('native-runtime-final-contract-mismatch');
  await rootProofs(directory,value,signal);await layout(directory,request.data==='fresh',false);signal.throwIfAborted();
  const final=await runtimeWrite(path.join(directory,'native-runtime.json'),encode(value),limits.metadataBytes);await layout(directory,request.data==='fresh');
  return {schemaVersion:'sodpub-native-runtime-rendering-1',directory,runtimeId,manifestSha256:final.sha256,assemblyId:assembly.assemblyId,data:request.data,profileId:request.profileId,
    environmentSourceCount:value.definition.sources.length,apiEnvironmentKeys:Object.keys(before.launch.api.environment).length,gaps:after.gaps,state:'configured-not-started',servicesStarted:false,retainedCodeExecuted:false};
}
export async function verifyNativeRuntime(options:{directory:string;manifestSha256:string;assemblyDirectory:string;confirmedStopped:boolean;signal:AbortSignal}) {
  const signal=operation(options.confirmedStopped,options.signal);if(!preservationHash(options.manifestSha256))return fail('native-runtime-manifest-pin-required');
  const directory=await runtimeDirectory(options.directory);await runtimeNoClaims(directory);
  const raw=await runtimeJson(path.join(directory,'native-runtime.json'),signal,limits.metadataBytes),value=raw.value;
  if(raw.sha256!==options.manifestSha256||!isNativeRuntime(value))return fail('native-runtime-manifest-invalid');
  const requestRaw=await runtimeJson(path.join(directory,'native-runtime-request.json'),signal,limits.requestBytes),request=requestRaw.value;
  const hostRaw=await runtimeJson(path.join(directory,'host-environment.json'),signal,limits.metadataBytes),attempt=await runtimeJson(path.join(directory,'native-runtime-attempt.json'),signal,limits.metadataBytes);
  const launch=await runtimeJson(path.join(directory,'launch.json'),signal,limits.metadataBytes);
  if(!equal(proof(requestRaw),value.request)||!isNativeRuntimeRequest(request)||request.actor!==value.actor||request.rationale!==value.rationale||request.installation.manifestSha256!==value.assembly.manifestSha256
    ||!equal(proof(hostRaw),value.hostEnvironment)||!equal(proof(attempt),value.attempt)||!equal(attempt.value,attemptValue(value))||!equal(proof(launch),value.launch)||!isNativeLaunch(launch.value))return fail('native-runtime-recorded-inputs-mismatch');
  await layout(directory,request.data==='fresh');
  const selected=await target(options.assemblyDirectory,value.assembly.manifestSha256,signal);
  if(selected.directory!==value.assembly.directory||selected.native.assemblyId!==value.assembly.assemblyId||selected.native.binding.sourceSha256!==value.assembly.sourceSha256)fail('native-runtime-explicit-candidate-mismatch');
  const resolved=await definition(request,selected,directory,checkedNativeHostEnvironment(request,hostRaw.value),signal);
  if(!equal(resolved.definition,value.definition)||!equal(resolved.launch,launch.value))fail('native-runtime-resolved-definition-changed');
  await rootProofs(directory,value,signal);await layout(directory,request.data==='fresh');
  if((await runtimeFile(path.join(directory,'native-runtime.json'),signal,{maximum:limits.metadataBytes})).sha256!==options.manifestSha256)fail('native-runtime-manifest-changed');
  return {schemaVersion:'sodpub-native-runtime-verification-1',manifestSha256:options.manifestSha256,runtimeId:value.runtimeId,assemblyId:value.assembly.assemblyId,
    data:request.data,profileId:request.profileId,environmentSourceCount:value.definition.sources.length,gaps:selected.gaps,state:'verified-before-first-start',servicesState:'not-observed',compatibility:'not-executed'};
}
