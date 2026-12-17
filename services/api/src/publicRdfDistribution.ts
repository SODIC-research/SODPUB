import path from 'node:path';
import { open, mkdir, readdir } from 'node:fs/promises';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { PUBLIC_RDF_DISTRIBUTION_VERSION as version, PUBLIC_RDF_DISTRIBUTION_LIMITS as limits, isPublicRdfSelection, isPublicRdfDistributionPreview,
  publicRdfSelection, publicRdfDistributionContent, normalizeAdditionalDistributions, type PublicRdfSelection, type PublicRdfDistributionPreview, type PublicDistributionProof, type VerifiedActor } from '@sodpub/core';
import { archiveDigest as hash, validArchiveId, requireArchiveDirectory } from './archivalFiles.js';
import { readRetainedInstanceRdfUnlocked, previewInstanceRdfUnlocked } from './instanceRdf.js';
import { readModelingOverviewUnlocked } from './modelingOverview.js';
import { readPublicationMetadataState } from './officialMetadataValidation.js';
import { readFinalPublicationDecision, PublicationNotReadyError } from './signoff.js';
import { MetadataRevisionConflict } from './metadataMutation.js';
import { withTargetRelationLocks } from './targetRowRelations.js';
import { publicDistributionConfiguration, publicDistributionTarget } from './publicDistributionStorage.js';
import { readPublicationPayloadFile as bytes } from './publicationPayloadFiles.js';
import { observePublicArtifact } from './publicArtifactObservation.js';
import { markPackageStale } from './packageRefresh.js';
import { writeDurableJson } from './durableJson.js';

