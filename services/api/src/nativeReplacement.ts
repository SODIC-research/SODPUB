import path from 'node:path';
import { lstat, mkdir } from 'node:fs/promises';
import {
  SODPUB_VERSION, NATIVE_REPLACEMENT_LIMITS as limits, NATIVE_REPLACEMENT_SCOPE as scope,
  isNativeReplacementRequest, isNativeReplacementAttempt, isNativeReplacementAdmission, isNativeReplacementBoundary, isNativeReplacementReport,
  isNativeRuntime, isNativeInstallation, isInstallationMaterialization, isApiDataRestorationReceipt, hasNativeReplacementDataContinuity,
  nativeContinuationCapacity, nativeReplacementLimits, isNativeReplacementData,
  preservationHash, SEMANTIC_REPLAY_LIMITS, type NativeReplacementPaths, type NativeReplacementData, type NativeReplacementAdmissionLegacy, type NativeReplacementAdmission, type NativeReplacementAttempt,
  type NativeReplacementBoundary, type NativeReplacementReport, type NativeStartSource, type PreservationProof
} from '@sodpub/core';
import { readNativeInstallationInputs } from './nativeInstallationInputs.js';
import { inspectNativeContinuation, verifyNativeContinuation } from './nativeContinuation.js';
import { verifyNativeRuntime } from './nativeRuntime.js';
import { observeStableApiData } from './apiDataSnapshots.js';
import { startNativeInstallation } from './nativeStart.js';
import { reservePreservationOutput } from './installationPreservationFiles.js';
import { runtimeDirectory, runtimeNoClaims, runtimeJson, runtimeFile, runtimeWrite, runtimeContains as contains, runtimeEncode as encode, runtimeDigest as hash } from './nodeRuntimeFiles.js';
import { captureSemanticReplaySoftware } from './semanticReplaySoftware.js';

