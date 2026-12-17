// From the SODPUB root. Package the latest reviewed capture of each named view.
// Run only on a complete research directory. No write to either evaluation.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {pipeline} from 'node:stream/promises';
import {chromium} from 'playwright';
const {PNG,yazl}=createRequire(import.meta.url)(path.resolve('node_modules/playwright-core/lib/utilsBundle.js'));
const dir=path.dirname(fileURLToPath(import.meta.url));
const [name,mode]=process.argv.slice(2);
assert(/^eswc-shots-[a-zA-Z0-9-]+$/.test(name));
const run='data/'+name,imgs=run+'/png';
const archive='SODPUB_ESWC2027_Screenshots.zip';
const primary='data/eswc2027-resource-evaluation/2026-12-15-run-03',k=primary+'/datasets/K4';
const sup='data/eswc2027-supplementary-evaluation/attempt-01',docs='docs/research/eswc2027-supplementary-evaluation';
const bin=f=>fs.readFileSync(f), read=f=>bin(f).toString('utf8'), j=f=>JSON.parse(read(f));
const ls=f=>fs.readdirSync(f), latest=suffix=>run+'/'+ls(run).filter(k=>k.endsWith(suffix)).sort().at(-1);
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),hash=f=>sha(bin(f));
const proof=path=>({path,sha256:hash(path),bytes:fs.statSync(path).size});
const get=f=>j(run+'/'+f+'.json'), id=x=>get(x+'-job').jobId, pkg=x=>run+'/api/'+id(x)+'/sodpub-output';
const pick=(o,...keys)=>Object.fromEntries(keys.map(k=>{assert(Object.hasOwn(o,k),k);return [k,o[k]];}));
const scripts=['capture.mjs','evidence.mjs','assemble.mjs'];
const {pins,...identity}=get('identity');
for(const e of pins)assert.equal(hash(e.path),e.sha256,e.path);
const frozen=j(sup+'/frozen/reference.json').dataset;
const dataset={id:'K4',name:'DWD daily wind observations, station 00011 Donaueschingen (Landeplatz), 2024',
  filename:frozen.filename,source:frozen.input,selectedRows:frozen.selectedRows,eligibleRows:frozen.eligibleRows,columns:frozen.fields,
  providerSourceSha256:frozen.providerSourceSha256,credit:docs+'/evidence/K4/attribution.md'};
const source=dataset.source.sha256;
assert.equal(hash(dataset.source.path),source);
assert.equal(hash(sup+'/frozen/K4.csv'),source);
const caseFile=x=>sup+'/cases/'+x+'.json',hc=j(caseFile('H3')),mc=j(caseFile('M1'));
const frozenK4=j(k+'/initial-package/manifest.json'),master=frozenK4.job.jobId;
const fromLog=x=>j(latest('-outputs-'+x+'.txt'));
const csv=fromLog('csv-replay'),rdf=fromLog('rdf-replay'),inspection=fromLog('integrity');
const review=fromLog('decisions'), graph=get('M1-graph'),preview=get('M1-preview');
const val=get('W1-validation').assessment,neg=get('F-validation').assessment;
const allowed=j(latest('-semantic-allowed.json')),strict=j(latest('-semantic-strict.json'));
const schema=j(latest('-swagger-openapi.json')),ops=Object.values(schema.paths).flatMap(x=>Object.values(x)).filter(v=>v.responses);
const apiCounts={openapi:schema.openapi,version:schema.info.version,paths:Object.keys(schema.paths).length,
  operations:ops.length,tags:new Set(ops.flatMap(x=>x.tags||[])).size};
const graphCounts=pick(graph,'entities','triples','objectLinks','decimalResults','records','observations','stations');
const model={models:1+preview.nestedResourceModels.length,childRelations:preview.nestedResourceModels.length,
  literalAssignments:preview.mappedColumns.length+preview.nestedResourceModels.reduce((n,x)=>n+x.definition.assignments.length,0)};
const av=x=>pick(x,'conforms','counts','profile','profileLockSha256','engine','generatedAt','input');
const summary=pick(review,'totalSuggestions','accepted','rejected','editedDuringReview','applied','acceptedWithoutChange');
const quality=p=>{const b=j(p+'/validation/quality-before.json'),a=j(p+'/validation/quality-after.json');
  return {method:b.measurement.version,overall:[b.overall,a.overall],dataOnly:[b.metrics.dataQuality,a.metrics.dataQuality]};};
