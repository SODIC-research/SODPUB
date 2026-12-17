import {preservationHash,preservationText,isInstallationPreservationGaps,type InstallationPreservation,type PreservationProof} from './installationPreservationProtocol.js';
import {nativeBindHost} from './nativeRuntimeProtocol.js';
export const NATIVE_START_PROTOCOL='sodpub-development-1' as const;
export const NATIVE_START_LIMITS={metadataBytes:2*1024*1024,eventBytes:64*1024,events:256,logBytes:4*1024*1024,readyMs:90000,ownershipMs:2000,sendMs:5000,frontendStopNoticeMs:305000} as const;
export const nativeStartUuid=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(v);
export type NativeStartRole='api'|'frontend';
export const NATIVE_START_CODES=['requested','cancelled','preflight-unavailable','unsupported-supervision','spawn-unavailable','ready-unavailable','ready-timeout','child-exit','channel-lost','owner-changed','owner-unavailable','log-limit','log-unavailable','journal-unavailable','stop-unconfirmed','checkpoint-unavailable'] as const;
export type NativeStartCode=typeof NATIVE_START_CODES[number];
export const NATIVE_START_EVENT_TYPES=['preflight-admitted','preflight-complete','spawn-admitted','spawned','ready','owner-bound','stop-requested','stop-sent','stop-acknowledged','exited','channel-disconnected','log-limit','observation-failed','stop-wait-unconfirmed'] as const;
export type NativeStartEvent={schemaVersion:'sodpub-native-start-event-1';startupId:string;sequence:number;at:string;previousSha256:string|null;
  type:typeof NATIVE_START_EVENT_TYPES[number];role:NativeStartRole|null;pid:number|null;session:string|null;requestId:string|null;ownerId:string|null;code:NativeStartCode|null};
export type NativeStartReady={port:number;bindAddress:string;nativeRuntimeContract:'sodpub-api-native-1'|'sodpub-frontend-node-1';supervisionContract:typeof NATIVE_START_PROTOCOL;apiOrigin:string|null};
export type NativeStartLog={file:string;bytes:number;sha256:string;totalBytes:number|null;totalSha256:string;closed:boolean;truncated:boolean;error:boolean};
export type NativeStartService={role:NativeStartRole;session:string;environment:PreservationProof|null;spawnAttempted:boolean;spawnObserved:boolean;pid:number|null;
  ready:NativeStartReady|null;stopRequestId:string|null;stopAcknowledged:boolean;exit:{code:number|null;signal:string|null;at:string}|null;closed:boolean;
  logs:{stdout:NativeStartLog;stderr:NativeStartLog}|null};
export type NativeStartOwner={state:'matching'|'absent'|'changed'|'unavailable'|'not-observed';id:string|null;pid:number|null;at:string|null};
export type NativeStartSource={runtimeDirectory:string;runtimeSha256:string;assemblyDirectory:string;assemblySha256:string};
export const NATIVE_START_SCOPE={execution:'requested-by-start-command',processes:'selected-api-and-frontend-only',control:'private-parent-child-ipc',
  readiness:'private-ready-observation-not-http-or-whole-tool',exit:'owned-child-handle-only',ownership:'read-only-api-claim-observation',
  history:'pinned-prefix-hash-chain',logs:'bounded-prefix-with-observed-stream-hash',currentAvailability:'not-attested',externalEffects:'not-reconciled',
  automaticRestart:false,forcedKill:false,ownershipRecovery:false,signature:'none'} as const;
