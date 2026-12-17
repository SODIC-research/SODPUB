import { isApiDataInventory, apiDataSnapshotLimits, type ApiDataInventory } from './apiDataSnapshots.js';
import { preservationHash, preservationText, type InstallationCapacity, type PreservationProof } from './installationPreservationProtocol.js';
import { nativeStartUuid } from './nativeStartProtocol.js';

export const CONTAINER_DATA_LIMITS = { requestBytes:65536,metadataBytes:256*1024,historyFiles:1024,historyBytes:128*1024*1024,historyFileBytes:8*1024*1024,
  inventoryBytes:8*1024*1024,paxBytes:65536,paxTotalBytes:4*1024*1024,tarBytes:2*1024**3+32*1024*1024,headers:30000,trailingBytes:1024*1024,operationMs:4*60*60*1000 } as const;
export const CONTAINER_DATA_SCOPE = { source:'fixed-api-directory-from-exact-stopped-container',consistency:'two-complete-content-streams-between-stopped-project-observations',
  payload:'ordinary-api-data-snapshot-1-from-owned-private-copy',staging:'retained-private-content-copy-before-normalization',metadata:'file-bytes-and-directories-only',controller:'observed-api-core-lock-notices-not-loaded-code',
  oldInstallation:'read-only-archive-requests-no-exec-start-stop-or-claim-recovery',externalServices:'not-preserved',atomicSnapshot:false,signature:'none' } as const;
export type ContainerDataRequestLegacy={schemaVersion:'sodpub-container-data-request-1';captureId:string;actor:string;rationale:string;
  lifecycle:{directory:string;attemptSha256:string;resultSha256:string};apiContainerId:string;
  acknowledgements:{exclusiveProjectWriter:true;apiAndMaintenanceStopped:true;externalWritersStopped:true}};
export type ContainerDataPassLegacy={schemaVersion:'sodpub-container-data-pass-1';at:string;revision:string;inventory:ApiDataInventory;
  tar:{bytes:number;sha256:string;headers:number;paxBytes:number};cli:{completed:true;exitCode:0}};
export type ContainerDataAttemptLegacy={schemaVersion:'sodpub-container-data-attempt-1';captureId:string;at:string;actor:string;rationale:string;version:string;
  request:PreservationProof;requestBase:string;source:{directory:string;attemptSha256:string;resultSha256:string;operationId:string;dockerContext:string;projectName:string;expectedEngineId:string;apiContainerId:string};
  history:PreservationProof;software:{file:'controller-software.json';proof:PreservationProof;identitySha256:string};scope:typeof CONTAINER_DATA_SCOPE};
export type ContainerDataResultLegacy={schemaVersion:'sodpub-container-data-result-1';captureId:string;at:string;attempt:PreservationProof;
  state:'captured'|'incomplete';passes:Array<{file:'pass-1.json'|'pass-2.json';proof:PreservationProof}>;
  observations:Array<{phase:'before'|'between'|'after';proof:PreservationProof;setting:PreservationProof}>;
  snapshot:null|{directory:'snapshot';manifestSha256:string;sourceRevision:string;files:number;bytes:number};
  contentComparison:'not-assessed'|'matched'|'different';sourceComparison:'not-assessed'|'matched'|'different';controllerSoftwareUnchanged:boolean|null;error:null|'unconfirmed'|'interrupted';scope:typeof CONTAINER_DATA_SCOPE};
export const CONTAINER_DATA_CAPACITIES = {standard:CONTAINER_DATA_LIMITS,
  research:{...CONTAINER_DATA_LIMITS,inventoryBytes:128*1024**2,paxTotalBytes:64*1024**2,tarBytes:32*1024**3+512*1024**2,headers:300000}} as const;
