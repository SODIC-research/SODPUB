import path from 'node:path';
import { mkdir, opendir } from 'node:fs/promises';
import { CONTAINER_DATA_LIMITS as limits, canonicalPreservationInventory, isPreservationInventory, isPreservationPath,
  deploymentReplacementLimits,isInstallationCapacity,type InstallationCapacity,type PreservationInventory } from '@sodpub/core';
import { readPreservationFile, copyPreservationFile } from './installationPreservationFiles.js';
import { runtimeDirectory, runtimeDigest as hash } from './nodeRuntimeFiles.js';
function historyLimits(capacity:InstallationCapacity){
  if(!isInstallationCapacity(capacity))throw new Error('container-data-history-capacity');
  return capacity==='standard'?limits:{...limits,historyFileBytes:deploymentReplacementLimits(capacity).dataBytes,historyBytes:1024*1024**2};
}

/** Exact bounded lifecycle namespace; no original path is skipped and no symlink is followed. */
export async function containerDataHistoryInventory(directory:string,signal:AbortSignal,capacity:InstallationCapacity='standard'):Promise<PreservationInventory>{
  const limits=historyLimits(capacity);
  const root=await runtimeDirectory(directory),directories:string[]=[],files:PreservationInventory['files']=[],folded=new Set<string>();let bytes=0,entries=0;
  const register=(name:string)=>{if(!isPreservationPath(name)||folded.has(name.toLowerCase()))throw new Error('container-data-history-path-invalid');folded.add(name.toLowerCase());};
  const visit=async(relative:string,depth:number):Promise<void>=>{
    signal.throwIfAborted();if(depth>32)throw new Error('container-data-history-depth');
    const opened=await opendir(path.join(root,...relative.split('/').filter(Boolean)));
    for await(const entry of opened){signal.throwIfAborted();if(++entries>limits.historyFiles+256)throw new Error('container-data-history-entries');
      const name=relative?relative+'/'+entry.name:entry.name;register(name);
      if(entry.isSymbolicLink())throw new Error('container-data-history-link');
      if(entry.isDirectory()){if(directories.length>=256)throw new Error('container-data-history-directories');directories.push(name);await runtimeDirectory(path.join(root,...name.split('/')));await visit(name,depth+1);}
      else if(entry.isFile()){
        if(files.length>=limits.historyFiles)throw new Error('container-data-history-files');
        const file=await readPreservationFile(path.join(root,...name.split('/')),Math.min(limits.historyFileBytes,limits.historyBytes-bytes),signal);
        bytes+=file.proof.bytes;files.push({path:name,...file.proof});
      }else throw new Error('container-data-history-object');
    }
  };
  await visit('',0);directories.sort();files.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
  const inventory={directories,files,bytes,sha256:''};inventory.sha256=hash(canonicalPreservationInventory(inventory));
  if(!isPreservationInventory(inventory)||Buffer.byteLength(JSON.stringify(inventory))>limits.inventoryBytes)throw new Error('container-data-history-unconfirmed');return inventory;
}
export async function copyContainerDataHistory(source:string,target:string,inventory:PreservationInventory,signal:AbortSignal,capacity:InstallationCapacity='standard'){
  const limits=historyLimits(capacity);
  await mkdir(target,{mode:0o700});
  for(const name of inventory.directories){signal.throwIfAborted();await mkdir(path.join(target,...name.split('/')),{mode:0o700});}
  for(const file of inventory.files){signal.throwIfAborted();await copyPreservationFile(path.join(source,...file.path.split('/')),path.join(target,...file.path.split('/')),file,signal,limits.historyFileBytes);}
  const [after,copied]=await Promise.all([containerDataHistoryInventory(source,signal,capacity),containerDataHistoryInventory(target,signal,capacity)]);
  if(after.sha256!==inventory.sha256||copied.sha256!==inventory.sha256)throw new Error('container-data-history-changed');
}
