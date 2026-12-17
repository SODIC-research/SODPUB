import {ARCHIVAL_RELEASE_LIMITS as limits,type ArchivalRelease} from './archivalRelease.js';
import {nativeStartUuid} from './nativeStartProtocol.js';
import {preservationHash} from './installationPreservationProtocol.js';
import {isVerifiedActor,principalActor} from './identity.js';

export const ARCHIVAL_CASE_LIMITS={companionBytes:24*1024*1024,centralBytes:32*1024*1024,zipEntries:limits.entries+1,deadlineMs:600000,readers:2} as const;
export type ArchivalCaseFile={bytes:number;sha256:string;base64:string};
export type ArchivalCase={schemaVersion:'sodpub-archival-case-1';observedAt:string;jobId:string;releaseId:string;receipt:ArchivalCaseFile;validation:ArchivalCaseFile;
  archive:{path:'sodpub-output.zip';bytes:number;sha256:string};scope:'retained-output-files-only-not-installation-restore-or-workflow-replay'};
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const exact=(v:Record<string,unknown>,keys:string[])=>Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const count=(v:unknown,max:number)=>Number.isSafeInteger(v)&&Number(v)>=0&&Number(v)<=max;
const text=(v:unknown,max:number)=>typeof v==='string'&&!!v.trim()&&v.length<=max;
const date=(v:unknown)=>typeof v==='string'&&v.length<=40&&Number.isFinite(Date.parse(v));
export const archivalCasePath=(v:unknown):v is string=>typeof v==='string'&&v.length>0&&v.length<=512&&!/[\\:\u0000-\u001f\u007f]/.test(v)
  &&v.split('/').every(p=>p!==''&&p!=='.'&&p!=='..'&&!/[. ]$/.test(p));
