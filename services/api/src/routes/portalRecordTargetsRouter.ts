import type {Express,Request,Response} from 'express';
import path from 'node:path';
import {PORTAL_RECORD_LIMITS as limits,nativeStartUuid,preservationHash,isPortalRecordChange,publicationNeedsInspection} from '@sodpub/core';
import {getAuthenticatedActor,requireAnyRole} from '../auth.js';
import {withMetadataLock} from '../metadataMutation.js';
import {previewPortalRecord,changePortalRecord,portalRecordObservation,PortalRecordError} from '../portalRecordPlans.js';
import {readPortalRecordState} from '../portalRecordState.js';
import {runtimeDigest as hash} from '../nodeRuntimeFiles.js';
import type {LocalOperations} from '../localOperations.js';
export function registerPortalRecordRoutes(app:Express,deps:{dataDir:string;operations?:LocalOperations;audit:{recordEvent(event:{jobId:string;eventType:string;payload?:Record<string,unknown>}):Promise<unknown>}}){
  let active=0;
  const run=(write:boolean,action:(req:Request,res:Response,signal:AbortSignal,jobDir:string)=>Promise<void>)=>async(req:Request,res:Response)=>{
    res.set('Cache-Control','no-store').vary('Authorization');if(!nativeStartUuid(req.params.jobId)){res.status(400).json({error:'portal-record-job-invalid'});return;}
    if(active>=limits.readers){res.status(429).json({error:'portal-record-busy'});return;}active++;const controller=new AbortController();let done=false,ended=false,released=false;
    const release=()=>{if(released||!done||!ended)return;released=true;active--;clearTimeout(timer);req.off('aborted',abort);res.off('close',close);res.off('finish',finish);};
    const abort=()=>{if(!write)controller.abort();},close=()=>{ended=true;abort();release();},finish=()=>{ended=true;release();};
    const timer=setTimeout(()=>{controller.abort();if(!res.writableFinished)res.destroy();},limits.deadlineMs);timer.unref();req.once('aborted',abort);res.once('close',close);res.once('finish',finish);
    if(req.aborted||res.destroyed)abort();
    try{await action(req,res,controller.signal,path.join(path.resolve(deps.dataDir),req.params.jobId,'sodpub-output'));}
    catch(error){if(!res.destroyed&&!res.headersSent)res.status(error instanceof PortalRecordError?error.status:(error as NodeJS.ErrnoException).code==='ENOENT'?404:503).json({error:error instanceof PortalRecordError?error.code:'portal-record-unavailable'});else if(!res.destroyed)res.destroy();}
    finally{done=true;if(res.destroyed||res.writableFinished)ended=true;release();}
  };
  const steward=requireAnyRole(['data-steward','admin']);
  app.get('/api/jobs/:jobId/portal-records',steward,run(false,async(req,res,signal,dir)=>{if(Object.keys(req.query).length)throw new PortalRecordError('portal-record-query-invalid',400);const value=await withMetadataLock(dir,()=>portalRecordObservation(dir,null,signal));if(!res.destroyed)res.json(value);}));
  app.get('/api/jobs/:jobId/portal-records/preview',steward,run(false,async(req,res,signal)=>{
    if(!['ckan','piveau'].includes(req.query.kind as string)||Object.keys(req.query).some(k=>!['kind','attemptId'].includes(k))||req.query.attemptId!==undefined&&!nativeStartUuid(req.query.attemptId))throw new PortalRecordError('portal-record-query-invalid',400);
    const value=await previewPortalRecord(deps.dataDir,req.params.jobId,req.query.kind as 'ckan'|'piveau',req.query.attemptId as string|undefined,signal);if(!res.destroyed)res.json(value);
  }));
  app.put('/api/jobs/:jobId/portal-records/:changeId',steward,run(true,async(req,res,signal)=>{
    if(Object.keys(req.query).length||!nativeStartUuid(req.params.changeId)||!isPortalRecordChange(req.body)||req.body.changeId!==req.params.changeId)throw new PortalRecordError('portal-record-request-invalid',400);
    const value=await changePortalRecord(deps.dataDir,req.params.jobId,req.body,signal,getAuthenticatedActor(req),()=>{
      for(const jobId of [req.params.jobId,...(req.body.plan?[req.body.plan.parentJobId]:[])]){if(!deps.operations)continue;const summary=deps.operations.summary(jobId);
        if(!summary.healthy||!summary.accepting||summary.queued||summary.running||summary.dependencies?.length||summary.items.some(i=>i.record.kind===req.body.kind+'-publication'&&publicationNeedsInspection(i.record)))throw new PortalRecordError('portal-record-operation-inspection-required');}
    },entry=>deps.audit.recordEvent({jobId:req.params.jobId,eventType:'portal.record.target.changed',payload:{changeId:entry.request.changeId,kind:entry.request.kind,recordId:entry.request.plan?.target.recordId??null,
      predecessorJobId:entry.request.plan?.parentJobId??null,requestSha256:entry.requestSha256,actor:entry.request.actor,rationale:entry.request.rationale,verifiedActor:entry.verifiedActor??null}}));
    if(!res.destroyed)res.json(value);
  }));
  app.get('/api/jobs/:jobId/portal-records/requests/:changeId',steward,run(false,async(req,res,signal,dir)=>{
    if(!nativeStartUuid(req.params.changeId)||Object.keys(req.query).length!==1||!preservationHash(req.query.requestSha256))throw new PortalRecordError('portal-record-query-invalid',400);
    const value=await withMetadataLock(dir,async()=>{const loaded=await readPortalRecordState(dir,signal),entry=loaded.state.entries.find(e=>e.request.changeId===req.params.changeId)??null;
      if(entry&&entry.requestSha256!==req.query.requestSha256)throw new PortalRecordError('portal-record-change-conflict');return {schemaVersion:'sodpub-portal-record-request-observation-1',jobId:req.params.jobId,observedAt:new Date().toISOString(),revision:loaded.revision,
        changeId:req.params.changeId,requestSha256:req.query.requestSha256,committed:!!entry,entryRevision:entry?.revision??null};});if(!res.destroyed)res.json(value);
  }));
  app.get('/api/jobs/:jobId/portal-records/history',steward,run(false,async(req,res,signal,dir)=>{
    if(Object.keys(req.query).length!==1||!preservationHash(req.query.revision))throw new PortalRecordError('portal-record-query-invalid',400);
    const value=await withMetadataLock(dir,async()=>{const loaded=await readPortalRecordState(dir,signal);if(loaded.revision!==req.query.revision)throw new PortalRecordError('portal-record-selection-changed');
      return {bytes:loaded.bytes,sha256:hash(loaded.bytes),revision:loaded.revision};});
    if(!res.destroyed)res.set({'Content-Type':'application/json','Content-Length':String(value.bytes.length),'Content-Disposition':`attachment; filename="sodpub-portal-records-${req.params.jobId}-${value.sha256}.json"`,
      'X-SODPUB-Record-Revision':value.revision,'X-SODPUB-SHA256':value.sha256,'Access-Control-Expose-Headers':'Content-Length, Content-Disposition, X-SODPUB-Record-Revision, X-SODPUB-SHA256'}).send(value.bytes);
  }));
}
