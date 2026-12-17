import {MODELING_DRAFT_KINDS,isModelingDraftData,type ModelingDraftKind,type ModelingDraftData,type RowModelDraftData} from './modelingDrafts.js';
import {workbenchDraftJson} from './workbenchDrafts.js';
import {nativeStartUuid} from './nativeStartProtocol.js';
import {preservationHash} from './installationPreservationProtocol.js';

export const MODELING_TEMPLATE_LIMITS={fileBytes:1024*1024,noteBytes:8*1024*1024,columns:20000,label:4096,references:256,deadlineMs:30000} as const;
export type ModelingTemplateContext={columns:string[];classes?:Array<{importId:string;iri:string}>};
export type ModelingTemplate={schemaVersion:'sodpub-modeling-template-1';kind:ModelingDraftKind;createdAt:string;origin:{jobId:string;contextRevision:string};columns:string[];data:ModelingDraftData};
export type ModelingIdentityPath='prefix'|'definition.key'|'definition.iriPrefix'|'definition.parentKey'|'definition.sourceKey'|'definition.targetKey'|'sourceResourceKey'|'targetResourceKey'|'targetJobId';
export type ModelingTemplateSelection={pairs:Array<{source:number;target:number}>;classKey:string|null;identities:Array<{path:ModelingIdentityPath;value:string}>};
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const exact=(v:Record<string,unknown>,keys:string[])=>Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const bytes=(v:unknown)=>new TextEncoder().encode(JSON.stringify(v)).length;
const validColumns=(v:unknown):v is string[]=>Array.isArray(v)&&v.length>0&&v.length<=MODELING_TEMPLATE_LIMITS.columns&&v.every(c=>typeof c==='string'&&c.length<=MODELING_TEMPLATE_LIMITS.label);
export function projectModelingInput(data:ModelingDraftData):ModelingDraftData{return {...structuredClone(data),actor:'',rationale:''};}
export function isModelingTemplateContext(v:unknown):v is ModelingTemplateContext{
  return object(v)&&Object.keys(v).every(k=>['columns','classes'].includes(k))&&validColumns(v.columns)
    &&(v.classes===undefined||Array.isArray(v.classes)&&v.classes.length<=20000&&v.classes.every(c=>object(c)&&exact(c,['importId','iri'])&&typeof c.importId==='string'&&c.importId.length<=4096&&typeof c.iri==='string'&&c.iri.length<=4096));
}
/** Only known column-bearing fields in the six checked input shapes are visited. Values/ranges/IRIs remain lexical. */
function visitColumns(value:unknown,replace:(index:number)=>number,key=''):unknown{
  const one=(v:unknown)=>typeof v==='number'&&Number.isInteger(v)?v<0?v:replace(v):typeof v==='string'&&/^(0|[1-9][0-9]*)$/.test(v)?String(replace(Number(v))):v;
  if(key==='column'||key==='columnIndex')return one(value);
  if(['columns','additionalColumns','components','columnIndices'].includes(key)&&Array.isArray(value))return value.map(one);
  if(Array.isArray(value))return value.map(v=>visitColumns(v,replace));
  if(object(value))return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,visitColumns(v,replace,k)]));
  return value;
}
export function modelingTemplateColumns(kind:ModelingDraftKind,data:ModelingDraftData):number[]{
  if(!isModelingDraftData(kind,data))throw new Error('modeling-template-input-invalid');const found=new Set<number>();visitColumns(data,n=>{found.add(n);return n;});
  if(found.size>MODELING_TEMPLATE_LIMITS.references)throw new Error('modeling-template-reference-limit');return [...found].sort((a,b)=>a-b);
}
export function modelingTemplateIdentities(kind:ModelingDraftKind,data:ModelingDraftData):Array<{path:ModelingIdentityPath;source:string}>{
  const v=data as unknown as Record<string,unknown>,d=v.definition as Record<string,unknown>|undefined;
  if(kind==='row-model')return [{path:'prefix',source:String(v.prefix)}];
  if(kind==='child-model'||kind==='child-relation')return [
    {path:'definition.key' as const,source:String(d!.key)},...(kind==='child-model'?[{path:'definition.iriPrefix' as const,source:String(d!.iriPrefix)}]:[]),
    ...(['parentKey','sourceKey','targetKey'] as const).filter(k=>typeof d![k]==='string'&&d![k]!=='').map(k=>({path:('definition.'+k) as ModelingIdentityPath,source:String(d![k])}))];
  if(kind==='target-relation')return [{path:'targetJobId',source:String(v.targetJobId)},...(['sourceResourceKey','targetResourceKey'] as const).filter(k=>v[k]!=='').map(k=>({path:k,source:String(v[k])}))];
  return [];
}
export function isModelingTemplate(v:unknown):v is ModelingTemplate{
  if(!object(v)||!exact(v,['schemaVersion','kind','createdAt','origin','columns','data'])||v.schemaVersion!=='sodpub-modeling-template-1'||!MODELING_DRAFT_KINDS.includes(v.kind as ModelingDraftKind)
    ||typeof v.createdAt!=='string'||v.createdAt.length>40||!Number.isFinite(Date.parse(v.createdAt))||!object(v.origin)||!exact(v.origin,['jobId','contextRevision'])||!nativeStartUuid(v.origin.jobId)||!preservationHash(v.origin.contextRevision)
    ||!validColumns(v.columns)||!isModelingDraftData(v.kind as ModelingDraftKind,v.data,v.columns.length)||v.data.actor!==''||v.data.rationale!==''||bytes(v)>MODELING_TEMPLATE_LIMITS.fileBytes)return false;
  if('editingKey'in v.data&&v.data.editingKey!=='')return false;
  const count=v.columns.length;return modelingTemplateColumns(v.kind as ModelingDraftKind,v.data).every(i=>i<count);
}
export function createModelingTemplate(kind:ModelingDraftKind,data:ModelingDraftData,columns:string[],origin:ModelingTemplate['origin']):ModelingTemplate{
  const input=projectModelingInput(data);if('editingKey'in input)input.editingKey='';
  const value:ModelingTemplate={schemaVersion:'sodpub-modeling-template-1',kind,createdAt:new Date().toISOString(),origin,columns:[...columns],data:input};
  if(!isModelingTemplate(value))throw new Error('modeling-template-input-invalid');return value;
}
export function suggestModelingColumns(source:string[],target:string[],referenced:number[]){
  const positions=(columns:string[])=>{const m=new Map<string,number[]>();columns.forEach((name,i)=>{const list=m.get(name)??[];list.push(i);m.set(name,list);});return m;},a=positions(source),b=positions(target);
  return referenced.map(sourceIndex=>{const name=source[sourceIndex],hits=b.get(name);return {source:sourceIndex,target:name&&a.get(name)?.length===1&&hits?.length===1?hits[0]:null};});
}
export function applyModelingTemplate(template:ModelingTemplate,target:ModelingTemplateContext,selection:ModelingTemplateSelection,targetJobId:string):ModelingDraftData{
  if(!isModelingTemplate(template)||!isModelingTemplateContext(target)||!nativeStartUuid(targetJobId)||!object(selection)||!exact(selection,['pairs','classKey','identities'])||!Array.isArray(selection.pairs)||!Array.isArray(selection.identities))throw new Error('modeling-template-selection-invalid');
  const refs=modelingTemplateColumns(template.kind,template.data),pairs=selection.pairs;
  if(pairs.length!==refs.length||new Set(pairs.map(p=>p?.source)).size!==pairs.length||new Set(pairs.map(p=>p?.target)).size!==pairs.length
    ||!pairs.every(p=>object(p)&&exact(p,['source','target'])&&refs.includes(p.source as number)&&Number.isSafeInteger(p.target)&&Number(p.target)>=0&&Number(p.target)<target.columns.length))throw new Error('modeling-template-column-bindings-required');
  const mapped=new Map(pairs.map(p=>[p.source,p.target]));const result=visitColumns(template.data,i=>{const n=mapped.get(i);if(n===undefined)throw new Error('modeling-template-column-bindings-required');return n;}) as ModelingDraftData;
  if(template.kind==='row-model'){
    const row=result as RowModelDraftData;
    if(row.classKey){let pair:unknown;try{pair=JSON.parse(selection.classKey??'');}catch{throw new Error('modeling-template-class-binding-required');}
      const iri=(JSON.parse(row.classKey) as string[])[1];
      if(!Array.isArray(pair)||pair.length!==2||pair[1]!==iri||!target.classes?.some(c=>c.importId===pair[0]&&c.iri===iri))throw new Error('modeling-template-class-binding-required');
      const required=new Set([iri,...row.additionalClasses,...row.conditionalClasses.map(r=>r.classIRI)].filter(Boolean));
      if([...required].some(iri=>!target.classes?.some(c=>c.importId===pair[0]&&c.iri===iri)))throw new Error('modeling-template-class-binding-required');row.classKey=selection.classKey!;
    }else if(selection.classKey!==null)throw new Error('modeling-template-unexpected-class-binding');
  }else if(selection.classKey!==null)throw new Error('modeling-template-unexpected-class-binding');
  const identities=modelingTemplateIdentities(template.kind,template.data);
  if(selection.identities.length!==identities.length||new Set(selection.identities.map(i=>i?.path)).size!==identities.length||!selection.identities.every(i=>object(i)&&exact(i,['path','value'])&&identities.some(r=>r.path===i.path)&&typeof i.value==='string'&&i.value.length<=2000))throw new Error('modeling-template-identity-bindings-required');
  const record=result as unknown as Record<string,unknown>;
  for(const binding of selection.identities){if(binding.path.startsWith('definition.')){const d=record.definition as Record<string,unknown>,key=binding.path.slice(11);if(key==='parentKey'&&!binding.value)delete d[key];else d[key]=binding.value;}else record[binding.path]=binding.value;}
  if('editingKey'in result)result.editingKey='';
  if(template.kind==='target-relation'&&record.targetJobId===targetJobId)throw new Error('modeling-template-self-target-refused');
  if(!isModelingDraftData(template.kind,result,target.columns.length)||bytes(result)>MODELING_TEMPLATE_LIMITS.fileBytes)throw new Error('modeling-template-result-invalid');return result;
}
export type ModelingAdoptionNote={schemaVersion:'sodpub-modeling-adoption-local-copy-1';observedAt:string;source:{file:{bytes:number;sha256:string;base64:string};template:ModelingTemplate};
  target:{jobId:string;contextRevision:string;context:ModelingTemplateContext};selection:ModelingTemplateSelection;before:ModelingDraftData;after:ModelingDraftData;scope:'editor-input-only-not-save-validation-approval-or-lineage'};