export const NATIVE_START_CONFIGURATION=['native-runtime-request.json','native-runtime-attempt.json','host-environment.json','launch.json','empty.env','native-runtime.json'] as const;
export type NativeStartReport={schemaVersion:'sodpub-native-start-report-1';startupId:string;phase:'startup'|'shutdown';
  state:'listening-observed'|'startup-failed'|'startup-cancelled'|'stopped-confirmed'|'stop-unconfirmed'|'no-child-observed';at:string;actor:string;rationale:string;
  source:NativeStartSource;attempt:PreservationProof;configuration:Array<{file:string;proof:PreservationProof}>;eventHead:{sequence:number;sha256:string};
  preflightComplete:boolean;reason:NativeStartCode|null;services:NativeStartService[];ownership:NativeStartOwner;gaps:InstallationPreservation['gaps']|null;scope:typeof NATIVE_START_SCOPE};
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const exact=(v:Record<string,unknown>,keys:string[])=>Object.keys(v).length===keys.length&&Object.keys(v).every(k=>keys.includes(k));
const integer=(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(v)&&Number(v)>=min&&Number(v)<=max;
const date=(v:unknown)=>preservationText(v,40)&&Number.isFinite(Date.parse(v));
const nullableUuid=(v:unknown)=>v===null||nativeStartUuid(v);
const proof=(v:unknown,max=NATIVE_START_LIMITS.metadataBytes):v is PreservationProof=>object(v)&&exact(v,['bytes','sha256'])&&integer(v.bytes,0,max)&&preservationHash(v.sha256);
const role=(v:unknown):v is NativeStartRole=>v==='api'||v==='frontend';
const code=(v:unknown)=>v===null||(NATIVE_START_CODES as readonly unknown[]).includes(v);
export function isNativeStartSource(v:unknown):v is NativeStartSource{return object(v)&&exact(v,['runtimeDirectory','runtimeSha256','assemblyDirectory','assemblySha256'])&&preservationText(v.runtimeDirectory)&&preservationText(v.assemblyDirectory)&&preservationHash(v.runtimeSha256)&&preservationHash(v.assemblySha256);}
export function isNativeStartEvent(v:unknown):v is NativeStartEvent{return object(v)&&exact(v,['schemaVersion','startupId','sequence','at','previousSha256','type','role','pid','session','requestId','ownerId','code'])&&v.schemaVersion==='sodpub-native-start-event-1'
  &&nativeStartUuid(v.startupId)&&integer(v.sequence,1,NATIVE_START_LIMITS.events)&&date(v.at)&&(Number(v.sequence)===1?v.previousSha256===null:preservationHash(v.previousSha256))
  &&(NATIVE_START_EVENT_TYPES as readonly unknown[]).includes(v.type)&&(v.role===null||role(v.role))&&(v.pid===null||integer(v.pid,1))&&nullableUuid(v.session)&&nullableUuid(v.requestId)&&nullableUuid(v.ownerId)&&code(v.code);}
export function isNativeStartReady(v:unknown,r:NativeStartRole):v is NativeStartReady{return object(v)&&exact(v,['port','bindAddress','nativeRuntimeContract','supervisionContract','apiOrigin'])&&integer(v.port,1,65535)&&nativeBindHost(v.bindAddress)
  &&v.nativeRuntimeContract===(r==='api'?'sodpub-api-native-1':'sodpub-frontend-node-1')&&v.supervisionContract===NATIVE_START_PROTOCOL&&(r==='api'?v.apiOrigin===null:preservationText(v.apiOrigin,512));}
function log(v:unknown,r:NativeStartRole,stream:'stdout'|'stderr'):v is NativeStartLog{return object(v)&&exact(v,['file','bytes','sha256','totalBytes','totalSha256','closed','truncated','error'])
  &&v.file==='roles/'+r+'/'+stream+'.log'&&integer(v.bytes,0,NATIVE_START_LIMITS.logBytes)&&preservationHash(v.sha256)&&(v.totalBytes===null||integer(v.totalBytes,Number(v.bytes)))
  &&preservationHash(v.totalSha256)&&typeof v.closed==='boolean'&&typeof v.truncated==='boolean'&&typeof v.error==='boolean'
  &&(v.truncated? v.totalBytes===null||Number(v.totalBytes)>Number(v.bytes):v.error||v.totalBytes===v.bytes&&v.totalSha256===v.sha256);}
export function isNativeStartService(v:unknown):v is NativeStartService {
  if(!object(v)||!exact(v,['role','session','environment','spawnAttempted','spawnObserved','pid','ready','stopRequestId','stopAcknowledged','exit','closed','logs'])||!role(v.role)||!nativeStartUuid(v.session)
    ||!(v.environment===null||proof(v.environment))||typeof v.spawnAttempted!=='boolean'||typeof v.spawnObserved!=='boolean'||(v.pid!==null&&!integer(v.pid,1))
    ||!(v.ready===null||isNativeStartReady(v.ready,v.role))||!nullableUuid(v.stopRequestId)||typeof v.stopAcknowledged!=='boolean'||typeof v.closed!=='boolean'
    ||!(v.exit===null||object(v.exit)&&exact(v.exit,['code','signal','at'])&&(v.exit.code===null||integer(v.exit.code,-2147483648,4294967295))&&(v.exit.signal===null||preservationText(v.exit.signal,32))&&date(v.exit.at))
    ||!(v.logs===null||object(v.logs)&&exact(v.logs,['stdout','stderr'])&&log(v.logs.stdout,v.role,'stdout')&&log(v.logs.stderr,v.role,'stderr')))return false;
  return (v.spawnObserved? v.spawnAttempted&&integer(v.pid,1):v.pid===null)&&(!v.spawnAttempted||v.environment!==null)&&(!v.ready||v.spawnObserved)
    &&(!v.exit||v.spawnObserved)&&(!v.stopAcknowledged||v.spawnObserved&&v.stopRequestId!==null);
}
export function isNativeStartOwner(v:unknown):v is NativeStartOwner{return object(v)&&exact(v,['state','id','pid','at'])&&['matching','absent','changed','unavailable','not-observed'].includes(String(v.state))
  &&nullableUuid(v.id)&&(v.pid===null||integer(v.pid,1))&&(v.at===null||date(v.at))&&(v.state==='matching'?nativeStartUuid(v.id)&&integer(v.pid,1)&&date(v.at):v.state==='not-observed'?v.id===null&&v.pid===null&&v.at===null:v.state==='absent'?v.id===null&&v.pid===null&&date(v.at):date(v.at));}
export function isNativeStartReport(v:unknown):v is NativeStartReport {
  const scope=object(v)?v.scope:null;
  if(!object(v)||!exact(v,['schemaVersion','startupId','phase','state','at','actor','rationale','source','attempt','configuration','eventHead','preflightComplete','reason','services','ownership','gaps','scope'])||v.schemaVersion!=='sodpub-native-start-report-1'
    ||!nativeStartUuid(v.startupId)||!['startup','shutdown'].includes(String(v.phase))||!date(v.at)||!preservationText(v.actor,200)||!preservationText(v.rationale,2000)||!isNativeStartSource(v.source)||!proof(v.attempt)
    ||!Array.isArray(v.configuration)||v.configuration.length>NATIVE_START_CONFIGURATION.length||!v.configuration.every(f=>object(f)&&exact(f,['file','proof'])&&(NATIVE_START_CONFIGURATION as readonly string[]).some(n=>'configuration/'+n===f.file)&&proof(f.proof))
    ||new Set(v.configuration.map(f=>f.file)).size!==v.configuration.length||!object(v.eventHead)||!exact(v.eventHead,['sequence','sha256'])||!integer(v.eventHead.sequence,1,NATIVE_START_LIMITS.events)||!preservationHash(v.eventHead.sha256)
    ||typeof v.preflightComplete!=='boolean'||!code(v.reason)||!Array.isArray(v.services)||v.services.length!==2||!v.services.every(isNativeStartService)||v.services[0].role!=='api'||v.services[1].role!=='frontend'||v.services[0].session===v.services[1].session||!isNativeStartOwner(v.ownership)
    ||!(v.gaps===null||isInstallationPreservationGaps(v.gaps))||v.preflightComplete&&v.gaps===null
    ||!object(scope)||!exact(scope,Object.keys(NATIVE_START_SCOPE))||!Object.entries(NATIVE_START_SCOPE).every(([k,expected])=>scope[k]===expected))return false;
  if(v.preflightComplete&&v.configuration.length!==6||v.services.some(s=>s.spawnAttempted)&&!v.preflightComplete||v.ownership.state==='matching'&&v.ownership.pid!==v.services[0].pid)return false;
  if(v.phase==='startup')return v.state==='listening-observed'?v.preflightComplete&&v.ownership.state==='matching'&&v.services.every(s=>s.spawnObserved&&!!s.ready&&!s.exit&&!s.closed):v.state==='startup-failed'||v.state==='startup-cancelled';
  return v.state==='no-child-observed'?v.services.every(s=>!s.spawnObserved):v.state==='stop-unconfirmed'||v.state==='stopped-confirmed'&&v.ownership.state==='absent'&&v.services.some(s=>s.spawnObserved)
    &&v.services.filter(s=>s.spawnObserved).every(s=>s.closed&&s.stopAcknowledged&&s.exit?.code===0&&s.exit.signal===null&&s.logs?.stdout.closed&&s.logs.stderr.closed&&!s.logs.stdout.error&&!s.logs.stderr.error);
}