const jobs={};
for(const x of ['W1','M1','F']){
  const p=pkg(x),given=proof(p+'/original/dataset.csv'),result=proof(p+'/improved/dataset_improved.csv');
  assert.equal(given.sha256,source);
  const dec=j(p+'/provenance/review-decisions.json'),changes=j(p+'/provenance/changeset.json');
  const metrics={proposals:dec.length,applied:dec.filter(x=>x.applied).length,rejected:dec.filter(x=>!x.accepted).length,
    acceptedWithoutChange:dec.filter(x=>x.accepted&&!x.applied).length};
  assert.equal(changes.length,metrics.applied);
  assert.equal(metrics.proposals,metrics.applied+metrics.rejected+metrics.acceptedWithoutChange);
  jobs[x]={jobId:id(x),original:given,reviewed:result,review:metrics};
}
assert.equal(jobs.W1.reviewed.sha256,csv.actualCsv.sha256);
assert.equal(jobs.F.reviewed.sha256,jobs.W1.reviewed.sha256);
assert.equal(jobs.M1.reviewed.sha256,rdf.expected.sourceSha256);
assert.equal(hash(graph.file.path),graph.file.sha256);
assert.equal(graph.file.sha256,rdf.expected.turtleSha256);
assert.equal(graph.file.sha256,hash(sup+'/semantic/replay/reference.ttl'));
assert.equal(hash(sup+'/semantic/replay/replayed.ttl'),graph.file.sha256);
assert.equal(allowed.exportable,true);assert.equal(strict.exportable,false);
assert.equal(strict.turtleSha256,allowed.turtleSha256);
assert.equal(strict.turtleSha256,graph.file.sha256);
assert.equal(master,csv.sourceJobId);assert.equal(master,hc.original.jobId);
assert.equal(mc.jobId,rdf.jobId);
assert.equal(val.profileLockSha256,hc.original.profileLockSha256);assert.equal(neg.profileLockSha256,val.profileLockSha256);
assert.equal(val.conforms,true);assert.equal(neg.conforms,false);
assert.deepEqual(fromLog('shacl-replay').map(x=>x.counts),[hc.original.counts,hc.replayed.counts]);
const paths=fromLog('paths').paths;
const counts={
 '01':{rows:frozen.selectedRows,columns:frozen.fields,previewLimit:10,inputBytes:frozen.input.bytes,delimiter:';',encoding:'UTF-8'},
 '01b':fromLog('profile'),'01c':j(latest('-focus-profile.json')).profile,
 '02':{enteredDecisions:review.totalSuggestions,shown:['chg_000007','chg_000008','chg_000009'],submittedVia:'POST /api/jobs/{jobId}/review'},
 '03':{...summary,examples:review.entries},'03b':quality(pkg('W1')),'03c':review,
 '03d':{...quality(k+'/initial-package'),...frozenK4.review,profile:'sodpub-dcat-core-1'},
 '04':{...model,selected:preview.nestedResourceModels[0].definition,datatype:'decimal'},
 '04b':{...graphCounts,children:preview.nestedResourceModels.map(x=>({model:x.definition.key,subjects:x.subjects}))},
 '04c':{revision:preview.revision,generator:preview.methodVersion,...graphCounts,bytes:graph.file.bytes,turtleSha256:graph.file.sha256},
 '04d':{excerptLines:read(latest('-outputs-rdf.txt')).split('\n').length,turtleSha256:graph.file.sha256,wholeGraph:graphCounts},
 '04e':{...model,class:preview.classIRI,relationships:preview.nestedResourceModels.map(x=>x.definition.propertyIRI)},
 '06':{licence:frozen.license,publisher:frozen.publisher,theme:frozen.theme,reviewed:true,conforms:val.conforms},
 '06b':{newRowsOpened:1,additionalDistributionsSaved:0},
 '07':av(val),'07b':av(val),'08':av(neg),'08b':{...av(hc.original),paths:hc.original.results.map(r=>r.path.value)},
 '08c':{literalLicence:'CC BY 4.0',...av(neg)},'09':{displayedStages:7},
 '09b':{suggestion:'chg_000007',lineRanges:[[1,26],[71,93]],oldValue:review.entries[0].oldValue,output:review.entries[0].outputCsvValue},
 '10':{displayedBadge:2,groupedLinks:0,apiIndexEntries:fromLog('index').artifactCount},'10b':{controls:3,downloadTested:false},
 '10c':{indexedEntries:fromLog('index').artifactCount,displayedEntries:fromLog('index').artifacts.length},
 '10d':{rehashedEntries:read(latest('-outputs-checksums.txt')).split('\n').length,allSelectedMatched:true},
 '10e':{workingMetadataMaterialized:true,rebuildRequested:false},
 '11':pick(csv,'status','replayJobId','runtimeMatches','csvMatches','reviewedSuggestionsMatch','expectedCsv','actualCsv','originalReviewedSuggestionsSha256','replayReviewedSuggestionsSha256','finishedAt'),
 '11b':pick(rdf,'status','originalSoftwareMatches','expected','actual','checks'),
 '11c':{assessed:av(hc.original),replayed:av(hc.replayed),inputHashesVerified:hc.replayed.inputHashesVerified},
 '11d':inspection,'12':apiCounts,'12b':{...apiCounts,group:'jobs',shownFrom:'workflow/publication',shownThrough:'review'},
 '12c':{...apiCounts,group:'jobs',shownFrom:'validation',shownThrough:'report'},
 '12d':{...apiCounts,selectedPaths:Object.keys(paths).length,selectedOperations:Object.values(paths).flatMap(Object.values).length},
 '13':{status:'completed',stages:4,published:false},'13b':{openSuggestions:0,next:'Approvals',published:false},
 '13c':{stages:7,packageCurrent:false,signoffPending:true,published:false},'13d':{workAreas:3,status:'completed'},
 '14':{exportable:allowed.exportable,...allowed.graphPolicyAssessment},
 '14b':{exportable:strict.exportable,...strict.graphPolicyAssessment}
};
const entries=new Map();
for(const file of ls(imgs).filter(v=>v.endsWith('.json')).sort()){
  const data=j(imgs+'/'+file),tag=data.filename.split('-')[0];
  const stem=file.slice(0,-5);
  assert.equal(data.filename,stem.replace(/-\d+$/,'')+'.png');
  entries.set(tag,{data,src:imgs+'/'+stem+'.png'});
}
const captionData=`01|Intake and profiling|The browser checks the frozen K4 CSV and previews ten of its twenty records across six columns.|The displayed digest identifies the full input behind the bounded preview.|Local inspection precedes submission. The selected file is the same input used in the three new jobs. The table scrolls internally.|main
01b|Intake and profiling|Server profiling assigns a string, three integer and two decimal types to the six K4 fields.|Preparation statistics and the issue index provide machine-readable context for the preview.|The CLI selects original source names and types, initial quality metrics and the separate issue-index total. An inferred integer is not a domain interpretation of a date or identifier.
01c|Intake and profiling|The M1 value profile finds surrounding whitespace in all 20 QN_3 cells and a single distinct spelling.|The mapping editor can expose lexical patterns even when a general issue index is empty.|M1 keeps the original QN_3 spelling. W1 uses a different review. No new constraint was saved.
02|Review method|The first K4 record illustrates three responses to whitespace removal across QN_3, FX and FM.|The reviewer can accept, reject or override a proposed value and record a reason.|Playwright entered the retained decision recipe. FM already contains the override. Leading spaces are difficult to see. The help launcher is at the right edge.|main
03|Review outcomes|The completed review distinguishes acceptance of QN_3, rejection of FX and acceptance of an unchanged FM value.|Decision labels distinguish an accepted override with no value change from a rejection.|The target field can show a rejected proposal. Use 03c to identify the resulting CSV values.|main
03b|Indicator interpretation|The workbench separates technical, completeness, consistency and metadata indicators before and after processing.|The interface exposes the contribution of metadata to an aggregate score.|Rounded descriptive indicators have no external correctness reference. These are not empirical quality gains.
03c|Review outcomes|Of 85 proposals, 29 produced edits, 28 were rejected and 28 were accepted without a change.|The extraction joins three decision records to the ledger, ChangeSet and exact first-row output values.|Read-only CLI aggregation with derived counts and CSV values. The counts cover header and cell proposals. Whitespace inside quotes is significant.|main
03d|Evaluation evidence|The retained K4 HTML report records 57 accepted and 28 rejected suggestions and separates internal validation from the review ledger.|The original report documents the denominator behind the applied-change count.|The table is an excerpt. Its acceptance count includes no-ops. The internal sodpub-dcat-core-1 check differs from the official assessment.
04|Semantic modelling|The gust model connects a daily record to a SOSA observation and maps FX to sosa:hasSimpleResult as a decimal.|The model view links a source column, class, object relation and datatype.|The selection shows one of six assignments. The local K4 vocabulary supplies the domain-specific relation. A model node denotes a definition.|main
04b|Semantic modelling|The RDF preview lists gust and mean observations per record and groups station references by identifier.|Nested identity rules explain how 20 records yield 41 child entities.|The child summary is a text view. The station key groups source occurrences without identifying a physical sensor.
04c|Semantic export|The retained-export view gives the generation method, policy bounds, digest and byte length of the newly generated M1 Turtle.|The workbench ties a downloadable revision to its policy.|The interface calls this export retained within the new job. It is distinct from the evaluation archive.
04d|Semantic export|A Turtle excerpt connects the first K4 record to two SOSA observations with decimal results and a shared station.|The serialized triples expose object links and typed values directly.|A CLI selects lines matching the first record or the station subject from the new export. The excerpt is incomplete and carries no inferred unit.
04e|Semantic modelling|The primary daily-record model lists three object relationships and its own literal assignments.|The overview separates model definitions from the number of generated RDF resources.|The local class and properties complement SOSA. These rows describe the schema and its retained reviews.
06|DCAT editing|The K4 metadata editor shows the dataset description, publishing organisation, licence URI and controlled theme.|A saved metadata revision links vocabulary choices to validation status.|The contact uses the evaluation placeholder. A relative download path is local to the package. No public deposit took place.
06b|DCAT editing|The editor provides separate title, download URL, format and description fields for an additional distribution.|The form exposes the review action associated with a representation change.|This blank addition was opened and discarded. No extra distribution, remote URL or published description was invented.
07|Official validation|The saved K4 metadata produces zero violations, warnings and informational findings under the GovData profile.|The editor exposes the assessed profile, assessment time and counts.|A fresh illustrative job has a different metadata hash from H0. See 07b for the explicit conformance flag.
07b|Official validation|The expanded validation record exposes the positive conformance flag and the hashes of the assessed revision.|The workbench links a validation outcome to committed metadata and its assessment.|The JSON panel shows only its visible portion. This is a new local assessment with the locked profile.|main
08|Official validation|A literal licence label produces one distribution licence violation and one vocabulary warning.|The workbench identifies the focus node and affected property for each result.|Separate illustrative job F. This is not H3. The locked profile supplies German messages inside the English UI.|main
08b|Official validation|The retained H3 assessment reports missing description and title values and warns about deprecated owl:versionInfo.|A controlled non-conforming input isolates two cardinality failures and a deprecation warning.|A CLI selects the recorded SHACL terms and messages. The editor has no field for entering the H3 RDF perturbation directly.
08c|Official validation|The editor marks the saved metadata as unapproved when the licence field contains a label instead of its URI.|The input view connects the controlled licence representation to the failed status.|Job F was prepared through the local API. Its title and identifier also differ from the positive job. No claim of a matched single-variable experiment is made.
09|Provenance|The workflow timeline links seven processing stages to example evidence paths.|The navigation points from review to the ChangeSet and from packaging to the manifest.|The timeline is a workbench view. It is neither an execution trace nor a rendering of PROV-O.
09b|Provenance|The retained W1 Turtle associates SODPUB with a workflow activity and traces chg_000007 to the original QN_3 value.|PROV-O expresses generation and derivation while local predicates identify the rule and cell.|The CLI concatenates lines 1–26 and 71–93. This is a non-contiguous excerpt of the retained graph.
10|Evidence access|The Evidence tab provides access to an artifact index, HTML report, package download and artifact policy.|The job connects processing results to export controls.|The explorer displays “2 Artefakte” without grouped links. The API index instead reports 1,181 entries. Do not cite the badge as a file count.
10b|Evidence access|The completed local job offers an artifact index, a report and a ZIP download.|The export actions distinguish machine-readable and human-readable evidence.|The German package button is part of the English interface. Availability of a control does not establish package currency.
10c|Evidence access|An excerpt of the job API index lists the CSV pair, ledger, ChangeSet, provenance, metadata and validation files.|Machine-readable paths expose evidence dependencies absent from the visible explorer.|The projection shows 14 selected entries. The index includes semantic suggestions. M1 instance RDF belongs to a separate job.
10d|Evidence integrity|Selected SHA-256 entries bind the original K4 input, derived CSV, manifest, decisions, metadata and validation artifacts.|The retained package supports checking individual artifact bytes.|The CLI rehashed only the 14 displayed entries of the initial evaluation package. The screenshot ZIP has its own manifest.
10e|Evidence lifecycle|The package panel records metadata materialization and exposes an explicit rebuild action.|The interface distinguishes subsequent working changes from the initial ZIP.|No rebuild was requested. The initial local ZIP must not be used as evidence for the later official assessment.
11|Reviewed CSV replay|The retained native replay reports matching reviewed CSV bytes and reviewed-suggestion hashes.|Two independent artifact comparisons constrain the scope of the replay claim.|Verbatim recorded command output for K4 E3. The result excludes later processing, approval, publication and whole-package identity.|main
11b|Semantic replay|The original and replayed M1 Turtle have identical hashes, 28,577 bytes and 222 triples.|The native result checks the generator, source bindings and graph policy alongside byte identity.|CLI selection from the retained M1 result. These bindings belong to the evaluation job, not the new export.
11c|SHACL replay|The H3 assessment and its replay both report non-conformance with two violations and one warning.|The original and replay records identify the same profile lock and engine.|The first object is the assessment and the second is the replay. Count agreement alone cannot establish finding-level equality.
11d|Integrity verification|The native M1 inspection reports verified bytes in an eight-file result capsule.|The saved inspection explicitly bounds the integrity check.|Verbatim original inspection output. The capsule excludes the source data and executable environment.
12|Resource access|SODPUB exposes an OpenAPI 3.1 contract through Swagger UI, including portal records and dataset versions.|Machine-readable documentation is accessible alongside the local workflow.|This is a local documentation view with native dark styling and externally loaded Swagger assets. The documented server address is a default.
12b|Resource access|Documented job operations cover upload, workflow state, suggestions and review submission.|The contract connects interactive review with API clients.|The displayed descriptions are documentation. No operation was invoked through Swagger.
12c|Resource access|Swagger lists validation, validator execution, artifact index and report operations.|Evidence retrieval and validation are explicit parts of the job API.|The endpoint list is not proof that each validator ran.
12d|Resource access|A projection of the served OpenAPI document exposes workflow, metadata and evidence operation identifiers.|The interface can be inspected without relying on the Swagger renderer.|The CLI selects 13 operations across 12 paths and omits schemas, access conditions and most endpoints.
13|Resource overview|The workbench identifies the active K4 dataset and marks upload, analysis, review and initial packaging as complete.|The overview situates the CSV evidence package within a longer publication process.|Completion applies to the initial CSV job. Later approvals and publication remain separate. Some native controls retain German labels.
13b|Resource overview|The steward view identifies approval as the next task and distinguishes completed checks from open publication.|The guided path exposes the transition from review to release preparation.|The dashboard reflects local prerequisites and descriptive indicators. No approval was issued.
13c|Workflow orchestration|The publication workflow separates semantic preparation, role approvals, evidence packaging and portal readiness.|The seven-stage view distinguishes completed processing from unmet publication prerequisites.|The changes to saved metadata made the initial package outdated. Portal preparation and approval are still open.|main
13d|Resource overview|The steward workbench offers entry points for metadata, semantic modelling and publication targets.|The navigation shows how a completed job can be extended.|The available links make no claim about portal configuration or reachability.
14|Graph policy|The M1 preview reports one connected component, 61 entities and 60 distinct object statements under the selected policy.|All 20 primary resources have outgoing references and meet the three-target bound.|Connectivity ignores direction. Passing the chosen structural constraints does not establish domain completeness.|main
14b|Graph policy|Reducing the outgoing-target limit from three to two blocks the preview for all 20 primary records.|A stricter constraint changes export eligibility without changing the model.|This is a blocked preview. No second export was requested. The list is limited to 20 examples.|main`;
const rows=captionData.split('\n').map(l=>l.split('|'));
assert.deepEqual([...entries.keys()].sort(),rows.map(row=>row[0]).sort());
const cases={'01':'K4 input','01c':'M1','03d':'E1–E3 / W1','06':'K4 metadata','06b':'K4 metadata',
  '07':'H0 comparison only','07b':'H0 comparison only','08':'F / separate illustration','08b':'H3','08c':'F / separate illustration',
  '09b':'W1','10d':'K4 initial package / W1','11':'K4 E3 / W1','11b':'M1','11c':'H3','11d':'M1'};
