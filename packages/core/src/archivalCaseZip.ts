import type {FileHandle} from 'node:fs/promises';
import {open,lstat,realpath} from 'node:fs/promises';
import {constants,type Stats} from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createInflateRaw} from 'node:zlib';
import {Readable,Writable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {ARCHIVAL_RELEASE_LIMITS as limits,type ArchivalRelease} from './archivalRelease.js';
import {ARCHIVAL_CASE_LIMITS,archivalCasePath} from './archivalCase.js';

export async function archivalCaseDirectory(input:string){
  const absolute=path.resolve(input),chain:string[]=[];for(let cursor=absolute;;cursor=path.dirname(cursor)){chain.push(cursor);if(path.dirname(cursor)===cursor)break;}
  for(const p of chain.reverse()){const s=await lstat(p);if(!s.isDirectory()||s.isSymbolicLink())throw new Error('archive-case-linked-directory');}
  if(path.relative(await realpath(absolute),absolute)!=='')throw new Error('archive-case-linked-directory');return absolute;
}
const same=(a:Stats,b:Stats)=>a.dev===b.dev&&a.ino===b.ino&&a.size===b.size&&a.mtimeMs===b.mtimeMs&&a.ctimeMs===b.ctimeMs;
export async function openArchivalCaseFile(file:string,expected:{bytes:number;sha256:string},signal:AbortSignal){
  await archivalCaseDirectory(path.dirname(path.resolve(file)));const initial=await lstat(file);
  if(!initial.isFile()||initial.isSymbolicLink()||initial.size!==expected.bytes||initial.size>limits.archiveBytes)throw new Error('archive-case-zip-file-invalid');
  const handle=await open(file,constants.O_RDONLY|(constants.O_NOFOLLOW??0)|(constants.O_NONBLOCK??0));
  const check=async()=>{signal.throwIfAborted();const s=await handle.stat();if(!s.isFile()||!same(initial,s))throw new Error('archive-case-zip-changed');
    if(await hashArchivalHandle(handle,expected.bytes,signal)!==expected.sha256||!same(initial,await handle.stat()))throw new Error('archive-case-zip-mismatch');};
  try{if(!same(initial,await handle.stat()))throw new Error('archive-case-zip-changed');await check();return {handle,check};}catch(error){await handle.close();throw error;}
}
export async function hashArchivalHandle(handle:FileHandle,bytes:number,signal:AbortSignal){
  const hash=createHash('sha256'),buffer=Buffer.alloc(65536);let at=0;
  while(at<bytes){signal.throwIfAborted();const r=await handle.read(buffer,0,Math.min(buffer.length,bytes-at),at);if(!r.bytesRead)throw new Error('archive-case-short-read');hash.update(buffer.subarray(0,r.bytesRead));at+=r.bytesRead;}
  signal.throwIfAborted();return hash.digest('hex');
}
async function readAt(handle:FileHandle,at:number,length:number,size:number,signal:AbortSignal){
  signal.throwIfAborted();if(!Number.isSafeInteger(at)||!Number.isSafeInteger(length)||at<0||length<0||at+length>size)throw new Error('archive-case-zip-bounds');
  const bytes=Buffer.alloc(length);let read=0;while(read<length){signal.throwIfAborted();const r=await handle.read(bytes,read,length-read,at+read);if(!r.bytesRead)throw new Error('archive-case-short-read');read+=r.bytesRead;}return bytes;
}
type Entry={name:string;nameBytes:Buffer;directory:boolean;flags:number;method:number;crc:number;compressed:number;bytes:number;local:number;data:number};
const fail=()=>{throw new Error('archive-case-zip-format');};
function extra(bytes:Buffer){for(let at=0;at<bytes.length;){if(at+4>bytes.length)fail();const id=bytes.readUInt16LE(at),n=bytes.readUInt16LE(at+2);if(id===1||at+4+n>bytes.length)fail();at+=4+n;}}
/** Standard single-disk ZIP, stored/deflate only. Actual contents remain bound to the original receipt. */
async function inventory(handle:FileHandle,size:number,receipt:ArchivalRelease,signal:AbortSignal){
  const tail=await readAt(handle,Math.max(0,size-65557),Math.min(size,65557),size,signal);let end=-1;
  for(let at=tail.length-22;at>=0;at--)if(tail.readUInt32LE(at)===0x06054b50&&at+22+tail.readUInt16LE(at+20)===tail.length){end=at;break;}
  if(end<0)fail();const endAt=size-tail.length+end,entries=tail.readUInt16LE(end+10),centralSize=tail.readUInt32LE(end+12),centralAt=tail.readUInt32LE(end+16);
  if(tail.readUInt16LE(end+4)||tail.readUInt16LE(end+6)||tail.readUInt16LE(end+8)!==entries||entries<receipt.inventory.length||entries>ARCHIVAL_CASE_LIMITS.zipEntries
    ||centralSize>ARCHIVAL_CASE_LIMITS.centralBytes||centralAt+centralSize!==endAt)fail();
  const central=await readAt(handle,centralAt,centralSize,size,signal),files=new Map(receipt.inventory.map(f=>['sodpub-output/'+f.path,f])),directories=new Set(['sodpub-output/']);
  for(const name of files.keys()){const parts=name.split('/');parts.pop();while(parts.length){directories.add(parts.join('/')+'/');parts.pop();}}
  const result:Entry[]=[],seen=new Set<string>();let at=0;
  for(let index=0;index<entries;index++){
    signal.throwIfAborted();if(at+46>central.length||central.readUInt32LE(at)!==0x02014b50)fail();
    const needed=central.readUInt16LE(at+6),flags=central.readUInt16LE(at+8),method=central.readUInt16LE(at+10),crc=central.readUInt32LE(at+16),compressed=central.readUInt32LE(at+20),bytes=central.readUInt32LE(at+24),n=central.readUInt16LE(at+28),x=central.readUInt16LE(at+30),c=central.readUInt16LE(at+32),local=central.readUInt32LE(at+42);
    if(needed>20||flags&~0x080e||![0,8].includes(method)||method===0&&flags&6||central.readUInt16LE(at+34)||!n||n>2048||at+46+n+x+c>central.length||local>=centralAt||compressed>limits.archiveBytes||bytes>limits.sourceBytes)fail();
    const nameBytes=central.subarray(at+46,at+46+n);if(!(flags&0x800)&&nameBytes.some(b=>b>127))fail();
    const name=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(nameBytes),directory=name.endsWith('/'),attributes=central.readUInt32LE(at+38),type=(attributes>>>16)&0xf000;
    if(seen.has(name)||!archivalCasePath(directory?name.slice(0,-1):name)||![0,directory?0x4000:0x8000].includes(type)||!directory&&(attributes&16))fail();
    if(directory){if(!directories.has(name)||method!==0||bytes||compressed||crc)fail();}else{const expected=files.get(name);if(!expected||expected.bytes!==bytes)fail();}
    extra(central.subarray(at+46+n,at+46+n+x));seen.add(name);result.push({name,nameBytes,directory,flags,method,crc,compressed,bytes,local,data:0});at+=46+n+x+c;
  }
  if(at!==central.length||[...files.keys()].some(name=>!seen.has(name)))fail();result.sort((a,b)=>a.local-b.local);
  let offset=0;
  for(let i=0;i<result.length;i++){
    signal.throwIfAborted();const e=result[i],next=result[i+1]?.local??centralAt;if(e.local!==offset)fail();const h=await readAt(handle,e.local,30,size,signal);
    if(h.readUInt32LE(0)!==0x04034b50||h.readUInt16LE(4)>20||h.readUInt16LE(6)!==e.flags||h.readUInt16LE(8)!==e.method)fail();
    const n=h.readUInt16LE(26),x=h.readUInt16LE(28);if(n!==e.nameBytes.length)fail();const variable=await readAt(handle,e.local+30,n+x,size,signal);
    if(!variable.subarray(0,n).equals(e.nameBytes))fail();extra(variable.subarray(n));e.data=e.local+30+n+x;const dataEnd=e.data+e.compressed;if(dataEnd>next)fail();
    if(e.flags&8){if(![12,16].includes(next-dataEnd))fail();const descriptor=await readAt(handle,dataEnd,next-dataEnd,size,signal),start=descriptor.length===16?4:0;
      if(start&&descriptor.readUInt32LE(0)!==0x08074b50||descriptor.readUInt32LE(start)!==e.crc||descriptor.readUInt32LE(start+4)!==e.compressed||descriptor.readUInt32LE(start+8)!==e.bytes)fail();
      if(![0,e.crc].includes(h.readUInt32LE(14))||![0,e.compressed].includes(h.readUInt32LE(18))||![0,e.bytes].includes(h.readUInt32LE(22)))fail();
    }else if(dataEnd!==next||h.readUInt32LE(14)!==e.crc||h.readUInt32LE(18)!==e.compressed||h.readUInt32LE(22)!==e.bytes)fail();
    if(e.method===0&&e.bytes!==e.compressed)fail();offset=next;
  }
  if(offset!==centralAt)fail();return {entries:result,files};
}
const crcTable=Uint32Array.from({length:256},(_,n)=>{let c=n;for(let i=0;i<8;i++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
export async function inspectArchivalCaseZip(handle:FileHandle,receipt:ArchivalRelease,signal:AbortSignal,writeFile?:(relative:string)=>Promise<FileHandle>){
  const list=await inventory(handle,receipt.archive.bytes,receipt,signal);let expanded=0,checked=0;
  for(const entry of list.entries){
    signal.throwIfAborted();if(entry.directory)continue;const hash=createHash('sha256');let crc=0xffffffff,bytes=0;const output=await writeFile?.(entry.name);
    const source=entry.compressed?handle.createReadStream({autoClose:false,start:entry.data,end:entry.data+entry.compressed-1,highWaterMark:65536}):Readable.from([]),inflate=entry.method===8?createInflateRaw({chunkSize:65536}):null;
    const consume=new Writable({highWaterMark:65536,write(chunk:Buffer,_encoding,callback){
      void(async()=>{signal.throwIfAborted();bytes+=chunk.length;expanded+=chunk.length;if(bytes>entry.bytes||expanded>receipt.sourceBytes)throw new Error('archive-case-expanded-limit');hash.update(chunk);
        for(const value of chunk)crc=crcTable[(crc^value)&255]^(crc>>>8);
        if(output){let at=0;while(at<chunk.length){signal.throwIfAborted();const n=await output.write(chunk,at,chunk.length-at);if(!n.bytesWritten)throw new Error('archive-case-short-write');at+=n.bytesWritten;}}
      })().then(()=>callback(),error=>callback(error as Error));
    }});
    try{
      if(inflate)await pipeline(source,inflate,consume,{signal});else await pipeline(source,consume,{signal});
      if(bytes!==entry.bytes||((crc^0xffffffff)>>>0)!==entry.crc||hash.digest('hex')!==list.files.get(entry.name)!.sha256||inflate&&inflate.bytesWritten!==entry.compressed)throw new Error('archive-case-entry-mismatch');
      if(output)await output.sync();checked++;
    }finally{await output?.close();}
  }
  signal.throwIfAborted();if(checked!==receipt.inventory.length||expanded!==receipt.sourceBytes)throw new Error('archive-case-inventory-mismatch');
  return {files:checked,bytes:expanded,zipEntries:list.entries.length,zipProfile:'single-disk-stored-or-deflate-1' as const};
}
