import {isApiDataInventory,type ApiDataInventory} from './apiDataSnapshots.js';
import {isNativeStartSource,nativeStartUuid,type NativeStartSource} from './nativeStartProtocol.js';
import {preservationHash,preservationText,isInstallationCapacity,type InstallationCapacity,type PreservationProof} from './installationPreservationProtocol.js';
export const NATIVE_CONTINUATION_LIMITS={files:500000,directories:250000,links:10000,entries:1000000,depth:128,path:1024,
  fileBytes:8*1024**3,bytes:128*1024**3,treeBytes:64*1024**2,manifestBytes:8*1024**2,operationMs:4*60*60*1000} as const;
export type NativeStationaryTree={directories:string[];files:Array<{path:string;bytes:number;sha256:string;mode:number}>;
  links:Array<{path:string;target:string;kind:'file'|'directory';textSha256:string}>;bytes:number;sha256:string};
export type NativeStationaryLegacy={schemaVersion:'sodpub-native-stationary-1';capturedAt:string;source:NativeStartSource;
  platform:string;arch:string;version:string;data:{section:'assembly'|'runtime';path:'installation/api-data'|'state/api-data';directory:string};tree:NativeStationaryTree};
export const NATIVE_CONTINUATION_SCOPE={phase:'after-confirmed-owned-child-stop',data:'complete-stopped-api-inventory-not-a-backup',
  stationary:'same-location-complete-tree-excluding-only-active-api-data',history:'pinned-prior-stop-prefix',resume:'explicit-new-controller-run',
  currentAvailability:'not-attested',externalEffects:'not-reconciled',automaticRestart:false,ownershipRecovery:false,signature:'none'} as const;
export type NativeContinuationLegacy={schemaVersion:'sodpub-native-continuation-1';startupId:string;at:string;actor:string;rationale:string;source:NativeStartSource;
  stop:{file:'native-stop.json';proof:PreservationProof};stationary:{file:'native-stationary.json';proof:PreservationProof};
  data:{directory:string;inventory:ApiDataInventory;revision:string};scope:typeof NATIVE_CONTINUATION_SCOPE;state:'recorded-for-explicit-resume'};
export type NativeStationary = NativeStationaryLegacy | (Omit<NativeStationaryLegacy,'schemaVersion'> & {schemaVersion:'sodpub-native-stationary-2';capacity:'research'});
export type NativeContinuation = NativeContinuationLegacy | (Omit<NativeContinuationLegacy,'schemaVersion'> & {schemaVersion:'sodpub-native-continuation-2';capacity:'research'});
export const NATIVE_CONTINUATION_CAPACITIES = {standard:NATIVE_CONTINUATION_LIMITS,
  research:{...NATIVE_CONTINUATION_LIMITS,files:1000000,directories:500000,entries:1600000,bytes:256*1024**3,treeBytes:256*1024**2,manifestBytes:128*1024**2}} as const;
