import {preservationHash,preservationText,type PreservationProof} from './installationPreservationProtocol.js';
import {isNativeStartSource,nativeStartUuid,type NativeStartSource} from './nativeStartProtocol.js';
export const NATIVE_SERVICE_LIMITS={requestBytes:128*1024,metadataBytes:2*1024*1024,unitBytes:64*1024,operationMs:60*60*1000} as const;
export const NATIVE_CONTROLLER_CONTRACT='sodpub-native-controller-1' as const;
export const NATIVE_SERVICE_AUTHORIZATION='explicit-start-after-stopping-all-consumers' as const;
export type NativeServiceRequest={schemaVersion:'sodpub-native-service-request-1';runtime:{directory:string;manifestSha256:string};assemblyDirectory:string;
  previous:{directory:string;manifestSha256:string}|null;runOutput:string;actor:string;rationale:string;startAuthorization:typeof NATIVE_SERVICE_AUTHORIZATION;
  unit:{id:string;user:string;group:string;description:string}};
export type NativeServiceSelection={source:NativeStartSource;runtimeId:string;assemblyId:string;runOutput:string;previous:{directory:string;manifestSha256:string}|null;
  executable:string;entry:string;files:Array<{path:string;proof:PreservationProof}>};
export const NATIVE_SERVICE_SCOPE={platform:'linux-systemd-250-or-later',action:'operator-selected-start-or-resume',authorization:'future-stopped-consumer-declaration-not-observed',
  controller:'retained-interpreter-and-declared-compiled-cli',unitState:'cgroup-activity-not-application-readiness',history:'local-pinned-files-not-current-source-or-unit-state',
  installed:false,enabled:false,servicesStarted:false,retainedCodeExecuted:false,automaticRestart:false,automaticLatestSelection:false,forcedKill:false,ownershipRecovery:false,signature:'none'} as const;
export type NativeService={schemaVersion:'sodpub-native-service-1';serviceId:string;at:string;actor:string;rationale:string;requestBase:string;request:PreservationProof;attempt:PreservationProof;
  selection:NativeServiceSelection;unit:{file:string;proof:PreservationProof};scope:typeof NATIVE_SERVICE_SCOPE;state:'rendered-not-installed'};
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const exact=(v:Record<string,unknown>,keys:string[])=>Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const text=(v:unknown)=>preservationText(v)&&typeof v==='string'&&v.trim()===v;
const proof=(v:unknown,max:number):v is PreservationProof=>object(v)&&exact(v,['bytes','sha256'])&&Number.isSafeInteger(v.bytes)&&Number(v.bytes)>=0&&Number(v.bytes)<=max&&preservationHash(v.sha256);
export const nativeUnitId=(v:unknown):v is string=>typeof v==='string'&&/^[a-z][a-z0-9-]{0,62}$/.test(v);
const account=(v:unknown)=>typeof v==='string'&&/^[a-z_][a-z0-9_-]{0,31}$/.test(v);
const previous=(v:unknown)=>v===null||object(v)&&exact(v,['directory','manifestSha256'])&&text(v.directory)&&preservationHash(v.manifestSha256);
const linuxPath=(v:unknown):v is string=>text(v)&&typeof v==='string'&&v.startsWith('/')&&!v.includes('\\')&&!v.includes('//')&&(v==='/'||!v.endsWith('/'))&&!v.split('/').some(part=>part==='.'||part==='..');
export function isNativeServiceRequest(v:unknown):v is NativeServiceRequest{return object(v)&&exact(v,['schemaVersion','runtime','assemblyDirectory','previous','runOutput','actor','rationale','startAuthorization','unit'])
  &&v.schemaVersion==='sodpub-native-service-request-1'&&object(v.runtime)&&exact(v.runtime,['directory','manifestSha256'])&&text(v.runtime.directory)&&preservationHash(v.runtime.manifestSha256)
  &&text(v.assemblyDirectory)&&previous(v.previous)&&text(v.runOutput)&&preservationText(v.actor,200)&&v.actor.trim()===v.actor&&preservationText(v.rationale,2000)&&v.rationale.trim()===v.rationale
  &&v.startAuthorization===NATIVE_SERVICE_AUTHORIZATION&&object(v.unit)&&exact(v.unit,['id','user','group','description'])&&nativeUnitId(v.unit.id)&&account(v.unit.user)&&account(v.unit.group)&&preservationText(v.unit.description,500)&&v.unit.description.trim()===v.unit.description;}
export function isNativeServiceSelection(v:unknown):v is NativeServiceSelection{return object(v)&&exact(v,['source','runtimeId','assemblyId','runOutput','previous','executable','entry','files'])
  &&isNativeStartSource(v.source)&&linuxPath(v.source.runtimeDirectory)&&linuxPath(v.source.assemblyDirectory)&&nativeStartUuid(v.runtimeId)&&nativeStartUuid(v.assemblyId)&&linuxPath(v.runOutput)&&previous(v.previous)
  &&(v.previous===null||object(v.previous)&&linuxPath(v.previous.directory))&&linuxPath(v.executable)&&v.executable===v.source.assemblyDirectory+'/node/runtime/node'
  &&linuxPath(v.entry)&&v.entry===v.source.assemblyDirectory+'/node/project/services/api/dist/manageNativeStart.js'&&Array.isArray(v.files)&&v.files.length===2
  &&v.files.every(f=>object(f)&&exact(f,['path','proof'])&&linuxPath(f.path)&&proof(f.proof,512*1024*1024))&&v.files[0].path===v.executable&&v.files[1].path===v.entry;}
export function isNativeService(v:unknown):v is NativeService{return object(v)&&exact(v,['schemaVersion','serviceId','at','actor','rationale','requestBase','request','attempt','selection','unit','scope','state'])
  &&v.schemaVersion==='sodpub-native-service-1'&&nativeStartUuid(v.serviceId)&&preservationText(v.at,40)&&Number.isFinite(Date.parse(v.at))&&preservationText(v.actor,200)&&preservationText(v.rationale,2000)
  &&linuxPath(v.requestBase)&&proof(v.request,NATIVE_SERVICE_LIMITS.requestBytes)&&proof(v.attempt,NATIVE_SERVICE_LIMITS.metadataBytes)&&isNativeServiceSelection(v.selection)&&object(v.unit)&&exact(v.unit,['file','proof'])
  &&typeof v.unit.file==='string'&&v.unit.file.endsWith('.service')&&nativeUnitId(v.unit.file.slice(0,-8))&&proof(v.unit.proof,NATIVE_SERVICE_LIMITS.unitBytes)
  &&object(v.scope)&&exact(v.scope,Object.keys(NATIVE_SERVICE_SCOPE))&&Object.entries(NATIVE_SERVICE_SCOPE).every(([k,expected])=>object(v.scope)&&v.scope[k]===expected)&&v.state==='rendered-not-installed';}
