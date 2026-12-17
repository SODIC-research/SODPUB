import {useEffect,useRef,useState} from 'react';
import {PORTAL_RECORD_LIMITS as limits,isPortalRecordPlan,isPortalRecordChange,isPortalRecordObservation,isPortalRecordState,portalRecordPlanContent,portalRecordChangeContent,portalRecordInitialContent,verifyPortalRecordHistory,
  type PortalRecordPlan,type PortalRecordChange,type PortalRecordObservation,type PortalRecordKind} from '../../../../packages/core/src/portalRecordTargets.js';
import {preservationHash} from '../../../../packages/core/src/installationPreservationProtocol.js';
import {ActorInput,useActorState,useAuthenticatedIdentity} from '../authentication.js';
import {readApiJsonBody} from '../apiJsonRead.js';
import {digestArchivalBytes,saveArchivalBytes} from './archivalDownload.js';
import {readWorkbenchDraftBytes} from './workbenchDraftClient.js';
import type {TFunction,TranslationKey} from '../i18n.js';
type Pending={jobId:string;request:PortalRecordChange;requestSha256:string};
const digest=(text:string)=>digestArchivalBytes(new TextEncoder().encode(text));
export default function PortalRecordTargets({jobBase,headers,refreshKey,disabled,onDirtyChange,onBusyChange,onChanged,t}:{jobBase:string;headers:Record<string,string>;refreshKey:string|number;disabled:boolean;onDirtyChange:(v:boolean)=>void;onBusyChange:(v:boolean)=>void;onChanged:()=>void;t:TFunction}){
  const text=(key:string)=>t(('portalRecords.'+key) as TranslationKey),jobId=jobBase.split('/').at(-1)!,principal=useAuthenticatedIdentity();
  const allowed=!principal||principal.roles.some(r=>r==='data-steward'||r==='admin'),scope=JSON.stringify([jobBase,headers,principal?.principalId,principal?.roles]);
  const storageKey='sodpub-portal-record-intent:'+JSON.stringify([jobBase,principal?.principalId??'installation']);
  const [kind,setKind]=useState<PortalRecordKind>('ckan'),[attempt,setAttempt]=useState(''),[actor,setActor]=useActorState(),[rationale,setRationale]=useState('');
  const [snapshot,setSnapshot]=useState<{scope:string;value:PortalRecordObservation}|null>(null),[planned,setPlan]=useState<{scope:string;input:string;value:PortalRecordPlan}|null>(null);
  const inputKey=JSON.stringify([kind,attempt,actor,rationale]),view=snapshot?.scope===scope?snapshot.value:null,plan=planned?.scope===scope&&planned.value.target.kind===kind?planned.value:null;
  const [dirty,setDirty]=useState(false),[confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false),[notice,setNotice]=useState<string|null>(null),[damaged,setDamaged]=useState(false);
  const [retained,setPending]=useState<{scope:string;value:Pending}|null>(null),pending=retained?.scope===scope?retained.value:null;
  const active=useRef<AbortController|null>(null),mounted=useRef(false),creating=useRef(false),live=useRef({scope,refreshKey,inputKey,disabled,allowed}),callbacks=useRef({onBusyChange,onChanged});
  live.current={scope,refreshKey,inputKey,disabled,allowed};callbacks.current={onBusyChange,onChanged};
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;if(active.current){active.current.abort();callbacks.current.onBusyChange(false);}};},[]);
  useEffect(()=>{if(active.current){active.current.abort();active.current=null;onBusyChange(false);}setSnapshot(null);setPlan(null);setConfirmed(false);setDirty(false);setRationale('');setNotice(null);setPending(null);setDamaged(false);setBusy(false);
    try{const raw=sessionStorage.getItem(storageKey);if(!raw)return;if(new TextEncoder().encode(raw).length>limits.requestBytes+1024)throw new Error();const value=JSON.parse(raw) as Pending;
      if(Object.keys(value).length!==3||value.jobId!==jobId||!isPortalRecordChange(value.request)||!preservationHash(value.requestSha256))throw new Error();setPending({scope,value});
    }catch{setDamaged(true);setNotice('storage');}
  },[scope,storageKey]);
  useEffect(()=>{setSnapshot(null);setPlan(null);setConfirmed(false);},[refreshKey]);
  useEffect(()=>{setConfirmed(false);},[inputKey]);
  useEffect(()=>{onDirtyChange(dirty||!!pending||damaged);return()=>onDirtyChange(false);},[dirty,pending,damaged,onDirtyChange]);
  const begin=()=>{if(active.current||live.current.disabled||!live.current.allowed||live.current.scope!==scope||live.current.refreshKey!==refreshKey)return null;const c=new AbortController();active.current=c;setBusy(true);onBusyChange(true);setNotice(null);return{c,signal:AbortSignal.any([c.signal,AbortSignal.timeout(limits.deadlineMs)])};};
  const current=(c:AbortController)=>mounted.current&&active.current===c&&!c.signal.aborted&&live.current.scope===scope&&live.current.refreshKey===refreshKey;
  const finish=(c:AbortController)=>{if(active.current!==c)return;active.current=null;callbacks.current.onBusyChange(false);if(mounted.current)setBusy(false);};
  const checked=async(response:Response,signal:AbortSignal)=>{const v:unknown=await readApiJsonBody(response,signal,limits.responseBytes);if(!isPortalRecordObservation(v)||v.jobId!==jobId||(v.changes?v.recent[0].revision!==v.revision:await digest(portalRecordInitialContent(jobId))!==v.revision))throw new Error();return v;};
  const load=async(preview:boolean)=>{const op=begin();if(!op)return;const{c,signal}=op;setConfirmed(false);
    try{const value=await checked(await fetch(jobBase+'/portal-records',{headers,signal,cache:'no-store',redirect:'error'}),signal);
      if(!current(c))return;setSnapshot({scope,value});
      if(preview){const response=await fetch(jobBase+'/portal-records/preview?kind='+kind+(attempt.trim()?'&attemptId='+encodeURIComponent(attempt.trim()):''),{headers,signal,cache:'no-store',redirect:'error'});
        const p:unknown=await readApiJsonBody(response,signal,limits.planBytes);if(!isPortalRecordPlan(p)||p.jobId!==jobId||p.target.kind!==kind||p.selectionRevision!==value.revision||await digest(portalRecordPlanContent(p))!==p.revision
          ||new TextEncoder().encode(p.baseline.body).length!==p.baseline.bytes||await digest(p.baseline.body)!==p.baseline.sha256)throw new Error();
        signal.throwIfAborted();if(current(c))setPlan({scope,input:JSON.stringify([kind,attempt]),value:p});
      }
    }catch{if(current(c))setNotice('readFailed');}finally{finish(c);}
  };
  const forget=()=>{sessionStorage.removeItem(storageKey);setPending(null);setDamaged(false);};
  const send=async(value:Pending)=>{const op=begin();if(!op)return;const{c,signal}=op;setConfirmed(false);
    try{if(value.jobId!==jobId||!isPortalRecordChange(value.request)||await digest(portalRecordChangeContent(value.request))!==value.requestSha256)throw new Error();signal.throwIfAborted();if(!current(c))return;
      try{sessionStorage.setItem(storageKey,JSON.stringify(value));}catch{setDamaged(true);throw new Error();}setPending({scope,value});
      const response=await fetch(jobBase+'/portal-records/'+value.request.changeId,{method:'PUT',headers:{...headers,'Content-Type':'application/json'},signal,cache:'no-store',redirect:'error',body:JSON.stringify(value.request)});
      const result=await checked(response,signal);if(!result.result||result.result.changeId!==value.request.changeId||result.result.requestSha256!==value.requestSha256)throw new Error();
      signal.throwIfAborted();if(!current(c))return;setSnapshot({scope,value:result});forget();setPlan(null);setDirty(false);setRationale('');setNotice(result.result.auditRecorded===false?'auditMissing':'saved');callbacks.current.onChanged();
    }catch{if(current(c))setNotice('unknown');}finally{finish(c);}
  };
  const save=async(own:boolean)=>{if(creating.current||!view||!confirmed||pending||damaged||!actor.trim()||!rationale.trim()||!own&&(!plan||planned?.input!==JSON.stringify([kind,attempt])||plan.selectionRevision!==view.revision))return;
    creating.current=true;const key=inputKey;
    try{const request:PortalRecordChange={schemaVersion:'sodpub-portal-record-change-1',changeId:crypto.randomUUID(),kind,expectedRevision:view.revision,plan:own?null:plan!,actor:actor.trim(),rationale:rationale.trim(),confirmed:true};
      const value={jobId,request,requestSha256:await digest(portalRecordChangeContent(request))};if(mounted.current&&live.current.scope===scope&&live.current.refreshKey===refreshKey&&live.current.inputKey===key)await send(value);
    }catch{if(mounted.current&&live.current.scope===scope)setNotice('unknown');}finally{creating.current=false;}
  };
  const inspect=async()=>{if(!pending)return;const op=begin();if(!op)return;const{c,signal}=op;
    try{if(await digest(portalRecordChangeContent(pending.request))!==pending.requestSha256)throw new Error();const response=await fetch(`${jobBase}/portal-records/requests/${pending.request.changeId}?requestSha256=${pending.requestSha256}`,{headers,signal,cache:'no-store',redirect:'error'});
      const v=await readApiJsonBody<any>(response,signal,4096);if(v?.schemaVersion!=='sodpub-portal-record-request-observation-1'||v.jobId!==jobId||v.changeId!==pending.request.changeId||v.requestSha256!==pending.requestSha256||typeof v.committed!=='boolean'||!preservationHash(v.revision)||v.committed&&!preservationHash(v.entryRevision))throw new Error();
      signal.throwIfAborted();if(!current(c))return;if(v.committed){forget();setDirty(false);setPlan(null);setNotice('historical');callbacks.current.onChanged();}else setNotice('absent');
    }catch{if(current(c))setNotice('readFailed');}finally{finish(c);}
  };
  const download=async()=>{if(!view||!window.confirm(text('private')))return;const op=begin();if(!op)return;const{c,signal}=op;
    try{const response=await fetch(jobBase+'/portal-records/history?revision='+view.revision,{headers,signal,cache:'no-store',redirect:'error'}),sha=response.headers.get('X-SODPUB-SHA256'),length=response.headers.get('Content-Length');
      if(!preservationHash(sha)||response.headers.get('X-SODPUB-Record-Revision')!==view.revision||!length||!/^[1-9][0-9]*$/.test(length)||Number(length)>limits.stateBytes||response.headers.get('Content-Type')?.split(';')[0].trim()!=='application/json'){await response.body?.cancel().catch(()=>undefined);throw new Error();}
      const bytes=await readWorkbenchDraftBytes(response,limits.stateBytes,signal),state:unknown=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
      if(bytes.length!==Number(length)||await digestArchivalBytes(bytes)!==sha||!isPortalRecordState(state)||state.jobId!==jobId)throw new Error();const revision=await verifyPortalRecordHistory(state,digest,()=>signal.throwIfAborted());
      if(revision!==view.revision)throw new Error();signal.throwIfAborted();if(current(c))saveArchivalBytes(bytes,`sodpub-portal-records-${jobId}-${sha}.json`,'application/json');
    }catch{if(current(c))setNotice('readFailed');}finally{finish(c);}
  };
  return <article className="insightCard publicationEditor"><h3>{text('title')}</h3><p>{text('scope')}</p><p className="muted">{text('limits')}</p>
    <div className="buttonRow"><button type="button" className="secondaryAction" disabled={disabled||busy||!allowed} onClick={()=>void load(false)}>{text('load')}</button>
      {view&&<button type="button" className="ghostAction" disabled={disabled||busy} onClick={()=>void download()}>{text('download')}</button>}</div>
    {notice&&<p role="status">{text(notice)}</p>}{busy&&<p role="status">{text('working')}</p>}{!allowed&&<p>{text('denied')}</p>}
    {view&&<p>{text('selection')}: CKAN <code>{view.choices.ckan?.recordId??text('own')}</code> · piveau <code>{view.choices.piveau?.recordId??text('own')}</code>. {text('selectionScope')}</p>}
    {pending&&<section><h4>{text('pending')}</h4><code>{pending.request.changeId}</code><p>{text('pendingScope')}</p><div className="buttonRow">
      <button type="button" className="secondaryAction" disabled={disabled||busy} onClick={()=>void inspect()}>{text('inspect')}</button>
      <button type="button" className="ghostAction" disabled={disabled||busy} onClick={()=>void send(pending)}>{text('resend')}</button></div></section>}
    {(pending||damaged)&&<button type="button" className="ghostAction" disabled={disabled||busy} onClick={()=>{if(window.confirm(text('forgetConfirm'))){try{forget();setNotice(null);}catch{setNotice('storage');}}}}>{text('forget')}</button>}
    <fieldset disabled={disabled||busy||!allowed||!!pending||damaged}>
      <div className="publicationFields"><label>{text('kind')}<select value={kind} onChange={e=>{setKind(e.target.value as PortalRecordKind);setPlan(null);setDirty(true);}}><option value="ckan">CKAN</option><option value="piveau">piveau</option></select></label>
        <label>{text('attempt')}<input value={attempt} maxLength={36} onChange={e=>{setAttempt(e.target.value);setDirty(true);}}/></label></div>
      <p>{text('attemptHelp')}</p><button type="button" className="secondaryAction" onClick={()=>void load(true)}>{text('preview')}</button>
      {plan&&<section><dl><dt>{text('parent')}</dt><dd><code>{plan.parentJobId}</code></dd><dt>{text('target')}</dt><dd>{plan.target.url} · {plan.target.scope}</dd>
        <dt>{text('record')}</dt><dd><code>{plan.target.recordId}</code></dd><dt>{text('attemptChosen')}</dt><dd><code>{plan.attemptId}</code></dd><dt>{text('owner')}</dt><dd><code>{plan.baseline.ownerJobId}</code></dd></dl>
        <details><summary>{text('baseline')}</summary><p>SHA-256: <code>{plan.baseline.sha256}</code> · {plan.baseline.bytes} bytes</p><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',maxHeight:'20rem',overflow:'auto'}}>{plan.baseline.body}</pre></details>
        <p>{text('baselineScope')}</p></section>}
      <div className="publicationFields"><label>{text('actor')}<ActorInput maxLength={200} value={actor} onChange={e=>{setActor(e.target.value);setDirty(true);}}/></label>
        <label>{text('rationale')}<input maxLength={2000} value={rationale} onChange={e=>{setRationale(e.target.value);setDirty(true);}}/></label></div>
      <label><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>{text('confirm')}</label>
      <div className="buttonRow"><button type="button" className="primaryAction" disabled={!confirmed||!view||!plan||planned?.input!==JSON.stringify([kind,attempt])||plan.selectionRevision!==view.revision||!actor.trim()||!rationale.trim()} onClick={()=>void save(false)}>{text('save')}</button>
        <button type="button" className="ghostAction" disabled={!confirmed||!view||!actor.trim()||!rationale.trim()} onClick={()=>void save(true)}>{text('resetOwn')}</button>
        <button type="button" className="ghostAction" onClick={()=>{setDirty(false);setPlan(null);setConfirmed(false);setAttempt('');setRationale('');}}>{text('discard')}</button></div>
    </fieldset></article>;
}