const active = new Set<string>();
export class PublicRdfDistributionBusy extends Error {}
export async function withPublicRdfDistributionAdmission<T>(jobDir:string,action:()=>Promise<T>):Promise<T> {
  if(active.has(jobDir)||active.size>=2)throw new PublicRdfDistributionBusy('rdf-distribution-preview-busy');
  active.add(jobDir);try{return await action();}finally{active.delete(jobDir);}
}
/** Caller owns current source/target locks. Returns original retained bytes, never a newly generated substitute. */
async function prepare(jobDir:string,jobId:string,selection:PublicRdfSelection,signal?:AbortSignal) {
  signal?.throwIfAborted();
  if(!validArchiveId(jobId)||!isPublicRdfSelection(selection))throw new Error('Invalid RDF hosting selection');
  const retained=await readRetainedInstanceRdfUnlocked(jobDir,selection.exportRevision);
  if(retained.evidenceSha256!==selection.evidenceSha256||hash(retained.turtle)!==selection.turtleSha256||retained.turtle.length>limits.bytes)throw new MetadataRevisionConflict('RDF hosting source changed');
  const state=await readPublicationMetadataState(jobDir),decision=await readFinalPublicationDecision(jobDir),models=await readModelingOverviewUnlocked(jobDir,jobId);
  const [draft,signoffs]=await Promise.all([bytes(jobDir,'metadata-stewardship/publication-metadata-draft.json',256*1024),bytes(jobDir,'approval/signoff-ledger.json',1024*1024)]);
  const reasons=[...decision.blockingReasons],settings=publicDistributionConfiguration(),target=publicDistributionTarget(settings,jobId,selection.turtleSha256,'instances.ttl');
  let current:Awaited<ReturnType<typeof previewInstanceRdfUnlocked>>|undefined;
  try{current=await previewInstanceRdfUnlocked(jobDir,retained.evidence.preview.graphPolicy);}catch{signal?.throwIfAborted();}
  if(!current||current.revision!==selection.exportRevision||current.turtleSha256!==selection.turtleSha256||current.exportable===false)reasons.push('rdf-distribution-export-not-current');
  if(!target)reasons.push('distribution-target-configuration-required');
  if(!settings.accessKeyId||!settings.secretAccessKey)reasons.push('distribution-storage-credentials-required');
  const declarations=normalizeAdditionalDistributions(state.draft.additionalDistributions,state.draft.distributionUrl),entry=declarations.find(d=>d.id===selection.distributionId);
  if(!entry)reasons.push('rdf-distribution-metadata-required');
  if(entry&&entry.format!=='RDF_TURTLE')reasons.push('rdf-distribution-format-required');
  if(entry&&target&&entry.url!==target.publicUrl)reasons.push('rdf-distribution-metadata-url-mismatch');
  if(target&&declarations.some(d=>d.id!==selection.distributionId&&d.url===target.publicUrl))reasons.push('rdf-distribution-url-already-assigned');
  const preview:PublicRdfDistributionPreview={schemaVersion:version,jobId,observedAt:new Date().toISOString(),revision:'',selection:publicRdfSelection(selection),
    source:{bytes:retained.turtle.length,triples:retained.evidence.preview.triples,sha256:selection.turtleSha256,csvSha256:retained.evidence.preview.sourceSha256,
      csvwSha256:retained.evidence.preview.csvwSha256,modelRevision:models.revision},
    targetJobIds:[...new Set<string>((current?.targetEvidence??[]).map(e=>e.targetJobId))].filter(id=>id!==jobId).sort(),
    draftRevision:state.draftRevision,draftSha256:hash(draft),signoffsSha256:hash(signoffs),target,
    metadata:entry?{id:entry.id,title:entry.title,url:entry.url,format:entry.format}:null,readyForPublication:reasons.length===0,blockingReasons:[...new Set(reasons)],
    scope:'retained-turtle-current-export-check-one-conditional-put-separate-public-get-no-portal-transfer'};
  preview.revision=hash(publicRdfDistributionContent(preview));signal?.throwIfAborted();
  if(!isPublicRdfDistributionPreview(preview)||Buffer.byteLength(JSON.stringify(preview))>limits.previewBytes)throw new Error('RDF hosting preview unavailable or oversized');
  return {preview,data:retained.turtle,settings};
}
export const readPublicRdfDistributionPreviewUnlocked=async(jobDir:string,jobId:string,selection:PublicRdfSelection)=>(await prepare(jobDir,jobId,selection)).preview;
export const readPublicRdfDistributionPreview=(jobDir:string,jobId:string,selection:PublicRdfSelection,signal:AbortSignal)=>{
  const deadline=AbortSignal.any([signal,AbortSignal.timeout(limits.deadlineMs)]);
  return withPublicRdfDistributionAdmission(jobDir,()=>withTargetRelationLocks(jobDir,async()=> (await prepare(jobDir,jobId,selection,deadline)).preview));
};