export const CONTAINER_DATA_RESEARCH_SCOPE = {...CONTAINER_DATA_SCOPE,payload:'ordinary-api-data-snapshot-2-from-owned-private-copy'} as const;
export type ContainerDataRequest=ContainerDataRequestLegacy|(Omit<ContainerDataRequestLegacy,'schemaVersion'>&{schemaVersion:'sodpub-container-data-request-2';capacity:'research'});
export type ContainerDataPass=ContainerDataPassLegacy|(Omit<ContainerDataPassLegacy,'schemaVersion'>&{schemaVersion:'sodpub-container-data-pass-2';capacity:'research'});
export type ContainerDataAttempt=ContainerDataAttemptLegacy|(Omit<ContainerDataAttemptLegacy,'schemaVersion'|'scope'>&{schemaVersion:'sodpub-container-data-attempt-2';capacity:'research';scope:typeof CONTAINER_DATA_RESEARCH_SCOPE});
export type ContainerDataResult=ContainerDataResultLegacy|(Omit<ContainerDataResultLegacy,'schemaVersion'|'scope'>&{schemaVersion:'sodpub-container-data-result-2';capacity:'research';scope:typeof CONTAINER_DATA_RESEARCH_SCOPE});
export const containerDataCapacity=(value:ContainerDataRequest|ContainerDataPass|ContainerDataAttempt|ContainerDataResult):InstallationCapacity=>'capacity' in value?value.capacity:'standard';
export const containerDataLimits=(capacity:InstallationCapacity)=>CONTAINER_DATA_CAPACITIES[capacity];
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const exact=(v:Record<string,unknown>,keys:string[])=>Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const count=(v:unknown,max:number)=>Number.isSafeInteger(v)&&Number(v)>=0&&Number(v)<=max;
const date=(v:unknown)=>preservationText(v,40)&&Number.isFinite(Date.parse(v));
const proof=(v:unknown,max:number)=>object(v)&&exact(v,['bytes','sha256'])&&count(v.bytes,max)&&preservationHash(v.sha256);
const scope=(v:unknown,capacity:InstallationCapacity='standard')=>{const expected=capacity==='research'?CONTAINER_DATA_RESEARCH_SCOPE:CONTAINER_DATA_SCOPE;return object(v)&&exact(v,Object.keys(expected))&&Object.entries(expected).every(([k,value])=>v[k]===value);};
export function isContainerDataRequest(v:unknown):v is ContainerDataRequest{const research=object(v)&&v.schemaVersion==='sodpub-container-data-request-2'&&v.capacity==='research';return object(v)&&exact(v,['schemaVersion','captureId','actor','rationale','lifecycle','apiContainerId','acknowledgements',...(research?['capacity']:[])])
  &&(v.schemaVersion==='sodpub-container-data-request-1'||research)&&nativeStartUuid(v.captureId)&&preservationText(v.actor,200)&&v.actor.trim()===v.actor
  &&preservationText(v.rationale,2000)&&v.rationale.trim()===v.rationale&&preservationHash(v.apiContainerId)&&object(v.lifecycle)
  &&exact(v.lifecycle,['directory','attemptSha256','resultSha256'])&&preservationText(v.lifecycle.directory)&&preservationHash(v.lifecycle.attemptSha256)&&preservationHash(v.lifecycle.resultSha256)
  &&object(v.acknowledgements)&&exact(v.acknowledgements,['exclusiveProjectWriter','apiAndMaintenanceStopped','externalWritersStopped'])&&Object.values(v.acknowledgements).every(x=>x===true);}
export function isContainerDataPass(v:unknown):v is ContainerDataPass{const research=object(v)&&v.schemaVersion==='sodpub-container-data-pass-2'&&v.capacity==='research',limits=containerDataLimits(research?'research':'standard');return object(v)&&exact(v,['schemaVersion','at','revision','inventory','tar','cli',...(research?['capacity']:[])])&&(v.schemaVersion==='sodpub-container-data-pass-1'||research)
  &&date(v.at)&&preservationHash(v.revision)&&isApiDataInventory(v.inventory,research?'research':'standard')&&object(v.tar)&&exact(v.tar,['bytes','sha256','headers','paxBytes'])
  &&count(v.tar.bytes,limits.tarBytes)&&preservationHash(v.tar.sha256)&&count(v.tar.headers,limits.headers)&&count(v.tar.paxBytes,limits.paxTotalBytes)
  &&object(v.cli)&&exact(v.cli,['completed','exitCode'])&&v.cli.completed===true&&v.cli.exitCode===0;}
