import {PORTAL_RECORD_LIMITS as limits,isPortalRecordState,verifyPortalRecordHistory} from './portalRecordTargets.js';
import {preservationHash} from './installationPreservationProtocol.js';
import {readCheckpointBytes,checkpointFileProof,checkpointDigest as hash} from './pipeline/checkpointFiles.js';
import {captureReplaySoftware} from './reviewedReplay.js';
export async function inspectPortalRecordHistory(file:string,expectedSha256:string,signal=AbortSignal.timeout(120000)){
  if(!preservationHash(expectedSha256))throw new Error('portal-record-external-sha256-required');
  const software=await captureReplaySoftware(()=>signal.throwIfAborted()),bytes=await readCheckpointBytes(file,limits.stateBytes);
  if(hash(bytes)!==expectedSha256)throw new Error('portal-record-file-mismatch');const state:unknown=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  if(!isPortalRecordState(state))throw new Error('portal-record-state-invalid');
  const revision=await verifyPortalRecordHistory(state,async content=>hash(content),()=>signal.throwIfAborted());
  const current=await checkpointFileProof(file,limits.stateBytes),after=await captureReplaySoftware(()=>signal.throwIfAborted());
  if(current.bytes!==bytes.length||current.sha256!==expectedSha256||software.identitySha256!==after.identitySha256)throw new Error('portal-record-input-or-software-changed');
  const choice=(kind:'ckan'|'piveau')=>{const e=[...state.entries].reverse().find(e=>e.request.kind===kind),p=e?.request.plan;
    return p?{changeId:e!.request.changeId,predecessorJobId:p.parentJobId,attemptId:p.attemptId,target:p.target,baseline:{bytes:p.baseline.bytes,sha256:p.baseline.sha256},versionRevision:p.versionRevision}:null;};
  signal.throwIfAborted();return {schemaVersion:'sodpub-portal-record-history-inspection-1',observedAt:new Date().toISOString(),status:'checked-selection-prefix',jobId:state.jobId,revision,changes:state.entries.length,
    input:{bytes:bytes.length,sha256:expectedSha256},choices:{ckan:choice('ckan'),piveau:choice('piveau')},
    software:{identitySha256:software.identitySha256,runtime:software.runtime,files:software.files.map(({path,bytes,sha256})=>({path,bytes,sha256}))},
    scope:{originalReceipts:'separate-files-not-reopened',originalCsv:'not-read',liveConfiguration:'not-assessed',currentRemoteState:'not-contacted',rdfIsomorphism:'not-reexecuted',authenticity:'not-established',approval:'not-granted',publication:'not-performed',codeExecution:'current-trusted-tool-only',mutation:'none'}};
}
