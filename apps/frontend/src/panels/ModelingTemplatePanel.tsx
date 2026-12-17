import {useEffect,useMemo,useRef,useState} from 'react';
import {MODELING_TEMPLATE_LIMITS as limits,createModelingTemplate,isModelingTemplate,modelingTemplateColumns,modelingTemplateIdentities,suggestModelingColumns,applyModelingTemplate,projectModelingInput,isModelingAdoptionNote,
  type ModelingTemplate,type ModelingTemplateContext,type ModelingTemplateSelection,type ModelingIdentityPath} from '../../../../packages/core/src/modelingTemplates.js';
import type {ModelingDraftData,ModelingDraftKind,RowModelDraftData} from '../../../../packages/core/src/modelingDrafts.js';
import {WORKBENCH_DRAFT_LIMITS,type WorkbenchDraftObservation,type WorkbenchDraftOwner} from '../../../../packages/core/src/workbenchDrafts.js';
import {useAuthenticatedIdentity} from '../authentication.js';
import {fetchApiJson} from '../apiJsonRead.js';
import {digestArchivalBytes,saveArchivalBytes} from './archivalDownload.js';
import type {TFunction,TranslationKey} from '../i18n.js';
import AuthoringTemplateSourcePicker from './AuthoringTemplateSourcePicker.js';
import {readSavedModelingTemplate} from './modelingTemplateSource.js';