export function isContainerDataAttempt(v:unknown):v is ContainerDataAttempt {
  const research=object(v)&&v.schemaVersion==='sodpub-container-data-attempt-2'&&v.capacity==='research';
  return object(v)&&exact(v,['schemaVersion','captureId','at','actor','rationale','version','request','requestBase','source','history','software','scope',...(research?['capacity']:[])])
    &&(v.schemaVersion==='sodpub-container-data-attempt-1'||research)&&nativeStartUuid(v.captureId)&&date(v.at)&&preservationText(v.actor,200)&&preservationText(v.rationale,2000)&&preservationText(v.version,40)
    &&proof(v.request,CONTAINER_DATA_LIMITS.requestBytes)&&preservationText(v.requestBase)&&object(v.source)&&exact(v.source,['directory','attemptSha256','resultSha256','operationId','dockerContext','projectName','expectedEngineId','apiContainerId'])
    &&preservationText(v.source.directory)&&[v.source.attemptSha256,v.source.resultSha256,v.source.apiContainerId].every(preservationHash)&&nativeStartUuid(v.source.operationId)
    &&[v.source.dockerContext,v.source.projectName,v.source.expectedEngineId].every(x=>preservationText(x,128))&&proof(v.history,CONTAINER_DATA_LIMITS.inventoryBytes)
    &&object(v.software)&&exact(v.software,['file','proof','identitySha256'])&&v.software.file==='controller-software.json'&&proof(v.software.proof,1024*1024)&&preservationHash(v.software.identitySha256)&&scope(v.scope,research?'research':'standard');
}
export function isContainerDataResult(v:unknown):v is ContainerDataResult {
  const research=object(v)&&v.schemaVersion==='sodpub-container-data-result-2'&&v.capacity==='research',limits=containerDataLimits(research?'research':'standard'),dataLimits=apiDataSnapshotLimits(research?'research':'standard');
  if(!object(v)||!exact(v,['schemaVersion','captureId','at','attempt','state','passes','observations','snapshot','contentComparison','sourceComparison','controllerSoftwareUnchanged','error','scope',...(research?['capacity']:[])])
    ||(v.schemaVersion!=='sodpub-container-data-result-1'&&!research)||!nativeStartUuid(v.captureId)||!date(v.at)||!proof(v.attempt,limits.metadataBytes)
    ||!['captured','incomplete'].includes(String(v.state))||!Array.isArray(v.passes)||v.passes.length>2||!v.passes.every((p,i)=>object(p)&&exact(p,['file','proof'])&&p.file===`pass-${i+1}.json`&&proof(p.proof,limits.inventoryBytes))
    ||!Array.isArray(v.observations)||v.observations.length>3||!v.observations.every((p,i)=>object(p)&&exact(p,['phase','proof','setting'])&&p.phase===['before','between','after'][i]&&proof(p.proof,4*1024*1024)&&proof(p.setting,65536))
    ||!['not-assessed','matched','different'].includes(String(v.contentComparison))||!['not-assessed','matched','different'].includes(String(v.sourceComparison))
    ||!(v.controllerSoftwareUnchanged===null||typeof v.controllerSoftwareUnchanged==='boolean')||![null,'unconfirmed','interrupted'].includes(v.error as string|null)||!scope(v.scope,research?'research':'standard'))return false;
  const s=v.snapshot;
  if(s!==null&&(!object(s)||!exact(s,['directory','manifestSha256','sourceRevision','files','bytes'])||s.directory!=='snapshot'||!preservationHash(s.manifestSha256)||!preservationHash(s.sourceRevision)||!count(s.files,dataLimits.files)||!count(s.bytes,dataLimits.bytes)))return false;
  if((v.passes.length===2)!==(v.contentComparison!=='not-assessed')||(v.observations.length>=2)!==(v.sourceComparison!=='not-assessed'))return false;
  return v.state!=='captured'||v.error===null&&v.contentComparison==='matched'&&v.sourceComparison==='matched'&&v.controllerSoftwareUnchanged===true&&v.passes.length===2&&v.observations.length===3&&s!==null;
}