export const nativeContinuationLimits=(capacity:InstallationCapacity)=>NATIVE_CONTINUATION_CAPACITIES[capacity];
export const nativeContinuationCapacity=(value:NativeContinuation|NativeStationary):InstallationCapacity=>'capacity' in value?value.capacity:'standard';
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const exact=(v:Record<string,unknown>,keys:string[])=>Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const integer=(v:unknown,max:number)=>Number.isSafeInteger(v)&&Number(v)>=0&&Number(v)<=max;
const date=(v:unknown)=>preservationText(v,40)&&Number.isFinite(Date.parse(v));
const proof=(v:unknown,max:number):v is PreservationProof=>object(v)&&exact(v,['bytes','sha256'])&&integer(v.bytes,max)&&preservationHash(v.sha256);
export function nativeStationaryPath(v:unknown):v is string{return typeof v==='string'&&v.length<=NATIVE_CONTINUATION_LIMITS.path&&v.split('/').length<=NATIVE_CONTINUATION_LIMITS.depth
  &&(v==='assembly'||v.startsWith('assembly/')||v==='runtime'||v.startsWith('runtime/'))&&v.split('/').every(p=>!!p&&p!=='.'&&p!=='..'&&!/[\u0000-\u001f\u007f<>:"\\|?*]/.test(p)&&!/[. ]$/.test(p)&&new TextEncoder().encode(p).length<=255);}
export const nativeStationaryTreeContent=(tree:NativeStationaryTree)=>JSON.stringify({directories:tree.directories,files:tree.files,links:tree.links,bytes:tree.bytes});
export function isNativeStationaryTree(v:unknown,capacity:InstallationCapacity='standard'):v is NativeStationaryTree{
  if(!isInstallationCapacity(capacity))return false;const limits=nativeContinuationLimits(capacity);
  if(!object(v)||!exact(v,['directories','files','links','bytes','sha256'])||!Array.isArray(v.directories)||!Array.isArray(v.files)||!Array.isArray(v.links)
    ||v.directories.length>limits.directories||v.files.length>limits.files||v.links.length>limits.links||!integer(v.bytes,limits.bytes)||!preservationHash(v.sha256))return false;
  const paths=new Map<string,'file'|'directory'|'link'>(),folded=new Set<string>();let previous='',bytes=0;
  const add=(p:string,k:'file'|'directory'|'link')=>{if(p<=previous||paths.has(p)||folded.has(p.toLowerCase()))return false;previous=p;paths.set(p,k);folded.add(p.toLowerCase());return true;};
  for(const d of v.directories)if(!nativeStationaryPath(d)||!add(d,'directory'))return false;
  previous='';for(const f of v.files){if(!object(f)||!exact(f,['path','bytes','sha256','mode'])||!nativeStationaryPath(f.path)||!add(f.path,'file')||!integer(f.bytes,limits.fileBytes)||!preservationHash(f.sha256)||!integer(f.mode,0o777))return false;bytes+=Number(f.bytes);}
  previous='';for(const link of v.links){if(!object(link)||!exact(link,['path','target','kind','textSha256'])||!nativeStationaryPath(link.path)||!add(link.path,'link')||!nativeStationaryPath(link.target)
    ||!link.path.startsWith('assembly/node/project/')||!link.target.startsWith('assembly/node/project/')||link.path===link.target||link.path.startsWith(link.target+'/')||link.target.startsWith(link.path+'/')
    ||!['file','directory'].includes(String(link.kind))||!preservationHash(link.textSha256))return false;}
  return bytes===v.bytes&&paths.get('assembly')==='directory'&&paths.get('runtime')==='directory'&&[...paths.keys()].every(p=>!p.includes('/')||paths.get(p.slice(0,p.lastIndexOf('/')))==='directory')
    &&v.links.every(l=>paths.get(l.target)===l.kind);
}
export function isNativeStationary(v:unknown):v is NativeStationary{
  const research=object(v)&&v.schemaVersion==='sodpub-native-stationary-2'&&v.capacity==='research';
  if(!object(v)||!exact(v,['schemaVersion','capturedAt','source','platform','arch','version','data','tree',...(research?['capacity']:[])])||(v.schemaVersion!=='sodpub-native-stationary-1'&&!research)
    ||!date(v.capturedAt)||!isNativeStartSource(v.source)||!preservationText(v.platform,40)||!preservationText(v.arch,40)||!preservationText(v.version,40)||!object(v.data)||!exact(v.data,['section','path','directory'])
    ||!(v.data.section==='assembly'&&v.data.path==='installation/api-data'||v.data.section==='runtime'&&v.data.path==='state/api-data')||!preservationText(v.data.directory)||!isNativeStationaryTree(v.tree,research?'research':'standard'))return false;
  const excluded=v.data.section+'/'+v.data.path;
  return v.tree.directories.includes(excluded)&&![...v.tree.files,...v.tree.links].some(f=>f.path.startsWith(excluded+'/'))&&!v.tree.directories.some(d=>d.startsWith(excluded+'/'));
}
export function isNativeContinuation(v:unknown):v is NativeContinuation{const research=object(v)&&v.schemaVersion==='sodpub-native-continuation-2'&&v.capacity==='research',limits=nativeContinuationLimits(research?'research':'standard');return object(v)&&exact(v,['schemaVersion','startupId','at','actor','rationale','source','stop','stationary','data','scope','state',...(research?['capacity']:[])])
  &&(v.schemaVersion==='sodpub-native-continuation-1'||research)&&nativeStartUuid(v.startupId)&&date(v.at)&&preservationText(v.actor,200)&&preservationText(v.rationale,2000)&&isNativeStartSource(v.source)
  &&object(v.stop)&&exact(v.stop,['file','proof'])&&v.stop.file==='native-stop.json'&&proof(v.stop.proof,2*1024**2)&&object(v.stationary)&&exact(v.stationary,['file','proof'])&&v.stationary.file==='native-stationary.json'&&proof(v.stationary.proof,limits.treeBytes)
  &&object(v.data)&&exact(v.data,['directory','inventory','revision'])&&preservationText(v.data.directory)&&isApiDataInventory(v.data.inventory,research?'research':'standard',research)&&preservationHash(v.data.revision)
  &&object(v.scope)&&exact(v.scope,Object.keys(NATIVE_CONTINUATION_SCOPE))&&Object.entries(NATIVE_CONTINUATION_SCOPE).every(([k,value])=>object(v.scope)&&v.scope[k]===value)&&v.state==='recorded-for-explicit-resume';}
