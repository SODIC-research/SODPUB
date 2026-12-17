/** Supplementary research only. Run at the repository root. No edits to prior evidence. */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createHash } from 'node:crypto';
import { spawn, fork } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { parse } from 'csv-parse/sync';
import { Parser, Store, DataFactory } from 'n3';
import { observeBuildInputs, observeBuildOutput } from '../../../../scripts/buildIdentity.mjs';

process.env.TZ = 'UTC';
const root = path.resolve(fileURLToPath(new URL('../../../../', import.meta.url)));
assert.equal(process.cwd(), root, 'Run from the repository root');
const base = 'data/eswc2027-resource-evaluation/2026-12-15-run-03';
const primaryPin = '5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b';
const primaryManifest = 'docs/research/eswc2027-resource-evaluation/evidence-manifest.json';
const primaryManifestPin = 'd5f2b0e0b5138bb442ed53ccdb5f4ce20f8184629f86ca33c32cf2a38cf87440';
const dataset = base+'/datasets/K4', original = dataset+'/initial-package';
const [mode, attempt, requestedPin] = process.argv.slice(2);
assert.match(attempt ?? '', /^attempt-[0-9]{2}$/);
const run = 'data/eswc2027-supplementary-evaluation/'+attempt;
const locked = run+'/frozen', serverScript = 'scripts/eswcResourceEvaluationServer.mjs';
const driver = path.relative(root,fileURLToPath(import.meta.url)).split(path.sep).join('/');
const lockFile = 'infra/shacl/dcat-ap-de-3.0.lock.json';
const now = () => new Date().toISOString();
const read = f => fs.readFileSync(f,'utf8');
const json = f => JSON.parse(read(f));
const sha = b => createHash('sha256').update(b).digest('hex');
const proof = file => {const b=fs.readFileSync(file); return {path:file,bytes:b.length,sha256:sha(b)};};
const write = (file, data) => {
  fs.mkdirSync(path.dirname(file),{recursive:true});
  fs.writeFileSync(file,typeof data==='string'||Buffer.isBuffer(data)?data:JSON.stringify(data,null,2)+'\n',{flag:'wx',mode:0o600});
};
const copy = (from,to) => write(to,fs.readFileSync(from));
const errorRecord = e => ({message:e.message,code:e.code??null,stack:e.stack});
const stable = v => JSON.stringify(v,(_,x)=>x && typeof x==='object' && !Array.isArray(x)
  ? Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])) : x);
const equal = (a,b) => stable(a)===stable(b);
const csv = f => parse(fs.readFileSync(f),{bom:true,delimiter:';',columns:false,skip_empty_lines:true});
const inventory = (dir,prefix='',items=[]) => {
  for (const name of fs.readdirSync(dir).sort((a,b)=>a.localeCompare(b,'en'))) {
    const file=path.join(dir,name), st=fs.lstatSync(file), key=prefix+name;
    if(st.isSymbolicLink())items.push({path:key,link:fs.readlinkSync(file)});
    else if(st.isDirectory())inventory(file,key+'/',items);
    else {assert(st.isFile());items.push({...proof(file),path:key});}
  }
  return items;
};
const ns = {k4:'https://example.org/k4/vocab/', id:'https://example.org/k4/', sosa:'http://www.w3.org/ns/sosa/',
  dct:'http://purl.org/dc/terms/', owl:'http://www.w3.org/2002/07/owl#', rdfs:'http://www.w3.org/2000/01/rdf-schema#',
  rdf:'http://www.w3.org/1999/02/22-rdf-syntax-ns#', xsd:'http://www.w3.org/2001/XMLSchema#', sh:'http://www.w3.org/ns/shacl#'};
const csvInput = base+'/inputs/K4/source.csv';
const f = base+'/freeze-manifest.json';
const role='eswc-supplement-automated';
const note='Technical review for supplementary K4 mapping. No independent domain judgment.';
const connection={actor:role,confirmed:true,rationale:note};
const graphPolicy={acyclic:true,maxIncomingSources:20,connected:true,maxOutgoingTargets:3,requireOutgoingReferences:true};
const mapping={
  primary:{columnIndex:0,iriPrefix:ns.id+'record/',classIRI:ns.k4+'DailyWindRecord'},
  columns:[{columnIndex:0,propertyIRI:ns.k4+'studyRowId'},{columnIndex:2,propertyIRI:ns.k4+'referenceDateCode'},
    {columnIndex:3,propertyIRI:ns.k4+'qualityCode'}],
  children:[
    {key:'gust',propertyIRI:ns.k4+'maximumGust',classIRI:ns.sosa+'Observation',iriPrefix:ns.id+'gust/',
      assignments:[{columnIndex:4,propertyIRI:ns.sosa+'hasSimpleResult'}]},
    {key:'mean',propertyIRI:ns.k4+'meanWindSpeed',classIRI:ns.sosa+'Observation',iriPrefix:ns.id+'mean/',
      assignments:[{columnIndex:5,propertyIRI:ns.sosa+'hasSimpleResult'}]},
    {key:'station',propertyIRI:ns.dct+'references',classIRI:ns.k4+'Station',iriPrefix:ns.id+'station/',
      identity:{schemaVersion:'sodpub-shared-child-identity-1',columnIndices:[1],literalConflict:'reject'},
      assignments:[{columnIndex:1,propertyIRI:ns.dct+'identifier'}]}
  ],
  graphPolicy, hierarchyMode:'direct', policyControl:{...graphPolicy,maxOutgoingTargets:2},
  interpretation:'Local mapping declarations restrict terms for this job only. No imports, entailment, instrument identity, instant, unit triples or new observations.'
};
const ontology = Object.entries(ns).filter(([k])=>!['sh','id'].includes(k)).map(([k,v])=>'@prefix '+k+': <'+v+'> .').join('\n')+'\n'+
  '# Job-local applicability declarations. Do not merge these restrictions into external ontologies.\n'+
  'k4:DailyWindRecord a owl:Class .\nk4:Station a owl:Class .\nsosa:Observation a owl:Class .\n'+
  ['studyRowId','referenceDateCode','qualityCode'].map(k=>'k4:'+k+' a owl:DatatypeProperty ; rdfs:domain k4:DailyWindRecord ; rdfs:range xsd:string .\n').join('')+
  ['maximumGust','meanWindSpeed'].map(k=>'k4:'+k+' a owl:ObjectProperty ; rdfs:domain k4:DailyWindRecord ; rdfs:range sosa:Observation .\n').join('')+
  'dct:references a owl:ObjectProperty ; rdfs:domain k4:DailyWindRecord ; rdfs:range k4:Station .\n'+
  'dct:identifier a owl:DatatypeProperty ; rdfs:domain k4:Station ; rdfs:range xsd:string .\n'+
  'sosa:hasSimpleResult a owl:DatatypeProperty ; rdfs:domain sosa:Observation ; rdfs:range xsd:decimal .\n';
