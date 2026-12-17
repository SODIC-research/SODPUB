import path from 'node:path';
import {
  NATIVE_REPLACEMENT_LIMITS as limits, isNativeReplacementRequest, isNativeReplacementAttempt, isNativeReplacementAdmission, isNativeReplacementBoundary,
  isNativeReplacementReport, isNativeReplacementData, isNativeContinuation, isNativeStationary, isNativeStartReport, isNativeInstallation, isNativeRuntime,
  isInstallationMaterialization, isApiDataRestorationReceipt, hasNativeReplacementDataContinuity, nativeStationaryTreeContent, apiDataSnapshotRevisionInput, workbenchDraftJson,
  nativeContinuationCapacity, nativeContinuationLimits, nativeReplacementCapacity, nativeReplacementLimits, installationMaterializationCapacity, apiDataRestorationCapacity,
  preservationHash, isSemanticSoftware, semanticSoftwareContent, SEMANTIC_REPLAY_LIMITS, type PreservationProof
} from '@sodpub/core';
import { runtimeDirectory, runtimeJson, runtimeTopEntries, runtimeDigest as hash } from './nodeRuntimeFiles.js';
import { inspectNativeStart } from './nativeStartInspection.js';
import { NativeReplacementError } from './nativeReplacement.js';

const same = (a:unknown,b:unknown) => JSON.stringify(a)===JSON.stringify(b);
const proof = (v:PreservationProof) => ({bytes:v.bytes,sha256:v.sha256});
function fail():never {throw new NativeReplacementError('native-replacement-history-unavailable');}
/** Own local proofs and one child event/log prefix only. Original candidate/data/source paths and PIDs are never reopened. */
export async function inspectNativeReplacement(options:{directory:string;report:'replacement-start.json'|'replacement-stop.json';reportSha256:string;signal:AbortSignal}) {
  if (!preservationHash(options.reportSha256) || !['replacement-start.json','replacement-stop.json'].includes(options.report)) fail();
  const signal=AbortSignal.any([options.signal,AbortSignal.timeout(limits.operationMs)]),directory=await runtimeDirectory(options.directory);
  const read=(relative:string,maximum:number=limits.metadataBytes)=>runtimeJson(path.join(directory,...relative.split('/')),signal,maximum);
  const root=await runtimeTopEntries(directory,10),files=['replacement-request.json','replacement-attempt.json','replacement-admission.json','replacement-boundary.json','replacement-start.json','replacement-stop.json','controller-software.json'];
  if (root.some(e=>e.isSymbolicLink()||(['predecessor','candidate','run'].includes(e.name)?!e.isDirectory():!files.includes(e.name)||!e.isFile()))) fail();
  for (const [folder,expected] of [['predecessor',['native-continuation.json','native-stationary.json','native-stop.json','native-installation.json']],
    ['candidate',['native-runtime.json','native-installation.json','installation.json','restoration.json','data.json']]] as const) {
    const entries=await runtimeTopEntries(await runtimeDirectory(path.join(directory,folder)),expected.length);
    if (entries.length!==expected.length||entries.some(e=>!e.isFile()||e.isSymbolicLink()||!(expected as readonly string[]).includes(e.name))) fail();
  }
  const raw=await read(options.report),report=raw.value;
  if (raw.sha256!==options.reportSha256||!isNativeReplacementReport(report)||report.phase!==(options.report==='replacement-start.json'?'startup':'shutdown')) fail();
  const requestRaw=await read('replacement-request.json',limits.requestBytes),request=requestRaw.value;
  const attemptRaw=await read('replacement-attempt.json'),attempt=attemptRaw.value;
  const admissionRaw=await read('replacement-admission.json'),admission=admissionRaw.value;
  const boundaryRaw=await read('replacement-boundary.json'),boundary=boundaryRaw.value;
  if (!isNativeReplacementRequest(request)||!isNativeReplacementAttempt(attempt)||!isNativeReplacementAdmission(admission)||!isNativeReplacementBoundary(boundary)
    || ![request.replacementId,attempt.replacementId,admission.replacementId,boundary.replacementId].every(id=>id===report.replacementId)
    || !same(proof(requestRaw),report.request)||!same(proof(attemptRaw),report.attempt)||!same(proof(admissionRaw),report.admission)||!same(proof(boundaryRaw),report.boundary)
    || !same(proof(requestRaw),attempt.request)||!same(proof(requestRaw),admission.request)||!same(proof(requestRaw),boundary.request)
    || !same(proof(attemptRaw),boundary.attempt)||!same(proof(admissionRaw),boundary.admission)||attempt.actor!==request.actor||attempt.rationale!==request.rationale
    || admission.actor!==request.actor||admission.rationale!==request.rationale||attempt.requestBase!==admission.requestBase||!same(attempt.paths,admission.paths)
    || attempt.controller.version!==admission.version) fail();
  const capacity=nativeReplacementCapacity(admission),selectedLimits=nativeReplacementLimits(capacity);
  const softwareRaw=await read('controller-software.json',SEMANTIC_REPLAY_LIMITS.softwareJsonBytes),software=softwareRaw.value;
  if (!same(proof(softwareRaw),attempt.controller.software.proof)||!isSemanticSoftware(software)||software.identitySha256!==attempt.controller.software.identitySha256
    || hash(semanticSoftwareContent(software))!==software.identitySha256||software.runtime.node!==attempt.controller.node
    || software.runtime.platform!==attempt.controller.platform||software.runtime.arch!==attempt.controller.arch) fail();
  if (path.resolve(attempt.requestBase,request.predecessor.directory)!==attempt.paths.predecessor
    || path.resolve(attempt.requestBase,request.candidate.runtimeDirectory)!==attempt.paths.candidateRuntime
    || path.resolve(attempt.requestBase,request.candidate.assemblyDirectory)!==attempt.paths.candidateAssembly
    || admission.candidate.source.runtimeDirectory!==attempt.paths.candidateRuntime||admission.candidate.source.assemblyDirectory!==attempt.paths.candidateAssembly
    || admission.candidate.source.runtimeSha256!==request.candidate.runtimeSha256||admission.proofs.continuation.sha256!==request.predecessor.manifestSha256) fail();
  const retained=async(relative:string,expected:PreservationProof,maximum:number)=>{
    const value=await read(relative,maximum);if (!same(proof(value),expected)) fail();return value;
  };
  const oldRaw=await retained('predecessor/native-continuation.json',admission.proofs.continuation,selectedLimits.continuationBytes),old=oldRaw.value;
  const stationaryRaw=await retained('predecessor/native-stationary.json',admission.proofs.stationary,selectedLimits.stationaryBytes),stationary=stationaryRaw.value;
  const stopRaw=await retained('predecessor/native-stop.json',admission.proofs.stop,2*1024*1024),stop=stopRaw.value;
  const oldAssemblyRaw=await retained('predecessor/native-installation.json',admission.proofs.predecessorAssembly,2*1024*1024),oldAssembly=oldAssemblyRaw.value;
  if (!isNativeContinuation(old)||!isNativeStationary(stationary)||!isNativeStartReport(stop)||!isNativeInstallation(oldAssembly)
    || stop.phase!=='shutdown'||stop.state!=='stopped-confirmed'||stop.startupId!==old.startupId||old.startupId!==admission.predecessor.startupId
    || !same(old.source,admission.predecessor.source)||!same(stationary.source,old.source)||!same(stop.source,old.source)
    || !same(old.stop.proof,proof(stopRaw))||!same(old.stationary.proof,proof(stationaryRaw))||old.source.assemblySha256!==oldAssemblyRaw.sha256
    || stop.actor!==old.actor||stop.rationale!==old.rationale||stationary.version!==admission.version||oldAssembly.binding.version!==admission.version
    || oldAssembly.binding.sourceSha256!==admission.predecessor.sourceSha256||stationary.data.directory!==old.data.directory
    || hash(nativeStationaryTreeContent(stationary.tree))!==stationary.tree.sha256||old.data.revision!==admission.predecessor.dataRevision
    || hash(workbenchDraftJson(apiDataSnapshotRevisionInput(old.data.inventory,nativeContinuationCapacity(old))))!==old.data.revision) fail();
  const oldCapacity=nativeContinuationCapacity(old),oldLimits=nativeContinuationLimits(oldCapacity);
  if(oldCapacity==='research'&&capacity!=='research'||nativeContinuationCapacity(stationary)!==oldCapacity||oldRaw.bytes>oldLimits.manifestBytes||stationaryRaw.bytes>oldLimits.treeBytes)fail();
  const runtimeRaw=await retained('candidate/native-runtime.json',admission.proofs.runtime,2*1024*1024),runtime=runtimeRaw.value;
  const assemblyRaw=await retained('candidate/native-installation.json',admission.proofs.assembly,2*1024*1024),assembly=assemblyRaw.value;
  const materializationRaw=await retained('candidate/installation.json',admission.proofs.materialization,selectedLimits.materializationBytes),materialization=materializationRaw.value;
  const restorationRaw=await retained('candidate/restoration.json',admission.proofs.restoration,16*1024),restoration=restorationRaw.value;
  const dataRaw=await retained('candidate/data.json',admission.proofs.data,selectedLimits.dataBytes),data=dataRaw.value;
  if (!isNativeRuntime(runtime)||!isNativeInstallation(assembly)||!isInstallationMaterialization(materialization)||!isApiDataRestorationReceipt(restoration)||!isNativeReplacementData(data)
    ||nativeReplacementCapacity(data)!==capacity||installationMaterializationCapacity(materialization)!==capacity||capacity==='standard'&&apiDataRestorationCapacity(restoration)==='research'
    || runtimeRaw.sha256!==admission.candidate.source.runtimeSha256||assemblyRaw.sha256!==admission.candidate.source.assemblySha256
    || runtime.assembly.directory!==admission.candidate.source.assemblyDirectory||runtime.assembly.manifestSha256!==assemblyRaw.sha256||runtime.assembly.assemblyId!==assembly.assemblyId
    || runtime.assembly.sourceSha256!==assembly.binding.sourceSha256||assembly.binding.sourceSha256!==admission.candidate.sourceSha256||assembly.binding.version!==admission.version
    || assembly.installation.manifestSha256!==materializationRaw.sha256||!materialization.apiData||runtime.definition.data.kind!=='restored'||runtime.definition.data.directory!==data.directory
    || data.directory!==path.join(admission.paths.candidateAssembly,'installation','api-data')||data.revision!==admission.candidate.dataRevision
    || hash(workbenchDraftJson(apiDataSnapshotRevisionInput(data.inventory,capacity)))!==data.revision||!hasNativeReplacementDataContinuity(old.data.inventory,data.inventory,admission.candidate.restoration,capacity)) fail();
  const restore=admission.candidate.restoration,childData=materialization.apiData;
  if (restorationRaw.sha256!==restore.receiptSha256||restoration.restorationId!==restore.restorationId||restoration.snapshotId!==restore.snapshotId||restoration.manifestSha256!==restore.manifestSha256
    || restoration.sourceVersion!==admission.version||restoration.destinationVersion!==admission.version||restoration.restoredFiles!==old.data.inventory.files.length||restoration.restoredBytes!==old.data.inventory.bytes
    || childData.restorationId!==restore.restorationId||childData.snapshotId!==restore.snapshotId||childData.manifestSha256!==restore.manifestSha256||childData.receiptSha256!==restore.receiptSha256) fail();
  const childRaw=await retained('run/'+report.child.report,report.child.proof,2*1024*1024),child=childRaw.value;
  if (!isNativeStartReport(child)||child.startupId!==report.child.startupId||child.phase!==report.phase||!same(child.source,admission.candidate.source)
    || child.actor!==request.actor||child.rationale!==request.rationale
    || (report.phase==='startup'?(report.state==='listening-observed')!==(child.state==='listening-observed'):(report.state==='stopped-confirmed')!==(child.state==='stopped-confirmed'))) fail();
  const childHistory=await inspectNativeStart({directory:path.join(directory,'run'),report:report.child.report,reportSha256:report.child.proof.sha256,signal});
  if (report.continuation) {
    const continuationRaw=await read(report.continuation.file,selectedLimits.continuationBytes),continuation=continuationRaw.value;
    if (continuationRaw.sha256!==report.continuation.manifestSha256||!isNativeContinuation(continuation)||nativeContinuationCapacity(continuation)!==capacity||continuation.startupId!==child.startupId
      || !same(continuation.source,child.source)||!same(continuation.stop.proof,report.child.proof)||continuation.data.directory!==data.directory
      || hash(workbenchDraftJson(apiDataSnapshotRevisionInput(continuation.data.inventory,capacity)))!==continuation.data.revision) fail();
    // Its stationary baseline is locally retained by the child; no original runtime/data path is visited.
    const baseline=await read('run/native-stationary.json',selectedLimits.stationaryBytes);
    if (!same(proof(baseline),continuation.stationary.proof)||!isNativeStationary(baseline.value)||nativeContinuationCapacity(baseline.value)!==capacity||!same(baseline.value.source,child.source)
      || baseline.value.data.directory!==data.directory||hash(nativeStationaryTreeContent(baseline.value.tree))!==baseline.value.tree.sha256) fail();
  }
  return { schemaVersion:capacity==='research'?'sodpub-native-replacement-inspection-2':'sodpub-native-replacement-inspection-1',...(capacity==='research'?{capacity}:{}),directory,reportFile:options.report,reportSha256:raw.sha256,replacementId:report.replacementId,
    phase:report.phase,recordedState:report.state,version:admission.version,predecessorStartupId:admission.predecessor.startupId,childStartupId:child.startupId,
    controllerSoftwareIdentity:software.identitySha256,
    sourceComparison:admission.predecessor.sourceSha256===admission.candidate.sourceSha256?'same':'different',
    data:{oldRevision:old.data.revision,candidateRevision:data.revision,filesPreserved:old.data.inventory.files.length,bytesPreserved:old.data.inventory.bytes,addedRestorationReceipt:restore.restorationId},
    continuation:report.continuation,childHistory,scope:{currentAvailability:'not-observed',originalPaths:'not-reopened',predecessorHistory:'retained-input-bindings-only-original-event-log-prefix-not-copied',
      runtimeAndData:'retained-admission-facts-not-current',processActions:'none',externalSystems:'not-reconciled',compatibility:'not-executed',signature:'none'} };
}