const images=[],binaries=new Map();
const checkPng=(b,x)=>{
  assert.equal(sha(b),x.sha256,x.filename);assert.equal(b.length,x.bytes);
  const pic=PNG.sync.read(b,{checkCRC:true});assert.equal(pic.width,x.dimensions.width);assert.equal(pic.height,x.dimensions.height);
  assert(pic.data.length===pic.width*pic.height*4);
  assert(pic.data.some((v,i)=>i%4===0&&Math.abs(v-pic.data[0])>20),'Uniform frame');
};
const textrisk=/(?:\b[A-Z]:[\\/]|\/Users\/|\/home\/|\\Users\\+[A-Za-z0-9_.-]+|Bearer\s+[A-Za-z0-9_-]{12,})/i;
for(const [tag,section,caption,contribution,limitation,main] of rows){
  const {data:x,src}=entries.get(tag);
  const b=bin(src);checkPng(b,x);
  assert.deepEqual(x.viewport,{width:1920,height:1080});assert.equal(x.deviceScaleFactor,2);
  assert(x.route||x.command);assert(counts[tag]&&caption&&section&&limitation);
  const api=tag.startsWith('12'),retained=x.job?.startsWith('retained-')||false;
  const jobId=x.job==='retained-K4'?master:x.job==='retained-M1'?mc.jobId:x.job?id(x.job):null;
  assert.equal(jobId,x.jobId);
  let sources=x.sources||[];
  if(x.command){
    const c=x.command.split(' ');
    assert.equal(c[0],'node');assert.equal(c[1],'research/eswc2027/screenshots/evidence.mjs');
    const stdout=execFileSync(process.execPath,c.slice(1));
    assert.equal(sha(stdout),x.stdoutSha256,x.filename);
    assert.equal(sha(stdout),hash(latest('-outputs-'+c.at(-1)+'.txt')));
    assert(!textrisk.test(stdout.toString()));
  }
  if(x.swagger){
    const spec=latest('-swagger-openapi.json');assert.equal(x.openapiSha256,hash(spec));
    sources=[proof(spec)];
  }
  if(!sources.length){
    const related=tag==='01'?[dataset.source.path]:x.job==='M1'?[run+'/M1-graph.json',graph.file.path,
      tag==='01c'?latest('-focus-profile.json'):latest(tag==='14b'?'-semantic-strict.json':'-semantic-allowed.json')]:
      ['06','06b','07','07b','08','08c'].includes(tag)?[run+'/'+x.job+'-validation.json']:
      [pkg('W1')+'/provenance/review-decisions.json',pkg('W1')+'/improved/dataset_improved.csv'];
    if(tag==='03b')related.push(pkg('W1')+'/validation/quality-before.json',pkg('W1')+'/validation/quality-after.json');
    if(['10','10b'].includes(tag))related.push(latest('-extras-artifact-view.json'));
    if(tag==='02'||tag==='03')related.push(k+'/decisions.json',pkg('W1')+'/provenance/review-decision-ledger.json');
    sources=related.map(proof);
  }
  for(const f of sources)assert.equal(hash(f.path),f.sha256);
  const origin=retained?'retained evaluation evidence':api?'new local API documentation capture':'new illustrative workflow';
  const medium=tag==='03d'?'Native HTML report':x.command?(['11','11d'].includes(tag)?'Verbatim saved stdout':'Read-only CLI selection'):x.swagger?'Swagger UI':'Workbench';
  const row={...x,description:caption,caption,section,contribution,placement:main?'Main paper':'Supplementary material',
    dataset:api?null:dataset,sourceDatasetSha256:api?null:source,sodpubVersion:identity.version,gitCommit:identity.gitCommit,
    frontendRoute:x.command||tag==='03d'?null:x.swagger?x.route:'/',evaluationCase:api?null:cases[tag]||x.job,
    observedMetrics:counts[tag],origin,retainedEvaluationEvidence:retained,medium,limitations:limitation,sources};
  images.push(row);binaries.set(x.filename,b);
}

