import path from 'node:path';
import {open} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import type {Readable} from 'node:stream';
import {NATIVE_START_LIMITS as limits,isNativeStartEvent,type NativeStartEvent,type NativeStartCode,type NativeStartLog,type NativeStartRole} from '@sodpub/core';
import {runtimeDirectory,runtimeWrite,runtimeEncode as encode} from './nodeRuntimeFiles.js';
export class NativeStartError extends Error {constructor(public code:NativeStartCode){super(code);}}
export function nativeStartJournal(directory:string,startupId:string,onFailure:(code:NativeStartCode)=>void) {
  let tail=Promise.resolve(),failed:unknown,sequence=0,head:{sequence:number;sha256:string}|undefined;
  const append=(event:Pick<NativeStartEvent,'type'> & Partial<Pick<NativeStartEvent,'role'|'pid'|'session'|'requestId'|'ownerId'|'code'>>)=>{
    const at=new Date().toISOString();
    const work=tail.then(async()=>{
      if(failed)throw new NativeStartError('journal-unavailable');
      const row:NativeStartEvent={schemaVersion:'sodpub-native-start-event-1',startupId,sequence:++sequence,at,previousSha256:head?.sha256??null,
        type:event.type,role:event.role??null,pid:event.pid??null,session:event.session??null,requestId:event.requestId??null,ownerId:event.ownerId??null,code:event.code??null};
      if(!isNativeStartEvent(row))throw new NativeStartError('journal-unavailable');
      const proof=await runtimeWrite(path.join(directory,'events',String(row.sequence).padStart(6,'0')+'.json'),encode(row),limits.eventBytes);
      head={sequence:row.sequence,sha256:proof.sha256};return head;
    });
    tail=work.then(()=>undefined,error=>{failed=error;onFailure('journal-unavailable');});return work;
  };
  return {append,async flush(){await tail;if(failed||!head)throw new NativeStartError('journal-unavailable');return {...head};}};
}
export async function nativeLogSink(directory:string,role:NativeStartRole,stream:'stdout'|'stderr',onFailure:(code:NativeStartCode)=>void) {
  const relative='roles/'+role+'/'+stream+'.log',file=path.join(directory,...relative.split('/'));
  await runtimeDirectory(path.dirname(file));const handle=await open(file,'wx',0o600);
  let used=false;
  return async(source:Readable|null):Promise<NativeStartLog>=>{
    if(used)throw new NativeStartError('log-unavailable');used=true;
    const full=createHash('sha256'),retained=createHash('sha256');let bytes=0,totalBytes:number|null=0,error=false,closed=false,notified=false;
    const notify=(code:NativeStartCode)=>{if(!notified){notified=true;onFailure(code);}};
    let streamClosed=source===null;
    const closure=source?new Promise<void>(resolve=>{if(source.closed){streamClosed=true;resolve();}else source.once('close',()=>{streamClosed=true;resolve();});}):Promise.resolve();
    try {
      if(source)for await(const value of source){
        const chunk=Buffer.isBuffer(value)?value:Buffer.from(value);full.update(chunk);
        if(totalBytes!==null)totalBytes=totalBytes<=Number.MAX_SAFE_INTEGER-chunk.length?totalBytes+chunk.length:null;
        if(!error&&bytes<limits.logBytes){
          const count=Math.min(chunk.length,limits.logBytes-bytes);let offset=0;
          try{while(offset<count){const written=await handle.write(chunk,offset,count-offset,bytes);if(!written.bytesWritten)throw new Error('write');retained.update(chunk.subarray(offset,offset+written.bytesWritten));bytes+=written.bytesWritten;offset+=written.bytesWritten;}}
          catch{error=true;notify('log-unavailable');}
        }
        if(totalBytes===null||totalBytes>limits.logBytes)notify('log-limit');
      }
    }catch{error=true;notify('log-unavailable');}
    // Parent stop still waits for the actual pipe close, including error/cancellation cases.
    await closure;
    try{await handle.sync();}catch{error=true;notify('log-unavailable');}
    try{await handle.close();closed=streamClosed;}catch{error=true;notify('log-unavailable');}
    return {file:relative,bytes,sha256:retained.digest('hex'),totalBytes,totalSha256:full.digest('hex'),closed,
      truncated:totalBytes===null||totalBytes>bytes,error};
  };
}