/** Serial coordinator owns all source/target locks and the original fixed request ID. */
export async function uploadPublicRdfDistributionUnlocked(jobDir:string,jobId:string,selection:PublicRdfSelection,input:{operationId:string;revision:string;actor:string;rationale:string;verifiedActor?:VerifiedActor},step:(event:string)=>Promise<void>) {
  if(!validArchiveId(input.operationId))throw new Error('Invalid RDF hosting attempt');
  const {preview,data,settings}=await prepare(jobDir,jobId,selection);
  if(preview.revision!==input.revision)throw new MetadataRevisionConflict('RDF hosting preview changed');
  if(!preview.readyForPublication||!preview.target)throw new PublicationNotReadyError('RDF hosting blocked');
  const root=await requireArchiveDirectory(jobDir),connectors=path.join(root,'connectors');await requireArchiveDirectory(connectors);
  await markPackageStale(jobDir,'Public RDF distribution attempt recorded');
  const store=path.join(connectors,'rdf-distribution-publications');await mkdir(store,{recursive:true,mode:0o700});await requireArchiveDirectory(store);
  if((await readdir(store)).length>=limits.attempts)throw new Error('RDF hosting receipt limit reached');
  const directory=path.join(store,input.operationId);await mkdir(directory,{mode:0o700});
  const request=await open(path.join(directory,'request.json'),'wx',0o600);
  try{await request.writeFile(JSON.stringify({...preview,actor:input.actor,rationale:input.rationale,...(input.verifiedActor?{verifiedActor:input.verifiedActor}:{})},null,2));await request.sync();}finally{await request.close();}
  type PublicRead=Awaited<ReturnType<typeof observePublicArtifact>>;
  const record=async<S extends 'sending'|'accepted'|'rejected'|'uncertain'>(status:S,httpStatus:number|null,publicVerification?:PublicRead)=>{
    const value={schemaVersion:version,attemptId:input.operationId,revision:preview.revision,timestamp:new Date().toISOString(),status,httpStatus,
      publicUrl:preview.target!.publicUrl,key:preview.target!.key,bucket:preview.target!.bucket,rdfSha256:preview.source.sha256,bytes:data.length,
      publicBytesVerified:publicVerification?.status==='matched',portalMetadataTransferred:false,...(publicVerification?{publicVerification}:{})};
    await writeDurableJson(path.join(directory,'result.json'),value);return value;
  };
  await record('sending',null);
  const client=new S3Client({endpoint:settings.endpoint,region:settings.region,forcePathStyle:settings.forcePathStyle,maxAttempts:1,credentials:{accessKeyId:settings.accessKeyId,secretAccessKey:settings.secretAccessKey}});
  try{
    await step('remote-effects-starting');let status:'accepted'|'rejected'|'uncertain'='uncertain',httpStatus:number|null=null;
    try{const response=await client.send(new PutObjectCommand({Bucket:preview.target.bucket,Key:preview.target.key,Body:data,ContentLength:data.length,ContentType:'text/turtle',
      ContentDisposition:'attachment; filename="instances.ttl"',IfNoneMatch:'*',ChecksumSHA256:Buffer.from(preview.source.sha256,'hex').toString('base64')}),{abortSignal:AbortSignal.timeout(120000)});
      httpStatus=response.$metadata.httpStatusCode??null;status=httpStatus!==null&&httpStatus>=200&&httpStatus<300?'accepted':'uncertain';
    }catch(error){const code=(error as {$metadata?:{httpStatusCode?:unknown}})?.$metadata?.httpStatusCode;
      httpStatus=typeof code==='number'&&Number.isInteger(code)&&code>=100&&code<=599?code:null;if(httpStatus!==null&&httpStatus>=400&&httpStatus<500)status='rejected';}
    await record(status,httpStatus);await step('distribution-verifying-public-bytes');
    return await record(status,httpStatus,await observePublicArtifact(preview.target.publicUrl,{bytes:data.length,sha256:preview.source.sha256},{timeoutMs:60000,maxBytes:limits.bytes,accept:'text/turtle, */*;q=0.1'}));
  }finally{client.destroy();}
}

