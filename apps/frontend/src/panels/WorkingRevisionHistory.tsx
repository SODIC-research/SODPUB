import { useEffect, useRef, useState } from 'react';
import { isWorkingRevisionPage, isWorkingRevisionInspection, type WorkingRevisionPage, type WorkingRevisionInspection } from '../../../../packages/core/src/workingRevisions.js';
import type { TFunction } from '../i18n.js';
import { readWorkbenchDraftBytes } from './workbenchDraftClient.js';
import { saveArchivalBytes } from './archivalDownload.js';

/** Deliberate read-only history/inspection. Opening the panel submits no action or restoration. */
export default function WorkingRevisionHistory({jobBase,headers,disabled,t}:{jobBase:string;headers:Record<string,string>;disabled?:boolean;t:TFunction}) {
  const scope=JSON.stringify([jobBase,headers]),current=useRef(scope),request=useRef<AbortController|null>(null);current.current=scope;
  const [page,setPage]=useState<{scope:string;value:WorkingRevisionPage}|null>(null);
  const [inspection,setInspection]=useState<{scope:string;value:WorkingRevisionInspection;bytes:Uint8Array}|null>(null);
  const [busy,setBusy]=useState(false),[failure,setFailure]=useState<{scope:string}|null>(null);
  useEffect(()=>{request.current?.abort();request.current=null;setBusy(false);return()=>{request.current?.abort();request.current=null;};},[scope]);
  const load=async(attemptId?:string)=>{
    if(disabled||busy)return;
    request.current?.abort();const controller=new AbortController();request.current=controller;
    const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(120000)]);
    const active=()=>current.current===scope&&request.current===controller&&!controller.signal.aborted;
    setBusy(true);setFailure(null);if(attemptId)setInspection(null);
    try {
      const response=await fetch(jobBase+'/working-revisions'+(attemptId?'/'+encodeURIComponent(attemptId):''),{headers,signal,cache:'no-store',redirect:'error'});
      const bytes=await readWorkbenchDraftBytes(response,attemptId?20*1024*1024:2*1024*1024,signal);
      const value:unknown=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
      if(attemptId){if(!isWorkingRevisionInspection(value)||value.record.intent.jobId!==jobBase.split('/').at(-1)||value.record.intent.attemptId!==attemptId)throw new Error('invalid');
        if(active())setInspection({scope,value,bytes});}
      else{if(!isWorkingRevisionPage(value)||value.jobId!==jobBase.split('/').at(-1))throw new Error('invalid');if(active())setPage({scope,value});}
    }catch{if(active())setFailure({scope});}
    finally{if(current.current===scope&&request.current===controller){setBusy(false);request.current=null;}}
  };
  const shown=page?.scope===scope?page.value:null,detail=inspection?.scope===scope?inspection:null;
  return <details onToggle={event=>{if(!event.currentTarget.open)request.current?.abort();}}>
    <summary>{t('workingRevision.title')}</summary><p className="muted">{t('workingRevision.scope')}</p>
    <button type="button" className="secondaryAction" disabled={disabled||busy} onClick={()=>void load()}>{t('workingRevision.load')}</button>
    {busy&&<p role="status">{t('workingRevision.loading')}</p>}
    {failure?.scope===scope&&<p role="alert">{t('workingRevision.failure')}</p>}
    {shown&&<><p>{t('workingRevision.observed')}: <time dateTime={shown.observedAt}>{new Date(shown.observedAt).toLocaleString()}</time></p>
      {shown.issues.length>0&&<p role="alert">{t('workingRevision.issues')}: {shown.issues.length}</p>}
      {shown.issues.length>0&&<ul>{shown.issues.map(issue=><li key={issue.attemptId}><code>{issue.attemptId}</code></li>)}</ul>}
      {!shown.items.length&&<p>{shown.issues.length?t('workingRevision.unavailable'):t('workingRevision.empty')}</p>}
      <ul>{shown.items.map(item=><li key={item.intent.attemptId}><strong>{t(`workingRevision.${item.phase}`)}</strong> · {new Date(item.intent.createdAt).toLocaleString()}
        <p><code>{item.intent.attemptId}</code></p><p>{t(item.effects==='possible'?'workingRevision.effectsPossible':'workingRevision.effectsNotStarted')}</p>
        {item.changes&&<p>{t('workingRevision.changes')}: +{item.changes.added} / ~{item.changes.changed} / −{item.changes.removed}</p>}
        <button type="button" className="secondaryAction" disabled={disabled||busy} onClick={()=>void load(item.intent.attemptId)}>{t('workingRevision.inspect')}</button>
      </li>)}</ul></>}
    {detail&&<section><h4>{t('workingRevision.inspected')}</h4><p><code>{detail.value.record.intent.attemptId}</code></p>
      <p>{t('workingRevision.observed')}: <time dateTime={detail.value.observedAt}>{new Date(detail.value.observedAt).toLocaleString()}</time></p>
      <p>{t('workingRevision.checked')}: {detail.value.verification.checkedBlobs}</p><p className="muted">{t('workingRevision.inspectionScope')}</p>
      {detail.value.record.phase==='incomplete'&&<p role="alert">{t('workingRevision.incomplete')}</p>}
      <button type="button" className="secondaryAction" onClick={()=>{if(current.current===scope)saveArchivalBytes(detail.bytes,'sodpub-working-revision-'+detail.value.record.intent.attemptId+'.json','application/json');}}>{t('workingRevision.download')}</button>
    </section>}
  </details>;
}