console.log('Checked captures',images.length);
const verificationCommand=docs+'/protocol/verify.mjs';
const evidenceCheck=JSON.parse(execFileSync(process.execPath,[verificationCommand,'--local'],{encoding:'utf8'}));
assert.equal(hash(docs+'/evidence-manifest.json'),evidenceCheck.manifestSha256);
const pubTitle='SODPUB: Evidence-Centric Workflows for Reproducible Semantic Open Data Publishing';
const briefH=['H0','H1','H2','H3'].map(caseId=>{
  const c=j(caseFile(caseId));
  return {caseId,source:proof(caseFile(caseId)),assessment:av(c.original),replay:av(c.replayed),status:c.status,
    countsEqual:c.comparison.checks.countsEqual,conformanceEqual:c.comparison.checks.conformanceEqual};
});
const retained=images.filter(i=>i.retainedEvaluationEvidence).length;
const apiDocs=images.filter(i=>i.filename.startsWith('12')).length;
const illustrated=images.length-retained-apiDocs;
const skipped={filename:'05-knowledge-graph.png',reason:'The Graph tab is a fixed schematic. It does not visualize the M1 instance graph.',
  checked:['apps/frontend/src/panels/InsightPanels.tsx','apps/frontend/src/panels/CombinedRelationGraph.tsx'],
  alternatives:['04-semantic-modeling.png','04d-semantic-turtle.png','14-graph-policy.png']};