const shape='https://semiceu.github.io/DCAT-AP/releases/3.0.0/shacl/dcat-ap-SHACL.ttl#dcat:DatasetShape';
const conditions = {
  title:{nodeShape:shape,propertyShape:shape+'/f8b02efd063b8089b72ce9677a1e4a3488eeb9a9',path:ns.dct+'title',
    component:ns.sh+'MinCountConstraintComponent',severity:ns.sh+'Violation',count:1,lines:['dcat-ap-SHACL.ttl:1453-1457','dcat-ap-SHACL-DE.ttl:661-663']},
  description:{nodeShape:shape,propertyShape:shape+'/8f61614144aa7bca188b24f5976593dc08aad0e6',path:ns.dct+'description',
    component:ns.sh+'MinCountConstraintComponent',severity:ns.sh+'Violation',count:1,lines:['dcat-ap-SHACL.ttl:1315-1319','dcat-ap-SHACL-DE.ttl:585-587']},
  versionInfo:{nodeShape:'http://dcat-ap.de/def/dcatde/3.0/shacl/Deprecated_owl_versionInfo',propertyShape:null,
    path:ns.owl+'versionInfo',component:ns.sh+'MaxCountConstraintComponent',severity:ns.sh+'Warning',count:0,lines:['dcat-ap-de-deprecated.ttl:50-58']}
};
const design=[
  {id:'H0',edit:'Unchanged K4 E5 assessment input',constraints:[]},
  {id:'H1',edit:'Remove only the dataset title',constraints:['title']},
  {id:'H2',edit:'Add a controlled deprecated owl:versionInfo literal to the dataset',constraints:['versionInfo']},
  {id:'H3',edit:'Remove the dataset title and description and add the same deprecated literal',constraints:['title','description','versionInfo']}
].map(c=>({...c,expected:{conforms:!c.constraints.length,counts:{violations:c.constraints.filter(x=>x!=='versionInfo').length,
  warnings:Number(c.constraints.includes('versionInfo')),info:0}}}));
const graphCase={id:'M1',expected:{rows:20,entities:61,records:20,observations:40,stations:1,relations:60,triples:222,decimals:40,
  generator:'sodpub-shared-instance-rdf-1',softwarePolicy:'recorded',matchingTurtle:true,positivePolicy:true,strictPreviewExportable:false}};
async function identity(){
  const source=await observeBuildInputs(),compiled=await observeBuildOutput('api');
  const dep=inventory('node_modules');
  const old=json(f), api=old.components.find(c=>c.component==='api');
  assert.equal(source.sha256,old.sourceSha256);
  assert.equal(compiled.sha256,api.output.sha256);
  assert.equal(sha(JSON.stringify(dep)),sha(JSON.stringify(json(old.installedDependencies.path).files)),'Installed tree changed relative to run 03');
  const environment=json(old.environment.path);
  assert.equal(proof(process.execPath).sha256,environment.executable.sha256);
  assert.equal(proof(lockFile).sha256,json(old.validationAssets.path).lock.sha256);
  return {version:json('package.json').version,sourceSha256:source.sha256,sourceFiles:source.fileCount,
    compiledApiCoreSha256:compiled.sha256,compiledFiles:compiled.fileCount,apiBuildIdentitySha256:api.identitySha256,
    dependencyEntries:dep.length,installedEntryArraySha256:sha(JSON.stringify(dep)),installedInventory:old.installedDependencies,
    lock:proof('package-lock.json'),profileLock:proof(lockFile),node:process.version,binary:proof(process.execPath),
    platform:process.platform,arch:process.arch,versions:process.versions,flags:process.execArgv,
    timezone:Intl.DateTimeFormat().resolvedOptions().timeZone,locale:Intl.DateTimeFormat().resolvedOptions().locale,
    os:{type:os.type(),version:os.version(),release:os.release(),cpu:os.cpus()[0].model.trim(),logicalCpus:os.cpus().length,memory:os.totalmem()},
    harness:[proof(driver),proof(serverScript),proof('scripts/buildIdentity.mjs')],
    runtimeLibraries:Object.fromEntries(['n3','csv-parse','rdf-validate-shacl','rdfxml-streaming-parser'].map(x=>[x,json('node_modules/'+x+'/package.json').version]))};
}

