import {MODELING_TEMPLATE_LIMITS as limits,isModelingAdoptionNote,applyModelingTemplate,modelingTemplateCanonical} from './modelingTemplates.js';
import {preservationHash} from './installationPreservationProtocol.js';
import {readCheckpointBytes,checkpointFileProof,checkpointDigest as hash} from './pipeline/checkpointFiles.js';
import {captureReplaySoftware} from './reviewedReplay.js';

export async function inspectModelingAdoption(file:string,expectedSha256:string,signal=AbortSignal.timeout(120000)){
  if(!preservationHash(expectedSha256))throw new Error('modeling-template-external-sha256-required');
  const software=await captureReplaySoftware(()=>signal.throwIfAborted()),bytes=await readCheckpointBytes(file,limits.noteBytes);
  signal.throwIfAborted();if(hash(bytes)!==expectedSha256)throw new Error('modeling-template-file-mismatch');
  const note:unknown=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));if(!isModelingAdoptionNote(note))throw new Error('modeling-template-note-invalid');
  const source=Buffer.from(note.source.file.base64,'base64');
  if(source.length!==note.source.file.bytes||source.toString('base64')!==note.source.file.base64||hash(source)!==note.source.file.sha256
    ||modelingTemplateCanonical(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(source)))!==modelingTemplateCanonical(note.source.template))throw new Error('modeling-template-original-mismatch');
  const recomputed=applyModelingTemplate(note.source.template,note.target.context,note.selection,note.target.jobId);
  const actualSha256=hash(modelingTemplateCanonical(recomputed)),recordedSha256=hash(modelingTemplateCanonical(note.after));
  const current=await checkpointFileProof(file,limits.noteBytes),after=await captureReplaySoftware(()=>signal.throwIfAborted());
  if(current.bytes!==bytes.length||current.sha256!==expectedSha256||software.identitySha256!==after.identitySha256)throw new Error('modeling-template-input-or-software-changed');
  signal.throwIfAborted();return {schemaVersion:'sodpub-modeling-template-inspection-1',observedAt:new Date().toISOString(),status:actualSha256===recordedSha256?'matched':'different',
    input:{bytes:bytes.length,sha256:expectedSha256},template:{bytes:source.length,sha256:hash(source),kind:note.source.template.kind,origin:note.source.template.origin},
    target:{jobId:note.target.jobId,contextRevision:note.target.contextRevision},selectedColumns:note.selection.pairs.length,selectedIdentities:note.selection.identities.length,
    comparison:{actualSha256,recordedSha256},software:{identitySha256:software.identitySha256,runtime:software.runtime,files:software.files.map(({path,bytes,sha256})=>({path,bytes,sha256}))},
    scope:{input:'retained-editor-transition',originalCsv:'not-read',ontology:'not-reopened',targetContext:'retained-claim-not-live',authentication:'not-established',save:'not-performed',assessment:'not-executed',approval:'not-granted',publication:'not-performed',codeExecution:'current-trusted-tool-only',mutation:'none'}};
}