const gitReason=identity.gitCommit?null:'git rev-parse --verify HEAD did not resolve a commit in the local working copy. Build digests are recorded separately.';
const manifest={title:pubTitle,collection:'ESWC 2027 Resources Track | Workflows, Services, and APIs',
  assembledAt:new Date().toISOString(),screenshotCount:images.length,retainedEvidenceImages:retained,
  illustrativeWorkflowImages:illustrated,localDocumentationImages:apiDocs,skipped:[skipped],
  capture:{...identity,gitCommitUnavailableReason:gitReason,chromium:images[0].browser,locale:'en-US',timezone:'UTC',mode:'light',
    nativeSwaggerTheme:'dark',format:'PNG',viewport:{width:1920,height:1080},deviceScaleFactor:2,
    note:'Crop coordinates use CSS pixels. See dimensions for the unmodified Playwright PNG. Capture times are UTC and separate from event timestamps.'},
  provenance:{dataset,primary,supplementary:sup,retainedK4JobId:master,retainedM1JobId:mc.jobId,retainedSHACL:briefH,illustrativeJobs:jobs,
    semanticGraph:{...graph,policy:allowed.graphPolicy,control:strict.graphPolicy,generator:preview.methodVersion,reviewedCsvSha256:preview.sourceSha256,
      csvwSha256:preview.csvwSha256,originalCsvwSha256:rdf.expected.csvwSha256},
    referenceCheck:{command:'node '+verificationCommand+' --local',...evidenceCheck,preCapturePinsRechecked:pins.length},
    paths:'Image and script names are relative to the ZIP root. Source and command paths are relative to the SODPUB repository. The archive does not redistribute the evidence stores.',
    metrics:'Metrics may include associated job, case or contract records beyond the visible portion. Workflow names W1 and M1 identify the recipes used for new jobs. F is a separate control.',
    claimLimit:'Local technical illustration only. No additional evaluation cases or independent replications.'},
  scripts:scripts.map(filename=>({filename,sha256:hash(path.join(dir,filename))})),screenshots:images};
const mb=s=>Buffer.from(s.trim()+'\n','utf8');
const index=['# Screenshot index','', '**'+pubTitle+'**','',
  'The links open the original PNGs. Main-paper entries are candidates for selection. The captions describe the visible evidence and should travel with the stated scope.',
  '', 'The series follows the requested numbering. Figure 05 is omitted because the Graph tab has no M1 instance visualization. For the distinction between local demonstrations and frozen evidence, see the [capture report](SCREENSHOT_REPORT.md).',''];
