import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {mkdir,open,lstat,readdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {ARCHIVAL_CASE_LIMITS as limits,verifyArchivalCase,type ArchivalCase} from './archivalCase.js';
import {ARCHIVAL_RELEASE_LIMITS,type ArchivalRelease} from './archivalRelease.js';
import {archivalCaseDirectory,openArchivalCaseFile,inspectArchivalCaseZip} from './archivalCaseZip.js';
import {readCheckpointBytes,checkpointFileProof,checkpointDigest as hash} from './pipeline/checkpointFiles.js';
import {captureReplaySoftware} from './reviewedReplay.js';
import {preservationHash} from './installationPreservationProtocol.js';

type Proof={bytes:number;sha256:string};
const same=(a:Proof,b:Proof)=>a.bytes===b.bytes&&a.sha256===b.sha256;
const digest=async(bytes:Uint8Array)=>hash(bytes);
const json=(bytes:Uint8Array)=>JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)) as unknown;
const proof=(bytes:Uint8Array):Proof=>({bytes:bytes.length,sha256:hash(bytes)});
const scope={preservation:'selected-retained-output-only',originalValidation:'retained-outcome-not-reexecuted',workflowReplay:'not-executed',originalSoftware:'separate-preservation',externalJobs:'not-inferred-or-copied',installationRestore:'not-performed',portalState:'not-contacted',identity:'not-independently-authenticated',approval:'not-granted',codeExecution:'current-trusted-tool-only'} as const;
async function companion(file:string,expectedSha256:string,signal:AbortSignal){
  if(!preservationHash(expectedSha256))throw new Error('archive-case-external-sha256-required');const bytes=await readCheckpointBytes(file,limits.companionBytes);
  if(hash(bytes)!==expectedSha256)throw new Error('archive-case-companion-mismatch');const checked=await verifyArchivalCase(json(bytes),digest,()=>signal.throwIfAborted());return {...checked,bytes,proof:proof(bytes)};
}
async function checkCompanion(file:string,expected:Proof){if(!same(await checkpointFileProof(file,limits.companionBytes),expected))throw new Error('archive-case-companion-changed');}
function softwareProof(value:Awaited<ReturnType<typeof captureReplaySoftware>>){return {identitySha256:value.identitySha256,runtime:value.runtime,files:value.files.map(({path,bytes,sha256})=>({path,bytes,sha256}))};}
async function softwareUnchanged(value:Awaited<ReturnType<typeof captureReplaySoftware>>,signal:AbortSignal){if(value.identitySha256!==(await captureReplaySoftware(()=>signal.throwIfAborted())).identitySha256)throw new Error('archive-case-software-changed');}
function observation(c:Awaited<ReturnType<typeof companion>>,checked:Awaited<ReturnType<typeof inspectArchivalCaseZip>>,software:Awaited<ReturnType<typeof captureReplaySoftware>>){
  return {schemaVersion:'sodpub-archival-case-inspection-1' as const,observedAt:new Date().toISOString(),status:'checked-archive-bytes' as const,jobId:c.receipt.jobId,releaseId:c.receipt.releaseId,
    inputs:{companion:c.proof,archive:{bytes:c.receipt.archive.bytes,sha256:c.receipt.archive.sha256},receipt:proof(c.receiptBytes),validation:proof(c.validationBytes)},checked,software:softwareProof(software),scope};
}
export async function inspectArchivalCase(companionFile:string,expectedSha256:string,zipFile:string,signal=AbortSignal.timeout(limits.deadlineMs)){
  const software=await captureReplaySoftware(()=>signal.throwIfAborted()),c=await companion(companionFile,expectedSha256,signal),zip=await openArchivalCaseFile(zipFile,c.receipt.archive,signal);
  try{const checked=await inspectArchivalCaseZip(zip.handle,c.receipt,signal);await zip.check();await checkCompanion(companionFile,c.proof);await softwareUnchanged(software,signal);signal.throwIfAborted();return observation(c,checked,software);}finally{await zip.handle.close();}
}
async function newDirectory(directory:string){
  const target=path.resolve(directory),parent=await archivalCaseDirectory(path.dirname(target)),softwareRoot=fileURLToPath(new URL('../',import.meta.url)),relative=path.relative(softwareRoot,target);
  if(!relative||!relative.startsWith('..'+path.sep)&&relative!=='..'&&!path.isAbsolute(relative))throw new Error('archive-case-output-inside-tool');
  for(let current=parent;;current=path.dirname(current)){
    for(const name of ['.api-owner.json','.api-owner-maintenance.json','.api-restore-in-progress.json']){try{await lstat(path.join(current,name));}catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT')continue;throw error;}throw new Error('archive-case-output-is-owned-api-data');}
    if(path.dirname(current)===current)break;
  }
  await mkdir(target,{mode:0o700});return archivalCaseDirectory(target);
}
function checkTargetPaths(receipt:ArchivalRelease){
  if(process.platform!=='win32')return;const used=new Map<string,string>();
  for(const file of receipt.inventory){const parts=['sodpub-output',...file.path.split('/')];for(let n=1;n<=parts.length;n++){
    const name=parts[n-1];if(/^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/i.test(name))throw new Error('archive-case-windows-device-path');
    const full=parts.slice(0,n).join('/'),key=full.toLowerCase(),old=used.get(key);if(old!==undefined&&old!==full)throw new Error('archive-case-windows-path-alias');used.set(key,full);
  }}
}
async function writeOriginal(file:string,bytes:Uint8Array){const handle=await open(file,'wx',0o600);try{await handle.writeFile(bytes);await handle.sync();}finally{await handle.close();}}
async function copyZip(handle:Awaited<ReturnType<typeof open>>,file:string,expected:Proof,signal:AbortSignal){
  const output=await open(file,'wx',0o600),buffer=Buffer.alloc(65536),digest=createHash('sha256');let bytes=0;
  try{while(bytes<expected.bytes){signal.throwIfAborted();const r=await handle.read(buffer,0,Math.min(buffer.length,expected.bytes-bytes),bytes);if(!r.bytesRead)throw new Error('archive-case-short-copy');
      const chunk=buffer.subarray(0,r.bytesRead);digest.update(chunk);let at=0;while(at<chunk.length){const w=await output.write(chunk,at,chunk.length-at);if(!w.bytesWritten)throw new Error('archive-case-short-write');at+=w.bytesWritten;}bytes+=r.bytesRead;}
    if(bytes!==expected.bytes||digest.digest('hex')!==expected.sha256)throw new Error('archive-case-copy-mismatch');await output.sync();
  }finally{await output.close();}
}
async function extractedFile(root:string,relative:string){
  const parts=relative.split('/');parts.pop();let current=root;
  for(const part of parts){current=path.join(current,part);try{await mkdir(current,{mode:0o700});}catch(error){if((error as NodeJS.ErrnoException).code!=='EEXIST')throw error;}await archivalCaseDirectory(current);}
  return open(path.join(root,...relative.split('/')),'wx',0o600);
}
async function checkExtracted(root:string,receipt:ArchivalRelease,signal:AbortSignal){
  const expected=new Map(receipt.inventory.map(f=>[f.path,f])),seen=new Set<string>(),directories=new Set<string>();let entries=0;
  for(const file of expected.keys()){const parts=file.split('/');parts.pop();while(parts.length){directories.add(parts.join('/'));parts.pop();}}
  const walk=async(directory:string,prefix:string)=>{await archivalCaseDirectory(directory);const names=await readdir(directory,{withFileTypes:true});
    for(const entry of names){signal.throwIfAborted();if(++entries>ARCHIVAL_RELEASE_LIMITS.entries)throw new Error('archive-case-output-entry-limit');const relative=prefix+entry.name,full=path.join(directory,entry.name),info=await lstat(full);
      if(info.isSymbolicLink())throw new Error('archive-case-output-link');if(info.isDirectory()){if(!directories.has(relative))throw new Error('archive-case-output-extra-directory');await walk(full,relative+'/');}
      else if(info.isFile()){const item=expected.get(relative);if(!item||seen.has(relative))throw new Error('archive-case-output-extra-file');const file=await openArchivalCaseFile(full,item,signal);await file.handle.close();seen.add(relative);}else throw new Error('archive-case-output-special-file');
    }};
  await walk(path.join(root,'sodpub-output'),'');if(seen.size!==expected.size)throw new Error('archive-case-output-missing');return seen.size;
}
export async function prepareArchivalCase(companionFile:string,expectedSha256:string,zipFile:string,directory:string,signal=AbortSignal.timeout(limits.deadlineMs)){
  const software=await captureReplaySoftware(()=>signal.throwIfAborted()),c=await companion(companionFile,expectedSha256,signal),zip=await openArchivalCaseFile(zipFile,c.receipt.archive,signal);let target:string|null=null;
  try{
    const checked=await inspectArchivalCaseZip(zip.handle,c.receipt,signal);await zip.check();await checkCompanion(companionFile,c.proof);checkTargetPaths(c.receipt);await softwareUnchanged(software,signal);signal.throwIfAborted();
    target=await newDirectory(directory);const started=Buffer.from(JSON.stringify({schemaVersion:'sodpub-archival-case-preparation-started-1',at:new Date().toISOString(),jobId:c.receipt.jobId,releaseId:c.receipt.releaseId,companion:c.proof,archive:c.receipt.archive,scope},null,2)+'\n');
    await writeOriginal(path.join(target,'preparation-started.json'),started);await writeOriginal(path.join(target,'case.json'),c.bytes);await writeOriginal(path.join(target,'release.json'),c.receiptBytes);await writeOriginal(path.join(target,'validation.json'),c.validationBytes);
    await copyZip(zip.handle,path.join(target,'sodpub-output.zip'),c.receipt.archive,signal);const copied=await openArchivalCaseFile(path.join(target,'sodpub-output.zip'),c.receipt.archive,signal);
    try{await inspectArchivalCaseZip(copied.handle,c.receipt,signal,relative=>extractedFile(target!,relative));await copied.check();}finally{await copied.handle.close();}
    await checkExtracted(target,c.receipt,signal);await zip.check();await checkCompanion(companionFile,c.proof);await softwareUnchanged(software,signal);signal.throwIfAborted();
    const report={...observation(c,checked,software),schemaVersion:'sodpub-archival-case-prepared-1',status:'checked-private-copy',started:proof(started)};
    const bytes=Buffer.from(JSON.stringify(report,null,2)+'\n');if(bytes.length>2*1024*1024)throw new Error('archive-case-completion-limit');await writeOriginal(path.join(target,'preparation-completed.json'),bytes);
    return {...report,outputDirectory:target,completion:proof(bytes)};
  }catch(error){if(target)try{await writeFile(path.join(target,'preparation-failed.json'),JSON.stringify({schemaVersion:'sodpub-archival-case-preparation-failed-1',at:new Date().toISOString(),status:'incomplete-private-copy',scope,reason:error instanceof Error?error.message:'archive-case-preparation-failed'},null,2)+'\n',{flag:'wx',mode:0o600});}catch{/* Original partial files remain for inspection; never claim success. */}throw error;}
  finally{await zip.handle.close();}
}
export async function inspectPreparedArchivalCase(directory:string,expectedSha256:string,signal=AbortSignal.timeout(limits.deadlineMs)){
  if(!preservationHash(expectedSha256))throw new Error('archive-case-external-completion-sha256-required');const software=await captureReplaySoftware(()=>signal.throwIfAborted()),root=await archivalCaseDirectory(directory),file=path.join(root,'preparation-completed.json'),bytes=await readCheckpointBytes(file,2*1024*1024);
  if(hash(bytes)!==expectedSha256)throw new Error('archive-case-completion-mismatch');const record=json(bytes) as {schemaVersion:string;status:string;jobId:string;releaseId:string;inputs:ReturnType<typeof observation>['inputs'];checked:ReturnType<typeof observation>['checked'];scope:unknown;started:Proof};
  if(record?.schemaVersion!=='sodpub-archival-case-prepared-1'||record.status!=='checked-private-copy'||!preservationHash(record.inputs?.companion?.sha256)||!preservationHash(record.started?.sha256))throw new Error('archive-case-completion-invalid');
  const names=(await readdir(root)).sort(),expected=['case.json','preparation-completed.json','preparation-started.json','release.json','sodpub-output','sodpub-output.zip','validation.json'];
  if(JSON.stringify(names)!==JSON.stringify(expected))throw new Error('archive-case-prepared-layout-changed');
  const c=await companion(path.join(root,'case.json'),record.inputs.companion.sha256,signal),zip=await openArchivalCaseFile(path.join(root,'sodpub-output.zip'),c.receipt.archive,signal);
  try{
    const checked=await inspectArchivalCaseZip(zip.handle,c.receipt,signal),current=observation(c,checked,software);
    if(current.jobId!==record.jobId||current.releaseId!==record.releaseId||!['companion','archive','receipt','validation'].every(k=>same(current.inputs[k as keyof typeof current.inputs],record.inputs[k as keyof typeof current.inputs]??{} as Proof))
      ||JSON.stringify(checked)!==JSON.stringify(record.checked)||JSON.stringify(scope)!==JSON.stringify(record.scope))throw new Error('archive-case-completion-inconsistent');
    await checkExtracted(root,c.receipt,signal);await zip.check();await checkCompanion(path.join(root,'case.json'),c.proof);
    if(!same(proof(await readCheckpointBytes(path.join(root,'release.json'),ARCHIVAL_RELEASE_LIMITS.receiptBytes)),proof(c.receiptBytes))
      ||!same(proof(await readCheckpointBytes(path.join(root,'validation.json'),ARCHIVAL_RELEASE_LIMITS.receiptBytes)),proof(c.validationBytes))||!same(await checkpointFileProof(path.join(root,'preparation-started.json'),2*1024*1024),record.started)
      ||!same(await checkpointFileProof(file,2*1024*1024),proof(bytes))||JSON.stringify((await readdir(root)).sort())!==JSON.stringify(expected))throw new Error('archive-case-prepared-original-changed');
    await softwareUnchanged(software,signal);signal.throwIfAborted();return {...current,observedAt:new Date().toISOString(),schemaVersion:'sodpub-archival-case-prepared-inspection-1',status:'checked-private-copy',completion:proof(bytes),scope:{...scope,preparedFiles:'all-checked'}};
  }finally{await zip.handle.close();}
}