/** Caller owns only the source lock: retained public bytes and current source-model inventory, not fresh foreign-target currency. */
export async function readManagedRdfDistributionEvidenceUnlocked(jobDir:string,jobId:string,url:string,onVerified?:(proof:PublicDistributionProof)=>void):Promise<'public-rdf-verified-retained'|'missing'|'unavailable'|'stale-url'> {
  try{
    const state=await readPublicationMetadataState(jobDir),declared=normalizeAdditionalDistributions(state.draft.additionalDistributions,state.draft.distributionUrl).find(d=>d.url===url);
    if(!declared||declared.format!=='RDF_TURTLE')return 'stale-url';
    const models=await readModelingOverviewUnlocked(jobDir,jobId),settings=publicDistributionConfiguration();
    const store=path.join(await requireArchiveDirectory(jobDir),'connectors','rdf-distribution-publications');
    try{await requireArchiveDirectory(store);}catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT')return 'missing';throw error;}
    const entries=await readdir(store,{withFileTypes:true});if(entries.length>limits.attempts)return 'unavailable';let unavailable=false;
    // Keep only digest/size facts, never a collection of full Turtle Buffers. Duplicate attempts reuse the checked original.
    const originals=new Map<string,{evidenceSha256:string;turtleSha256:string;bytes:number}>();let originalBytes=0;
    for(const entry of entries){
      if(!entry.isDirectory()||!validArchiveId(entry.name)){unavailable=true;continue;}
      try{
        await requireArchiveDirectory(path.join(store,entry.name));
        const relative=`connectors/rdf-distribution-publications/${entry.name}/`;
        const requestBytes=await bytes(jobDir,relative+'request.json',128*1024);
        const raw=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(requestBytes));
        const {actor:_actor,rationale:_rationale,verifiedActor:_identity,...snapshot}=raw;
        const resultBytes=await bytes(jobDir,relative+'result.json',16*1024);
        const result=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(resultBytes));
        if(!isPublicRdfDistributionPreview(snapshot)||snapshot.jobId!==jobId||snapshot.revision!==hash(publicRdfDistributionContent(snapshot))||!snapshot.readyForPublication
          ||result.schemaVersion!==version||result.attemptId!==entry.name||result.revision!==snapshot.revision||!['accepted','rejected','uncertain'].includes(result.status))continue;
        if(snapshot.selection.distributionId!==declared.id||snapshot.source.modelRevision!==models.revision||snapshot.source.csvSha256!==models.source.csvSha256||snapshot.source.csvwSha256!==models.source.csvwSha256)continue;
        const target=publicDistributionTarget(settings,jobId,snapshot.source.sha256,'instances.ttl');
        if(!target||url!==target.publicUrl||JSON.stringify(target)!==JSON.stringify(snapshot.target))continue;
        let original=originals.get(snapshot.selection.exportRevision);
        if(!original){
          // Reserve each possible full Turtle before reading. Other original software/receipt reads keep their existing bounds.
          if(originalBytes+limits.bytes>128*1024*1024)return 'unavailable';originalBytes+=limits.bytes;
          const retained=await readRetainedInstanceRdfUnlocked(jobDir,snapshot.selection.exportRevision);
          original={evidenceSha256:retained.evidenceSha256,turtleSha256:hash(retained.turtle),bytes:retained.turtle.length};originals.set(snapshot.selection.exportRevision,original);
        }
        if(original.evidenceSha256!==snapshot.selection.evidenceSha256||original.turtleSha256!==snapshot.source.sha256||original.bytes!==snapshot.source.bytes)continue;
        if(typeof result.timestamp!=='string'||!Number.isFinite(Date.parse(result.timestamp))||result.publicUrl!==url||result.key!==target.key||result.bucket!==target.bucket||result.rdfSha256!==snapshot.source.sha256||result.bytes!==snapshot.source.bytes)continue;
        if(result.status==='accepted'&&!(Number.isInteger(result.httpStatus)&&result.httpStatus>=200&&result.httpStatus<300)||result.status==='rejected'&&!(Number.isInteger(result.httpStatus)&&result.httpStatus>=400&&result.httpStatus<500))continue;
        const observed=result.publicVerification;
        if(result.publicBytesVerified===true&&result.portalMetadataTransferred===false&&observed?.status==='matched'&&observed.httpStatus===200&&observed.sha256===snapshot.source.sha256&&observed.bytes===snapshot.source.bytes
          &&typeof observed.observedAt==='string'&&Number.isFinite(Date.parse(observed.observedAt))){
          onVerified?.({kind:'rdf',filename:'instances.ttl',bytes:original.bytes,sha256:original.turtleSha256,attemptId:entry.name,
            requestSha256:hash(requestBytes),resultSha256:hash(resultBytes),publicationRevision:snapshot.revision,uploadStatus:result.status,
            uploadHttpStatus:result.httpStatus,verifiedAt:observed.observedAt,selection:publicRdfSelection(snapshot.selection)});
          return 'public-rdf-verified-retained';
        }
      }catch{unavailable=true;}
    }
    return unavailable?'unavailable':'missing';
  }catch{return 'unavailable';}
}