for(const a of images){
  index.push('## ['+a.filename+']('+a.filename+')','',
    '**'+a.section+'** · '+a.placement+' · '+a.medium+' · '+a.origin,'',
    a.caption,'','**Contribution**  ',a.contribution,'','**Limitations**  ',a.limitations,'');
}
const reportTemplate=`# Screenshot collection for ESWC 2027

**@title@**

## Contents and figure selection

The archive contains **@total@ lossless PNGs** covering 13 of the 14 requested topics. It contains @new@ new workflow views, @old@ views of retained evidence and @api@ local documentation views. Each PNG is a direct browser capture. The [index](SCREENSHOT_INDEX.md) gives a proposed caption, placement, section, contribution and limitation for each. The [manifest](SCREENSHOT_MANIFEST.json) records dimensions, capture times, routes or commands, metrics, sources and SHA-256 digests.

| Manuscript use | Recommended images | Point to retain in the caption |
| --- | --- | --- |
| Resource overview | [13c](13c-publishing-workflow.png) | CSV completion leaves evidence refresh and publication approval as separate steps. |
| Worked example | [02](02-transformation-review.png), [03](03-transformation-results.png), [03c](03c-decision-evidence.png) | A change, rejection and accepted override have different effects. Pair 03 with 03c if space is limited. |
| Semantic model | [04](04-semantic-modeling.png) | The gust mapping connects an actual column, SOSA class, typed property and object relation. |
| Graph policy | [14](14-graph-policy.png) and [14b](14b-graph-policy-strict.png) | The same graph passes a three-target bound and exceeds a two-target bound. |
| Validation | [07b](07b-shacl-validation-details.png) and [08](08-shacl-validation-findings.png) | Two new local assessments. For a statement specifically about H3, use [08b](08b-h3-assessment.png) and [11c](11c-shacl-replay.png). |
| Replay evidence | [11](11-replay-results.png) and [11b](11b-semantic-replay.png) | The retained results identify which bytes were compared. |

For a short paper, prioritise 03 with 03c, 04 and the policy pair. Use full column width for the wider panels. Put long digests and serialized graphs in supplementary material. No captions, arrows, simulated controls, styling overrides or image edits were applied.

## What was observed

**Dataset and attribution.** Deutscher Wetterdienst, Climate Data Center, *Tägliche Stationsbeobachtungen (KL)*, station 00011 Donaueschingen (Landeplatz), [historical source](https://opendata.dwd.de/climate_environment/CDC/observations_germany/climate/daily/kl/historical/tageswerte_KL_00011_19800901_20251231_hist.zip), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The retained intake records retrieval on 2 October 2026. K4 selects 20 of 366 eligible days in 2024, retains five provider columns, adds a study row identifier and reserializes the sample. W1 and M1 apply different reviews to these bytes. See ~@docs@/evidence/K4/attribution.md~.

The sample ~K4-dwd-wind-2024.csv~ is the 1,171-byte semicolon-delimited file ~@primary@/inputs/K4/source.csv~. Its SHA-256 is ~@source@~. The supplementary ~frozen/K4.csv~ and all three new jobs' original CSVs matched it. Figure 01 is a local pre-upload inspection, captured again with settings expanded. The uploaded file and completed job appear in 13. Figure 01b reports the server profile and issue index. Zero index findings can coexist with whitespace proposals and the QN_3 frequency profile in 01c.

**Retained evidence from 15 December 2026.** The primary reference is ~@primary@~ and the supplement is ~@sup@~. W1 is a retrospective extraction from K4 E1–E3. K4 job ~@master@~ supplies the native report, provenance, initial checksums and reviewed CSV replay. The H cases use metadata derived from that job. M1 uses separate job ~@origM1@~. The screenshots do not increase the original 45-case evaluation or add statistical repetitions.

| Retained case | Conforms | Violations | Warnings | Info | Replay flag and counts agree | Images |
| --- | --- | ---: | ---: | ---: | --- | --- |
@caseRows@

H0–H2 provide context only. For H3, the assessment targets the missing title and description and the deprecated owl:versionInfo statement. The editor has no arbitrary Turtle input for that perturbation. Figure 08b selects actual finding details from the retained assessment. Figure 11c shows assessment followed by replay. Severity totals alone cannot establish finding-level equality. The original comparison record in ~@sup@/cases/H3.json~ is the separate evidence for that question.

The native CSV replay (11) compared the improved CSV and reviewed-suggestion projection. The M1 result (11b) records matching Turtle bytes, generator, graph-policy and source checks. The eight-file integrity result (11d) applies to that result capsule. No new replay was counted. The CLI figures display ordinary Chromium plain text from the commands in the manifest. Figures 11 and 11d use the saved stdout verbatim. The other command views are explicit field or line selections. Figure 03c additionally derives counts and joins the ledger to the decision records, ChangeSet and CSV. Figure 10d reads the primary checksum file and rehashes all 14 displayed entries. The retained HTML report in 03d checks the internal profile ~sodpub-dcat-core-1~ separately from GovData validation.

## Newly executed illustrations on 16 December 2026

| Local job | Identifier | Processing |
| --- | --- | --- |
| W1 recipe | ~@w1@~ | Full evidence profile, browser upload, original K4 title and description, scripted decisions in the classic editor, then API metadata review and materialization. |
| M1 recipe | ~@m1@~ | Native API upload, separate frozen decisions, import, primary and child model review, preview and export. The browser inspected the saved model, column profile, export and two policies. |
| F | ~@f@~ | Distinct local job with the supplementary title and description, W1 decisions and the licence label ~CC BY 4.0~ in place of its URI. This is a separate illustration of the findings UI. |

**Review.** The W1 upload uses a descriptive filename where the retained package records ~dataset.csv~. The automation checked all 85 proposals against the frozen tuples and the submitted decision array against ~@primary@/datasets/K4/decisions.json~. Of 57 acceptances, 29 produced entries in the ChangeSet and 28 left the value unchanged. The other 28 proposals were rejected. These totals include header suggestions. In the first row, ~chg_000007~ removes three leading spaces from QN_3, ~chg_000008~ leaves the original FX after rejection, and ~chg_000009~ retains the original FM by override. The reviewed CSV hash ~@csv@~ matches the retained result. The rationales came from automated technical review. They do not document independent human decisions.

**Semantic export.** M1 applies 60 trims and rejects 25 suggestions, preserving QN_3. Its reviewed CSV SHA-256 is ~@mCsv@~. The local K4 vocabulary describes daily records and station resources, with SOSA observations and xsd:decimal results. Parsing the new ~instances.ttl~ counted @entities@ subjects (20 records, 40 observations and one station), @links@ distinct non-type object statements, @decimals@ decimal results and @triples@ triples. The @bytes@-byte export from ~@generator@~ matched both retained reference and replay Turtle digests, ~@turtle@~. The new CSVW digest ~@csvw@~ differs from the original ~@refCsvw@~. Matching Turtle does not imply identical metadata, evidence revisions or packages.

The baseline requires acyclicity, connectivity, outgoing coverage and maximum incoming and outgoing counts of 20 and 3. The second preview changes only the outgoing bound to 2. All 20 primary sources then exceed the limit. The preview reports the same Turtle digest and blocks export. No stricter export was requested.

**Official validation.** The saved W1 metadata uses the DWD publisher, TECH theme and the controlled licence URI. The positive assessment returned true and zero findings. Job F returned false, one licence violation, one vocabulary warning and zero informational findings. Both used ~govdata-dcat-ap-de-3.0~, ~rdf-validate-shacl~ 0.6.5 and profile lock ~@lock@~. Their 27-quad inputs carry new job identifiers. Neither is the retained H0 or H3 input. The title and description in F also differ from W1. No added representation was saved in 06b. No publication or approval was performed.

## Boundaries and technical issues

- **05-knowledge-graph.png was skipped.** The Graph tab in ~apps/frontend/src/panels/InsightPanels.tsx~ displays a fixed schematic. ~apps/frontend/src/panels/CombinedRelationGraph.tsx~ provides analytical summaries. Neither renders the actual M1 instance network. See 04b, 04d and 14 for the child entities, serialized triples and graph counts.
- **Evidence explorer.** The tab shows a two-item badge and no grouped links. The actual ~GET /api/jobs/{jobId}/artifacts~ response contains @index@ entries. Figure 10c selects 14 from this response. The displayed badge is unreliable for counting files. The initial local checksum list no longer matches the working manifest and DCAT file after materialization. The workflow flags the package as outdated. Figure 10d therefore uses the retained primary package. Figure 10b shows controls only. This capture did not test a new ZIP download or rebuild.
- **Language and rendering.** The workbench used English and light mode. Native German strings remain in some controls and SHACL messages. Swagger uses its own dark theme. The embedded help launcher can appear at the margin. The browser viewport was 1920 × 1080 CSS pixels with scale factor 2. Clipped sections can exceed the viewport height. Each manifest entry gives the actual PNG dimensions and capture time in UTC.
- **Recovery.** The original upload succeeded while automation waited on a different endpoint. It resumed the admitted job after checking its state. A conservative path filter initially misread an HTTP URI and was narrowed to drive paths. An empty explorer caused a visibility timeout. The native Swagger assets required network access and its operation blocks required scrolling. A stalled report capture was interrupted and superseded by an offline view of the existing HTML. A local-storage check designed for the workbench was replaced there by a check of the report job identifier. The interrupted service left an ownership marker under ~@run@/api~. It was left intact. Use a fresh isolated capture directory for future runs. These technical retries were not new evaluation results.
- **Scope.** The API contract served OpenAPI @oa@ with @paths@ paths and @ops@ operations across @tags@ tags. Figures 12–12d describe documentation, not endpoint execution coverage. There is no claim of independent reproduction, clean installation, new empirical outcomes, domain correctness, FAIR compliance, scalability or comparative advantage.

## Capture and verification record

The working copy reported SODPUB @version@. A Git commit could not be resolved locally, so the manifest records ~null~. Capture used existing builds with the following digests matched to the primary freeze before submitting any job.

| Component | SHA-256 |
| --- | --- |
| Build inputs | ~@src@~ |
| Compiled API and core | ~@compiled@~ |
| Frontend | ~@front@~ |

Node @node@, Playwright @pw@ and Chromium @browser@ ran on Windows with UTC browser time. The compiled API and frontend listened on isolated loopback ports. No main workspace service, public portal or external data upload was required. The job store is separate from both evaluations. The capture scripts, index, report, manifest and original selected PNGs are the contents of the delivery. Local job stores, input archives and validation dependencies remain external to it.

After capture, @pins@ pre-capture references were rehashed. The read-only command ~node @docs@/protocol/verify.mjs --local~ verified @primaryCount@ primary files and @raw@ raw files, reporting @bundle@ bundle members. Each image digest, dimensions and PNG CRCs were checked. Each command view was reselected and its stdout digest compared. The packaging script extracts the ZIP into a fresh directory, checks every member and decodes each extracted image with a PNG reader and Chromium.

### Repeating the capture

Use the SODPUB repository root, the original private research stores, the matching compiled builds and installed packages including Playwright Chromium. Copy the three scripts to ~research/eswc2027/screenshots/~ if needed. The example uses a fresh directory. Swagger needs access to its native web assets. These commands create new job IDs and timestamps. The captions and selection are specific to this collection and must be checked before using them for another run.

~~~text
node research/eswc2027/screenshots/capture.mjs eswc-shots-new start
node research/eswc2027/screenshots/capture.mjs eswc-shots-new workbench
node research/eswc2027/screenshots/capture.mjs eswc-shots-new semantic
node research/eswc2027/screenshots/capture.mjs eswc-shots-new findings
node research/eswc2027/screenshots/capture.mjs eswc-shots-new extras
node research/eswc2027/screenshots/capture.mjs eswc-shots-new focus
node research/eswc2027/screenshots/capture.mjs eswc-shots-new swagger
node research/eswc2027/screenshots/capture.mjs eswc-shots-new report
node research/eswc2027/screenshots/capture.mjs eswc-shots-new outputs
node research/eswc2027/screenshots/assemble.mjs eswc-shots-new check
~~~

Use ~assemble.mjs <run-name> build~ only in a fresh output directory containing the scripts. Existing delivery files are protected against replacement. ~assemble.mjs <run-name> verify~ checks a built archive with the corresponding local capture records. All screenshot files are at the root of the archive.
`;
const replacements={
  title:pubTitle,total:images.length,new:illustrated,old:retained,api:apiDocs,docs,primary,sup,source,master,origM1:mc.jobId,
  caseRows:briefH.map(({caseId,assessment:a,countsEqual,conformanceEqual})=>
    ['| '+caseId,a.conforms,a.counts.violations,a.counts.warnings,a.counts.info,countsEqual&&conformanceEqual?'Yes':'No',caseId==='H3'?'08b and 11c |':'Context only |'].join(' | ')).join('\n'),
  w1:id('W1'),m1:id('M1'),f:id('F'),csv:jobs.W1.reviewed.sha256,mCsv:jobs.M1.reviewed.sha256,entities:graph.entities,links:graph.objectLinks,
  decimals:graph.decimalResults,triples:graph.triples,bytes:graph.file.bytes.toLocaleString('en-US'),generator:preview.methodVersion,turtle:graph.file.sha256,
  csvw:preview.csvwSha256,refCsvw:rdf.expected.csvwSha256,lock:val.profileLockSha256,index:counts['10c'].indexedEntries.toLocaleString('en-US'),run,
  oa:apiCounts.openapi,paths:apiCounts.paths,ops:apiCounts.operations,tags:apiCounts.tags,version:identity.version,
  src:identity.sourceSha256,compiled:identity.compiledApiCoreSha256,front:identity.frontendSha256,node:identity.node,pw:identity.playwright,
  browser:images[0].browser,pins:pins.length,primaryCount:evidenceCheck.primaryFilesVerified,raw:evidenceCheck.rawFilesVerified.toLocaleString('en-US'),
  bundle:evidenceCheck.bundleFiles
};
const report=reportTemplate.replaceAll('~',String.fromCharCode(96)).replace(/@(\w+)@/g,(_,k)=>{
  assert(replacements[k]!==undefined,k);return replacements[k];
});
assert(!/@\w+@/.test(report));
const nameOfManifest='SCREENSHOT_MANIFEST.json';
binaries.set(nameOfManifest,mb(JSON.stringify(manifest,null,2)));
binaries.set('SCREENSHOT_INDEX.md',mb(index.join('\n')));
binaries.set('SCREENSHOT_REPORT.md',mb(report));
for(const file of scripts)binaries.set(file,bin(path.join(dir,file)));
const expected=[...binaries.keys()].sort();
for(const [file,b] of binaries){
  assert(/^[a-zA-Z0-9._-]+$/.test(file));
  if(!file.endsWith('.png'))assert(!textrisk.test(b.toString('utf8')),file);
}
for(const match of (report+'\n'+index.join('\n')).matchAll(/\]\(([^)]+)\)/g)){
  if(!match[1].startsWith('https://'))assert(binaries.has(match[1]),match[1]);
}
const target=path.join(dir,archive);
console.log('Coverage',{retained,illustrated,apiDocs,commands:images.filter(i=>i.command).length,
  pngBytes:images.reduce((n,x)=>n+x.bytes,0),pins:pins.length,files:expected.length});
