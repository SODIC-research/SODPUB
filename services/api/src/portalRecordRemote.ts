import { parseTurtle, term, nativeStartUuid, workbenchDraftJson, PORTAL_RECORD_LIMITS as limits, type PortalRecordBaseline, type PortalRecordTarget } from '@sodpub/core';
import { runtimeDigest as hash } from './nodeRuntimeFiles.js';
const scalar = (v: unknown) => v === undefined || v === null ? null : typeof v === 'string' && v.length <= 100000 ? v : (()=>{throw new Error('portal-record-response-invalid');})();
export class PortalRecordReadError extends Error { constructor(readonly status:number){super('portal-record-remote-unavailable');} }
export function ckanRecordProjection(value: Record<string, unknown>) {
  if (typeof value.id !== 'string' || typeof value.name !== 'string' || !Array.isArray(value.extras) || !Array.isArray(value.resources) || value.resources.length > 100) throw new Error('portal-record-response-invalid');
  const extras = value.extras.filter(e=>e && typeof e.key === 'string' && e.key.startsWith('sodpub_')).map(e=>[e.key,scalar(e.value)] as const).sort(([a],[b])=>a<b?-1:a>b?1:0);
  if (new Set(extras.map(e=>e[0])).size !== extras.length) throw new Error('portal-record-extra-ambiguous');
  const marker = extras.find(e=>e[0]==='sodpub_job_id')?.[1]; if (!nativeStartUuid(marker)) throw new Error('portal-record-owner-unconfirmed');
  const fields = ['id','name','title','notes','owner_org','license_id','url','maintainer','maintainer_email'];
  const resources = value.resources.map((r: Record<string,unknown>)=>{
    if (!r || typeof r !== 'object' || typeof r.id !== 'string' || !r.id || r.id.length > 200) throw new Error('portal-record-resource-invalid');
    return Object.fromEntries(['id','package_id','sodpub_path','sodpub_distribution_id','url_type','url','name','description','format','mimetype'].map(k=>[k,scalar(r[k])]));
  }).sort((a,b)=>String(a.id)<String(b.id)?-1:String(a.id)>String(b.id)?1:0);
  if (new Set(resources.map(r=>r.id)).size !== resources.length) throw new Error('portal-record-resource-ambiguous');
  const tags = Array.isArray(value.tags) ? value.tags.map(t=>scalar(t?.name)).sort() : [];
  const body = workbenchDraftJson({...Object.fromEntries(fields.map(k=>[k,scalar(value[k])])),organizationName:scalar((value.organization as {name?:unknown}|null)?.name),extras,resources,tags});
  if (Buffer.byteLength(body)>limits.remoteBytes) throw new Error('portal-record-response-limit');
  return {body,ownerJobId:marker};
}
function rdfGraph(source: string, abstractRoot: boolean) {
  const graph = parseTurtle(source), quads = graph.getQuads(null,null,null,null);
  if (quads.length>10000) throw new Error('portal-record-rdf-limit');
  const roots = [...new Map(graph.getQuads(null,term('rdf','type'),term('dcat','Dataset'),null).map(q=>[q.subject.termType+q.subject.value,q.subject])).values()];
  if (roots.length!==1) throw new Error('portal-record-rdf-identity-unconfirmed');
  const ids = graph.getQuads(roots[0],term('dcterms','identifier'),null,null);
  if(ids.length!==1||ids[0].object.termType!=='Literal'||!nativeStartUuid(ids[0].object.value))throw new Error('portal-record-owner-unconfirmed');
  type Token = string[];
  const token = (t: typeof quads[number]['object'] | typeof quads[number]['graph']): Token => {
    if(abstractRoot&&t.termType===roots[0].termType&&t.value===roots[0].value)return ['R'];
    if(t.termType==='NamedNode')return ['N',t.value]; if(t.termType==='BlankNode')return ['B',t.value];
    if(t.termType==='Literal')return ['L',t.value,t.language,t.datatype.value]; if(t.termType==='DefaultGraph')return ['D'];
    throw new Error('portal-record-rdf-term-unsupported');
  };
  const rows=quads.map(q=>{if(q.graph.termType!=='DefaultGraph')throw new Error('portal-record-rdf-graph-unsupported');return [token(q.subject),token(q.predicate),token(q.object),token(q.graph)];});
  const blanks=[...new Set(rows.flatMap(r=>r.filter(t=>t[0]==='B').map(t=>t[1])))]; if(blanks.length>128)throw new Error('portal-record-rdf-limit');
  return {rows,blanks,ownerJobId:ids[0].object.value};
}
/** Exact bounded graph isomorphism; an exhausted search refuses rather than claiming equality. */
export function samePortalRdf(left: string, right: string, abstractRoot = false) {
  const a=rdfGraph(left,abstractRoot),b=rdfGraph(right,abstractRoot); if(a.rows.length!==b.rows.length||a.blanks.length!==b.blanks.length)return false;
  const encode=(row:string[][],mapping?:Map<string,string>)=>JSON.stringify(row.map(t=>t[0]==='B'&&mapping?['B',mapping.get(t[1])]:t));
  const remote=new Set(b.rows.map(r=>encode(r))),incident=(rows:string[][][])=>{
    const map=new Map<string,string[][][]>();for(const row of rows)for(const id of new Set(row.filter(t=>t[0]==='B').map(t=>t[1]))){const found=map.get(id)??[];found.push(row);map.set(id,found);}return map;
  };
  const ai=incident(a.rows),bi=incident(b.rows),signature=(id:string,rows:string[][][])=>hash(JSON.stringify(rows.map(r=>JSON.stringify(r.map(t=>t[0]==='B'?[t[1]===id?'X':'B']:t))).sort()));
  const as=new Map(a.blanks.map(id=>[id,signature(id,ai.get(id)!)])),bs=new Map(b.blanks.map(id=>[id,signature(id,bi.get(id)!)]));
  const candidates=new Map(a.blanks.map(id=>[id,b.blanks.filter(other=>as.get(id)===bs.get(other))]));
  if([...candidates.values()].some(c=>!c.length))return false;
  for(const row of a.rows)if(!row.some(t=>t[0]==='B')&&!remote.has(encode(row)))return false;
  const order=[...a.blanks].sort((x,y)=>candidates.get(x)!.length-candidates.get(y)!.length),mapping=new Map<string,string>(),used=new Set<string>();
  let work=0;const deadline=Date.now()+2000;
  const visit=(index:number):boolean=>{
    if(index===order.length)return true;const id=order[index];
    for(const other of candidates.get(id)!){if(used.has(other))continue;if(++work>50000||Date.now()>deadline)throw new Error('portal-record-rdf-comparison-limit');
      mapping.set(id,other);used.add(other);let valid=true;
      for(const row of ai.get(id)!){if(++work>50000)throw new Error('portal-record-rdf-comparison-limit');if(row.some(t=>t[0]==='B'&&!mapping.has(t[1])))continue;if(!remote.has(encode(row,mapping))){valid=false;break;}}
      if(valid&&visit(index+1))return true;mapping.delete(id);used.delete(other);
    }return false;
  };return visit(0);
}
export function portalBaseline(body: string, mediaType: PortalRecordBaseline['mediaType'], ownerJobId?: string): PortalRecordBaseline {
  const bytes=Buffer.byteLength(body);if(bytes>limits.remoteBytes)throw new Error('portal-record-response-limit');
  return {body,mediaType,ownerJobId:ownerJobId??rdfGraph(body,false).ownerJobId,bytes,sha256:hash(body)};
}
export function samePortalBaseline(a: PortalRecordBaseline,b: PortalRecordBaseline){return a.ownerJobId===b.ownerJobId&&a.mediaType===b.mediaType&&(a.mediaType==='application/json'?a.body===b.body:samePortalRdf(a.body,b.body));}
export async function readPortalRecordRemote(target: PortalRecordTarget, apiKey: string, signal: AbortSignal): Promise<PortalRecordBaseline> {
  const url=target.kind==='ckan'?`${target.url}/api/3/action/package_show?id=${encodeURIComponent(target.recordId)}`:`${target.url}/catalogues/${encodeURIComponent(target.scope)}/datasets/origin?originalId=${encodeURIComponent(target.recordId)}`;
  const type=target.kind==='ckan'?'application/json':'text/turtle';
  const response=await fetch(url,{headers:target.kind==='ckan'?{Accept:type,Authorization:apiKey}:{Accept:type,'X-API-Key':apiKey},redirect:'error',cache:'no-store',signal});
  let reader:ReadableStreamDefaultReader<Uint8Array>|undefined;
  try{
    if(!response.ok)throw new PortalRecordReadError(response.status);
    if(!response.body||response.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()!==type)throw new Error('portal-record-remote-unavailable');
    reader=response.body.getReader();const chunks:Uint8Array[]=[];let bytes=0;
    for(;;){signal.throwIfAborted();const next=await reader.read();if(next.done)break;bytes+=next.value.length;if(bytes>limits.remoteBytes)throw new Error('portal-record-response-limit');chunks.push(next.value);}
    const body=new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks));
    if(target.kind==='piveau')return portalBaseline(body,'text/turtle');
    const parsed=JSON.parse(body);if(parsed?.success!==true||!parsed.result||parsed.result.id!==target.remoteId||parsed.result.name!==target.recordId)throw new Error('portal-record-identity-changed');
    if(parsed.result.owner_org!==target.scope&&parsed.result.organization?.name!==target.scope)throw new Error('portal-record-organization-changed');
    const projection=ckanRecordProjection(parsed.result);return portalBaseline(projection.body,'application/json',projection.ownerJobId);
  }finally{if(reader){await reader.cancel().catch(()=>undefined);reader.releaseLock();}else await response.body?.cancel().catch(()=>undefined);}
}
