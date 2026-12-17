import { createHash } from 'node:crypto';
import { CONTAINER_DATA_LIMITS as limits, isSnapshotPath, isApiDataInventory, apiDataSnapshotRevisionInput, workbenchDraftJson,
  apiDataSnapshotLimits, containerDataLimits, isInstallationCapacity, type InstallationCapacity, type ApiDataInventory } from '@sodpub/core';

export class ContainerDataTarError extends Error {constructor(){super('container-data-archive-unconfirmed');}}
function fail():never {throw new ContainerDataTarError();}
const utf8=(v:Uint8Array)=>new TextDecoder('utf-8',{fatal:true}).decode(v);
const digest=(v:string)=>createHash('sha256').update(v).digest('hex');
function text(v:Buffer){const zero=v.indexOf(0);if(zero>=0&&v.subarray(zero).some(x=>x!==0))fail();return utf8(zero<0?v:v.subarray(0,zero));}
function octal(v:Buffer){const s=v.toString('latin1');if(!/^ *[0-7]+[\0 ]*$/.test(s))fail();const n=parseInt(s,8);if(!Number.isSafeInteger(n)||n<0)fail();return n;}
/** Small bounded cursor over the Docker CLI pipe. The archive is never buffered as a whole. */
class Cursor {
  private readonly iterator:AsyncIterator<Uint8Array>;
  private current:Buffer=Buffer.alloc(0);private offset=0;private ended=false;
  bytes=0;readonly hash=createHash('sha256');
  constructor(stream:AsyncIterable<Uint8Array>,private readonly signal:AbortSignal,
    private readonly limits:ReturnType<typeof containerDataLimits>){this.iterator=stream[Symbol.asyncIterator]();}
  async next():Promise<boolean>{
    this.signal.throwIfAborted();if(this.offset<this.current.length)return true;if(this.ended)return false;
    const next=await this.iterator.next();this.signal.throwIfAborted();
    if(next.done){this.ended=true;return false;}
    if(!(next.value instanceof Uint8Array)||!next.value.byteLength||next.value.byteLength>1024*1024)fail();
    this.current=Buffer.isBuffer(next.value)?next.value:Buffer.from(next.value);this.offset=0;this.bytes+=this.current.length;
    if(this.bytes>this.limits.tarBytes)fail();this.hash.update(this.current);return true;
  }
  async take(bytes:number,consume:(part:Buffer)=>void|Promise<void>):Promise<void>{
    let left=bytes;
    while(left){if(!await this.next())fail();const count=Math.min(left,this.current.length-this.offset),part=this.current.subarray(this.offset,this.offset+count);
      await consume(part);this.offset+=count;left-=count;}
  }
  async block():Promise<Buffer>{const parts:Buffer[]=[];await this.take(512,p=>{parts.push(Buffer.from(p));});return Buffer.concat(parts,512);}
  async metadata(bytes:number):Promise<Buffer>{if(bytes>this.limits.paxBytes)fail();const parts:Buffer[]=[];await this.take(bytes,p=>{parts.push(Buffer.from(p));});return Buffer.concat(parts,bytes);}
  async padding(bytes:number){const count=(512-bytes%512)%512;await this.take(count,p=>{if(p.some(x=>x!==0))fail();});}
  async trailer(){let bytes=0;while(await this.next()){const part=this.current.subarray(this.offset);bytes+=part.length;
    if(bytes>this.limits.trailingBytes||part.some(x=>x!==0))fail();this.offset=this.current.length;}}
}
type Pax={path?:string;size?:number};
function pax(bytes:Buffer):Pax{
  let at=0;const result:Pax={},keys=new Set<string>();
  while(at<bytes.length){
    const space=bytes.indexOf(32,at);if(space<0||space-at>8)fail();const lengthText=bytes.subarray(at,space).toString('latin1');if(!/^[1-9][0-9]*$/.test(lengthText))fail();
    const length=Number(lengthText),end=at+length;if(!Number.isSafeInteger(length)||end>bytes.length||end<=space+2||bytes[end-1]!==10)fail();
    const entry=utf8(bytes.subarray(space+1,end-1)),equals=entry.indexOf('='),key=entry.slice(0,equals),value=entry.slice(equals+1);
    if(equals<1||keys.has(key)||key.length>256)fail();keys.add(key);
    if(key==='path')result.path=value;
    else if(key==='size'){if(!/^(?:0|[1-9][0-9]*)$/.test(value)||!Number.isSafeInteger(Number(value)))fail();result.size=Number(value);}
    else if(['mtime','atime','ctime','uid','gid'].includes(key)){if(!/^-?[0-9]+(?:\.[0-9]+)?$/.test(value))fail();}
    else if(['uname','gname'].includes(key)||/^SCHILY\.xattr\.[A-Za-z0-9_.-]+$/.test(key)){
      // Ownership/times/xattrs are outside ordinary API-data snapshots. No value is interpreted or retained.
      if(value.length>limits.paxBytes||value.includes('\0'))fail();
    }else fail(); // Sparse files, links and unknown representation-changing extensions are never flattened silently.
    at=end;
  }
  return result;
}
export type ContainerDataSink={directory:(relative:string)=>Promise<void>;file:(relative:string,bytes:number)=>Promise<{write:(part:Buffer)=>Promise<void>;close:()=>Promise<void>}>};
/** Fixed /app/data archive root. Only regular files/directories; two-pass callers supply independent streams. */
export async function readContainerDataTar(stream:AsyncIterable<Uint8Array>,signal:AbortSignal,sink?:ContainerDataSink,capacity:InstallationCapacity='standard'){
  if(!isInstallationCapacity(capacity))fail();
  const limits=containerDataLimits(capacity),dataLimits=apiDataSnapshotLimits(capacity);
  const reader=new Cursor(stream,signal,limits),directories=new Set<string>(),files=new Map<string,{path:string;bytes:number;sha256:string}>(),spelling=new Map<string,string>(),explicit=new Set<string>();
  let root=false,pending:Pax|null=null,headers=0,paxBytes=0,total=0;
  const known=(name:string)=>{const folded=name.toLowerCase(),prior=spelling.get(folded);if(prior!==undefined&&prior!==name)fail();spelling.set(folded,name);};
  const directory=async(name:string)=>{if(!isSnapshotPath(name)||files.has(name))fail();known(name);if(!directories.has(name)){
    if(directories.size>=dataLimits.directories)fail();directories.add(name);await sink?.directory(name);}};
  const parents=async(name:string)=>{const parts=name.split('/');for(let i=1;i<parts.length;i++)await directory(parts.slice(0,i).join('/'));};
  for(;;){
    const header=await reader.block();
    if(header.every(x=>x===0)){if(!(await reader.block()).every(x=>x===0)||pending||!root)fail();await reader.trailer();break;}
    if(++headers>limits.headers)fail();
    let checksum=0;for(let i=0;i<512;i++)checksum+=i>=148&&i<156?32:header[i];if(octal(header.subarray(148,156))!==checksum)fail();
    const magic=header.subarray(257,263).toString('latin1');if(magic!=='ustar\0'&&magic!=='ustar ')fail();
    const prefix=text(header.subarray(345,500)),base=text(header.subarray(0,100));let name=prefix?prefix+'/'+base:base;
    const headerSize=octal(header.subarray(124,136)),type=header[156];if(text(header.subarray(157,257)))fail();
    if(type===120){
      if(pending||!headerSize||headerSize>limits.paxBytes||(paxBytes+=headerSize)>limits.paxTotalBytes)fail();
      pending=pax(await reader.metadata(headerSize));await reader.padding(headerSize);continue;
    }
    if(type!==0&&type!==48&&type!==53)fail();const isDirectory=type===53,size=pending?.size??headerSize;name=pending?.path??name;pending=null;
    if(name.startsWith('./'))name=name.slice(2);if(isDirectory&&name.endsWith('/'))name=name.slice(0,-1);
    if(name==='data'){if(root||!isDirectory||size!==0)fail();root=true;continue;}
    if(!root||!name.startsWith('data/'))fail();name=name.slice(5);
    if(!isSnapshotPath(name)||explicit.has(name))fail();explicit.add(name);known(name);await parents(name);
    if(isDirectory){if(size!==0)fail();await directory(name);continue;}
    if(directories.has(name)||files.has(name)||files.size>=dataLimits.files||size>dataLimits.fileBytes||total+size>dataLimits.bytes)fail();
    total+=size;const hash=createHash('sha256'),output=await sink?.file(name,size);
    try{await reader.take(size,async part=>{hash.update(part);await output?.write(part);});}finally{await output?.close();}
    await reader.padding(size);files.set(name,{path:name,bytes:size,sha256:hash.digest('hex')});
  }
  const inventory:ApiDataInventory={directories:[...directories].sort(),files:[...files.values()].sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0),bytes:total};
  if(!isApiDataInventory(inventory,capacity)||Buffer.byteLength(JSON.stringify(inventory))>limits.inventoryBytes)fail();
  return {inventory,revision:digest(workbenchDraftJson(apiDataSnapshotRevisionInput(inventory,capacity))),tar:{bytes:reader.bytes,sha256:reader.hash.digest('hex'),headers,paxBytes}};
}
