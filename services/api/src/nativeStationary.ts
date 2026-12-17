import path from 'node:path';
import {lstat,opendir,readlink,realpath,stat} from 'node:fs/promises';
import {SODPUB_VERSION,NATIVE_CONTINUATION_LIMITS as defaultLimits,isNativeStationary,nativeStationaryPath,nativeStationaryTreeContent,
  nativeContinuationLimits,nativeContinuationCapacity,type NativeStationaryLegacy,type NativeStationary,type NativeStationaryTree,type NativeStartSource} from '@sodpub/core';
import {readNativeInstallationInputs} from './nativeInstallationInputs.js';
import {readPreservationFile} from './installationPreservationFiles.js';
import {runtimeDirectory,runtimeContains,runtimeDigest,runtimeNoClaims} from './nodeRuntimeFiles.js';
import {NativeStartError} from './nativeStartStorage.js';
function fail():never{throw new NativeStartError('checkpoint-unavailable');}
/** Full actual stationary namespace, excluding only the selected canonical active API data descendants. */
export async function observeNativeStationary(source:NativeStartSource,dataDirectory:string,signal:AbortSignal):Promise<NativeStationary>{
  signal=AbortSignal.any([signal,AbortSignal.timeout(defaultLimits.operationMs)]);
  const assembly=await runtimeDirectory(source.assemblyDirectory),runtime=await runtimeDirectory(source.runtimeDirectory),data=await runtimeDirectory(dataDirectory);
  const {capacity}=await readNativeInstallationInputs(assembly,source.assemblySha256,signal),limits=nativeContinuationLimits(capacity);
  await runtimeNoClaims(data);
  if(runtimeContains(assembly,runtime)||runtimeContains(runtime,assembly))fail();
  const section=data===path.join(assembly,'installation/api-data')?'assembly':data===path.join(runtime,'state/api-data')?'runtime':null;if(!section)fail();
  const relative=section==='assembly'?'installation/api-data':'state/api-data',excluded=section+'/'+relative;
  const tree:NativeStationaryTree={directories:[],files:[],links:[],bytes:0,sha256:''},occupied=new Set<string>();let entries=0;
  const project=await runtimeDirectory(path.join(assembly,'node/project'));
  const visit=async(absolute:string,logical:string,depth=0):Promise<void>=>{
    signal.throwIfAborted();if(++entries>limits.entries||depth>limits.depth||!nativeStationaryPath(logical)||occupied.has(logical.toLowerCase()))fail();occupied.add(logical.toLowerCase());
    const before=await lstat(absolute);
    if(before.isSymbolicLink()){
      if(!logical.startsWith('assembly/node/project/')||tree.links.length>=limits.links)fail();
      const text=await readlink(absolute),target=await realpath(absolute),info=await stat(absolute);
      if(!runtimeContains(project,target)||runtimeContains(absolute,target)||runtimeContains(target,absolute)||!info.isDirectory()&&!info.isFile())fail();
      const targetPath='assembly/node/project/'+path.relative(project,target).split(path.sep).join('/');
      if(!nativeStationaryPath(targetPath)||text!==await readlink(absolute)||path.relative(target,await realpath(absolute))!=='')fail();
      tree.links.push({path:logical,target:targetPath,kind:info.isDirectory()?'directory':'file',textSha256:runtimeDigest(text)});return;
    }
    if(before.isDirectory()){
      if(tree.directories.length>=limits.directories)fail();tree.directories.push(logical);
      if(logical===excluded){if(await runtimeDirectory(absolute)!==data)fail();return;}
      const held=await opendir(absolute);for await(const entry of held)await visit(path.join(absolute,entry.name),logical+'/'+entry.name,depth+1);
      const after=await lstat(absolute);if(!after.isDirectory()||after.isSymbolicLink()||before.ino!==after.ino||before.dev!==after.dev||before.mtimeMs!==after.mtimeMs||before.ctimeMs!==after.ctimeMs)fail();return;
    }
    if(!before.isFile()||tree.files.length>=limits.files||before.size>limits.fileBytes||tree.bytes+before.size>limits.bytes)fail();
    const file=await readPreservationFile(absolute,Math.min(limits.fileBytes,limits.bytes-tree.bytes),signal),after=await lstat(absolute);
    if(!after.isFile()||after.isSymbolicLink()||before.ino!==after.ino||before.dev!==after.dev||before.size!==after.size||before.mtimeMs!==after.mtimeMs||before.ctimeMs!==after.ctimeMs||(before.mode&0o777)!==(after.mode&0o777))fail();
    tree.bytes+=file.proof.bytes;tree.files.push({path:logical,...file.proof,mode:before.mode&0o777});
  };
  await visit(assembly,'assembly');await visit(runtime,'runtime');await runtimeNoClaims(data);
  tree.directories.sort();tree.files.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);tree.links.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
  const content=nativeStationaryTreeContent(tree);if(Buffer.byteLength(content)>limits.treeBytes-16384)fail();tree.sha256=runtimeDigest(content);
  const initial:NativeStationaryLegacy={schemaVersion:'sodpub-native-stationary-1',capturedAt:new Date().toISOString(),source,platform:process.platform,arch:process.arch,version:SODPUB_VERSION,
    data:{section,path:relative,directory:data},tree};
  const value:NativeStationary=capacity==='research'?{...initial,schemaVersion:'sodpub-native-stationary-2',capacity:'research'}:initial;
  if(!isNativeStationary(value))fail();return value;
}
export async function verifyNativeStationary(expected:NativeStationary,signal:AbortSignal){
  if(expected.platform!==process.platform||expected.arch!==process.arch||expected.version!==SODPUB_VERSION||runtimeDigest(nativeStationaryTreeContent(expected.tree))!==expected.tree.sha256)fail();
  const actual=await observeNativeStationary(expected.source,expected.data.directory,signal);
  if(nativeContinuationCapacity(actual)!==nativeContinuationCapacity(expected)||actual.tree.sha256!==expected.tree.sha256||JSON.stringify(actual.data)!==JSON.stringify(expected.data))fail();return actual;
}
