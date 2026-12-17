// From the SODPUB repository root. See SCREENSHOT_REPORT.md for requirements and commands.
// Only ordinary UI interactions and native HTTP calls. No DOM, CSS, API payload or pixel substitution.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { once } from 'node:events';
import { execFileSync, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';
import { Parser, Store } from 'n3';
import { parse } from 'csv-parse/sync';
import { observeBuildInputs, observeBuildOutput } from '../../../scripts/buildIdentity.mjs';
import { startFrontend } from '../../../apps/frontend/server.mjs';
import { fileURLToPath, pathToFileURL } from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=process.cwd();
assert.equal(path.resolve(here,'../../..'),root);
const [runName,action]=process.argv.slice(2);
assert(/^eswc-shots-[a-zA-Z0-9-]+$/.test(runName),'Use a unique research run name such as eswc-shots-02');
const run='data/'+runName, raw=run+'/api', png=run+'/png';
const primary='data/eswc2027-resource-evaluation/2026-12-15-run-03';
const k4=primary+'/datasets/K4', supp='data/eswc2027-supplementary-evaluation/attempt-01', frozen=supp+'/frozen';
const docs='docs/research/eswc2027-supplementary-evaluation';
const read=f=>fs.readFileSync(f,'utf8'), json=f=>JSON.parse(read(f));
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'), hash=f=>sha(fs.readFileSync(f));
const now=()=>new Date().toISOString();
const write=(f,v)=>{fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,Buffer.isBuffer(v)||typeof v==='string'?v:JSON.stringify(v,null,2)+'\n',{flag:'wx'});};
const log=(...a)=>console.log(...a);
const ref=json(frozen+'/reference.json'),sw=json(frozen+'/software.json'),spec=json(frozen+'/protocol.json'),sample=ref.dataset.input;
const w1=json(docs+'/worked-example.json'),map=json(frozen+'/mappings.json');
const proof=file=>({path:file,sha256:hash(file),bytes:fs.statSync(file).size});
const data=fs.readFileSync(sample.path);
assert.equal(sha(data),sample.sha256);
assert.equal(sample.sha256,hash(frozen+'/K4.csv'));
assert.equal(hash(supp+'/freeze.json'),json(supp+'/completion.json').freezeSha256);
assert.equal(hash(ref.freeze.path),ref.freeze.sha256);
const build=json(primary+'/freeze-manifest.json');
const {PNG}=createRequire(import.meta.url)(path.resolve('node_modules/playwright-core/lib/utilsBundle.js'));
const snapshot=()=>json(run+'/identity.json');
const viewport={width:1920,height:1080},deviceScaleFactor=2;
const relative=f=>path.relative(root,f).split(path.sep).join('/');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const idOf=key=>json(run+'/'+key+'-job.json').jobId;
const pkg=key=>raw+'/'+idOf(key)+'/sodpub-output';
if(action==='start'){
  fs.mkdirSync(run);
  const [src,api,web]=await Promise.all([observeBuildInputs(),observeBuildOutput('api'),observeBuildOutput('frontend')]);
  assert.equal(src.sha256,build.sourceSha256);
  for(const [name,value] of [['api',api],['frontend',web]]) assert.equal(value.sha256,build.components.find(c=>c.component===name).output.sha256);
  const head=spawnSync('git',['rev-parse','--verify','HEAD'],{encoding:'utf8'});
  const gitCommit=head.status===0?head.stdout.trim():null;
  const pins=[...ref.used,ref.manifest,...json(supp+'/completion.json').cases.map(x=>x.record),proof(supp+'/freeze.json'),proof(supp+'/completion.json'),
    proof(docs+'/evidence-manifest.json'),proof(docs+'/worked-example.json')];
  for(const e of pins) assert.equal(hash(e.path),e.sha256,e.path);
  write(run+'/identity.json',{startedAt:now(),version:json('package.json').version,gitCommit,sourceSha256:src.sha256,
    compiledApiCoreSha256:api.sha256,frontendSha256:web.sha256,node:process.version,platform:process.platform,
    playwright:json('node_modules/playwright/package.json').version,pins});
} else assert(fs.existsSync(run+'/identity.json'));
const context={viewport,deviceScaleFactor,colorScheme:'light',locale:'en-US',timezoneId:'UTC',reducedMotion:'reduce'};
const mark=run+'/record-'+Date.now()+'-'+action;
let browser,server,frontend,origin,page,API,active,which;
const seen=[],events=[],issues=[];
const checkpoint=(name,body)=>{write(run+'/'+name+'.json',body);log(name);};
async function serve(){
  // Dedicated fixture environment. Do not inherit credentials, data roots or integration settings.
  for(const k of Object.keys(process.env))if(k.startsWith('SODPUB_'))delete process.env[k];
  Object.assign(process.env,{TZ:'UTC',SODPUB_AUTH_MODE:'local',SODPUB_EXECUTOR:'local',SODPUB_AUTO_APPROVE:'false',SODPUB_DCAT_PROFILE_CACHE:path.resolve(frozen,'profile')});
  const {createSodpubApiApp}=await import('../../../services/api/dist/createApp.js');
  const app=await createSodpubApiApp({dataDir:path.resolve(raw),autoApprove:false});
  const listener=app.app.listen(0,'127.0.0.1');
  await once(listener,'listening');
  server={stop:async()=>{listener.closeIdleConnections?.();await new Promise(r=>listener.close(r));await app.close();}};
  API='http://127.0.0.1:'+listener.address().port;
  frontend=await startFrontend({host:'127.0.0.1',port:0,apiOrigin:new URL(API)});
  origin='http://127.0.0.1:'+frontend.server.address().port;
}
async function request(endpoint,body){
  const u=API+'/api/jobs'+endpoint;
  const response=await fetch(u,{method:body?'POST':'GET',headers:body&&!(body instanceof FormData)?{'Content-Type':'application/json'}:{},
    body:body?(body instanceof FormData?body:JSON.stringify(body)):undefined,signal:AbortSignal.timeout(240000)});
  const buf=Buffer.from(await response.arrayBuffer());
  events.push({at:now(),endpoint,method:body?'POST':'GET',status:response.status,sha256:sha(buf)});
  if(!response.ok)throw Error(endpoint+' HTTP '+response.status+' '+buf.toString().slice(0,200));
  return JSON.parse(buf.toString());
}
async function waitJob(id,status){
  const limit=Date.now()+240000;
  do{
    const j=await request('/'+id);
    if(j.status===status)return j;
    if(j.status==='failed')throw Error('Failed job '+id);
    await sleep(900);
  }while(Date.now()<limit);
  throw Error('Timed out waiting for '+status);
}
const loc=sel=>page.locator(sel);
const click=sel=>loc(sel).first().click();
const idle=async(ms=520)=>{
  await page.evaluate(async()=>{await document.fonts.ready;});
  await page.waitForTimeout(ms);
  await page.waitForFunction(()=>!document.querySelector('.toast, .loadingPanel, .busyBadge'),null,{timeout:20000});
  await page.mouse.move(2,2);
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
};
async function bench(key,mode='expert'){
  active=key?idOf(key):null;which=key;
  const bc=await browser.newContext({...context,storageState:{cookies:[],origins:[{origin,localStorage:Object.entries({
    'sodpub-locale':'en','sodpub-language':'en','sodpub-workbench-mode':mode,'sodpub-color-mode':'light',...(active?{'sodpub-active-job':active}:{})
  }).map(([name,value])=>({name,value}))}]}});
  page=await bc.newPage();page.setDefaultTimeout(28000);
  page.on('pageerror',err=>issues.push({type:'page',message:err.message.slice(0,180)}));
  page.on('response',resp=>{
    const url=new URL(resp.url());
    if(url.pathname.startsWith('/api/'))events.push({at:now(),path:url.pathname,method:resp.request().method(),status:resp.status()});
  });
  await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
  await loc('.workbenchPanel').waitFor();
  await click('.assistantHeader .iconButton');
  if(key)await loc('.heroDatasetContext').waitFor();
  await idle(1450);
  assert.equal(await loc('html').getAttribute('lang'),'en');
  assert(!await loc('html.dark').count());
  if(active) assert.equal(await page.evaluate(()=>localStorage.getItem('sodpub-active-job')),active);
}
async function tab(name){
  if(!await loc('.tabBar').isVisible())await loc('.modeSwitch button').last().click();
  await page.getByRole('tab',{name,exact:true}).click();
  await idle(1150);
}
async function study(sel,label,limit=115){
  const audit=await loc(sel).evaluateAll((els,limit)=>els.filter(e=>e.getBoundingClientRect().width>0).slice(0,limit).map(e=>{
    const b=e.getBoundingClientRect();
    return [e.tagName+'.'+e.className+(e.id?'#'+e.id:''),...[b.x,b.y+scrollY,b.width,b.height].map(Math.round),e.innerText?.replace(/\s+/g,' ').slice(0,130)];
  }),limit);
  write(mark+'-'+label+'.json',audit);
}
async function capture(name,region,meta={}) {
  await idle();
  const ui=!meta.command && !meta.swagger && action!=='report';
  if(ui){
    assert(!await loc('.assistantPanel:visible, .toast:visible, .loadingPanel:visible').count());
    if(active)assert.equal(await page.evaluate(()=>localStorage.getItem('sodpub-active-job')),active);
  }
  let box;
  if(meta.command){
    box=await loc('pre').evaluate(el=>{
      const r=document.createRange();r.selectNodeContents(el);
      const rect=r.getBoundingClientRect();
      return {x:0,y:0,width:Math.min(innerWidth,Math.ceil(rect.right)+12),height:Math.min(document.documentElement.scrollHeight,Math.ceil(rect.bottom)+10)};
    });
    assert(box.width>100&&box.height>10&&box.height<3000);
  } else if(region){
    const elems=region.map(x=>typeof x==='string'?loc(x).first():x);
    for(const e of elems)await e.waitFor({state:'visible'});
    await elems[0].evaluate(e=>e.scrollIntoView({block:'start',behavior:'instant'}));
    await page.waitForTimeout(360);
    const dims=await Promise.all(elems.map(e=>e.evaluate(el=>{const b=el.getBoundingClientRect();return [b.left+scrollX,b.top+scrollY,b.right+scrollX,b.bottom+scrollY];})));
    const pad=meta.pad??15;
    const x=Math.max(0,Math.floor(Math.min(...dims.map(b=>b[0]))-pad)),y=Math.max(0,Math.floor(Math.min(...dims.map(b=>b[1]))-pad));
    const maxY=await page.evaluate(()=>document.documentElement.scrollHeight);
    const right=Math.min(viewport.width,Math.ceil(Math.max(...dims.map(b=>b[2]))+pad)),bottom=Math.min(maxY,Math.ceil(Math.max(...dims.map(b=>b[3]))+pad));
    box={x,y,width:right-x,height:bottom-y};
    assert(box.width>0&&box.height>0&&box.height<3100,'Oversize crop '+JSON.stringify(box));
    await page.evaluate(top=>scrollTo({top,behavior:'instant'}),meta.swagger?Math.max(0,y-8):bottom+30);
  } else await page.evaluate(top=>scrollTo({top,behavior:'instant'}),meta.offset??0);
  await idle(270);
  const check=await page.evaluate(box=>{
    const rect=box??{x:0,y:window.scrollY,width:innerWidth,height:innerHeight};
    const nodes=[...document.querySelectorAll('input,textarea,pre,p,code,small,strong,div[role="alert"]')];
    return nodes.filter(el=>{
      const b=el.getBoundingClientRect();
      if(!b.width||!b.height||b.bottom+scrollY<rect.y||b.top+scrollY>rect.y+rect.height||b.left>rect.x+rect.width||b.right<rect.x)return false;
      const t=el.value??el.innerText;
      return !!t&&(/(?:\b[A-Z]:[\\/]|\/Users\/|\/home\/|\\Users\\|Bearer\s+[A-Za-z0-9_-]{12,}|\b(?:[A-F0-9]{2}:){5}[A-F0-9]{2}\b)/i.test(t)||el.type==='password');
    }).map(e=>e.tagName);
  },box);
  assert.deepEqual(check,[],'Possible sensitive data in '+name);
  const filename=name+'.png',capturedAt=now();
  const bytes=await page.screenshot({type:'png',scale:'device',...(box?{fullPage:true,clip:box}:{})});
  const image=PNG.sync.read(bytes);
  const x={filename,capturedAt,viewport,deviceScaleFactor,dimensions:{width:image.width,height:image.height},cropCssPx:box??null,
    browser:browser.version(),sha256:sha(bytes),bytes:bytes.length,jobId:active,job:which,...meta};
  assert.equal(image.width,(box?.width??viewport.width)*deviceScaleFactor);
  assert.equal(image.height,(box?.height??viewport.height)*deviceScaleFactor);
  // All revisions remain in the research working area. Final packaging selects only inspected frames.
  const key=name+'-'+Date.now();
  write(png+'/'+key+'.png',bytes);write(png+'/'+key+'.json',x);
  seen.push(key);log(key,image.width,image.height);
}
async function upload(previewOnly=false){
  await bench(null,'steward');
  await loc('#file-input').setInputFiles({name:ref.dataset.filename,mimeType:'text/csv',buffer:data});
  const form=loc('#upload-panel .formGrid');
  await form.locator('select').nth(0).selectOption(';');
  await form.locator('select').nth(1).selectOption('full');
  const job=json(k4+'/initial-package/manifest.json').job;
  await form.locator('input').fill(job.title);
  await form.locator('textarea').fill(job.description);
  await click('.csvIntakePreview .buttonRow button');
  await loc('.csvIntakeTableWrap tr').first().waitFor();
  await idle();
  await study('.csvIntakePreview,.csvIntakePreview>*,.dropZone,.formGrid','intake');
  await click('.csvIntakePreview details:first-of-type summary');
  await capture('01-data-profiling',['.csvIntakePreview'],{route:'Upload / local CSV inspection before submission / file settings expanded'});
  if(previewOnly)return;
  const created=page.waitForResponse(r=>r.request().method()==='POST'&&new URL(r.url()).pathname.startsWith('/api/job-uploads/'),{timeout:140000});
  await click('#upload-panel .wideButton');
  const resp=await created;
  if(!resp.ok())throw Error('Upload HTTP '+resp.status()+' '+(await resp.text()).slice(0,140));
  const {job:result}=await resp.json();assert(result?.jobId);
  checkpoint('W1-job',result);
  await waitJob(result.jobId,'awaiting_review');
}
async function classic(key){
  await bench(key);
  await tab('Review');
  await click('.reviewModeSwitch button');
  await loc('[data-suggestion-id="chg_000009"]').waitFor({timeout:60000});
  await idle();
}
const fields=['chg_000007','chg_000008','chg_000009'].map(s=>'[data-suggestion-id="'+s+'"]');
async function review(){
  if(!fs.existsSync(run+'/W1-job.json')){
    const jobs=fs.readdirSync(raw).filter(x=>/^[a-f0-9-]{36}$/.test(x));
    assert.equal(jobs.length,1);
    const admitted=await request('/'+jobs[0]);assert.equal(admitted.status,'awaiting_review');
    assert.equal(admitted.originalFileName,ref.dataset.filename);
    checkpoint('W1-job',admitted);
  }
  await classic('W1');
  const offers=await request('/'+active+'/suggestions');
  const choose=x=>[x.id,x.rowIndex,x.columnIndex,x.oldValue,x.newValue,x.rule];
  assert.deepEqual(offers.map(choose),json(frozen+'/expected-proposals.json'));
  const commands=json(k4+'/decisions.json');
  assert.equal(commands.length,offers.length);
  for(const d of commands){
    const el=loc('[data-suggestion-id="'+d.suggestionId+'"]');
    if(Object.hasOwn(d,'newValue'))await el.locator('textarea').first().fill(d.newValue);
    await el.locator('textarea').last().fill(d.rationale);
    await el.locator('.reviewDecisionRow button').nth(d.accepted?0:1).click();
  }
  await study('.reviewSuggestion,.reviewModeSwitch,.reviewEditor>p','review',12);
  await capture('02-transformation-review',fields,{route:'Expert / Review / classic editor before submission'});
  const receipt=page.waitForResponse(r=>r.request().method()==='POST'&&new URL(r.url()).pathname==='/api/jobs/'+active+'/review',{timeout:240000});
  await click('.reviewEditor button[type=submit]');
  const ack=await receipt;
  assert(ack.ok(),'Review HTTP '+ack.status());
  assert.deepEqual(ack.request().postDataJSON().decisions,commands);
  checkpoint('W1-receipt',await ack.json());
  await waitJob(active,'completed');
}
async function metadata(){
  const target='/'+idOf('W1'), meta=await request(target+'/publication-metadata');
  const {license,publisher,theme}=ref.dataset;
  if(!meta.draft.reviewed)await request(target+'/publication-metadata/update',{actor:ref.decisionActor,rationale:w1.examples[0].submittedDecision.rationale,
    draftRevision:meta.draftRevision,license,publisher,themes:[theme],contactPoint:'SODPUB technical evaluation contact',contactEmail:'evaluation@example.org',reviewed:true});
  const saved=await request(target+'/publication-metadata');
  if(saved.officialValidation?.status!=='completed')await request(target+'/metadata-materialization/run',{draftRevision:saved.draftRevision});
  const current=await request(target+'/publication-metadata');
  assert(current.officialValidation?.assessment);
  checkpoint('W1-validation',current.officialValidation);
}
async function semanticJob(){
  const form=new FormData(),source=json(supp+'/http/001-request.json').body;
  form.append('file',new Blob([data]),ref.dataset.filename);
  for(const k of ['title','description','delimiter'])form.append(k,source[k]);
  const m=await request('',form);checkpoint('M1-job',m);
  const call=(suffix,body)=>request('/'+m.jobId+suffix,body);
  await waitJob(m.jobId,'awaiting_review');
  const proposals=await call('/suggestions');
  assert.deepEqual(proposals.map(v=>[v.id,v.rowIndex,v.columnIndex,v.oldValue,v.newValue,v.rule]),json(frozen+'/expected-proposals.json'));
  await call('/review',{decisions:json(frozen+'/decisions.json')});
  await waitJob(m.jobId,'completed');
  const turtle={turtle:read(frozen+'/model.ttl'),baseIRI:spec.namespaces.k4,hierarchyMode:map.hierarchyMode};
  const imported=await call('/ontologies/preview',turtle);
  const actor=spec.role, connection={actor,confirmed:true,rationale:spec.note};
  await call('/ontologies/import',{...turtle,importId:imported.importId,sourceName:'k4-local-application-profile.ttl',actor,confirmed:true});
  const def={...map.primary,ontologyImportId:imported.importId}, plan=await call('/row-subject-model/preview',def);
  await call('/row-subject-model/save',{...def,revision:plan.revision,...connection});
  for(const entry of map.columns){
    const options=await call('/row-subject-model/properties'),assessment=await call('/row-subject-model/check-property',{...entry,revision:options.revision});
    assert.equal(assessment.assessment.status,'compatible-within-scope');
    await call('/row-subject-model/review-property',{...entry,assessmentRevision:assessment.assessmentRevision,action:'accepted',...connection});
  }
  for(const definition of map.children){
    const options=await call('/nested-resources/options'),assessment=await call('/nested-resources/preview',{revision:options.revision,definition});
    assert.equal(assessment.assessment.status,'compatible-within-scope');
    await call('/nested-resources/review',{revision:options.revision,definition,assessmentRevision:assessment.assessmentRevision,action:'accepted',...connection});
  }
  const preview=await call('/instance-rdf/preview?'+new URLSearchParams(map.graphPolicy));
  checkpoint('M1-preview',preview);assert(preview.exportable);
  await call('/instance-rdf/export',{revision:preview.revision,graphPolicy:map.graphPolicy,...connection});
  const artifact=pkg('M1')+'/metadata/instance-rdf/'+preview.revision+'/instances.ttl';
  assert.equal(hash(artifact),preview.turtleSha256);
  const quads=new Parser().parse(read(artifact)),g=new Store(quads);
  const types=iri=>g.countQuads(null,spec.namespaces.rdf+'type',iri,null);
  checkpoint('M1-graph',{file:proof(artifact),entities:new Set(quads.map(q=>q.subject.value)).size,triples:g.size,
    observations:types(spec.namespaces.sosa+'Observation'),records:types(spec.namespaces.k4+'DailyWindRecord'),stations:types(spec.namespaces.k4+'Station'),
    decimalResults:quads.filter(q=>q.object.datatype?.value===spec.namespaces.xsd+'decimal').length,
    objectLinks:g.getQuads(null,null,null,null).filter(q=>q.object.termType==='NamedNode'&&q.predicate.value!==spec.namespaces.rdf+'type').length});
}
async function main(){
  if(!['outputs','report'].includes(action))await serve();
  browser=await chromium.launch({headless:true,timeout:60000});
  log('Browser',browser.version());
  if(action==='start')await upload();
  if(['start','review'].includes(action))await review();
  if(['start','review','metadata'].includes(action))await metadata();
  if(['start','review','m1'].includes(action))await semanticJob();
  if(!['start','review','metadata','m1'].includes(action))await panels();
}
const Wroute=route=>({route:'Expert / '+route});
const rdf='#workflow-destination-rdf';
try{await main();}
catch(e){
  issues.push({error:e.message.slice(0,300)});
  if(page&&!page.isClosed()){
    try{write(mark+'-diagnosis.txt',(await loc('body').innerText()).slice(0,4600));}catch{}
  }
  console.error(String(e.stack).split('\n').slice(0,10).join('\n'));
  process.exitCode=1;
}finally{
  await browser?.close();
  await frontend?.stop();
  await server?.stop();
  write(mark+'.json',{at:now(),action,events,issues,seen});
  log('Closed',mark,'issues',issues.length);
}

