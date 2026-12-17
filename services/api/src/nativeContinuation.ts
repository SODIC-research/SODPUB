import path from 'node:path';
import {isNativeContinuation,isNativeStationary,isNativeStartReport,NATIVE_CONTINUATION_SCOPE as scope,
  NATIVE_CONTINUATION_CAPACITIES,nativeContinuationLimits,nativeContinuationCapacity,apiDataSnapshotRevisionInput,workbenchDraftJson,
  nativeStationaryTreeContent,type InstallationCapacity,type NativeStartSource,type NativeContinuationLegacy,type NativeContinuation,type PreservationProof} from '@sodpub/core';
import {observeStableApiData} from './apiDataSnapshots.js';
import {runtimeDirectory,runtimeJson,runtimeFile,runtimeDigest,runtimeEncode as encode,runtimeWrite} from './nodeRuntimeFiles.js';
import {inspectNativeStart} from './nativeStartInspection.js';
import {verifyNativeStationary} from './nativeStationary.js';
import {NativeStartError} from './nativeStartStorage.js';
const same=(a:PreservationProof,b:PreservationProof)=>a.bytes===b.bytes&&a.sha256===b.sha256;
function fail():never{throw new NativeStartError('checkpoint-unavailable');}
const equal=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
async function observeData(directory:string,capacity:InstallationCapacity,signal:AbortSignal){
  const result=await observeStableApiData(directory,true,signal,capacity,capacity==='research');
  return {inventory:result.inventory,revision:result.revision};
}
export async function readNativeStationary(directory:string,sha256:string,signal:AbortSignal){
  const raw=await runtimeJson(path.join(directory,'native-stationary.json'),signal,NATIVE_CONTINUATION_CAPACITIES.research.treeBytes),value=raw.value;
  if(raw.sha256!==sha256||!isNativeStationary(value)||runtimeDigest(nativeStationaryTreeContent(value.tree))!==value.tree.sha256)fail();
  if(raw.bytes>nativeContinuationLimits(nativeContinuationCapacity(value)).treeBytes)fail();
  return {raw,value};
}
/** New stopped data observation, preserving the ORIGINAL pre-start stationary tree rather than blessing changed software. */
export async function observeContinuationState(input:{directory:string;stationarySha256:string;source:NativeStartSource},signal:AbortSignal){
  const selected=await readNativeStationary(input.directory,input.stationarySha256,signal);if(!equal(selected.value.source,input.source))fail();
  const capacity=nativeContinuationCapacity(selected.value),selectedLimits=nativeContinuationLimits(capacity);
  const before=await observeData(selected.value.data.directory,capacity,signal);
  await verifyNativeStationary(selected.value,signal);
  const after=await observeData(selected.value.data.directory,capacity,signal);
  if(before.revision!==after.revision||!equal(before.inventory,after.inventory))fail();
  const final=await runtimeFile(path.join(input.directory,'native-stationary.json'),signal,{maximum:selectedLimits.treeBytes});if(!same(final,selected.raw))fail();
  return {capacity,stationary:{bytes:selected.raw.bytes,sha256:selected.raw.sha256},data:{directory:selected.value.data.directory,...after}};
}
export async function sealNativeContinuation(input:{directory:string;report:{manifestSha256:string;file:string};startupId:string;actor:string;rationale:string;source:NativeStartSource;
  observed:Awaited<ReturnType<typeof observeContinuationState>>},signal:AbortSignal){
  const stop=await runtimeJson(path.join(input.directory,'native-stop.json'),signal,2*1024**2);
  if(stop.sha256!==input.report.manifestSha256||!isNativeStartReport(stop.value)||stop.value.state!=='stopped-confirmed'||stop.value.startupId!==input.startupId||!equal(stop.value.source,input.source))fail();
  const initial:NativeContinuationLegacy={schemaVersion:'sodpub-native-continuation-1',startupId:input.startupId,at:new Date().toISOString(),actor:input.actor,rationale:input.rationale,source:input.source,
    stop:{file:'native-stop.json',proof:{bytes:stop.bytes,sha256:stop.sha256}},stationary:{file:'native-stationary.json',proof:input.observed.stationary},data:input.observed.data,scope,state:'recorded-for-explicit-resume'};
  const capacity=input.observed.capacity,value:NativeContinuation=capacity==='research'?{...initial,schemaVersion:'sodpub-native-continuation-2',capacity:'research'}:initial;
  if(!isNativeContinuation(value))fail();const written=await runtimeWrite(path.join(input.directory,'native-continuation.json'),encode(value),nativeContinuationLimits(capacity).manifestBytes);
  return {file:'native-continuation.json',manifestSha256:written.sha256,state:value.state};
}
/** History-only: own local proof/prefix bytes, no original stationary/data/source locations are reopened. */
export async function inspectNativeContinuation(directoryInput:string,sha256:string,signal:AbortSignal){
  const directory=await runtimeDirectory(directoryInput),raw=await runtimeJson(path.join(directory,'native-continuation.json'),signal,NATIVE_CONTINUATION_CAPACITIES.research.manifestBytes),value=raw.value;
  if(raw.sha256!==sha256||!isNativeContinuation(value))fail();
  const capacity=nativeContinuationCapacity(value);
  if(raw.bytes>nativeContinuationLimits(capacity).manifestBytes)fail();
  const selected=await readNativeStationary(directory,value.stationary.proof.sha256,signal);
  if(nativeContinuationCapacity(selected.value)!==capacity||!same(selected.raw,value.stationary.proof)||!equal(selected.value.source,value.source)||selected.value.data.directory!==value.data.directory
    ||runtimeDigest(Buffer.from(workbenchDraftJson(apiDataSnapshotRevisionInput(value.data.inventory,capacity))))!==value.data.revision)fail();
  const stop=await runtimeJson(path.join(directory,'native-stop.json'),signal,2*1024**2);
  if(!same(stop,value.stop.proof)||!isNativeStartReport(stop.value)||stop.value.state!=='stopped-confirmed'||stop.value.startupId!==value.startupId||stop.value.actor!==value.actor||stop.value.rationale!==value.rationale||!equal(stop.value.source,value.source))fail();
  const history=await inspectNativeStart({directory,report:'native-stop.json',reportSha256:stop.sha256,signal});
  return {directory,manifest:value,stationary:selected.value,history,files:{continuation:raw.data!,stationary:selected.raw.data!,stop:stop.data!}};
}
/** Resume admission rechecks complete present stationary/data bytes, never the obsolete initial restored-data inventory. */
export async function verifyNativeContinuation(selected:Awaited<ReturnType<typeof inspectNativeContinuation>>,source:NativeStartSource,signal:AbortSignal){
  if(!equal(source,selected.manifest.source))fail();
  const capacity=nativeContinuationCapacity(selected.manifest);
  const before=await observeData(selected.manifest.data.directory,capacity,signal);
  if(before.revision!==selected.manifest.data.revision||!equal(before.inventory,selected.manifest.data.inventory))fail();
  await verifyNativeStationary(selected.stationary,signal);
  const after=await observeData(selected.manifest.data.directory,capacity,signal);
  if(before.revision!==after.revision||!equal(before.inventory,after.inventory))fail();return selected;
}