assert(['check','build','verify'].includes(mode));
if(mode==='check')process.exit(0);
if(mode==='build'){
  for(const file of [...expected,archive])if(!scripts.includes(file))assert(!fs.existsSync(path.join(dir,file)),'Existing '+file);
  for(const [file,bytes] of binaries)if(!scripts.includes(file))fs.writeFileSync(path.join(dir,file),bytes,{flag:'wx'});
  const zip=new yazl.ZipFile();
  const stream=pipeline(zip.outputStream,fs.createWriteStream(target,{flags:'wx'}));
  for(const [file,bytes] of binaries)zip.addBuffer(bytes,file,{compress:!file.endsWith('.png')});
  zip.end();await stream;
}
const tar=process.platform==='win32'?'tar.exe':'bsdtar';
const members=execFileSync(tar,['-tf',target],{encoding:'utf8'}).trim().split(/\r?\n/).sort();
assert.deepEqual(members,expected);
const unpack=fs.mkdtempSync(run+'/extraction-');
execFileSync(tar,['-xf',target,'-C',unpack]);
assert.deepEqual(ls(unpack).sort(),expected);
for(const member of expected){
  assert(fs.lstatSync(path.join(unpack,member)).isFile());
  const actual=hash(path.join(unpack,member));
  assert.equal(actual,hash(path.join(dir,member)),member);
  if(mode==='build'||member!==nameOfManifest)assert.equal(actual,sha(binaries.get(member)),member);
}
const extracted=j(path.join(unpack,nameOfManifest));
assert.equal(extracted.screenshotCount,images.length);
assert.deepEqual(extracted.screenshots,images);
assert.deepEqual(extracted.screenshots.map(x=>x.filename).sort(),members.filter(n=>n.endsWith('.png')));
const browser=await chromium.launch({headless:true});
const results=[];
try{
  const page=await browser.newPage({offline:true});
  page.setDefaultTimeout(15000);
  for(const x of extracted.screenshots){
    const file=path.join(unpack,x.filename);
    checkPng(bin(file),x);
    await page.goto(pathToFileURL(path.resolve(file)).href);
    const dimensions=await page.locator('img').first().evaluate(async el=>{
      await el.decode();
      return {width:el.naturalWidth,height:el.naturalHeight};
    });
    assert.deepEqual(dimensions,x.dimensions,x.filename);
    results.push({file:x.filename,sha256:hash(file),dimensions});
  }
}finally{await browser.close();}
const check={finishedAt:new Date().toISOString(),archive,bytes:fs.statSync(target).size,sha256:hash(target),
  extraction:unpack,verifiedFiles:expected.length,decodedPngs:results.length,manifestSha256:hash(path.join(unpack,nameOfManifest)),
  chromium:browser.version()};
fs.writeFileSync(unpack+'-verification.json',mb(JSON.stringify({...check,results},null,2)),{flag:'wx'});
console.log(JSON.stringify(check));