export function isModelingAdoptionNote(v:unknown):v is ModelingAdoptionNote{
  if(!object(v)||!exact(v,['schemaVersion','observedAt','source','target','selection','before','after','scope'])||v.schemaVersion!=='sodpub-modeling-adoption-local-copy-1'||typeof v.observedAt!=='string'||v.observedAt.length>40||!Number.isFinite(Date.parse(v.observedAt))
    ||v.scope!=='editor-input-only-not-save-validation-approval-or-lineage'||!object(v.source)||!exact(v.source,['file','template'])||!isModelingTemplate(v.source.template)||!object(v.source.file)||!exact(v.source.file,['bytes','sha256','base64'])
    ||!Number.isSafeInteger(v.source.file.bytes)||Number(v.source.file.bytes)<1||Number(v.source.file.bytes)>MODELING_TEMPLATE_LIMITS.fileBytes||!preservationHash(v.source.file.sha256)||typeof v.source.file.base64!=='string'||v.source.file.base64.length>4*Math.ceil(MODELING_TEMPLATE_LIMITS.fileBytes/3)
    ||!object(v.target)||!exact(v.target,['jobId','contextRevision','context'])||!nativeStartUuid(v.target.jobId)||!preservationHash(v.target.contextRevision)||!isModelingTemplateContext(v.target.context))return false;
  const kind=v.source.template.kind;
  if(!isModelingDraftData(kind,v.before,v.target.context.columns.length)||!isModelingDraftData(kind,v.after,v.target.context.columns.length)||v.before.actor!==''||v.before.rationale!==''||v.after.actor!==''||v.after.rationale!==''||bytes(v)>MODELING_TEMPLATE_LIMITS.noteBytes)return false;
  try{applyModelingTemplate(v.source.template,v.target.context,v.selection as ModelingTemplateSelection,v.target.jobId);return true;}catch{return false;}
}
export const modelingTemplateCanonical=workbenchDraftJson;