export class NativeReplacementError extends Error { constructor(code = 'native-replacement-unavailable-keep-partial-output') { super(code); } }
function fail(code: string): never { throw new NativeReplacementError(code); }
const proof = (v: PreservationProof): PreservationProof => ({ bytes:v.bytes, sha256:v.sha256 });
const same = (a: unknown,b: unknown) => JSON.stringify(a)===JSON.stringify(b);
const stamp = () => new Date().toISOString();
/** Replacement outputs cannot be merged into an earlier native run, candidate or incomplete replacement. */
async function outputParent(output: string,signal: AbortSignal) {
  let ancestor=await runtimeDirectory(path.dirname(path.resolve(output)));
  for (;;) {
    signal.throwIfAborted();
    for (const marker of ['replacement-attempt.json','replacement-admission.json','native-start-attempt.json','native-runtime-attempt.json','native-attempt.json']) {
      try { await lstat(path.join(ancestor,marker)); } catch (e) { if ((e as NodeJS.ErrnoException).code==='ENOENT') continue; throw e; }
      fail('native-replacement-output-inside-existing-work');
    }
    const next=path.dirname(ancestor); if (next===ancestor) return; ancestor=next;
  }
}
function independent(old: string[],next: string[]) {
  if (next.some(n=>old.some(o=>contains(o,n)||contains(n,o))) || contains(next[0],next[1]) || contains(next[1],next[0])) fail('native-replacement-independent-candidate-required');
}
/** Select and verify the new independently prepared runtime. This does not create or transform API data. */
async function candidate(paths: NativeReplacementPaths,signal: AbortSignal) {
  const runtimeRaw=await runtimeJson(path.join(paths.candidateRuntime,'native-runtime.json'),signal,2*1024*1024),runtime=runtimeRaw.value;
  if (!isNativeRuntime(runtime) || runtime.assembly.directory!==paths.candidateAssembly || runtime.definition.data.kind!=='restored') fail('native-replacement-restored-candidate-required');
  const inputs=await readNativeInstallationInputs(paths.candidateAssembly,runtime.assembly.manifestSha256,signal),assemblyRaw=inputs.assemblyRaw,assembly=inputs.assembly;
  if (!isNativeInstallation(assembly) || assemblyRaw.sha256!==runtime.assembly.manifestSha256 || assembly.binding.version!==SODPUB_VERSION) fail('native-replacement-candidate-binding-invalid');
  await verifyNativeRuntime({ directory:paths.candidateRuntime,manifestSha256:runtimeRaw.sha256,assemblyDirectory:paths.candidateAssembly,confirmedStopped:true,signal });
  const materializationRaw=inputs.materializationRaw,materialization=inputs.materialization;
  if (!isInstallationMaterialization(materialization) || materializationRaw.sha256!==assembly.installation.manifestSha256 || !materialization.apiData) fail('native-replacement-restoration-missing');
  const restored=materialization.apiData,dataDirectory=await runtimeDirectory(runtime.definition.data.directory);
  if (dataDirectory!==path.join(paths.candidateAssembly,'installation','api-data')) fail('native-replacement-data-path-mismatch');
  const restorationRaw=await runtimeJson(path.join(dataDirectory,'.api-data-restorations',restored.restorationId+'.json'),signal,16*1024),receipt=restorationRaw.value;
  if (!isApiDataRestorationReceipt(receipt) || restorationRaw.sha256!==restored.receiptSha256 || receipt.restorationId!==restored.restorationId
    || receipt.snapshotId!==restored.snapshotId || receipt.manifestSha256!==restored.manifestSha256 || receipt.sourceVersion!==SODPUB_VERSION || receipt.destinationVersion!==SODPUB_VERSION) fail('native-replacement-restoration-binding-invalid');
  const source: NativeStartSource={ runtimeDirectory:paths.candidateRuntime,runtimeSha256:runtimeRaw.sha256,assemblyDirectory:paths.candidateAssembly,assemblySha256:assemblyRaw.sha256 };
  const restoration={ restorationId:restored.restorationId,snapshotId:restored.snapshotId,manifestSha256:restored.manifestSha256,receiptSha256:restored.receiptSha256 };
  return { runtime,assembly,runtimeRaw,assemblyRaw,materializationRaw,restorationRaw,dataDirectory,source,restoration,capacity:inputs.capacity };
}
/** Explicit foreground replacement. Owns only newly selected child handles; never changes the predecessor, routing or external systems. */
export async function startNativeReplacement(options: { requestFile:string;requestSha256:string;output:string;confirmedStopped:boolean;signal:AbortSignal;
  onProgress?:(event:{type:string;code:string|null})=>void }) {
  if (!options.confirmedStopped || !preservationHash(options.requestSha256)) fail('native-replacement-offline-pin-required');
  const signal=AbortSignal.any([options.signal,AbortSignal.timeout(limits.operationMs)]),requestFile=path.resolve(options.requestFile),requestBase=await runtimeDirectory(path.dirname(requestFile));
  const raw=await runtimeJson(requestFile,signal,limits.requestBytes),request=raw.value;
  if (raw.sha256!==options.requestSha256 || !isNativeReplacementRequest(request)) fail('native-replacement-request-invalid');
  const paths: NativeReplacementPaths={ predecessor:await runtimeDirectory(path.resolve(requestBase,request.predecessor.directory)),
    candidateRuntime:await runtimeDirectory(path.resolve(requestBase,request.candidate.runtimeDirectory)),candidateAssembly:await runtimeDirectory(path.resolve(requestBase,request.candidate.assemblyDirectory)) };
  const previous=await inspectNativeContinuation(paths.predecessor,request.predecessor.manifestSha256,signal);
  if (previous.stationary.version!==SODPUB_VERSION || previous.stationary.platform!==process.platform || previous.stationary.arch!==process.arch) fail('native-replacement-same-version-platform-required');
  independent([paths.predecessor,previous.manifest.source.runtimeDirectory,previous.manifest.source.assemblyDirectory,previous.manifest.data.directory],[paths.candidateRuntime,paths.candidateAssembly]);
  await verifyNativeContinuation(previous,previous.manifest.source,signal);
  const selected=await candidate(paths,signal),capacity=selected.capacity,selectedLimits=nativeReplacementLimits(capacity);
  if(nativeContinuationCapacity(previous.manifest)==='research'&&capacity!=='research')fail('native-replacement-capacity-downgrade-refused');
  if (selected.source.runtimeSha256!==request.candidate.runtimeSha256) fail('native-replacement-runtime-pin-mismatch');
  const previousAssembly=await runtimeJson(path.join(previous.manifest.source.assemblyDirectory,'native-installation.json'),signal,2*1024*1024);
  if (!isNativeInstallation(previousAssembly.value) || previousAssembly.sha256!==previous.manifest.source.assemblySha256 || previousAssembly.value.binding.version!==SODPUB_VERSION) fail('native-replacement-predecessor-source-invalid');
  const data: NativeReplacementData={ directory:selected.dataDirectory,...await observeStableApiData(selected.dataDirectory,true,signal,capacity,capacity==='research') };
  if (!isNativeReplacementData(data)||!hasNativeReplacementDataContinuity(previous.manifest.data.inventory,data.inventory,selected.restoration,capacity)) fail('native-replacement-data-continuity-mismatch');
  const software=await captureSemanticReplaySoftware(signal),softwareBytes=encode(software),softwareProof={bytes:softwareBytes.length,sha256:hash(softwareBytes)};
  await outputParent(options.output,signal);
  const directory=await reservePreservationOutput(options.output,[requestFile,...Object.values(paths),previous.manifest.source.runtimeDirectory,previous.manifest.source.assemblyDirectory,previous.manifest.data.directory,selected.dataDirectory]);
  const attempt: NativeReplacementAttempt={ schemaVersion:'sodpub-native-replacement-attempt-1',replacementId:request.replacementId,at:stamp(),actor:request.actor,rationale:request.rationale,
    request:proof(raw),requestBase,paths,controller:{pid:process.pid,node:process.version,platform:process.platform,arch:process.arch,version:SODPUB_VERSION,
      software:{file:'controller-software.json',proof:softwareProof,identitySha256:software.identitySha256}},scope };
  if (!isNativeReplacementAttempt(attempt)) fail('native-replacement-attempt-invalid');
  const attemptProof=await runtimeWrite(path.join(directory,'replacement-attempt.json'),encode(attempt),limits.metadataBytes);
  await runtimeWrite(path.join(directory,'controller-software.json'),softwareBytes,SEMANTIC_REPLAY_LIMITS.softwareJsonBytes);
  await runtimeWrite(path.join(directory,'replacement-request.json'),raw.data!,limits.requestBytes);
  await mkdir(path.join(directory,'predecessor'),{mode:0o700});await mkdir(path.join(directory,'candidate'),{mode:0o700});
  const put=(file:string,bytes:Buffer,maximum:number)=>runtimeWrite(path.join(directory,...file.split('/')),bytes,maximum);
  const proofs: NativeReplacementAdmission['proofs']={
    continuation:await put('predecessor/native-continuation.json',previous.files.continuation,selectedLimits.continuationBytes),
    stationary:await put('predecessor/native-stationary.json',previous.files.stationary,selectedLimits.stationaryBytes),stop:await put('predecessor/native-stop.json',previous.files.stop,2*1024*1024),
    predecessorAssembly:await put('predecessor/native-installation.json',previousAssembly.data!,2*1024*1024),
    runtime:await put('candidate/native-runtime.json',selected.runtimeRaw.data!,2*1024*1024),assembly:await put('candidate/native-installation.json',selected.assemblyRaw.data!,2*1024*1024),
    materialization:await put('candidate/installation.json',selected.materializationRaw.data!,selectedLimits.materializationBytes),restoration:await put('candidate/restoration.json',selected.restorationRaw.data!,16*1024),
    data:await put('candidate/data.json',encode(data),selectedLimits.dataBytes) };
  const initialAdmission: NativeReplacementAdmissionLegacy={ schemaVersion:'sodpub-native-replacement-admission-1',replacementId:request.replacementId,at:stamp(),version:SODPUB_VERSION,
    actor:request.actor,rationale:request.rationale,request:proof(raw),requestBase,paths,
    predecessor:{source:previous.manifest.source,startupId:previous.manifest.startupId,sourceSha256:previousAssembly.value.binding.sourceSha256,dataRevision:previous.manifest.data.revision},
    candidate:{source:selected.source,sourceSha256:selected.assembly.binding.sourceSha256,dataRevision:data.revision,restoration:selected.restoration},proofs,scope };
  const admission:NativeReplacementAdmission=capacity==='research'?{...initialAdmission,schemaVersion:'sodpub-native-replacement-admission-2',capacity:'research'}:initialAdmission;
  if (!isNativeReplacementAdmission(admission)) fail('native-replacement-admission-invalid');
  const admissionProof=await put('replacement-admission.json',encode(admission),limits.metadataBytes);
  const boundary: NativeReplacementBoundary={ schemaVersion:'sodpub-native-replacement-boundary-1',replacementId:request.replacementId,at:stamp(),request:proof(raw),
    attempt:attemptProof,admission:admissionProof,childDirectory:'run',effects:'possible' };
  if (!isNativeReplacementBoundary(boundary)) fail('native-replacement-boundary-invalid');
  const boundaryProof=await put('replacement-boundary.json',encode(boundary),limits.metadataBytes);
  const verifyAdmission=async(checkSignal:AbortSignal)=>{
    const latest=await inspectNativeContinuation(paths.predecessor,request.predecessor.manifestSha256,checkSignal);
    await verifyNativeContinuation(latest,previous.manifest.source,checkSignal);
    const present=await observeStableApiData(data.directory,true,checkSignal,capacity,capacity==='research');
    if (present.revision!==data.revision || !same(present.inventory,data.inventory) || !hasNativeReplacementDataContinuity(latest.manifest.data.inventory,present.inventory,selected.restoration,capacity)) fail('native-replacement-data-changed-before-spawn');
    for (const [file,expected,maximum] of [[requestFile,proof(raw),limits.requestBytes],[path.join(directory,'replacement-admission.json'),admissionProof,limits.metadataBytes]] as const) {
      const observed=await runtimeFile(file,checkSignal,{maximum});if (!same(proof(observed),expected)) fail('native-replacement-input-changed-before-spawn');
    }
    await runtimeNoClaims(latest.manifest.data.directory);await runtimeNoClaims(data.directory);
    if ((await captureSemanticReplaySoftware(checkSignal)).identitySha256!==software.identitySha256) fail('native-replacement-controller-software-changed');
  };
  await verifyAdmission(signal);signal.throwIfAborted();
  // The long-running child controller retains its own normal preflight, exact software proofs, IPC, owner checks and drain.
  // The four-hour signal bounds admission only; it must not schedule an automatic future shutdown of a successful run.
  const running=await startNativeInstallation({ runtimeDirectory:paths.candidateRuntime,runtimeSha256:request.candidate.runtimeSha256,assemblyDirectory:paths.candidateAssembly,
    output:path.join(directory,'run'),actor:request.actor,rationale:request.rationale,confirmedStopped:true,signal:options.signal,
    beforeSpawn:childSignal=>verifyAdmission(AbortSignal.any([signal,childSignal])),onProgress:options.onProgress });
  const seal=async(phase:NativeReplacementReport['phase'],child:typeof running.startup,continuation:NativeReplacementReport['continuation']=null)=>{
    const report: NativeReplacementReport={ schemaVersion:'sodpub-native-replacement-report-1',replacementId:request.replacementId,at:stamp(),phase,
      state:phase==='startup' ? child.report.state==='listening-observed'?'listening-observed':'startup-unconfirmed' : child.report.state==='stopped-confirmed'?'stopped-confirmed':'stop-unconfirmed',
      request:proof(raw),attempt:attemptProof,admission:admissionProof,boundary:boundaryProof,
      child:{directory:'run',report:phase==='startup'?'native-start.json':'native-stop.json',proof:{bytes:encode(child.report).length,sha256:child.manifestSha256},startupId:child.report.startupId},continuation,scope };
    if (!isNativeReplacementReport(report)) fail('native-replacement-report-invalid');
    const file=phase==='startup'?'replacement-start.json':'replacement-stop.json',written=await put(file,encode(report),limits.metadataBytes);
    return {file,manifestSha256:written.sha256,report};
  };
  let startup:Awaited<ReturnType<typeof seal>>;
  try { startup=await seal('startup',running.startup); }
  catch (error) { await running.stop();await running.closed.catch(()=>undefined);throw error; }
  const closed=running.closed.then(async stopped=>seal('shutdown',stopped,stopped.continuation.state==='recorded-for-explicit-resume'&&'manifestSha256' in stopped.continuation
    ? {file:'run/native-continuation.json',manifestSha256:stopped.continuation.manifestSha256} : null));
  void closed.catch(()=>undefined);
  return {directory,startup,closed,stop:async()=>{await running.stop();return closed;}};
}