async function prepare(){
  assert.equal(proof(f).sha256,primaryPin);
  assert.equal(proof(primaryManifest).sha256,primaryManifestPin);
  const old=json(f), entry=json(primaryManifest).artifacts.find(x=>x.root===base);
  const expected=new Map(entry.files.map(v=>[base+'/'+v.path,v])),used=new Map();
  function verified(file){
    const v=proof(file), target=expected.get(file);
    assert(target && target.sha256===v.sha256 && target.bytes===v.bytes,'Primary evidence mismatch '+file);
    used.set(file,v);
    return file;
  }
  [
    f,'protocol.json','execution-start.json','results.json','environment.json','post-execution-identity.json',
    'installed-dependencies.json','compiled-files.json','validation-assets.json','inputs/K4/source.csv',
    'inputs/K4/source.selection.json','inputs/K4/source.intake.json','inputs/K4/source.md','software/source-manifest.json',
    'software/'+old.sourceArchive.archiveName,'cases/E1-K4-source-preservation.json','cases/E2-K4-decision-traceability.json',
    'cases/E3-K4-reviewed-csv-replay.json','cases/E4-K4-semantic-rdf-replay.json','cases/E5-K4-official-shacl-replay.json'
  ].forEach(x=>verified(x===f?x:base+'/'+x));
  const result=json(verified(dataset+'/csv-replay/replay-result.json'));
  for(const name of ['decisions.json','source-reviewed-suggestions.json','replay-reviewed-suggestions.json','traceability-oracle.json',
    'initial-package/manifest.json','initial-package/original/dataset.csv','initial-package/improved/dataset_improved.csv',
    'initial-package/reproducibility/reviewed-replay.json','csv-replay/'+result.replayJobId+'/sodpub-output/improved/dataset_improved.csv',
    'csv-replay/'+result.replayJobId+'/sodpub-output/original/dataset.csv',
    'csv-replay/'+result.replayJobId+'/sodpub-output/reproducibility/reviewed-replay.json'])verified(dataset+'/'+name);
  for(const name of ['suggestions.json','review-decision-ledger.json','rule-catalog.json','review-decisions.json','changeset.json','prov-o.ttl','review-submission.json'])verified(original+'/provenance/'+name);
  const dir=json(base+'/cases/E5-K4-official-shacl-replay.json').evidencePaths.find(x=>x.endsWith('/assessment.json')).slice(0,-16);
  const assessed=json(verified(dir+'/assessment.json')), source=read(verified(dir+'/input.ttl'));
  assert.equal(sha(source),assessed.input.sha256);
  assert.equal(assessed.jobId,result.sourceJobId);
  assert.equal(proof(verified(dir+'/profile.lock.json')).sha256,proof(lockFile).sha256);
  const lock=json(lockFile);
  copy(lockFile,locked+'/profile.lock.json');
  for(const item of lock.files){
    const originalFile=verified(base+'/validation-profile/'+item.file);
    assert.equal(proof(originalFile).sha256,item.sha256);
    copy(originalFile,locked+'/profile/'+item.file);
  }
  const subject='https://example.org/sodpub/dataset/'+assessed.jobId;
  for(const c of design){
    let text=source;
    c.focusNode=subject;
    c.patch=[];
    for(const action of c.constraints){
      if(action==='versionInfo'){
        const line='<'+subject+'> <'+ns.owl+'versionInfo> "controlled-test-marker" .';
        text+=line+'\n';
        c.patch.push({op:'add',line});
      }else{
        const matches=source.split('\n').filter(l=>l.startsWith('<'+subject+'> dcterms:'+action+' '));
        assert.equal(matches.length,1);
        text=text.replace(matches[0]+'\n','');
        c.patch.push({op:'remove',line:matches[0]});
      }
    }
    const pack=locked+'/'+c.id;
    write(pack+'/manifest.json',{job:{jobId:assessed.jobId}});
    write(pack+'/metadata/dcat-ap-de.ttl',text);
    c.input=proof(pack+'/metadata/dcat-ap-de.ttl');
    c.inputPackage=pack;
  }
  copy(csvInput,locked+'/K4.csv');
  const suggestions=json(original+'/provenance/suggestions.json');
  const fields=v=>[v.id,v.rowIndex,v.columnIndex,v.oldValue,v.newValue,v.rule];
  const decisions=suggestions.map(v=>{
    const yes=v.rowIndex!==null && [1,4,5].includes(v.columnIndex) && v.rule==='value.trim_whitespace' && v.oldValue.trim()===v.newValue;
    return {suggestionId:v.id,accepted:yes,rationale:yes?'Remove lexical padding for the station key or a decimal wind result. Automated supplementary decision.':'Preserve the header or quality code as supplied. Automated supplementary decision.'};
  });
  assert.equal(decisions.filter(s=>s.accepted).length,60);
  write(locked+'/expected-proposals.json',suggestions.map(fields));
  write(locked+'/decisions.json',decisions);
  write(locked+'/model.ttl',ontology);
  write(locked+'/mappings.json',mapping);
  const primary={root:base,freeze:proof(f),manifest:proof(primaryManifest),used:[...used.values()],
    dataset:old.inputs.find(x=>x.id==='K4'),assessment:dir,sourceArchive:old.sourceArchive,decisionActor:json(base+'/protocol.json').decisionActor};
  write(locked+'/reference.json',primary);
  const protocol={schema:'eswc2027-supplement-1',purpose:'One retrospective extraction W1 and five separate supplementary cases H0-H3 and M1. No pooling with the primary evaluation.',
    caseUnit:'One SHACL assessment and replay per input, one modeled export and recorded-software replay of all 20 K4 rows. Technical decisions only.',
    selection:'W1 uses retained data row 1 and proposals 7, 8, 9. Verify original, recorded and replayed cells, decisions, ChangeSet and exact PROV block.',
    review:'Separate isolated upload. Reject header and QN_3 proposals. Accept only the retained station and wind whitespace trims after matching all projected proposals. Preserve all remaining fields including YYYYMMDD.',
    conditions,design,semantic:graphCase,namespaces:ns,role,note,delimiter:';',automaticApproval:false,
    shacl:'No edits to locked assets. Native CLI exit 1 denotes completed nonconformance. Require the exact predicted counts, focus, path, component and severity, the native replay hash guard, flag and counts. Report raw array and order-independent complete finding comparison separately. Match blank source shapes only by the unique locked parent property, path, severity, constraint, count and message. Never drop multiplicity or other fields. No graph equivalence assertion.',
    model:'Explicit local profile. Source positions 0, 2 and 3 supply record strings. Two SOSA observation children have one decimal each. One shared station is keyed by the reviewed station code. Check every expected triple against the original rows and measured serialization. Require exportable graph, refused stricter preview, matching recorded identity, snapshot, source, CSVW, revision, generator, bytes, graph-policy evidence and native inspect-result.',
    statuses:'A failed check or exception fails its case. A missing prerequisite blocks later steps. Preserve incomplete attempts and all command outputs. No unrecorded fallback.',
    isolation:'Loopback API factory, dedicated data directory, no broker, no live publication. Close before standard-capacity snapshot. Use a new verified restore before replay.',
    origins:{sosa:'https://www.w3.org/TR/2017/REC-vocab-ssn-20171019/',dcmi:'https://www.dublincore.org/specifications/dublin-core/dcmi-terms/',dwd:base+'/inputs/K4/source.md'}};
  write(locked+'/protocol.json',protocol);
  const software=await identity();
  write(locked+'/software.json',software);
  copy(driver,locked+'/supplement.mjs');
  copy(serverScript,locked+'/eswcResourceEvaluationServer.mjs');
  const files=inventory(locked);
  write(run+'/freeze.json',{run,frozenAt:now(),primaryPin,primaryManifestPin,files,software,protocolSha256:proof(locked+'/protocol.json').sha256});
  const pin=proof(run+'/freeze.json').sha256;
  write(run+'/freeze.sha256',pin+'  freeze.json\n');
  console.log(JSON.stringify({run,pin,software:software.version,source:software.sourceSha256,cases:design.map(c=>[c.id,c.input.sha256]),frozenFiles:files.length}));
}