export function isArchivalCaseReceipt(v:unknown):v is ArchivalRelease{
  if(!object(v)||!exact(v,['schemaVersion','jobId','releaseId','createdAt','actor','rationale','sourceRevision','inventorySha256','source','inventory','sourceBytes','archive','validation','semantics',...(v.verifiedActor===undefined?[]:['verifiedActor'])])
    ||v.schemaVersion!=='sodpub-archival-release-1'||!nativeStartUuid(v.jobId)||!nativeStartUuid(v.releaseId)||!date(v.createdAt)||!text(v.actor,200)||!text(v.rationale,2000)||!preservationHash(v.sourceRevision)||!preservationHash(v.inventorySha256)
    ||!object(v.source)||!exact(v.source,['draftRevision','reviewRevision','profileLockSha256','dictionarySha256'])||!Object.values(v.source).every(preservationHash)
    ||!Array.isArray(v.inventory)||!v.inventory.length||v.inventory.length>limits.files||!count(v.sourceBytes,limits.sourceBytes)
    ||!object(v.archive)||!exact(v.archive,['path','bytes','sha256','construction'])||v.archive.path!=='sodpub-output.zip'||v.archive.construction!=='rebuilt-from-retained-files'||!count(v.archive.bytes,limits.archiveBytes)||Number(v.archive.bytes)<22||!preservationHash(v.archive.sha256)
    ||!object(v.validation)||!exact(v.validation,['path','bytes','sha256','checkedArtifacts','verifiedChecksums'])||v.validation.path!=='validation.json'||!count(v.validation.bytes,limits.receiptBytes)||Number(v.validation.bytes)<1||!preservationHash(v.validation.sha256)||!count(v.validation.checkedArtifacts,limits.files)||!count(v.validation.verifiedChecksums,limits.files)
    ||!object(v.semantics)||!exact(v.semantics,['retention','identity','ownership','remotePublication'])||v.semantics.retention!=='application-append-only'||v.semantics.ownership!=='single-api-process'||v.semantics.remotePublication!=='not-asserted'||!['asserted-actor','authenticated-principal'].includes(String(v.semantics.identity)))return false;
  if(v.semantics.identity==='authenticated-principal'? !isVerifiedActor(v.verifiedActor)||principalActor(v.verifiedActor)!==v.actor : v.verifiedActor!==undefined)return false;
  let total=0,previous='';const paths=new Set<string>();
  for(const f of v.inventory){if(!object(f)||!exact(f,['path','bytes','sha256'])||!archivalCasePath(f.path)||f.path<=previous||!count(f.bytes,limits.sourceBytes)||!preservationHash(f.sha256))return false;previous=f.path;total+=Number(f.bytes);paths.add(f.path);}
  if(total!==v.sourceBytes)return false;
  for(const file of paths){const parts=file.split('/');parts.pop();while(parts.length){if(paths.has(parts.join('/')))return false;parts.pop();}}
  return true;
}
export function isArchivalCase(v:unknown):v is ArchivalCase{
  const proof=(p:unknown)=>object(p)&&exact(p,['bytes','sha256','base64'])&&count(p.bytes,limits.receiptBytes)&&Number(p.bytes)>0&&preservationHash(p.sha256)&&typeof p.base64==='string'&&p.base64.length<=4*Math.ceil(limits.receiptBytes/3);
  return object(v)&&exact(v,['schemaVersion','observedAt','jobId','releaseId','receipt','validation','archive','scope'])&&v.schemaVersion==='sodpub-archival-case-1'&&date(v.observedAt)&&nativeStartUuid(v.jobId)&&nativeStartUuid(v.releaseId)
    &&proof(v.receipt)&&proof(v.validation)&&object(v.archive)&&exact(v.archive,['path','bytes','sha256'])&&v.archive.path==='sodpub-output.zip'&&count(v.archive.bytes,limits.archiveBytes)&&Number(v.archive.bytes)>=22&&preservationHash(v.archive.sha256)
    &&v.scope==='retained-output-files-only-not-installation-restore-or-workflow-replay';
}
/** Decode exact originals; retain their bytes rather than reserializing parsed JSON. */
export async function verifyArchivalCase(value:unknown,digest:(bytes:Uint8Array)=>Promise<string>,checkpoint:()=>void=()=>{}){
  if(!isArchivalCase(value))throw new Error('archive-case-invalid');
  const decode=async(p:ArchivalCaseFile)=>{checkpoint();const binary=atob(p.base64);if(btoa(binary)!==p.base64||binary.length!==p.bytes)throw new Error('archive-case-original-invalid');
    const bytes=Uint8Array.from(binary,c=>c.charCodeAt(0));if(await digest(bytes)!==p.sha256)throw new Error('archive-case-original-invalid');checkpoint();return {bytes,value:JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)) as unknown};};
  const receipt=await decode(value.receipt),validation=await decode(value.validation);
  if(!isArchivalCaseReceipt(receipt.value)||receipt.value.jobId!==value.jobId||receipt.value.releaseId!==value.releaseId||receipt.value.archive.bytes!==value.archive.bytes||receipt.value.archive.sha256!==value.archive.sha256
    ||receipt.value.validation.bytes!==value.validation.bytes||receipt.value.validation.sha256!==value.validation.sha256||await digest(new TextEncoder().encode(JSON.stringify(receipt.value.inventory)))!==receipt.value.inventorySha256)throw new Error('archive-case-receipt-mismatch');
  const report=validation.value;if(!object(report)||report.schemaVersion!=='sodpub-archival-validation-1'||report.jobId!==value.jobId||report.releaseId!==value.releaseId||!date(report.checkedAt)||report.valid!==true
    ||report.checkedArtifacts!==receipt.value.validation.checkedArtifacts||report.verifiedChecksums!==receipt.value.validation.verifiedChecksums||!Array.isArray(report.issues))throw new Error('archive-case-validation-mismatch');
  checkpoint();return {companion:value,receipt:receipt.value,receiptBytes:receipt.bytes,validationBytes:validation.bytes};
}