type Candidate={template:ModelingTemplate;bytes:number;sha256:string;base64:string;name:string;acquiredFrom:'file'|'saved-draft'};
const base64=(bytes:Uint8Array)=>{let value='';for(let i=0;i<bytes.length;i+=16384)value+=String.fromCharCode(...bytes.subarray(i,i+16384));return btoa(value);};
export default function ModelingTemplatePanel({jobBase,kind,data,context,contextRevision,headers,disabled,onBusyChange,onRestore,t}:{jobBase:string;kind:ModelingDraftKind;data:ModelingDraftData;context:ModelingTemplateContext;contextRevision:string;headers:Record<string,string>;disabled:boolean;
  onBusyChange:(busy:boolean)=>void;onRestore:(value:ModelingDraftData)=>void|boolean;t:TFunction}){
  const text=(key:string)=>t(('modelTemplate.'+key) as TranslationKey),principal=useAuthenticatedIdentity(),jobId=jobBase.split('/').at(-1)!;
  const allowed=!principal||principal.roles.some(r=>r==='data-steward'||r==='admin'),scope=JSON.stringify([jobBase,kind,contextRevision,headers,principal?.principalId,principal?.roles,context]);
  const [candidate,setCandidate]=useState<Candidate|null>(null),[assignments,setAssignments]=useState<Record<number,number|null>>({}),[classKey,setClassKey]=useState('');
  const [showSources,setShowSources]=useState(false),[sourceId,setSourceId]=useState<string|null>(null);
  const sourceLocation=/^(.*)\/api\/jobs\/([a-f0-9-]{36})$/i.exec(jobBase);
  const [identities,setIdentities]=useState<Partial<Record<ModelingIdentityPath,string>>>({}),[confirmed,setConfirmed]=useState(false),[query,setQuery]=useState(''),[page,setPage]=useState(0);
  const [busy,setBusy]=useState(false),[notice,setNotice]=useState<string|null>(null),[note,setNote]=useState<{bytes:Uint8Array;sha256:string}|null>(null);
  const active=useRef<AbortController|null>(null),mounted=useRef(false),callbacks=useRef({onBusyChange,onRestore}),inputKey=JSON.stringify(data);
  const refs=candidate?modelingTemplateColumns(kind,candidate.template.data):[],identityFields=candidate?modelingTemplateIdentities(kind,candidate.template.data):[];
  const selection:ModelingTemplateSelection={pairs:refs.map(source=>({source,target:assignments[source]??-1})),classKey:kind==='row-model'&&(candidate?.template.data as RowModelDraftData|undefined)?.classKey?classKey:null,
    identities:identityFields.map(({path})=>({path,value:identities[path]??''}))};
  const selectionKey=JSON.stringify(selection),live=useRef({scope,inputKey,selectionKey,disabled,allowed});live.current={scope,inputKey,selectionKey,disabled,allowed};callbacks.current={onBusyChange,onRestore};
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;if(active.current){active.current.abort();callbacks.current.onBusyChange(false);}};},[]);
  useEffect(()=>{if(active.current){active.current.abort();active.current=null;callbacks.current.onBusyChange(false);}setBusy(false);setCandidate(null);setAssignments({});setIdentities({});setClassKey('');setConfirmed(false);setNote(null);setNotice(null);setQuery('');setPage(0);setShowSources(false);setSourceId(null);},[scope]);
  useEffect(()=>{setConfirmed(false);},[inputKey,selectionKey]);
  const begin=()=>{if(active.current||live.current.disabled||!live.current.allowed||live.current.scope!==scope)return null;const c=new AbortController();active.current=c;setBusy(true);callbacks.current.onBusyChange(true);setNotice(null);return {c,signal:AbortSignal.any([c.signal,AbortSignal.timeout(limits.deadlineMs)])};};
  const current=(c:AbortController,signal:AbortSignal,input=inputKey,selected?:string)=>mounted.current&&active.current===c&&!signal.aborted&&live.current.scope===scope&&live.current.inputKey===input&&(selected===undefined||live.current.selectionKey===selected);
  const finish=(c:AbortController)=>{if(active.current!==c)return;active.current=null;callbacks.current.onBusyChange(false);if(mounted.current)setBusy(false);};
  const preview=useMemo(()=>{if(!candidate)return null;try{return applyModelingTemplate(candidate.template,context,selection,jobId);}catch{return null;}},[candidate,context,selectionKey,jobId]);
  const exportFile=async()=>{if(!window.confirm(text('private')))return;const op=begin();if(!op)return;const{c,signal}=op;
    try{const template=createModelingTemplate(kind,data,context.columns,{jobId,contextRevision}),bytes=new TextEncoder().encode(JSON.stringify(template,null,2)+'\n');if(bytes.length>limits.fileBytes)throw new Error();const sha=await digestArchivalBytes(bytes);
      if(current(c,signal))saveArchivalBytes(bytes,`sodpub-modeling-${kind}-${jobId}-${sha}.json`,'application/json');
    }catch{if(current(c,signal))setNotice('failed');}finally{finish(c);}
  };
  const stage=async(bytes:Uint8Array,name:string,acquiredFrom:Candidate['acquiredFrom'],c:AbortController,signal:AbortSignal)=>{
    if(!bytes.length||bytes.length>limits.fileBytes)throw new Error();const value:unknown=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
    if(!isModelingTemplate(value)||value.kind!==kind)throw new Error();const sha=await digestArchivalBytes(bytes);if(!current(c,signal))return false;
    const pairs=suggestModelingColumns(value.columns,context.columns,modelingTemplateColumns(kind,value.data));setAssignments(Object.fromEntries(pairs.map(p=>[p.source,p.target])));setIdentities({});setClassKey('');setPage(0);setQuery('');setCandidate({template:value,bytes:bytes.length,sha256:sha,base64:base64(bytes),name,acquiredFrom});setNotice('loaded');return true;
  };
  const loadSource=async(sourceJobId:string)=>{if(!sourceLocation)return;const op=begin();if(!op)return;const{c,signal}=op;setConfirmed(false);setNote(null);setCandidate(null);setSourceId(null);
    try{const owner:WorkbenchDraftOwner=principal?{scope:'personal-account',id:principal.principalId}:{scope:'installation-shared',id:'installation'};
      const source=await readSavedModelingTemplate(sourceLocation[1],sourceJobId,jobId,kind,owner,headers,signal);
      if(await stage(source.bytes,source.name,'saved-draft',c,signal)){setSourceId(sourceJobId);setShowSources(false);}
    }catch{if(mounted.current&&active.current===c&&live.current.scope===scope&&live.current.inputKey===inputKey&&!c.signal.aborted)setNotice('savedSourceError');}finally{finish(c);}
  };
  const loadFile=async(file:File)=>{const op=begin();if(!op)return;const{c,signal}=op;setConfirmed(false);setNote(null);setCandidate(null);setSourceId(null);
    try{if(!file.size||file.size>limits.fileBytes)throw new Error();const bytes=new Uint8Array(await file.arrayBuffer());if(bytes.length!==file.size)throw new Error();
      if(await stage(bytes,file.name,'file',c,signal))setShowSources(false);
    }catch{if(current(c,signal))setNotice('failed');}finally{finish(c);}
  };
  const adopt=async()=>{if(!candidate||!preview||!confirmed)return;const op=begin();if(!op)return;const{c,signal}=op;const selected=selectionKey;setConfirmed(false);
    try{const latest=await fetchApiJson<WorkbenchDraftObservation>(jobBase+'/drafts/'+kind,headers,signal,WORKBENCH_DRAFT_LIMITS.recordBytes);
      if(latest?.schemaVersion!=='sodpub-workbench-draft-observation-1'||latest.jobId!==jobId||latest.kind!==kind||!latest.context?.available||!latest.context.editable||latest.context.revision!==contextRevision
        ||(principal?latest.owner?.scope!=='personal-account'||latest.owner.id!==principal.principalId:latest.owner?.scope!=='installation-shared'||latest.owner.id!=='installation'))throw new Error();
      const value=structuredClone(preview),observation={schemaVersion:'sodpub-modeling-adoption-local-copy-1',observedAt:new Date().toISOString(),source:{file:{bytes:candidate.bytes,sha256:candidate.sha256,base64:candidate.base64},template:candidate.template},
        target:{jobId,contextRevision,context:structuredClone(context)},selection:structuredClone(selection),before:projectModelingInput(data),after:projectModelingInput(value),scope:'editor-input-only-not-save-validation-approval-or-lineage'};
      const bytes=new TextEncoder().encode(JSON.stringify(observation,null,2)+'\n');if(bytes.length>limits.noteBytes||!isModelingAdoptionNote(observation))throw new Error();const sha=await digestArchivalBytes(bytes);
      if(!current(c,signal,inputKey,selected))return;value.actor=data.actor;value.rationale='';if(callbacks.current.onRestore(value)===false)throw new Error();setNote({bytes,sha256:sha});setNotice('adopted');
    }catch{if(current(c,signal))setNotice('failed');}finally{finish(c);}
  };
  const count=Math.max(1,Math.ceil(refs.length/25)),shown=refs.slice(page*25,page*25+25),search=query.toLocaleLowerCase();
  const targetOptions=context.columns.map((name,index)=>({name,index})).filter(c=>!query||c.name.toLocaleLowerCase().includes(search)||String(c.index+1)===query).slice(0,50);
  const originalClass=kind==='row-model'&&(candidate?.template.data as RowModelDraftData|undefined)?.classKey?JSON.parse((candidate!.template.data as RowModelDraftData).classKey)[1] as string:null;
  return <details className="serverDraftPanel"><summary>{text('title')}</summary><p>{text('scope')}</p><p>{text('limits')}</p>
    <div className="buttonRow"><button type="button" className="ghostAction" disabled={disabled||busy||!allowed} onClick={()=>void exportFile()}>{text('export')}</button>
      {sourceLocation&&<button type="button" className="secondaryAction" disabled={disabled||busy||!allowed} aria-expanded={showSources}
        onClick={()=>setShowSources(value=>!value)}>{text(showSources?'closeSources':'chooseSavedSource')}</button>}
      <label>{text('load')}<input type="file" accept="application/json,.json" disabled={disabled||busy||!allowed} onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void loadFile(file);}}/></label></div>
    {showSources&&sourceLocation&&<AuthoringTemplateSourcePicker key={scope} apiBase={sourceLocation[1]} headers={headers} selectedId={sourceId}
      busy={disabled||busy||!allowed} onSelect={id=>void loadSource(id)} t={t} help={text('savedSourceHelp')}/>}
    {busy&&<p role="status">{text('busy')} <button type="button" className="ghostAction" onClick={()=>{const c=active.current;if(c){c.abort();finish(c);}}}>{text('cancel')}</button></p>}{notice&&<p role="status">{text(notice)}</p>}
    {candidate&&<fieldset disabled={disabled||busy||!allowed}><p><strong>{candidate.name}</strong></p><p>{text('origin')}: <code>{candidate.template.origin.jobId}</code> · <code>{candidate.template.origin.contextRevision}</code></p>
      {candidate.acquiredFrom==='saved-draft'&&<p>{text('savedSourceScope')}</p>}
      <label>{text('search')}<input value={query} onChange={e=>setQuery(e.target.value)} maxLength={4096}/></label><p>{text('pairsHelp')}</p>
      {shown.map(source=>{const assigned=assignments[source],options=[...targetOptions];if(assigned!==null&&assigned!==undefined&&!options.some(o=>o.index===assigned))options.unshift({index:assigned,name:context.columns[assigned]});return <label key={source} style={{display:'block'}}>{source+1}: {candidate.template.columns[source]} → <select value={assigned??''} onChange={e=>setAssignments(previous=>({...previous,[source]:e.target.value===''?null:Number(e.target.value)}))}><option value="">—</option>{options.map(o=><option key={o.index} value={o.index}>{o.index+1}: {o.name}</option>)}</select></label>;})}
      {refs.length>25&&<div className="buttonRow"><button type="button" className="ghostAction" disabled={!page} onClick={()=>setPage(p=>p-1)}>←</button><span>{page+1} / {count}</span><button type="button" className="ghostAction" disabled={page+1>=count} onClick={()=>setPage(p=>p+1)}>→</button></div>}
      {originalClass&&<label>{text('class')} <code>{originalClass}</code><select value={classKey} onChange={e=>setClassKey(e.target.value)}><option value="">—</option>{context.classes?.filter(c=>c.iri===originalClass).map(c=><option key={JSON.stringify([c.importId,c.iri])} value={JSON.stringify([c.importId,c.iri])}>{c.iri} · {c.importId}</option>)}</select></label>}
      {!!identityFields.length&&<p>{text('identityHelp')}</p>}{identityFields.map(field=><label key={field.path} style={{display:'block'}}>{text('identity.'+field.path)}: <code>{field.source||'—'}</code><input value={identities[field.path]??''} maxLength={2000} onChange={e=>setIdentities(p=>({...p,[field.path]:e.target.value}))}/></label>)}
      <details><summary>{text('sourceInput')}</summary><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',maxHeight:'20rem',overflow:'auto'}}>{JSON.stringify(candidate.template.data,null,2)}</pre></details>
      {preview?<details><summary>{text('newInput')}</summary><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',maxHeight:'20rem',overflow:'auto'}}>{JSON.stringify(preview,null,2)}</pre></details>:<p>{text('incomplete')}</p>}
      <label><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>{text('confirm')}</label>
      <button type="button" className="primaryAction" disabled={!preview||!confirmed} onClick={()=>void adopt()}>{text('adopt')}</button>
      <button type="button" className="ghostAction" onClick={()=>{setCandidate(null);setConfirmed(false);setNote(null);setNotice(null);}}>{text('discard')}</button>
    </fieldset>}
    {note&&<button type="button" className="ghostAction" disabled={disabled||busy} onClick={()=>{if(window.confirm(text('private')))saveArchivalBytes(note.bytes,`sodpub-modeling-adoption-${jobId}-${note.sha256}.json`,'application/json');}}>{text('downloadNote')}</button>}
  </details>;
}