const env = Object.fromEntries(['PATH','SystemRoot','COMSPEC','TEMP','TMP','PATHEXT'].filter(k=>process.env[k]!==undefined).map(k=>[k,process.env[k]]));
Object.assign(env,{TZ:'UTC',LANG:'en_US.UTF-8',SODPUB_AUTH_TOKEN:'isolated-supplement-fixture',SODPUB_EXECUTOR:'local',
  SODPUB_AUTO_APPROVE:'false',SODPUB_DCAT_PROFILE_CACHE:path.resolve(locked,'profile')});
const cmdLogs=[];
async function cli(label,argv,permitted=[0]){
  const dir=run+'/commands/'+label;
  const startedAt=now(),t=performance.now(), args=argv.map(a=>String(a));
  write(dir+'/start.json',{startedAt,executable:process.execPath,args,cwd:root});
  const proc=spawn(process.execPath,args,{env,windowsHide:true,stdio:['ignore','pipe','pipe']});
  const out=[],err=[];
  proc.stdout.on('data',v=>out.push(v)); proc.stderr.on('data',v=>err.push(v));
  const timeout=setTimeout(()=>proc.kill('SIGTERM'),600000);
  let exitCode,signal;
  try { [exitCode,signal]=await once(proc,'close'); } finally {clearTimeout(timeout);}
  const stdout=Buffer.concat(out),stderr=Buffer.concat(err);
  write(dir+'/stdout.log',stdout); write(dir+'/stderr.log',stderr);
  const rec={label,startedAt,finishedAt:now(),durationMs:performance.now()-t,exitCode,signal,executable:process.execPath,args,
    stdout:dir+'/stdout.log',stderr:dir+'/stderr.log'};
  write(dir+'/command.json',rec);cmdLogs.push(rec);
  console.log(label,'exit',exitCode,Math.round(rec.durationMs)+' ms');
  assert(permitted.includes(exitCode),label+' exited '+exitCode+' '+stderr.toString('utf8').slice(-650));
  return JSON.parse(stdout.toString('utf8'));
}
function matchConditions(assessment,c){
  const found=assessment.results.map(x=>{
    const candidates=c.constraints.filter(k=>{
      const cond=conditions[k];
      return x.severity===cond.severity && x.constraint===cond.component && x.path?.value===cond.path &&
        x.focusNode?.value===c.focusNode && (cond.propertyShape?x.sourceShape?.value===cond.propertyShape:x.sourceShape?.termType==='BlankNode');
    });
    return candidates.length===1?candidates[0]:'unresolved';
  });
  return {found,matched:equal([...found].sort(),[...c.constraints].sort())};
}
function normalizedFindings(summary) {
  // Resolve only the unique anonymous shape present in this controlled design.
  const source=read(locked+'/profile/dcat-ap-de-deprecated.ttl');
  const g=new Store(new Parser().parse(source));
  const node=DataFactory.namedNode, c=conditions.versionInfo;
  const props=g.getObjects(node(c.nodeShape),node(ns.sh+'property'),null);
  assert.equal(props.length,1);
  const values=term=>g.getObjects(props[0],node(ns.sh+term),null).map(t=>t.value);
  assert.deepEqual(values('maxCount'),['0']);assert.deepEqual(values('path'),[c.path]);
  assert.deepEqual(values('severity'),[c.severity]);
  const message=values('message');
  return summary.results.map(x=>{
    const copy=structuredClone(x);
    if(x.sourceShape?.termType==='BlankNode'){
      assert(x.path?.value===c.path&&x.severity===c.severity&&x.constraint===c.component&&
        message.every(v=>x.messages.some(m=>m.value===v)),'Unresolved anonymous shape');
      copy.sourceShape={termType:'ResolvedPropertyShape',nodeShape:c.nodeShape,path:c.path,maxCount:0};
    }
    copy.messages.sort((a,b)=>stable(a)<stable(b)?-1:stable(a)>stable(b)?1:0);
    return stable(copy);
  }).sort();
}
async function assess(c,row){
  const cliPath='packages/core/dist/validateDcatProfile.js',dir=run+'/shacl/'+c.id,assessment=dir+'/assessment';
  fs.mkdirSync(dir,{recursive:true});
  row.evidence.push(dir);
  const first=await cli(c.id+'-assess',[cliPath,c.inputPackage,locked+'/profile',assessment],[0,1]);
  assert.deepEqual(first,json(assessment+'/assessment.json'));
  row.original=first;
  const replay=await cli(c.id+'-replay',[cliPath,'--replay',assessment],[0,1]);
  write(dir+'/replayed.json',replay);row.replayed=replay;
  const lock=json(locked+'/profile.lock.json');
  const checks={input:first.input.sha256===c.input.sha256 && replay.input.sha256===c.input.sha256 && proof(assessment+'/input.ttl').sha256===c.input.sha256,
    dependencies:lock.files.every(e=>proof(assessment+'/profile/'+e.file).sha256===e.sha256) &&
    [first,replay].every(x=>x.profileLockSha256===proof(locked+'/profile.lock.json').sha256 && equal(x.engine,lock.engine)),
    retainedReportAndShapes:proof(assessment+'/report.ttl').sha256===first.evidence.reportSha256&&proof(assessment+'/shapes.ttl').sha256===first.evidence.shapesSha256,
    expectedCounts:equal(c.expected.counts,first.counts),expectedConformance:first.conforms===c.expected.conforms,
    targetedConstraints:matchConditions(first,c).matched && matchConditions(replay,c).matched,
    conformanceEqual:first.conforms===replay.conforms,countsEqual:equal(first.counts,replay.counts),nativeInputHashesVerified:replay.inputHashesVerified===true,
    exitSemantics:cmdLogs.slice(-2).every(t=>t.exitCode===(first.conforms?0:1))};
  const comparison={checks,originalMatches:matchConditions(first,c),replayMatches:matchConditions(replay,c),
    rawOrderedFindingsEqual:equal(first.results,replay.results),
    rawFindingMultisetsEqual:equal(first.results.map(stable).sort(),replay.results.map(stable).sort())};
  try {
    const a=normalizedFindings(first),b=normalizedFindings(replay);
    comparison.normalizedCompleteFindingsEqual=equal(a,b);
    comparison.normalizedOriginal=a.map(s=>JSON.parse(s));comparison.normalizedReplay=b.map(s=>JSON.parse(s));
  } catch(e){comparison.normalizedCompleteFindingsEqual=null;comparison.normalizationError=errorRecord(e);}
  row.comparison=comparison;
  write(dir+'/comparison.json',comparison);
  assert(Object.values(checks).every(Boolean),'SHACL expectation or native replay check failed');
  assert.equal(comparison.normalizedCompleteFindingsEqual,true,'Finding-level check incomplete or different');
}
let httpCount=0;
async function apiCall(url,body){
  const method=body===undefined?'GET':'POST',multi=body instanceof FormData;
  const req={method,url,body:multi?{file:proof(locked+'/K4.csv'),title:body.get('title'),description:body.get('description'),delimiter:body.get('delimiter')}:body??null,
    startedAt:now(),role:'asserted admin fixture'};
  const key=String(++httpCount).padStart(3,'0'),t=performance.now();
  write(run+'/http/'+key+'-request.json',req);
  const response=await fetch(url,{method,headers:{Authorization:'Bearer '+env.SODPUB_AUTH_TOKEN,'x-sodpub-role':'admin',Connection:'close',
    ...(body===undefined||multi?{}:{'content-type':'application/json'})},body:multi?body:JSON.stringify(body),signal:AbortSignal.timeout(300000)});
  const text=await response.text();
  let payload;try{payload=JSON.parse(text);}catch{payload={text};}
  write(run+'/http/'+key+'-response.json',{status:response.status,durationMs:performance.now()-t,finishedAt:now(),payload});
  assert(response.ok,'HTTP '+response.status+' '+url+' '+text.slice(0,440));
  return payload;
}
async function model(row){
  const dir=run+'/semantic',data=dir+'/api-data',paper=json(locked+'/mappings.json');
  fs.mkdirSync(dir);
  row.evidence.push(dir,run+'/http');
  const launch=[path.resolve(root),path.resolve(dir)];
  write(dir+'/launch.json',{startedAt:now(),argv:[process.execPath,serverScript,...launch],envKeys:Object.keys(env)});
  const proc=fork(serverScript,launch,{execArgv:[],env,silent:true,windowsHide:true});
  const out=fs.createWriteStream(dir+'/api-stdout.log',{flags:'wx'}),err=fs.createWriteStream(dir+'/api-stderr.log',{flags:'wx'});
  proc.stdout.pipe(out);proc.stderr.pipe(err);
  const closed=new Promise(resolve=>proc.once('close',(code,signal)=>resolve({code,signal})));
  let job,folder,preview;
  try {
    const ready=await Promise.race([new Promise((resolve,reject)=>{
      proc.on('message',m=>{if(m?.type==='ready')resolve(m);}); proc.once('error',reject); proc.once('close',code=>reject(Error('API exited before ready '+code)));
    }),new Promise((_,reject)=>setTimeout(()=>reject(Error('API timeout')),120000).unref())]);
    const api='http://127.0.0.1:'+ready.port+'/api/jobs';
    const form=new FormData();
    form.append('file',new Blob([fs.readFileSync(locked+'/K4.csv')]),'K4-dwd-wind-2024.csv');
    form.append('title','K4 supplementary semantic mapping');form.append('description',note);form.append('delimiter',';');
    job=(await apiCall(api,form)).jobId;assert.match(job,/^[a-f0-9-]{36}$/);
    folder=data+'/'+job+'/sodpub-output';row.jobId=job;row.jobDirectory=folder;
    const call=(suffix,body)=>apiCall(api+'/'+job+suffix,body);
    const deadline=Date.now()+240000;
    while(!fs.existsSync(folder+'/provenance/suggestions.json')&&Date.now()<deadline)await new Promise(r=>setTimeout(r,200));
    const proposals=await call('/suggestions');
    assert.deepEqual(proposals.map(v=>[v.id,v.rowIndex,v.columnIndex,v.oldValue,v.newValue,v.rule]),json(locked+'/expected-proposals.json'));
    await call('/review',{decisions:json(locked+'/decisions.json')});
    const rows=csv(locked+'/K4.csv'),projected=rows.map((r,i)=>r.map((v,k)=>i&&[1,4,5].includes(k)?v.trim():v));
    assert.deepEqual(csv(folder+'/improved/dataset_improved.csv'),projected);
    assert.equal(proof(folder+'/original/dataset.csv').sha256,proof(locked+'/K4.csv').sha256);
    row.review={proposals:proposals.length,changed:json(folder+'/provenance/changeset.json').length,
      input:proof(folder+'/original/dataset.csv'),reviewed:proof(folder+'/improved/dataset_improved.csv')};
    assert.equal(row.review.changed,60);
    const source={turtle:read(locked+'/model.ttl'),baseIRI:ns.k4,hierarchyMode:paper.hierarchyMode};
    const imported=await call('/ontologies/preview',source);
    await call('/ontologies/import',{...source,importId:imported.importId,sourceName:'k4-local-application-profile.ttl',actor:role,confirmed:true});
    const definition={...paper.primary,ontologyImportId:imported.importId}, plan=await call('/row-subject-model/preview',definition);
    await call('/row-subject-model/save',{...definition,revision:plan.revision,...connection});
    row.ontologyImportId=imported.importId;
    for(const entry of paper.columns){
      const option=await call('/row-subject-model/properties'),assessment=await call('/row-subject-model/check-property',{...entry,revision:option.revision});
      assert.equal(assessment.assessment?.status,'compatible-within-scope','Primary mapping '+entry.columnIndex);
      await call('/row-subject-model/review-property',{...entry,assessmentRevision:assessment.assessmentRevision,action:'accepted',...connection});
    }
    for(const definition of paper.children){
      const {revision}=await call('/nested-resources/options');
      const report=await call('/nested-resources/preview',{revision,definition});
      assert.equal(report.assessment.status,'compatible-within-scope','Child model '+definition.key);
      await call('/nested-resources/review',{revision,definition,assessmentRevision:report.assessmentRevision,action:'accepted',...connection});
    }
    row.control=await call('/instance-rdf/preview?'+new URLSearchParams(paper.policyControl));
    write(dir+'/strict-preview.json',row.control);
    preview=await call('/instance-rdf/preview?'+new URLSearchParams(paper.graphPolicy));
    write(dir+'/preview.json',preview);
    assert.equal(preview.exportable,true,'Frozen export policy rejected');
    await call('/instance-rdf/export',{revision:preview.revision,graphPolicy:paper.graphPolicy,...connection});
    row.revision=preview.revision;
  } finally {
    if(proc.connected)proc.send({type:'stop'});
    const exit=await closed;
    write(dir+'/closed.json',{...exit,at:now()});
    assert.equal(exit.code,0,'Isolated API shutdown');
  }

  const native=folder+'/metadata/instance-rdf/'+preview.revision;
  row.exportFolder=native;
  row.original={turtle:proof(native+'/instances.ttl'),evidence:proof(native+'/evidence.json'),software:proof(native+'/software.json'),
    source:proof(folder+'/improved/dataset_improved.csv'),csvw:proof(folder+'/metadata/csvw-metadata.json'),
    nestedReviews:proof(folder+'/metadata/nested-resource-reviews.json'),generator:preview.methodVersion,triples:preview.triples,
    graphPolicy:preview.graphPolicy,policyAssessment:preview.graphPolicyAssessment};
  const snapshot=dir+'/snapshot',restored=dir+'/restored',dest=dir+'/replay';
  const snap='services/api/dist/manageDataSnapshots.js',replay='services/api/dist/manageSemanticReplay.js';
  const stopped=['--all-processes-stopped','true'],actor=['--actor',role,'--rationale',note];
  const options=['--data-dir',data,...stopped,'--capacity','standard'];
  const presnap=await cli('M1-preview',[snap,'preview',...options]);
  await cli('M1-create',[snap,'create',...options,'--output',snapshot,'--revision',presnap.revision,...actor]);
  const pin=proof(snapshot+'/manifest.json');
  row.snapshot={manifest:pin,files:presnap.files.length,bytes:presnap.bytes,revision:presnap.revision};
  const common=['--snapshot',snapshot,'--manifest-sha256',pin.sha256,...stopped];
  await cli('M1-restore',[snap,'restore',...common,'--output',restored,...actor]);
  const flags=[...common,'--data-dir',restored,'--job-id',job,'--rdf-revision',preview.revision,'--software-policy','recorded'];
  const plan=await cli('M1-inspect',[replay,'inspect',...flags]);
  write(dir+'/plan.json',plan);
  const summary=await cli('M1-run',[replay,'run',...flags,'--plan-sha256',plan.revision,'--output',dest,...actor],[0,2]);
  const retained=json(dest+'/result.json');row.nativeReplay=retained;
  assert.equal(proof(dest+'/result.json').sha256,summary.resultSha256);
  row.inspection=await cli('M1-inspect-result',[replay,'inspect-result','--output',dest,'--result-sha256',summary.resultSha256]);
  const next=json(dest+'/replayed-preview.json'),copy=proof(dest+'/replayed.ttl'),v=row.original;
  const checks={nativeMatched:summary.status==='matched'&&retained.status==='matched',nativeChecks:Object.values(retained.checks).every(x=>x===true),
    snapshot:plan.snapshot.manifestSha256===pin.sha256&&plan.snapshot.files===presnap.files.length,
    inspection:row.inspection.bytesVerified===true,software:plan.softwareMatches===true&&retained.originalSoftwareMatches===true&&retained.originalSoftwareIdentitySha256===retained.replaySoftwareIdentitySha256,
    turtle:[v.turtle.sha256,proof(dest+'/reference.ttl').sha256,preview.turtleSha256,next.turtleSha256].every(x=>x===copy.sha256),
    bytes:[v.turtle.bytes,preview.bytes,next.bytes].every(x=>x===copy.bytes),
    triples:preview.triples===next.triples&&next.triples===row.expected.triples,
    source:[preview.sourceSha256,next.sourceSha256].every(x=>x===v.source.sha256),
    csvw:[preview.csvwSha256,next.csvwSha256].every(x=>x===v.csvw.sha256),
    method:preview.methodVersion===next.methodVersion&&next.methodVersion===row.expected.generator,
    revision:preview.revision===next.revision&&retained.actual.revision===preview.revision,
    mappings:preview.ontologyImportId===row.ontologyImportId&&next.ontologyImportId===row.ontologyImportId&&
      preview.nestedResourceReviewsSha256===v.nestedReviews.sha256&&next.nestedResourceReviewsSha256===v.nestedReviews.sha256,
    policy:[preview,next].every(x=>equal(x.graphPolicy,paper.graphPolicy)&&x.graphPolicyAssessment?.passed===true&&x.exportable===true),
    policyDetails:equal(preview.graphPolicyAssessment,next.graphPolicyAssessment),
    stricterPreview:row.control.exportable===false&&row.control.graphPolicyAssessment.outgoingTargets.aboveMaximum===20};
  row.replayed={turtle:copy,generator:next.methodVersion,triples:next.triples,graphPolicy:next.graphPolicy,policyAssessment:next.graphPolicyAssessment};
  row.checks=checks;
  const graphRead=file=>{
    const quads=new Parser({format:'text/turtle'}).parse(read(file)),g=new Store(quads);
    const records=csv(locked+'/K4.csv').slice(1),subjects=new Set(quads.map(q=>q.subject.value));
    const {namedNode:N,literal:L}=DataFactory;
    const match=(s,p,value)=>g.countQuads(N(s),N(p),value,null)===1;
    const type=(s,c)=>match(s,ns.rdf+'type',N(c));
    const cells=records.map(r=>{
      const record=ns.id+'record/'+r[0],gust=ns.id+'gust/'+r[0],mean=ns.id+'mean/'+r[0],station=ns.id+'station/'+r[1].trim();
      return {id:r[0],types:type(record,ns.k4+'DailyWindRecord')&&type(gust,ns.sosa+'Observation')&&type(mean,ns.sosa+'Observation')&&type(station,ns.k4+'Station'),
        recordValues:match(record,ns.k4+'studyRowId',L(r[0]))&&match(record,ns.k4+'referenceDateCode',L(r[2]))&&match(record,ns.k4+'qualityCode',L(r[3])),
        station:match(record,ns.dct+'references',N(station))&&match(station,ns.dct+'identifier',L(r[1].trim())),
        windLinks:match(record,ns.k4+'maximumGust',N(gust))&&match(record,ns.k4+'meanWindSpeed',N(mean)),
        gust:match(gust,ns.sosa+'hasSimpleResult',L(r[4].trim(),N(ns.xsd+'decimal'))),
        mean:match(mean,ns.sosa+'hasSimpleResult',L(r[5].trim(),N(ns.xsd+'decimal')))};
    });
    const types=iri=>g.countQuads(null,N(ns.rdf+'type'),N(iri),null);
    const count={rows:records.length,triples:g.size,entities:subjects.size,records:types(ns.k4+'DailyWindRecord'),
      observations:types(ns.sosa+'Observation'),stations:types(ns.k4+'Station'),
      relations:quads.filter(q=>q.object.termType==='NamedNode'&&q.predicate.value!==ns.rdf+'type').length,
      decimals:quads.filter(q=>q.object.datatype?.value===ns.xsd+'decimal').length};
    return {count,allCountsMatch:Object.entries(count).every(([k,n])=>n===row.expected[k]),allCellsMatch:cells.every(c=>Object.values(c).every(Boolean)),cells};
  };
  const graphs={original:graphRead(v.turtle.path),replay:graphRead(copy.path)};
  row.graph=graphs.original.count;
  checks.graphs=Object.values(graphs).every(x=>x.allCellsMatch&&x.allCountsMatch)&&equal(graphs.original,graphs.replay);
  checks.nativeCounts=preview.allSubjects===row.graph.entities&&preview.emittedRelations===row.graph.relations&&preview.combinedRelations.distinctRelations===row.graph.relations;
  write(dir+'/source-graph-comparison.json',{graphs,checks});
  assert(Object.values(checks).every(Boolean),'Semantic checks failed: '+Object.keys(checks).filter(k=>!checks[k]).join(', '));
}
async function runCases(){
  assert.equal(proof(run+'/freeze.json').sha256,requestedPin);
  const frozen=json(run+'/freeze.json');
  assert(!fs.existsSync(run+'/start.json'),'Every execution requires a fresh freeze');
  assert(equal(inventory(locked),frozen.files),'Frozen inputs changed');
  const software=await identity();
  assert(equal(software,frozen.software),'Software changed since freeze');
  const spec=json(locked+'/protocol.json');
  const startedAt=now();
  write(run+'/start.json',{startedAt,argv:process.argv,cwd:root,pin:requestedPin,environment:Object.keys(env)});
  const rows=[];
  for(const c of [...spec.design,spec.semantic]){
    const row={id:c.id,run,status:'failed',expected:c.expected,input:c.input??proof(locked+'/K4.csv'),startedAt:now(),evidence:[],pin:requestedPin};
    const t=performance.now(),first=cmdLogs.length;
    try{
      if(c.id==='M1')await model(row);else await assess(c,row);
      row.status='passed';
    }catch(error){row.error=errorRecord(error);}
    row.durationMs=performance.now()-t;row.finishedAt=now();row.commands=cmdLogs.slice(first);
    write(run+'/cases/'+row.id+'.json',row);rows.push(row);
    console.log(JSON.stringify({id:c.id,status:row.status,counts:row.original?.counts??row.graph,error:row.error?.message?.slice(0,480)}));
  }
  let unchanged=false,identityError;
  try {
    unchanged=equal(await identity(),software)&&equal(inventory(locked),frozen.files)&&proof(run+'/freeze.json').sha256===requestedPin
      &&json(locked+'/reference.json').used.every(r=>proof(r.path).sha256===r.sha256);
  }catch(error){identityError=errorRecord(error);}
  const summary={startedAt,finishedAt:now(),run,freezeSha256:requestedPin,unchanged,identityError,
    cases:rows.map(r=>({id:r.id,status:r.status,record:proof(run+'/cases/'+r.id+'.json')}))};
  write(run+'/completion.json',summary);
  console.log(JSON.stringify({unchanged,finishedAt:summary.finishedAt}));
  if(!unchanged||rows.some(r=>r.status!=='passed'))process.exitCode=1;
}
if(mode==='freeze'){
  fs.mkdirSync(path.dirname(run),{recursive:true});fs.mkdirSync(run);
  write(run+'/preparation.json',{at:now(),cwd:root,argv:process.argv});
  try {await prepare();}catch(e){write(run+'/preparation-failure.json',errorRecord(e));throw e;}
}else if(mode==='execute'){
  try {await runCases();}catch(e){write(run+'/execution-error-'+Date.now()+'.json',errorRecord(e));throw e;}
}else throw Error('Use freeze attempt-NN or execute attempt-NN SHA256');