async function attempt(label,runTask){
  try{await runTask();}
  catch(e){issues.push({label,error:e.message.slice(0,320)});log('FAILED',label,e.message.slice(0,230));process.exitCode=1;}
}
async function modeling(){
  await bench('M1');
  await tab('Semantics & RDF');
  await loc('.modelingOverview').waitFor();
  await idle(1300);
  await study('#workbench-area-semantic article,#workbench-area-semantic h3,.modelingOverview,#workflow-destination-rdf>*','semantic');
  await attempt('overview',async()=>{
    await click('.modelingOverview .publicationActions button');
    await loc('.modelingOverviewCounts').waitFor();
    await idle();
    await study('.modelingOverview,.modelingOverview>*,.modelingOverviewTable,.modelingOverviewTable tbody tr,.modelingOverviewNode','model');
    await capture('04-semantic-modeling',['.modelingOverview'],Wroute('Semantics & RDF / load modeling overview'));
  });
  await attempt('history',async()=>{
    await click(rdf+' > section > button');
    await loc('.rdfExportHistory [data-rdf-revision]').first().waitFor();
    await capture('04c-rdf-export-history',[rdf+' > section:has(.rdfExportHistory)'],Wroute('Semantics & RDF / instance RDF / load export history'));
  });
  for (const strict of [false,true]) await attempt(strict?'strict':'allowed',async()=>{
    const policy=strict?map.policyControl:map.graphPolicy;
    const c=loc(rdf+' input[role="switch"]');
    for(let i=0;i<3;i++)await c.nth(i).setChecked([policy.acyclic,policy.connected,policy.requireOutgoingReferences][i]);
    const n=loc(rdf+' input[inputmode=numeric]');
    await n.nth(0).fill(String(policy.maxIncomingSources));
    await n.nth(1).fill(String(policy.maxOutgoingTargets));
    const query=page.waitForResponse(r=>r.url().includes('/instance-rdf/preview?'),{timeout:80000});
    await click(rdf+' > button');
    const result=await query;assert(result.ok());
    const v=await result.json();
    write(mark+'-'+(strict?'strict':'allowed')+'.json',v);
    assert.deepEqual(v.graphPolicy,policy);
    assert.deepEqual(v.graphPolicyAssessment,json(frozen+'/../semantic/'+(strict?'strict-preview':'preview')+'.json').graphPolicyAssessment);
    assert.equal(v.turtleSha256,json(run+'/M1-graph.json').file.sha256);
    await loc(rdf+' > fieldset').waitFor();
    await idle();
    const field=rdf+' > fieldset';
    await study(field+'>*, '+field+'>section>*, '+field+' h4','policy-'+(strict?'strict':'allowed'));
    const flag=loc(field+' > p[role="'+(strict?'alert':'status')+'"]').first();
    const sec=flag.locator('xpath=preceding-sibling::section[1]');
    const link=flag.locator('xpath=following-sibling::section[1]');
    if(!strict){
      await capture('04b-semantic-entities',[field+' > p:first-child',field+' > section:first-of-type'],Wroute('Semantics & RDF / preview instance RDF / nested subjects'));
      await capture('14-graph-policy',[sec,flag,flag.locator('xpath=following-sibling::section[2]')],Wroute('Semantics & RDF / instance RDF / graph preview with recorded limits'));
    }else{
      await capture('14b-graph-policy-strict',[flag,link],Wroute('Semantics & RDF / graph preview with the tighter outgoing bound'));
    }
  });
}
async function wPanels(){
  await attempt('resolved decisions',async()=>{
    await classic('W1');
    await loc('.reviewSaved').waitFor();
    await capture('03-transformation-results',fields,Wroute('Review / classic editor after completion'));
  });
  await bench('W1','steward');
  await loc('.publicationWorkflowStages').waitFor();
  await idle(1500);
  await study('.hero,#progress-panel,#workspace,.workbenchPanel,.workbenchPanel>*,.publicationWorkflow>*,.stewardDashboard>*,.stewardColumns>*,.currentJobFilename','workbench');
  await capture('13-workbench-overview',null,{route:'Workbench / current job and workflow stages'});
  await attempt('steward',async()=>{
    await capture('13b-steward-navigation',['.stewardHero','.stewardCheckGrid'],{route:'Steward / next task, stages and review status'});
  });
  await tab('Overview');
  await study('.modeSwitch,.tabBar,.dashboardGrid>*,.timeline,.dashboardGrid h3','overview');
  await capture('09-provenance',['.modeSwitch','.dashboardGrid article:has(.timeline)'],Wroute('Overview / workflow timeline'));
  await tab('Evidence');
  await study('.tabBar,.dashboardGrid>*,.artifactExplorer,.artifactGroup,.artifactGroup h4,.artifactGroup a,.artifactActions','evidence');
  await evidenceView();
  await attempt('downloads',async()=>{
    const card=loc('.dashboardGrid article').filter({hasText:'Reports & Bundle'}).first();
    await capture('10b-evidence-downloads',[card],Wroute('Evidence / Reports & Bundle'));
  });
  await tab('Quality');
  await study('.dashboardGrid>*,.dashboardGrid h3,.dashboardGrid pre,.dashboardGrid table','quality');
  await capture('03b-quality-indicators',['.tabBar','.dashboardGrid > article:first-child'],Wroute('Quality / before and after indicators'));
  await tab('Metadata');
  const md='#workflow-destination-metadata';
  await loc('[data-testid=official-dcat-status]').waitFor();
  await loc(md+' section:has(>h4):has(>details>pre.jsonPreview)').first().waitFor();
  await idle();
  await study(md+' article>*, '+md+' fieldset>*, '+md+' .publicationFields>*, '+md+' section>h4, '+md+' section>p','metadata');
  await capture('06-dcat-metadata-editor',['[data-testid=official-dcat-status]',md+' .publicationFields'], Wroute('Metadata / editable DCAT fields and controlled terms'));
  const findings=loc(md+' section:has(>details>pre.jsonPreview)').last();
  await capture('07-shacl-validation-conforming',[md+' .publicationReview',findings],Wroute('Metadata / validation of the saved metadata'));
  const pop=loc(md+' form fieldset > section').filter({has:loc('button.secondaryAction')}).first();
  await attempt('distribution editor',async()=>{
    await pop.locator('button.secondaryAction').last().click();
    await pop.locator('fieldset textarea').first().waitFor();
    await capture('06b-distribution-review',[pop,md+' .publicationActions'],Wroute('Metadata / add an additional distribution / unsaved form'));
  });
}
async function panels(){
  if(action==='workbench')await wPanels();
  if(action==='semantic')await modeling();
  if(action==='findings')await findings();
  if(action==='extras')await extraViews();
  if(action==='outputs')await outputs();
  if(action==='focus')await focus();
  if(action==='report')await retainedReport();
  if(action==='swagger')await swagger();
}
async function retainedReport(){
  // Inspect the native self-contained report without starting a service or following links.
  const bc=await browser.newContext({...context,offline:true});
  page=await bc.newPage();which='retained-K4';
  const file=k4+'/initial-package/report/report.html';
  active=json(k4+'/initial-package/manifest.json').job.jobId;
  assert(!/<script|<iframe|\sonload\s*=/i.test(read(file)));
  await page.goto(pathToFileURL(path.resolve(file)).href);
  await page.locator('body').filter({hasText:active}).waitFor();
  await capture('03d-retained-report',['h1',loc('tbody tr').nth(5)],{route:file,sources:[proof(file)],pad:6});
}
async function focus(){
  await bench('W1','steward');
  await loc('.publicationWorkflowStages').waitFor();
  await attempt('package',async()=>{
    await click('#workflow-package summary');
    await capture('10e-package-version',['#workflow-package'],{route:'Steward / package currency and rebuild controls'});
  });
  await tab('Evidence');
  const card=loc('.dashboardGrid article:has(.artifactActions)').first();
  await capture('10b-evidence-downloads',[card.locator('.sectionHeader'),card.locator('.artifactActions')],Wroute('Evidence / Reports & Bundle'));
  await capture('10-evidence-package',['.tabBar','.dashboardGrid article.panelSpan2','.dashboardGrid article:has(.artifactActions)'],{...Wroute('Evidence / Artifact Explorer, access policy and export'),visibleArtifactLinks:await loc('.artifactGroup a').count()});
  await bench('M1');
  await tab('Semantics & RDF');
  await click('.modelingOverview .publicationActions button');
  await loc('.modelingOverviewCounts').waitFor();
  await idle();
  await capture('04e-model-relationships',['.modelingOverview'],Wroute('Semantics & RDF / combined overview / primary model'));
  await loc('button.modelingOverviewNode').filter({hasText:'Child model: gust'}).click();
  await idle();
  await capture('04-semantic-modeling',['.modelingOverview'],Wroute('Semantics & RDF / combined overview / gust model'));
  await attempt('column',async()=>{
    const article=loc('#modeling-editor-literals');
    await article.getByRole('button',{name:'Load / refresh properties',exact:true}).click();
    const col=article.getByLabel('Column to check',{exact:false}).first();
    await col.selectOption({value:'3'});
    const prof=article.locator('section[aria-label="Selected column value profile"]');
    const req=page.waitForResponse(r=>r.url().includes('/profile-column'),{timeout:40000});
    await prof.getByRole('button',{name:'Load column profile',exact:true}).click();
    const res=await req;assert(res.ok());
    write(mark+'-profile.json',await res.json());
    await prof.locator('details>summary').click();
    await capture('01c-column-value-profile',[col.locator('xpath=..'),prof],{...Wroute('Semantics & RDF / column to check / QN_3 / load column profile / frequencies'),pad:5});
  });
}
async function outputs(){
  const bc=await browser.newContext(context);
  const primaryId=json(k4+'/initial-package/manifest.json').job.jobId;
  const semanticId=json(supp+'/cases/M1.json').jobId;
  const figures=[
    ['01b-column-profiles','profile','W1'],['03c-decision-evidence','decisions','W1'],
    ['04d-semantic-turtle','rdf','M1'],['08b-h3-assessment','H3','retained-K4'],
    ['09b-provo-lineage','prov','retained-K4'],['10c-artifact-index','index','W1'],
    ['10d-package-checksums','checksums','retained-K4'],['11-replay-results','csv-replay','retained-K4'],
    ['11b-semantic-replay','rdf-replay','retained-M1'],['11c-shacl-replay','shacl-replay','retained-K4'],
    ['11d-integrity-verification','integrity','retained-M1'],['12d-openapi-paths','paths',null]
  ];
  for(const [name,selection,job] of figures)await attempt(selection,async()=>{
    which=job;active=job==='retained-K4'?primaryId:job==='retained-M1'?semanticId:job?idOf(job):null;
    const args=[relative(path.join(here,'evidence.mjs')),runName,selection];
    const bytes=execFileSync(process.execPath,args);
    const check=JSON.parse(execFileSync(process.execPath,[...args,'--sources'],{encoding:'utf8'}));
    assert.equal(check.sha256,sha(bytes));
    const file=mark+'-'+selection+'.txt';
    write(file,bytes);
    page=await bc.newPage();
    await page.goto(pathToFileURL(path.resolve(file)).href);
    assert.equal(await page.evaluate(()=>document.contentType),'text/plain');
    const text=await loc('pre').textContent();
    assert.equal(text,bytes.toString('utf8').replace(/\r\n/g,'\n'));
    const api=selection==='index'?'/api/jobs/'+active+'/artifacts':selection==='paths'?'/api/docs/openapi.json':undefined;
    await capture(name,null,{command:'node '+args.join(' '),api,stdoutSha256:check.sha256,sources:check.files});
    await page.close();
  });
}
async function evidenceView(){
  const titles=['.tabBar','.dashboardGrid article.panelSpan2','.dashboardGrid article:has(.artifactActions) .artifactActions'];
  const api=await request('/'+active+'/artifacts');
  write(mark+'-artifact-view.json',api);
  await capture('10-evidence-package',titles,{...Wroute('Evidence / index, policy and package download'),visibleArtifactLinks:await loc('.artifactGroup a').count()});
}
async function extraViews(){
  await bench('W1','steward');
  await loc('.publicationWorkflowStages').waitFor();
  await idle(1300);
  await capture('13c-publishing-workflow',['.publicationWorkflow>.sectionHeader','.publicationWorkflowStages'],{route:'Steward / publication workflow and steps'});
  await capture('13d-workbench-areas',['.workbenchHeader','.workbenchAreas'],{route:'Steward / workbench areas'});
  await tab('Evidence');
  await evidenceView();
  await tab('Metadata');
  await loc('[data-testid=official-dcat-status]').first().waitFor();
  const assess=loc('#workflow-destination-metadata section:has(>details>pre.jsonPreview)').last();
  await assess.waitFor();
  await assess.locator('details > summary').click();
  await study('#workflow-destination-metadata section>details pre','profile');
  await capture('07b-shacl-validation-details',[assess],Wroute('Metadata / last executed validation / evidence details'));
  await classic('W1');
  await loc('.reviewSaved').waitFor();
  await capture('03-transformation-results',fields,Wroute('Review / classic editor after completion'));
  await bench('F');await tab('Metadata');await statusAfterSwitch();
  async function statusAfterSwitch(){
    const anchor=loc('[data-testid=official-dcat-status]').first();
    await anchor.waitFor();
    await capture('08c-findings-status',[anchor,'#workflow-destination-metadata .publicationFields'],Wroute('Metadata / saved validation status and literal-licence metadata'));
  }
}
async function findings(){
  // Distinct disposable job. An abbreviated licence is a controlled encoding test.
  // Never publish. This is not a reconstruction of H3.
  if(!fs.existsSync(run+'/F-job.json')){
    const form=new FormData(),source=json(supp+'/http/001-request.json').body;
    form.append('file',new Blob([data]),ref.dataset.filename);
    for(const k of ['title','description','delimiter'])form.append(k,source[k]);
    checkpoint('F-job',await request('',form));
  }
  const id=idOf('F'), api=(suffix,body)=>request('/'+id+suffix,body);
  if((await api('')).status!=='completed'){
    await waitJob(id,'awaiting_review');
    const proposed=await api('/suggestions');
    assert.deepEqual(proposed.map(v=>[v.id,v.rowIndex,v.columnIndex,v.oldValue,v.newValue,v.rule]),json(frozen+'/expected-proposals.json'));
    await api('/review',{decisions:json(k4+'/decisions.json')});
    await waitJob(id,'completed');
  }
  const meta=await api('/publication-metadata');
  if(!meta.draft.reviewed)await api('/publication-metadata/update',{actor:ref.decisionActor,rationale:'Illustrative validation of a literal licence label instead of its URI. No publication.',
    draftRevision:meta.draftRevision,license:'CC BY 4.0',publisher:ref.dataset.publisher,themes:[ref.dataset.theme],
    contactPoint:'SODPUB technical evaluation contact',contactEmail:'evaluation@example.org',reviewed:true});
  const saved=await api('/publication-metadata');
  if(!saved.officialValidation?.assessment)await api('/metadata-materialization/run',{draftRevision:saved.draftRevision});
  const val=(await api('/publication-metadata')).officialValidation;
  checkpoint('F-validation',val);
  log(val.assessment?.counts);
  assert.equal(val.assessment.conforms,false);
  await bench('F');await tab('Metadata');
  const section=loc('#workflow-destination-metadata section:has(>details>pre.jsonPreview)').last();
  await section.waitFor();
  await capture('08-shacl-validation-findings',[section],Wroute('Metadata / last executed validation / distinct literal-licence job'));
}
async function swagger(){
  active=null;which=null;
  const bc=await browser.newContext(context);
  page=await bc.newPage();
  const url='/api/docs/openapi.json';
  const res=await fetch(origin+url);assert.equal(res.status,200);
  const bytes=Buffer.from(await res.arrayBuffer());
  write(mark+'-openapi.json',bytes);
  const doc=JSON.parse(bytes);
  const operations=Object.values(doc.paths).flatMap(o=>Object.values(o)).filter(o=>o.responses);
  const meta={swagger:true,route:'/api/docs/swagger',apiSchema:url,openapiSha256:sha(bytes),pathCount:Object.keys(doc.paths).length,
    operations:operations.length,tagNames:[...new Set(operations.flatMap(o=>o.tags||[]))]};
  log(doc.info.version,meta);
  page.on('requestfailed',q=>log('failed resource',q.url().split('?')[0],q.failure()?.errorText));
  await page.goto(origin+meta.route,{waitUntil:'domcontentloaded',timeout:45000});
  await loc('.opblock').first().waitFor({timeout:18000});
  await page.evaluate(()=>document.fonts.ready);
  await idle(1000);
  // Swagger UI mounts blocks progressively as its viewport moves. Keep each group in view.
  await study('.swaggerHero,.info,.opblock-tag,.opblock','sections');
  await capture('12-openapi',['.swaggerHero',loc('h3.opblock-tag').nth(1)],{...meta,pad:7});
  const endpoint=name=>loc('.opblock').filter({has:loc('[data-path="/api/jobs/{jobId}/'+name+'"]')}).first();
  const found=new Set();
  for(let i=0;i<95&&found.size<2;i++){
    const paths=await loc('.opblock-summary-path').evaluateAll(nodes=>nodes.map(el=>el.getAttribute('data-path')||el.innerText));
    if(i===0)log('initial',paths.slice(0,2));
    for(const [key,first,last] of [['12b-workflow-endpoints','workflow/publication','review'],['12c-evidence-endpoints','validation','report']]){
      if(found.has(key))continue;
      if(await endpoint(first).count()&&await endpoint(last).count()){
        await capture(key,[endpoint(first),endpoint(last)],{...meta,group:'jobs',first,last,pad:6});
        found.add(key);
      }
    }
    const before=await page.evaluate(()=>scrollY);
    await page.mouse.wheel(0,630);
    await page.waitForTimeout(330);
    if(before===await page.evaluate(()=>scrollY))break;
  }
  log('Swagger detail views',found.size);
}
