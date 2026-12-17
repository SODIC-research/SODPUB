// Read-only analysis of a single, already completed run. No application calls.
// At repository root, render.mjs --check prepares the report in memory only.
// A new render refuses to overwrite any existing document or evidence.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { parse } from 'csv-parse/sync';
import { Parser, Store } from 'n3';

const out = 'docs/research/eswc2027-supplementary-evaluation';
const run = 'data/eswc2027-supplementary-evaluation/attempt-01';
const pin = 'aa470eb774edb0ce9911a5ca67390772ae17e9e191eb072bf5caf1f75514e71c';
const frozen = run + '/frozen';
const semantic = run + '/semantic';
const read = file => fs.readFileSync(file, 'utf8');
const json = file => JSON.parse(read(file));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const proof = (file, b = fs.readFileSync(file)) => ({path:file, bytes:b.length, sha256:sha(b)});
const check = x => assert.deepEqual(proof(x.path), {path:x.path, bytes:x.bytes, sha256:x.sha256}, x.path);
const all = obj => Object.values(obj).every(v=>v === true);
const csv = file => parse(read(file), {delimiter:';', bom:true});
const ttl = text => new Parser({format:'text/turtle'}).parse(text);
const pretty = v => JSON.stringify(v,null,2);
const tick = String.fromCharCode(96);
const q = x => tick + x + tick;
const block = (type,s) => tick.repeat(3)+type+'\n'+s.trimEnd()+'\n'+tick.repeat(3);
const files = new Map(), copies = {};
function add(name, value) {
  assert(!files.has(name) && !name.includes('..') && !path.isAbsolute(name));
  const b = Buffer.isBuffer(value) ? value : Buffer.from((typeof value==='string'?value.trim():pretty(value))+'\n');
  files.set(name,b);
  return proof(out+'/'+name,b);
}
function copy(key,source) {
  const b = fs.readFileSync(source);
  const target = 'evidence/'+key;
  copies[target] = source;
  return add(target,b);
}
const freeze = json(run+'/freeze.json'), end = json(run+'/completion.json'), start = json(run+'/start.json');
const spec = json(frozen+'/protocol.json'), ref = json(frozen+'/reference.json');
const primary = ref.root, k4 = primary+'/datasets/K4', sw = freeze.software;
const previous = json(primary+'/results.json');
const profile = json(frozen+'/profile.lock.json');
const book = new Map(ref.used.map(it=>[it.path,it]));
assert.equal(proof(run+'/freeze.json').sha256,pin);
assert.equal(end.freezeSha256,pin);
assert.equal(start.pin,pin);
assert(end.unchanged && freeze.frozenAt < start.startedAt && start.startedAt===end.startedAt);
assert.equal(primary,'data/eswc2027-resource-evaluation/2026-12-15-run-03');
assert.equal(ref.freeze.sha256,freeze.primaryPin);
assert.equal(ref.manifest.sha256,freeze.primaryManifestPin);
assert.equal(previous.freezeSha256,freeze.primaryPin);
assert.equal(previous.sourceSha256,sw.sourceSha256);
assert.equal(previous.results.length,45);
assert.equal(ref.used.length,68);
assert.equal(freeze.protocolSha256,proof(frozen+'/protocol.json').sha256);
assert.deepEqual(sw,json(frozen+'/software.json'));
for(const record of [...ref.used,ref.manifest,...sw.harness,...end.cases.map(x=>x.record)]) check(record);
for(const record of freeze.files) check({...record,path:frozen+'/'+record.path});
const ids = end.cases.map(c=>c.id);
assert.deepEqual(ids,['H0','H1','H2','H3','M1']);
const cases = end.cases.map(c=>json(c.record.path));
for (const [i,row] of cases.entries()) {
  assert.equal(row.id,ids[i]);
  assert.equal(row.pin,pin);
  assert.equal(row.status,end.cases[i].status);
  assert.equal(row.status,'passed','These manuscript statements apply only to the retained attempt.');
  assert(start.startedAt<=row.startedAt && row.startedAt<=row.finishedAt && row.finishedAt<=end.finishedAt);
  check(row.input);
  for (const command of row.commands) {
    assert.deepEqual(json(run+'/commands/'+command.label+'/command.json'),command);
  }
  copy('cases/'+row.id+'.json',end.cases[i].record.path);
}
for (const file of ['freeze.json','freeze.sha256','completion.json']) copy(file,run+'/'+file);
for (const file of ['protocol.json','software.json','profile.lock.json']) copy(file,frozen+'/'+file);
const input = ref.dataset.input;
const selection = json(ref.dataset.selection.path);
const intake = json(ref.dataset.intake.path);
const archive = intake.downloads.find(x=>x.file.includes('tageswerte_KL_00011'));
const sourceMember = intake.extractedMembers.find(x=>x.sha256===selection.sourceSha256);
assert.equal(selection.outputSha256,input.sha256);
assert.equal(input.sha256,intake.sourceCsvSha256);
assert.equal(input.sha256,proof(frozen+'/K4.csv').sha256);
assert.equal(sourceMember.sha256,ref.dataset.providerSourceSha256);
const attribution = 'Deutscher Wetterdienst (DWD), Climate Data Center, *Tägliche Stationsbeobachtungen (KL)*, station 00011 Donaueschingen (Landeplatz), [historical archive]('+archive.url+'), retrieved 2 October 2026 according to the retained intake, [CC BY 4.0]('+intake.license.url+'). The K4 sample selects 20 of 366 eligible days in 2024, keeps five source fields and adds a study row identifier. CSV serialization changed. See the [selection](evidence/K4/source.selection.json) and [intake](evidence/K4/source.intake.json).';
for(const file of ['source.csv','source.selection.json','source.intake.json']) copy('K4/'+file,primary+'/inputs/K4/'+file);
add('evidence/K4/attribution.md','# K4 source and modifications\n\n'+attribution.replaceAll('(evidence/K4/','(')+'\n\nW1 documents the retained review and CSV replay. M1 uses a separate review, trims three fields per row and generates a new graph. Both are technical transformations of the sample. The original source note is '+q(spec.origins.dwd)+'.');

// W1 is an extraction from E1-E3. Join by ID, then cross-check positions and physical values.
const original = k4+'/initial-package';
const provenance = original+'/provenance';
const resultFile = k4+'/csv-replay/replay-result.json';
const replay = json(resultFile);
const replica = k4+'/csv-replay/'+replay.replayJobId+'/sodpub-output';
const E2 = json(primary+'/cases/E2-K4-decision-traceability.json');
const E3 = json(primary+'/cases/E3-K4-reviewed-csv-replay.json');
assert.equal(E2.status,'passed');
assert.equal(E3.status,'passed');
assert.equal(replay.status,'matched');
assert.equal(replay.manifestSha256,proof(original+'/reproducibility/reviewed-replay.json').sha256);
const get = file => json(provenance+'/'+file+'.json');
const proposals = get('suggestions'), submission = get('review-submission'), ledger = get('review-decision-ledger');
const decisions = get('review-decisions'), changes = get('changeset'), catalogue = get('rule-catalog');
const ruleIndex = catalogue.findIndex(x=>x.id==='value.trim_whitespace');
const rule = catalogue[ruleIndex];
const provFile = provenance+'/prov-o.ttl', prov = read(provFile), provLines = prov.split('\n');
const context = provLines.slice(0,26).join('\n'), related = provLines.slice(70,93).join('\n');
const prefixes = provLines.filter(l=>l.startsWith('@prefix')).join('\n');
const snippet = prefixes+'\n\n'+related+'\n';
assert.equal(ttl(snippet).length,23);
assert.equal(submission.jobId,replay.sourceJobId);
assert.equal(submission.sourceSha256,input.sha256);
assert.deepEqual(submission.decisions,json(k4+'/decisions.json'));
const paths = {
  sourceCsv:[original+'/original/dataset.csv',replica+'/original/dataset.csv'],
  reviewedCsv:[original+'/improved/dataset_improved.csv',replica+'/improved/dataset_improved.csv'],
  reviewedSuggestions:[k4+'/source-reviewed-suggestions.json',k4+'/replay-reviewed-suggestions.json']
};
const stages = ['original','replayed'];
const digests = {};
for(const [kind,pair] of Object.entries(paths)){
  const [x,y] = pair.map(file=>book.get(file));
  assert.equal(x.sha256,y.sha256);
  assert(fs.readFileSync(x.path).equals(fs.readFileSync(y.path)));
  digests[kind]={original:x,replayed:y,byteIdentical:true};
  pair.forEach((file,i)=>copy('W1/'+stages[i]+'-'+kind+(kind==='reviewedSuggestions'?'.json':'.csv'),file));
}
assert.equal(digests.sourceCsv.original.sha256,input.sha256);
for (const [i,folder] of [original,replica].entries()) {
  const protocol = json(folder+'/reproducibility/reviewed-replay.json');
  const output = digests.reviewedCsv[stages[i]], suggestions = digests.reviewedSuggestions[stages[i]];
  assert.deepEqual(protocol.expectedCsv,{bytes:output.bytes,sha256:output.sha256});
  assert.deepEqual(protocol.expectedCsv,i?replay.actualCsv:replay.expectedCsv);
  assert.equal(protocol.reviewedSuggestionsSha256,suggestions.sha256);
  assert.equal(suggestions.sha256,i?replay.replayReviewedSuggestionsSha256:replay.originalReviewedSuggestionsSha256);
  copy('W1/'+stages[i]+'-protocol.json',folder+'/reproducibility/reviewed-replay.json');
}
const rows = csv(input.path), [outRows,replayedRows]=paths.reviewedCsv.map(csv);
const sourceLine = read(input.path).split(/\r?\n/);
assert.deepEqual(outRows,replayedRows);
assert.equal(rows.length,21);
assert.equal(rows[1][0],selection.rows[0].studyRowId);
assert.equal(rows[1].join(';'),sourceLine[1]);
const reviewed = json(paths.reviewedSuggestions[0]);
const selected = proposals.slice(6,9).map((proposal,i)=>{
  const {id,rowIndex,columnIndex:c,oldValue,newValue} = proposal;
  const position = rowIndex+1;
  const index = arr => {
    const indices = arr.flatMap((x,k)=>(x.suggestionId??x.id)===id?[k]:[]);
    assert.equal(indices.length,1);
    return indices[0];
  };
  const proposalIndex=index(proposals),submissionIndex=index(submission.decisions);
  const decisionIndex=index(decisions),ledgerIndex=index(ledger.entries),reviewedIndex=index(reviewed);
  const submit=submission.decisions[submissionIndex], resolution=decisions[decisionIndex], entry=ledger.entries[ledgerIndex];
  const changeIndex=changes.findIndex(x=>x.id===id), change=changes[changeIndex]??null;
  const actual=outRows[position][c], replayed=replayedRows[position][c];
  const applied=oldValue!==actual, accepted=submit.accepted;
  const sourceColumn=selection.columns.find(k=>k.preservedHeader===rows[0][c]);
  assert.equal(rowIndex,0);
  assert.equal(c,i+3);
  assert.equal(proposal.rule,rule.id);
  assert.equal(proposal.columnTitle,rows[0][c]);
  assert.equal(proposal.column,sourceColumn.preservedHeader);
  assert.equal(oldValue,rows[position][c]);
  assert.equal(oldValue.trim(),newValue);
  assert.deepEqual([entry.rowIndex,entry.columnIndex,entry.oldValue,entry.proposedNewValue],[rowIndex,c,oldValue,newValue]);
  assert.equal(entry.accepted,accepted);
  assert.equal(entry.finalNewValue,submit.newValue??newValue);
  assert.equal(resolution.accepted,accepted);
  assert.equal(resolution.newValue,entry.finalNewValue);
  assert.equal(reviewed[reviewedIndex].newValue,resolution.newValue);
  assert.equal(reviewed[reviewedIndex].accepted,accepted);
  assert.equal(resolution.applied,applied);
  assert.equal(actual,accepted?entry.finalNewValue:oldValue);
  assert.equal(actual,replayed);
  assert.equal(applied,Boolean(change));
  const lines=provLines.flatMap((l,n)=>l.includes(id)?[n+1]:[]);
  if(applied) {
    assert.equal(index(changes),changeIndex);
    assert.deepEqual(change,reviewed[reviewedIndex]);
    assert(lines.length && lines.every(n=>n>=71&&n<=93));
    assert(related.includes('sodpub:oldValue '+JSON.stringify(oldValue)) && related.includes('sodpub:newValue '+JSON.stringify(actual)));
    assert(related.includes('sodpub:suggestionId "'+id+'"') && related.includes('prov:wasDerivedFrom'));
  } else assert.equal(lines.length,0);
  return {id,classification:applied?'applied':accepted?'accepted-no-op':'rejected',rowIndex,columnIndex:c,
    csvLine:position+1,csvField:c+1,sourceColumn,originalColumn:rows[0][c],resultColumn:outRows[0][c],
    originalValue:oldValue,proposedValue:newValue,accepted,applied,actualValue:actual,replayedValue:replayed,
    proposal,submittedDecision:submit,recordedDecision:resolution,reviewLedgerEntry:entry,
    reviewedSuggestion:reviewed[reviewedIndex],changeSetEntry:change,provIdentifierLines:lines,
    zeroBasedIndices:{proposal:proposalIndex,submission:submissionIndex,recordedDecision:decisionIndex,ledger:ledgerIndex,
      reviewedSuggestion:reviewedIndex,changeSet:changeIndex<0?null:changeIndex,rule:ruleIndex}};
});
assert.deepEqual(selected.map(x=>[x.id,x.classification]),[['chg_000007','applied'],['chg_000008','rejected'],['chg_000009','accepted-no-op']]);
assert.equal(selected[0].zeroBasedIndices.changeSet,2);
for(const key of ['suggestions.json','review-decision-ledger.json','rule-catalog.json','review-decisions.json','changeset.json','prov-o.ttl','review-submission.json']) copy('W1/'+key,provenance+'/'+key);
copy('W1/replay-result.json',resultFile);
add('evidence/W1/change-excerpt.ttl',snippet);
const usedW1=ref.used.filter(e=>e.path.startsWith(primary+'/inputs/K4/') || e.path.startsWith(original+'/') ||
  e.path.startsWith(replica+'/') || e.path.startsWith(k4+'/csv-replay/replay-result') ||
  /\/(E[123]-K4-[^/]+|decisions|traceability-oracle|source-reviewed-suggestions|replay-reviewed-suggestions|protocol)\.json$/.test(e.path));
const worked = {id:'W1',kind:'retrospective-extraction',primary,primaryPin:freeze.primaryPin,version:sw.version,sourceSha256:sw.sourceSha256,
  selection:spec.selection,dataset:ref.dataset,sourceMember,archive,actor:ref.decisionActor,independentReview:false,
  jobId:submission.jobId,submittedAt:submission.submittedAt,submissionMode:submission.mode,ledgerMode:ledger.mode,ledgerGeneratedAt:ledger.generatedAt,
  originalHeader:sourceLine[0],originalRow:sourceLine[1],resultHeader:outRows[0],resultRow:outRows[1],sourcePosition:selection.rows[0],
  columnConvention:'Zero-based data row and column in K4. CSV line and field are one-based with header on line 1. Provider positions from the selection manifest.',
  rule,primaryE2Counts:E2.observed,examples:selected,
  provO:{source:book.get(provFile),linesOneBased:[71,93],prefixes,workflowContextLines1to26:context,exactBlock:related,excerpt:snippet},
  sha256Pairs:digests,originalReplayRecord:replay,projectionMethod:E3.observed.artifactMethod,evidence:usedW1};
add('worked-example.json',worked);

// Bundle the four native assessment directories with their original dependency layout.
// The archive is a post-run container. Every member is byte-for-byte retained evidence.
import tar from 'tar-stream';
async function packNative(paths) {
  const pack = tar.pack(), buffers = [];
  const consume = (async()=>{ for await (const chunk of pack) buffers.push(chunk); })();
  for(const file of paths) {
    const name=file.slice((run+'/shacl/').length);
    assert(/^(H[0-3])\/assessment\/[\w./-]+$/.test(name) && !name.includes('..'));
    const bytes=fs.readFileSync(file);
    await new Promise((ok,err)=>pack.entry({name,mtime:new Date(0),mode:0o644,size:bytes.length},bytes,e=>e?err(e):ok()));
  }
  pack.finalize();
  await consume;
  return add('evidence/assessments.tar.gz',gzipSync(Buffer.concat(buffers),{level:9}));
}
const h = cases.slice(0,4), m = cases[4], nativeFiles=[];
const baseInput=read(ref.assessment+'/input.ttl');
const shacl = h.map((r,i)=>{
  const {id,original:x,replayed:y,comparison:delta}=r, design=spec.design[i];
  const folder=run+'/shacl/'+id, a=folder+'/assessment';
  assert.equal(id,design.id);
  assert.deepEqual(design.expected,r.expected);
  assert.deepEqual(x,json(a+'/assessment.json'));
  assert.deepEqual(y,json(folder+'/replayed.json'));
  assert.deepEqual(delta,json(folder+'/comparison.json'));
  assert.deepEqual(x.results,y.results);
  assert.deepEqual({conforms:x.conforms,counts:x.counts},r.expected);
  assert.deepEqual({conforms:y.conforms,counts:y.counts},r.expected);
  assert(delta.rawOrderedFindingsEqual && delta.rawFindingMultisetsEqual && delta.normalizedCompleteFindingsEqual);
  assert(all(delta.checks) && y.inputHashesVerified);
  let patched=baseInput;
  for(const op of design.patch) {
    if(op.op==='remove') {assert(patched.includes(op.line+'\n')); patched=patched.replace(op.line+'\n','');}
    else {assert.equal(op.op,'add'); patched+=op.line+'\n';}
  }
  assert.equal(read(a+'/input.ttl'),patched);
  assert.equal(sha(patched),design.input.sha256);
  assert.equal(proof(a+'/report.ttl').sha256,x.evidence.reportSha256);
  assert.equal(proof(a+'/shapes.ttl').sha256,x.evidence.shapesSha256);
  assert.equal(proof(a+'/profile.lock.json').sha256,sw.profileLock.sha256);
  for(const item of profile.files) {
    assert.equal(proof(a+'/profile/'+item.file).sha256,item.sha256);
    assert.equal(proof(frozen+'/profile/'+item.file).sha256,item.sha256);
    nativeFiles.push(a+'/profile/'+item.file);
  }
  for(const key of ['input.ttl','report.ttl','assessment.json','profile.lock.json','shapes.ttl']) {
    nativeFiles.push(a+'/'+key);
    if(!['profile.lock.json','shapes.ttl'].includes(key))copy(id+'/'+key,a+'/'+key);
  }
  for(const key of ['replayed.json','comparison.json']) copy(id+'/'+key,folder+'/'+key);
  return {...r,design,assessmentDirectory:a,dependencyLock:proof(a+'/profile.lock.json'),nativeReplayOutcome:'completed, flag and severity counts matched',
    findingComparisonScope:'All fields in the returned arrays. Original report hash verified. No second report graph compared.'};
});
assert.equal(new Set(h.map(r=>r.original.evidence.shapesSha256)).size,1);
assert.deepEqual(h.map(r=>[r.original.conforms,r.original.counts.violations,r.original.counts.warnings,r.original.counts.info]),
  [[true,0,0,0],[false,1,0,0],[false,0,1,0],[false,2,1,0]]);
const nativeBundle=await packNative(nativeFiles);
const preview=json(semantic+'/preview.json'), again=json(semantic+'/replay/replayed-preview.json');
const mapping=json(frozen+'/mappings.json'), graph=json(semantic+'/source-graph-comparison.json');
const metadata=m.jobDirectory+'/metadata', mReviews=json(m.jobDirectory+'/provenance/review-decisions.json');
const byId= new Map(json(m.jobDirectory+'/provenance/suggestions.json').map(v=>[v.id,v]));
assert.equal(mReviews.length,85);
assert.equal(mReviews.filter(x=>x.accepted && x.applied).length,60);
assert.equal(mReviews.filter(x=>!x.accepted && !x.applied && byId.get(x.suggestionId).rowIndex===null).length,5);
assert.equal(mReviews.filter(x=>!x.accepted && !x.applied && byId.get(x.suggestionId).rowIndex!==null && byId.get(x.suggestionId).columnIndex===3).length,20);
assert.equal(m.review.input.sha256,input.sha256);
assert.deepEqual(m.nativeReplay,json(semantic+'/replay/result.json'));
assert.deepEqual(m.control,json(semantic+'/strict-preview.json'));
assert.equal(m.control.exportable,false);
assert.equal(m.control.graphPolicyAssessment.outgoingTargets.aboveMaximum,20);
assert.equal(m.nativeReplay.status,'matched');
assert.equal(m.inspection.bytesVerified,true);
assert(all(m.checks) && all(m.nativeReplay.checks));
assert.deepEqual(graph.graphs.original,graph.graphs.replay);
assert.deepEqual(graph.graphs.original.count,m.graph);
assert.deepEqual(m.graph,{rows:20,triples:222,entities:61,records:20,observations:40,stations:1,relations:60,decimals:40});
assert.deepEqual(m.original.policyAssessment,m.replayed.policyAssessment);
assert.deepEqual(m.original.graphPolicy,mapping.graphPolicy);
assert.deepEqual(m.control.graphPolicy,mapping.policyControl);
for(const x of [m.original.turtle,m.replayed.turtle,m.original.source,m.original.csvw,m.original.nestedReviews,
    m.original.evidence,m.original.software,m.snapshot.manifest,m.review.input]) check(x);
for(const x of [preview,again]) {
  assert.equal(x.sourceSha256,m.original.source.sha256);
  assert.equal(x.csvwSha256,m.original.csvw.sha256);
  assert.equal(x.applicationSha256,proof(metadata+'/imported-property-application.json').sha256);
  assert.equal(x.nestedResourceReviewsSha256,m.original.nestedReviews.sha256);
  assert.equal(x.revision,m.revision);
  assert.equal(x.ontologyImportId,m.ontologyImportId);
}
for (const name of ['imported-property-reviews.json','nested-resource-reviews.json']) {
  const reviews=json(metadata+'/'+name).reviews;
  assert.equal(reviews.length,3);
  assert(reviews.every(x=>x.action==='accepted'&&x.actor===spec.role));
}
const turtle = read(m.original.turtle.path);
assert.equal(turtle,read(m.replayed.turtle.path));
assert.equal(turtle,read(semantic+'/replay/reference.ttl'));
const quads=ttl(turtle);
assert.equal(quads.length,m.graph.triples);
assert.equal(new Store(quads).size,m.graph.triples);
const lines=turtle.split('\n');
const extract=lines.flatMap((l,i)=>l.includes(selection.rows[0].studyRowId)&&
  (l.includes('/vocab/maximumGust>')||l.startsWith('<'+spec.namespaces.id+'gust/'))?[{line:i+1,text:l}]:[]);
const excerpt=extract.map(x=>x.text).join('\n');
assert.equal(ttl(excerpt).length,3);
add('evidence/M1/excerpt.ttl',excerpt);
for(const file of ['mappings.json','model.ttl','expected-proposals.json','decisions.json']) copy('M1/'+file,frozen+'/'+file);
for(const file of ['strict-preview.json','preview.json','plan.json','source-graph-comparison.json','snapshot/manifest.json']) copy('M1/'+file,semantic+'/'+file);
for(const file of fs.readdirSync(semantic+'/replay')) copy('M1/replay/'+file,semantic+'/replay/'+file);
for(const file of ['instances.ttl','evidence.json','software.json']) copy('M1/export/'+file,m.exportFolder+'/'+file);
for(const file of ['row-subject-model.json','csvw-metadata.json','imported-property-reviews.json','imported-property-application.json','nested-resource-reviews.json',
    'ontology-imports/'+m.ontologyImportId+'.json']) copy('M1/metadata/'+file,metadata+'/'+file);
for(const file of ['review-decision-ledger.json','review-decisions.json','changeset.json','suggestions.json']) copy('M1/provenance/'+file,m.jobDirectory+'/provenance/'+file);
copy('M1/reviewed.csv',m.original.source.path);
copy('M1/inspection.json',run+'/commands/M1-inspect-result/stdout.log');
const identity={version:sw.version,sourceSha256:sw.sourceSha256,primaryFreeze:ref.freeze,primaryEvidenceManifest:ref.manifest,
  sourceArchive:book.get(primary+'/software/'+ref.sourceArchive.archiveName),
  frozenAt:freeze.frozenAt,freeze:proof(run+'/freeze.json'),protocol:proof(frozen+'/protocol.json'),software:sw,
  completed:end,originalInputsRechecked:ref.used.length,reinstalled:false,cleanRebuild:false,independentReproduction:false};
const counts = Object.fromEntries(['passed','failed','blocked','skipped','incomplete'].map(s=>[s,cases.filter(r=>r.status===s).length]));
const title='SODPUB: Evidence-Centric Workflows for Reproducible Semantic Open Data Publishing';
const scope='One retrospective illustration and five supplementary technical cases using K4 in the same installation. No pooling with the 45 primary cases or across attempts.';
const modelResult={...m,configuration:mapping,namespaces:spec.namespaces,model:proof(frozen+'/model.ttl'),definition:proof(frozen+'/mappings.json'),
  originalBinding:preview,replayedBinding:again,excerpt:extract,graphVerification:proof(semantic+'/source-graph-comparison.json'),
  rejectedHeaderProposals:5,rejectedQualityTrimProposals:20,reviewActor:spec.role,strictControlScope:'preview only',httpDirectory:run+'/http'};
const results={schema:'eswc2027-supplement-results-1',title,scope,identity,primary: {root:primary,caseCount:previous.results.length,
    frozenAt:previous.frozenAt,finishedAt:previous.finishedAt,dataset:ref.dataset,sourceMember,archive,attribution,primaryValidationInput:proof(ref.assessment+'/input.ttl')},
  extraction:{id:'W1',includedInTotals:false,kind:worked.kind,examples:selected.map(x=>({id:x.id,classification:x.classification,actualValue:x.actualValue})),
    digests,record:proof(out+'/worked-example.json',files.get('worked-example.json'))},
  freezeCommand:json(run+'/preparation.json').argv.slice(2),executeCommand:start.argv.slice(2),driver:sw.harness[0],attempt:'attempt-01',
  supplementaryCaseCounts:counts,caseUnit:spec.caseUnit,graphControlCountedSeparately:false,
  shaclProfile:{...profile,conditions:spec.conditions,assessmentBundle:nativeBundle,matching:spec.shacl},
  cases:[...shacl,modelResult],limits:['One installation and one sample','Automated review','Controlled edits to technical metadata',
    'No independent reproduction, domain reference, FAIR assessment, scalability study or tool comparison',
    'No round-trip report graph comparison, sensor identifiers, result instants, units in RDF, cross-job composition or scalability inference']};
add('results.json',results);
const countStr = x => [x.counts.violations,x.counts.warnings,x.counts.info].join('/');
const table = cases.map(r=>{
  const isM=r.id==='M1', x=r.original,y=r.replayed,c=r.comparison, g=r.graph;
  return {id:r.id,kind:isM?'semantic-replay':'shacl-assessment-replay',status:r.status,dataset:'K4',attempt:'attempt-01',
    version:sw.version,source_sha256:sw.sourceSha256,freeze_sha256:pin,k4_sha256:input.sha256,input_sha256:r.input.sha256,
    condition:isM?'Two SOSA observations per row and a shared station':spec.design.find(d=>d.id===r.id).edit,
    expected_conforms:r.expected.conforms,expected_violations:r.expected.counts?.violations,expected_warnings:r.expected.counts?.warnings,
    expected_info:r.expected.counts?.info,original_conforms:x.conforms,original_violations:x.counts?.violations,original_warnings:x.counts?.warnings,
    original_info:x.counts?.info,replayed_conforms:y.conforms,replayed_violations:y.counts?.violations,replayed_warnings:y.counts?.warnings,
    replayed_info:y.counts?.info,conformance_agrees:c?.checks.conformanceEqual,counts_agree:c?.checks.countsEqual,
    ordered_findings_equal:c?.rawOrderedFindingsEqual,finding_multisets_equal:c?.rawFindingMultisetsEqual,normalized_findings_equal:c?.normalizedCompleteFindingsEqual,
    input_hashes_verified:y.inputHashesVerified,profile_lock_sha256:x.profileLockSha256,shapes_sha256:isM?undefined:x.evidence.shapesSha256,
    original_report_sha256:isM?undefined:x.evidence.reportSha256,engine_or_generator:isM?x.generator:x.engine.name+' '+x.engine.version,
    reviewed_csv_sha256:x.source?.sha256,csvw_sha256:x.csvw?.sha256,entities:g?.entities,records:g?.records,observations:g?.observations,
    stations:g?.stations,relations:g?.relations,decimals:g?.decimals,original_triples:x.triples,replayed_triples:y.triples,
    original_bytes:x.turtle?.bytes,replayed_bytes:y.turtle?.bytes,original_turtle_sha256:x.turtle?.sha256,replayed_turtle_sha256:y.turtle?.sha256,
    original_policy_pass:x.policyAssessment?.passed,replayed_policy_pass:y.policyAssessment?.passed,strict_preview_exportable:r.control?.exportable,
    native_outcome:isM?r.nativeReplay.status:'flag and counts matched',exit_codes:r.commands.map(c=>c.exitCode).join(' '),
    started_at:r.startedAt,finished_at:r.finishedAt,duration_ms:r.durationMs.toFixed(3),
    raw_record:run+'/cases/'+r.id+'.json',record:'evidence/cases/'+r.id+'.json',original_evidence:isM?'evidence/M1/export/instances.ttl':'evidence/'+r.id+'/assessment.json',
    replay_evidence:isM?'evidence/M1/replay/result.json':'evidence/'+r.id+'/replayed.json'};
});
const csvField = x => '"'+String(x??'').replaceAll('"','""')+'"';
const csvText = [Object.keys(table[0]),...table.map(o=>Object.values(o))].map(line=>line.map(csvField).join(',')).join('\n');
assert.equal(parse(csvText,{columns:true}).length,cases.length);
add('results.csv',csvText);

// Render English paper material with exact transcriptions read from the records above.
const md = (name, sections) => add(name+'.md',sections.join('\n\n'));
const list = lines => lines.map(l=>'- '+l).join('\n');
const grid = (head,rows) => [head,head.map(()=>'---'),...rows].map(r=>'| '+r.join(' | ')+' |').join('\n');
const documentation = 'See the [manifest](evidence-manifest.json) for repository paths, sizes and SHA-256 digests. The [frozen protocol](evidence/protocol.json) and [software identity](evidence/software.json) precede execution.';
const paired = (label,x,y) => [label+' ('+x.bytes+' B)',q(x.sha256),q(y.sha256)];
const s = x=>JSON.stringify(x);
const [applied,rejected,noop]=selected;
const exact = selected.map(e=>[e.id,e.columnIndex,s(e.originalColumn),s(e.originalValue),s(e.proposedValue),
  String(e.accepted),String(e.applied),s(e.actualValue),s(e.replayedValue)]);
const fixedTable = rows=>{
  const widths=rows[0].map((_,i)=>Math.max(...rows.map(r=>String(r[i]).length)));
  return rows.map(r=>r.map((v,i)=>String(v).padEnd(widths[i])).join('  ').trimEnd()).join('\n');
};
const primaryText='For the first K4 daily record ('+q(selection.rows[0].studyRowId)+'), SODPUB proposed removing three leading spaces from the quality code '+q('QN_3')+'. The automated review accepted '+q(applied.id)+', and the output contained the two characters '+q('10')+'. The ChangeSet and the PROV-O graph identify the same change. In the same row, the review rejected the proposed trim of FX and accepted an override restoring the original FM value. Both wind fields retained their padding. Only the quality-code edit among these three decisions produced a change entity.';
md('worked-example',[
 '# From a cell proposal to a PROV-O entity',
 '**W1 · K4 · primary run 03 · 15 December 2026.** This is a retrospective extraction from E1–E3. It contributes no new execution. The original review actor was '+q(ref.decisionActor)+'. The ledger label '+q(ledger.mode)+' describes the software pathway. The decisions were scripted.',
 primaryText,
 '## One row, three outcomes',
 'The semicolon-delimited K4 input has a header on line 1. Line 2 is data row 1 (index 0), corresponding to provider data row '+selection.rows[0].originalDataRow+' in the [selection manifest](evidence/K4/source.selection.json). Field 4 is column index 3 in K4 and index '+applied.sourceColumn.sourceIndex+' in the provider file. The study identifier occupies the first K4 field. These are the exact input lines.',
 block('text',sourceLine.slice(0,2).join('\n')),
 'The following strings are JSON-quoted. Spaces inside quotation marks are data. Column indices are zero-based. The original FX and FM labels each start with two spaces.',
 block('text',fixedTable([['Proposal','Index','Label','Input','Proposed','Accepted','Applied','Output','Replay'],...exact])),
 'Rule '+q(rule.id)+' (“'+rule.title+'”) appears in the [rule catalogue](evidence/W1/rule-catalog.json) with the description “'+rule.description+'” This is a catalogue description. The observed effect here is lexical.',
 'The [submission](evidence/W1/review-submission.json) records acceptance for '+q(applied.id)+' at '+q(submission.submittedAt)+'. The original [proposal](evidence/W1/suggestions.json) carries a pre-review default. The [resolved decisions](evidence/W1/review-decisions.json) supply the applied flag. For '+q(rejected.id)+', the ledger’s '+q('finalNewValue')+' still contains '+q(rejected.reviewLedgerEntry.finalNewValue)+'. Rejection prevents writing it. For '+q(noop.id)+', the submitted override equals the old value and the ledger records '+q('valueEditedDuringReview=true')+'. Neither identifier occurs in the ChangeSet or the PROV-O document. The FX header was separately renamed to '+q(rejected.resultColumn)+', so the comparison uses field positions.',
 'The retained K4 E2 record counts '+E2.observed.proposals+' proposals including headers, '+E2.observed.actualModifications+' modifications, '+E2.observed.rejected+' rejections and '+E2.observed.acceptedNoops+' accepted no-ops. The three examples were selected to illustrate the categories.',
 '## Exact review and change records',
 '[Ledger](evidence/W1/review-decision-ledger.json), '+q('entries['+applied.zeroBasedIndices.ledger+']')+'.',
 block('json',pretty(applied.reviewLedgerEntry)),
 '[ChangeSet](evidence/W1/changeset.json), array index '+applied.zeroBasedIndices.changeSet+'.',
 block('json',pretty(applied.changeSetEntry)),
 '## CSV replay evidence',
 'The retained E3 [result](evidence/W1/replay-result.json) records '+q(replay.status)+' from '+q(replay.startedAt)+' to '+q(replay.finishedAt)+'. The job identifiers are '+q(replay.sourceJobId)+' and '+q(replay.replayJobId)+'. Direct byte comparisons of each retained pair also matched during extraction.',
 grid(['Artifact','Original SHA-256','Replay SHA-256'],[
   paired('Retained source',digests.sourceCsv.original,digests.sourceCsv.replayed),
   paired('Reviewed CSV',digests.reviewedCsv.original,digests.reviewedCsv.replayed),
   paired('Reviewed suggestions',digests.reviewedSuggestions.original,digests.reviewedSuggestions.replayed)]),
 'The [initial protocol](evidence/W1/original-protocol.json) and [replayed protocol](evidence/W1/replayed-protocol.json) bind the reviewed CSV and the product’s reviewed-suggestion projection. The projection files come from the retained primary harness. The source pair is an additional extraction check. E3 does not require byte equality of the complete packages, timestamps, job IDs or PROV-O serializations.',
 '## Exact PROV-O excerpt',
 'The [original Turtle](evidence/W1/prov-o.ttl) supplies the prefix declarations (lines 1–12), workflow context (14–26) and the [change block](evidence/W1/change-excerpt.ttl) below (71–93). The block includes every statement naming '+q(applied.id)+', its source value, the ordered rule reference and the accompanying plan declarations. Blank node labels are local to the serialization. The [machine-readable extraction](worked-example.json) also retains the workflow context, all three ledger entries, proposals, resolutions and source indices.',
 block('turtle',snippet),
 '## Provenance of this extraction',
 list(['Original package '+q(original)+' with '+q('provenance/')+' records.',
   'Replay package '+q(replica)+'.',
   'Reviewed projections '+q(paths.reviewedSuggestions[0])+' and '+q(paths.reviewedSuggestions[1])+'.',
   'Source and primary evidence manifest '+q(ref.freeze.path)+' and '+q(ref.manifest.path)+'.']),
 attribution,
 'The [semantic supplement](semantic-model-extension.md) applies a separate prespecified review to the same raw input. Its reviewed CSV differs from W1.'
]);

const a0=h[0].original;
const names={title:'Dataset title',description:'Dataset description',versionInfo:'Deprecated version information'};
const condDetail = Object.entries(spec.conditions).map(([key,c])=>
 '### '+names[key]+'\n\n'+list([
  'Node shape '+q(c.nodeShape)+'.',
  c.propertyShape?'Property shape '+q(c.propertyShape)+'.':'The single anonymous property shape under this node has no persistent IRI. The returned blank label '+q(h[2].original.results[0].sourceShape.value)+' is serialization-local.',
  'Path '+q(c.path)+' and '+q((c.count===0?'sh:maxCount ':'sh:minCount ')+c.count)+'.',
  'Component '+q(c.component)+' with severity '+q(c.severity)+'.',
  'Locked source locations '+c.lines.map(q).join(' and ')+' (one-based).'
 ])).join('\n\n');
const pairDetails = shacl.map(row=>{
  const {id,design,original:x,replayed:y,comparison:c}=row;
  const link='evidence/'+id+'/';
  const position=(f,i)=>[i+1,c.originalMatches.found[i],f.severity.split('#').at(-1),
    f.sourceShape.termType==='BlankNode'?q('_:'+f.sourceShape.value):q(f.sourceShape.value.split('/').at(-1)),
    f.messages.map(msg=>q(s(msg.value)+(msg.language?'@'+msg.language:'^^xsd:string'))).join(' ')];
  return [
   '### '+id+' · '+design.edit,
   design.patch.length?'The prefix at the start of each line marks the operation. Only the dataset subject changes.\n\n'+block('diff',design.patch.map(o=>(o.op==='add'?'+':'-')+o.line).join('\n')):'The complete K4 E5 assessment input was used byte for byte.',
   'Original '+q(x.generatedAt)+' and replay '+q(y.generatedAt)+'. Input '+q(x.input.sha256)+' ('+design.input.bytes+' bytes, '+x.input.quadCount+' quads). The original report SHA-256 is '+q(x.evidence.reportSha256)+'.',
   x.results.length?'Both returned arrays have the following entries in the same order. Named shape suffixes resolve to the full IRIs above.\n\n'+grid(['Position','Constraint key','Severity','Source shape','Exact message'],x.results.map(position)):'Both returned finding arrays are empty. This pair checks conformance and absence of findings only.',
   '[Input]('+link+'input.ttl) · [Assessment and all original findings]('+link+'assessment.json) · [Original report]('+link+'report.ttl) · [Replay and all replayed findings]('+link+'replayed.json) · [Comparison]('+link+'comparison.json) · [Commands and status](evidence/cases/'+id+'.json).'
  ].join('\n\n');
}).join('\n\n');
md('shacl-replay-extension',[
 '# Replaying controlled DCAT-AP.de 3.0 assessments',
 'Four frozen inputs exercised a conforming record, a missing title, a warning alone and a mixed set of findings. All four replay pairs agreed on conformance and severity counts. A separate comparison matched every returned finding field in the original order in all three non-empty pairs.',
 '## Protocol and outcomes',
 'H0 reuses the already materialized metadata input from K4 E5 in '+q(primary)+'. It is technical evaluation metadata with an example contact. DWD supplied the observations only. H1–H3 are separate derivatives. The marker '+q('controlled-test-marker')+' is an experimental probe. All cases retain the same job identifier and focus node '+q(spec.design[0].focusNode)+'. Each minimal input package contains its own job manifest and metadata. No official shapes were edited.',
 'The notation V/W/I counts violations, warnings and informational findings. Each outcome pairs the Boolean conformance flag with V/W/I. The two exit codes belong to assessment and replay. A passing case means the expected result was observed and replayed.',
 grid(['Case','Dataset edit','Expected','Original','Replay','Exit codes','Case time (s)','Outcome'],h.map((r,i)=>{
  const outcome=x=>x.conforms+' · '+countStr(x);
  return [r.id,['None','Remove title','Add versionInfo','Remove title and description, add versionInfo'][i],outcome(r.expected),outcome(r.original),outcome(r.replayed),r.commands.map(c=>c.exitCode).join(' / '),(r.durationMs/1000).toFixed(3),r.status];
 })),
 '**The warning-only case returned false.** The locked engine treats a warning as a non-conforming report. Each call for H1–H3 completed with exit code 1, the native CLI signal for non-conformance. There were four passed pairs and zero failed, skipped, blocked or incomplete pairs. No case targeted informational findings. Durations include the two CLI calls and the case checks. They do not measure throughput.',
 '## What was compared',
 'The compiled CLI '+q('packages/core/dist/validateDcatProfile.js')+' ran once per input and again with '+q('--replay')+' on the corresponding retained assessment directory. The native replay implementation in '+q('packages/core/src/dcatProfile.ts')+' checks the input, engine, lock, profile and stored report and shapes hashes. It validates again and compares the conformance flag and the three severity totals. Each replay returned '+q('inputHashesVerified=true')+'.',
 'The [supplementary driver](protocol/supplement.mjs) also compared the complete returned '+q('results')+' arrays, ignoring JSON object-key order. It checked the raw sequence, an order-independent multiset retaining duplicates, and a normalized multiset. The latter sorts messages and resolves the anonymous warning shape using its locked parent, path, maximum, severity, component and message. Raw equality already held. Equal counts alone would not demonstrate this.',
 grid(['Case','Flag','Counts','Raw ordered fields','Raw multiset','Normalized multiset'],h.map(r=>[r.id,r.comparison.checks.conformanceEqual,r.comparison.checks.countsEqual,r.comparison.rawOrderedFindingsEqual,r.comparison.rawFindingMultisetsEqual,r.comparison.normalizedCompleteFindingsEqual])),
 'Each finding includes severity, focus node, property path, value, source shape, constraint component and messages with term type, language and datatype. In both sets the focus and path are named nodes. Every returned finding has '+q('value: null')+', including the deprecated property case. The marker occurs in the input. The API returns a structured replay summary and no second report serialization. Full report graph isomorphism, byte equality of two reports and equality of timestamps remain untested.',
 '## Locked dependencies and constraints',
 'The [profile lock](evidence/profile.lock.json) records '+q(a0.profile)+' / '+q(a0.upstreamProfile)+', captured '+q(profile.capturedAt)+'. SODPUB '+sw.version+' used '+q(a0.engine.name+' '+a0.engine.version)+', N3 '+sw.runtimeLibraries.n3+' and rdfxml-streaming-parser '+sw.runtimeLibraries['rdfxml-streaming-parser']+'.',
 list(['GovData revision '+q(a0.upstream.govdataCommit)+' and DCAT-AP revision '+q(a0.upstream.dcatApCommit)+'.',
   'Lock '+q(sw.profileLock.path)+' with SHA-256 '+q(sw.profileLock.sha256)+'.',
   'All four serialized effective shape graphs have SHA-256 '+q(a0.evidence.shapesSha256)+'.',
   'Each assessment uses '+a0.shapeQuads+' shape quads including the four triples of the existing SODPUB target guard '+q('https://example.org/sodpub/shapes/ExpectedDcatDataset')+' and '+a0.contextQuads+' vocabulary context quads.',
   'The five locked shape files, imports file, 16 directly imported vocabularies and four accompanying files were checked against their individual hashes in the lock. The data graph includes the local vocabulary context. No OWL entailment or recursive import fetching was requested.']),
 condDetail,
 '## Findings by case',
 pairDetails,
 '## Evidence and limits',
 'The [archived assessment directories](evidence/assessments.tar.gz) contain the native input, report, effective shapes, lock and all local dependencies for each case. Each member under '+q('Hn/assessment/')+' is copied from '+q(run+'/shacl/')+'. Original timestamps and digests are retained in the records. The archive uses fixed container timestamps. The [manifest](evidence-manifest.json) binds individual members and the archive.',
 'The base input is '+q(ref.assessment+'/input.ttl')+'. Frozen patches and expected outcomes are in '+q(frozen+'/protocol.json')+'. The standalone case JSON files give exact command arguments, times, exit codes and log paths. The original and replayed findings are also embedded in [results.json](results.json).',
 'This evaluates selected cardinality constraints under one locked engine. The locked upstream profile was under development. The evidence does not establish hosted validator equivalence, portal ingestion, coverage of every DCAT rule or correctness of the underlying observations.',
 documentation
]);

const before = primary.replace('run-03','run-02')+'/attempt-analysis.json';
const previousFailure=json(before);
assert.equal(previousFailure.reportedCounts.failed,3);
assert.equal(previousFailure.reportedCounts.blocked,9);
assert(previousFailure.explanation.includes('11,224'));
const g=m.graph, model=m.original, native=m.nativeReplay;
const bindingPairs=[
 ['Reviewed CSV',preview.sourceSha256,again.sourceSha256],
 ['CSVW',preview.csvwSha256,again.csvwSha256],
 ['Property application',preview.applicationSha256,again.applicationSha256],
 ['Nested reviews',preview.nestedResourceReviewsSha256,again.nestedResourceReviewsSha256],
 ['Ontology import ID',preview.ontologyImportId,again.ontologyImportId],
 ['RDF revision',preview.revision,again.revision],
 ['Software identity',native.originalSoftwareIdentitySha256,native.replaySoftwareIdentitySha256]
];
const namespaceRows=Object.entries(spec.namespaces).filter(([k])=>k!=='sh').map(([key,v])=>[q(key),q(v)]);
const records = preview.nestedResourceModels;
assert.deepEqual(records.map(x=>[x.subjects,x.emittedValues,x.distinctHierarchyLinks]),[[20,20,20],[20,20,20],[1,1,20]]);
assert.equal(proof('docs/research/corpus/K4-dwd-2024.md').sha256,book.get(spec.origins.dwd).sha256);
const support='The retained daily fields support an explicit local model using [SOSA]('+spec.origins.sosa+') observations and [DCMI terms]('+spec.origins.dcmi+'). The [model](evidence/M1/model.ttl) declares direct domains and ranges for this job. These application-specific restrictions on reused terms should stay local. The run did not import the full SOSA/SSN ontology, perform OWL reasoning or establish equivalence to a community application profile.';
md('semantic-model-extension',[
 '# A reviewed K4 graph with SOSA observations and a shared station',
 '**M1 · one passed case, zero failed, blocked, skipped or incomplete cases.** The export and the native recorded-software replay each produced '+g.triples+' triples in '+model.turtle.bytes.toLocaleString('en-US')+' bytes. Their bytes and SHA-256 digests matched. The stricter graph policy was a negative preview within M1.',
 support,
 '## Inputs and decisions',
 attribution,
 'The [raw K4 CSV](evidence/K4/source.csv) has '+input.bytes+' bytes and SHA-256 '+q(input.sha256)+'. Its source member '+q(sourceMember.file)+' has SHA-256 '+q(sourceMember.sha256)+' according to the retained intake. The [DWD source note](../corpus/K4-dwd-2024.md) describes FX as the daily maximum gust and FM as the daily mean wind speed. The identifiers in this graph use the local example namespace.',
 'This was a separate job '+q(m.jobId)+'. After checking all 85 proposals against the [frozen proposal fields](evidence/M1/expected-proposals.json), the harness submitted [prespecified decisions](evidence/M1/decisions.json). It rejected the five header proposals and 20 quality-code trims. It accepted 60 whitespace trims on the station identifier and the two wind fields. All 60 changed cells. A direct comparison checked every resulting field against those rules. The [reviewed CSV](evidence/M1/reviewed.csv) is '+model.source.bytes+' bytes. It retains the quality-code padding that W1 removed in row 1. Its digest is specific to M1.',
 'The workflow used the compiled API factory on loopback with local execution and automatic approval disabled. The asserted technical actor '+q(spec.role)+' imported the model, saved the row model and accepted three primary property reviews and three nested resource definitions after their compatibility previews. These are automated decisions. The [property reviews](evidence/M1/metadata/imported-property-reviews.json), [active application](evidence/M1/metadata/imported-property-application.json), [row subject](evidence/M1/metadata/row-subject-model.json) and [nested reviews](evidence/M1/metadata/nested-resource-reviews.json) record the bindings.',
 '## Source-to-graph mapping',
 'The [mapping definitions](evidence/M1/mappings.json) use direct hierarchy mode. Indices are zero-based. The table gives the exact input and reviewed field values from the first record. Spaces inside quotation marks are data.',
 block('text',fixedTable([['Index','Source label','K4 input','M1 reviewed'],...rows[0].map((c,i)=>[i,s(c),s(rows[1][i]),s(csv(model.source.path)[1][i])])])),
 grid(['Index','Class','Property and datatype','Resource and link from the record'],[
   ['0',q('k4:DailyWindRecord'),q('k4:studyRowId')+' · '+q('xsd:string'),'Record key, also inherited as the two observation keys with different prefixes'],
   ['1',q('k4:Station'),q('dct:identifier')+' · '+q('xsd:string'),q('dct:references')+' to the station keyed by the trimmed identifier'],
   ['2',q('k4:DailyWindRecord'),q('k4:referenceDateCode')+' · '+q('xsd:string'),'Original eight-character date code'],
   ['3',q('k4:DailyWindRecord'),q('k4:qualityCode')+' · '+q('xsd:string'),'Original quality field with padding'],
   ['4',q('sosa:Observation'),q('sosa:hasSimpleResult')+' · '+q('xsd:decimal'),q('k4:maximumGust')+' to the gust observation'],
   ['5',q('sosa:Observation'),q('sosa:hasSimpleResult')+' · '+q('xsd:decimal'),q('k4:meanWindSpeed')+' to the mean-speed observation']
 ]),
 'The record, gust and mean-speed identifiers use '+q('record/')+', '+q('gust/')+' and '+q('mean/')+' followed by the study row ID under '+q(spec.namespaces.id)+'. The station is '+q(spec.namespaces.id+'station/11')+'. The original station field trims to the string '+q('11')+'. The archive label '+q('00011')+' was not substituted. The child key uses column 1 with a reject-on-conflict policy. The 20 occurrences produced one station, 19 repeated occurrences and no conflicting literals.',
 grid(['Prefix','Namespace'],namespaceRows),
 'The values are two reported daily statistics per source row. Their roles are encoded by the two local link predicates. The input supplies no instrument identifier or observation instant. The model keeps '+q('MESS_DATUM')+' as a date code, uses no fabricated timestamps and makes no sensor assertion. The DWD note describes m/s, but no unit triples, unit conversion, explicit '+q('sosa:observedProperty')+' links or SSN axioms were generated. No inference about the quality of the observations follows from the mapping.',
 '## Actual Turtle excerpt',
 'These are lines '+extract.map(x=>x.line).join(', ')+' of [instances.ttl](evidence/M1/export/instances.ttl), in order with intervening triples omitted. The same lines occur in [replayed.ttl](evidence/M1/replay/replayed.ttl).',
 block('turtle',excerpt),
 '## Generation, policy and replay',
 'The 20 record subjects, 40 observation subjects and one shared station account for 61 distinct entities. Each record links to three targets. Counting distinct object links between these entities excludes RDF type statements. There are 20 links of each kind. The 222 distinct triples consist of 61 type assertions, 60 object links and 101 literals (60 record strings, one station identifier and 40 decimal results). The [row checks](evidence/M1/source-graph-comparison.json) compare both parsed graphs to the source, covering identifiers, all types, links and literal values. This checks execution of the specified mapping without an external domain reference.',
 grid(['Measure','Frozen expectation','Export','Replay'],[
   ['Rows','20',g.rows,graph.graphs.replay.count.rows],
   ['Entities','61',g.entities,graph.graphs.replay.count.entities],
   ['Records / observations / stations','20 / 40 / 1','20 / 40 / 1','20 / 40 / 1'],
   ['Distinct object links','60',g.relations,graph.graphs.replay.count.relations],
   ['Decimal results','40',g.decimals,graph.graphs.replay.count.decimals],
   ['Triples','222',model.triples,m.replayed.triples],
   ['Bytes','Equality',model.turtle.bytes,m.replayed.turtle.bytes],
   ['Turtle SHA-256','Equality',q(model.turtle.sha256),q(m.replayed.turtle.sha256)],
   ['Generator',q(m.expected.generator),q(model.generator),q(m.replayed.generator)],
   ['Policy outcome','Pass',model.policyAssessment.passed,m.replayed.policyAssessment.passed]
 ]),
 'Both [export](evidence/M1/preview.json) and [replayed preview](evidence/M1/replay/replayed-preview.json) returned the same '+q(model.policyAssessment.methodVersion)+' assessment. The graph forms one connected group with zero isolated entities and zero cyclic references. All 20 primary entities have outgoing references. The observed maxima are 20 incoming sources for a target and three outgoing targets for a source, equal to the frozen limits. The [stricter preview](evidence/M1/strict-preview.json) lowered only the outgoing bound to two. All 20 records exceeded it and the preview returned '+q('exportable=false')+'. No export was requested under that policy. This control does not exercise cycle rejection or conflicting station identifiers.',
 'The API stopped before a complete standard-capacity snapshot ('+m.snapshot.files.toLocaleString('en-US')+' files, '+m.snapshot.bytes.toLocaleString('en-US')+' bytes) was created and restored into a separate directory. Its [manifest](evidence/M1/snapshot/manifest.json) has SHA-256 '+q(m.snapshot.manifest.sha256)+'. The native '+q('services/api/dist/manageSemanticReplay.js')+' commands '+q('inspect')+', '+q('run')+' and '+q('inspect-result')+' used the restored data and the recorded software policy. The [plan](evidence/M1/plan.json) revision was '+q(native.planRevision)+'. The [result](evidence/M1/replay/result.json) for attempt '+q(native.attemptId)+' returned '+q(native.status)+' and [inspection](evidence/M1/inspection.json) returned '+q('bytesVerified=true')+'.',
 'M1 ran from '+q(m.startedAt)+' to '+q(m.finishedAt)+' ('+(m.durationMs/1000).toFixed(3)+' s including the API, snapshot, restore, CLI and checks). The native result records '+q(native.startedAt)+' through '+q(native.finishedAt)+'. See the [case record](evidence/cases/M1.json) for all arguments, timings and exit codes. Implementation paths include '+q('packages/core/src/instanceRdf.ts')+', '+q('services/api/src/semanticReplay.ts')+' and '+q('services/api/src/manageSemanticReplay.ts')+'.',
 '## Bindings and scope',
 grid(['Binding','Export','Replay'],bindingPairs.map(([name,x,y])=>[name,q(x),q(y)])),
 'The [original evidence](evidence/M1/export/evidence.json), [CSVW metadata](evidence/M1/metadata/csvw-metadata.json) and [reference evidence](evidence/M1/replay/reference-evidence.json) accompany the exported and replayed bytes. Native checks covered RDF bytes, revision, generator, triple count, source bindings, restoration and software after replay. The supplementary comparisons also covered application and review hashes, graph-policy details and row-level values. The native identity is distinct from the project source and compiled-file inventories.',
 'This is one single-job, same-installation replay. It exercises no cross-dataset composition or full deployment. The earlier combined 11,224-file snapshot in primary run 02 failed native replay-plan validation. Its three failures and nine blocked cases remain recorded in '+q(before)+' and the [primary report](../eswc2027-resource-evaluation.md). M1 leaves this limitation unresolved.',
 documentation
]);

const attempt1=before.replace('run-02','run-01'), old1=json(attempt1);
assert.deepEqual(old1.reportedCounts,{passed:18,failed:3,blocked:24});
assert.deepEqual(previousFailure.reportedCounts,{passed:33,failed:3,blocked:9});
const cmdEntry='node '+out+'/protocol/supplement.mjs ';
const commands=[cmdEntry+'freeze attempt-01',cmdEntry+'execute attempt-01 '+pin];
assert.deepEqual(results.freezeCommand,['freeze','attempt-01']);
assert.deepEqual(results.executeCommand,['execute','attempt-01',pin]);
md('manuscript-summary',[
 '# Supplementary results for the ESWC 2027 Resources Track',
 '*'+title+'*',
 '## Manuscript text',
 'We traced three proposals on the first daily record of the DWD wind sample (K4) in the primary evaluation. Of these, only the removal of leading spaces from a quality code changed the CSV and generated a corresponding PROV-O change entity. A rejected edit and an accepted override restoring the original value both left their cells unchanged. The retained replay matched the reviewed CSV and reviewed-suggestion digests.',
 'We then froze four metadata variants and a separate semantic mapping for the same sample. Reassessment under the locked DCAT-AP.de 3.0 profile reproduced the conformance flag and severity counts for each variant. The unchanged input conformed. Removing the dataset title yielded one violation, adding deprecated version information yielded one warning, and combining both edits with removal of the description yielded two violations and one warning. The engine reported non-conformance even for the warning alone. A supplementary comparison matched every returned finding field and the order of findings in all three non-empty pairs.',
 'The semantic mapping represented 20 daily records as 20 record entities linked to 40 SOSA observations and one shared station. The graph contained 60 object links and 40 decimal results. Native replay from a restored snapshot reproduced all 222 triples and the exact 28,577 Turtle bytes. Both graphs matched the source-to-property checks. A stricter preview limiting each source to two targets identified all 20 records as exceeding the limit.',
 '## Scope and next steps',
 'All five supplementary cases passed their prespecified checks, with zero failed, blocked, skipped or incomplete cases. The stricter preview belongs to the semantic case. The worked example reuses the 45-case primary evaluation. These dependent observations share one installation and automated technical decisions. We do not pool them as independent repetitions. No clean build, external installation, independent reproduction, domain-quality improvement, FAIR compliance, scalability or comparative advantage was established.',
 'Future work should use an independent installation and reviewer, test additional constraints and compare complete validation report graphs. Domain experts could assess the mapping and unit representation. The earlier combined-snapshot failure remains open.',
 '## Evidence guide',
 '[Worked example](worked-example.md) · [SHACL pairs](shacl-replay-extension.md) · [Semantic replay](semantic-model-extension.md) · [LaTeX tables](manuscript-tables.tex) · [Results JSON](results.json) · [Five case rows](results.csv) · [Evidence manifest](evidence-manifest.json) · [Protocol and verification](protocol/record.md).',
 'On 15 December 2026, we froze the supplement at '+q(freeze.frozenAt)+' and executed it from '+q(end.startedAt)+' to '+q(end.finishedAt)+'. SODPUB '+sw.version+' used the same selected source and compiled API/core as [primary run 03](../eswc2027-resource-evaluation.md). '+attribution,
 '## Additional claims supported',
 list([
   '**Decision traceability.** The retained K4 example distinguishes a recorded decision from a realized cell modification and links that modification to the ledger, ChangeSet and exact PROV-O statements.',
   '**SHACL replay.** For these four controlled inputs, the native flag and severity counts matched. Complete returned finding arrays also matched under an additional comparison. This result is limited to the structured fields exposed by the engine.',
   '**Semantic replay.** One reviewed model with decimal SOSA results, distinct object links, a shared station and explicit graph-policy checks replayed byte for byte from the small restored snapshot.'
 ])
]);
const bs=String.fromCharCode(92);
const texEscape = v=>String(v).replaceAll('_',bs+'_');
const texCase = h.map((r,i)=>{
  const outcome=x=>x.conforms?'true':'false';
  return [r.id,['Unchanged','No title','Version marker','Mixed edits'][i],outcome(r.expected),outcome(r.original),outcome(r.replayed),countStr(r.original),countStr(r.replayed)].join(' & ')+' '+bs+bs;
}).join('\n');
const texCell = selected.map(e=>[
  bs+'texttt{'+texEscape(e.id)+'}',bs+'texttt{'+texEscape(e.originalColumn.trim())+'}',e.classification==='accepted-no-op'?'Accept override':e.applied?'Accept':'Reject',
  e.originalValue.length,e.actualValue.length,e.applied?'Yes':'No'
].join(' & ')+' '+bs+bs).join('\n');
const texMeasures = [
  ...[['Record entities','records'],['SOSA observations','observations'],['Shared stations','stations'],
    ['Distinct object links','relations'],['Decimal results','decimals'],['Triples','triples']]
    .map(([label,key])=>[label,g[key],graph.graphs.replay.count[key]]),
  ['Turtle bytes',model.turtle.bytes,m.replayed.turtle.bytes],
  ['Graph policy',...[model,m.replayed].map(x=>x.policyAssessment.passed?'Pass':'Fail')]
].map(cols=>cols.join(' & ')+' '+bs+bs).join('\n');
add('manuscript-tables.tex',String.raw`% Standalone table fragments for an LNCS manuscript. No extra packages required.
% W1 reuses primary K4. H0--H3 and M1 are separate supplementary cases.
\begin{table}[t]
\caption{Three decisions in K4 data row 1 (W1). Lengths count characters
including leading spaces. Only the applied edit produced a change entity.
The override restored the original value. Field names omit header padding.}
\label{tab:sodpub-supp-review}
\centering\small
\setlength{\tabcolsep}{3pt}
\begin{tabular}{@{}lllrrc@{}}
\hline
Proposal & Field & Review & Input & Output & Applied \\
\hline
%cells%
\hline
\end{tabular}
\end{table}

\begin{table}[t]
\caption{Controlled DCAT-AP.de 3.0 assessments. V/W/I denotes
violations, warnings and informational findings. H2 adds deprecated
version information. H3 also removes the title and description.
All returned finding arrays matched in a separate comparison.}
\label{tab:sodpub-supp-shacl}
\centering\small
\setlength{\tabcolsep}{3pt}
\begin{tabular}{@{}llccccc@{}}
\hline
 & & \multicolumn{3}{c}{Conforms} & \multicolumn{2}{c}{V/W/I} \\
Case & Edit & Expected & Initial & Replay & Initial & Replay \\
\hline
%pairs%
\hline
\end{tabular}
\end{table}

\begin{table}[t]
\caption{K4 semantic export and native replay (M1). The serializations
matched byte for byte. Object links exclude type assertions. In a separate
preview within M1, all 20 records exceeded a two-target limit.}
\label{tab:sodpub-supp-rdf}
\centering\small
\begin{tabular}{@{}lrr@{}}
\hline
Measure & Export & Replay \\
\hline
%measures%
\hline
\end{tabular}
\end{table}
`.replace('%cells%',texCell).replace('%pairs%',texCase).replace('%measures%',texMeasures));

const staticEvidence = [attempt1,before,'docs/research/eswc2027-resource-evaluation.md','docs/research/corpus/K4-dwd-2024.md',
  'packages/core/src/dcatProfile.ts','packages/core/src/instanceRdf.ts','packages/core/src/semanticReplay.ts',
  'services/api/src/semanticReplay.ts','services/api/src/manageSemanticReplay.ts',
  'services/api/dist/manageDataSnapshots.js','services/api/dist/manageSemanticReplay.js','packages/core/dist/validateDcatProfile.js',
  sw.lock.path,sw.profileLock.path,'scripts/buildIdentity.mjs','scripts/eswcResourceEvaluationServer.mjs'];
md('protocol/record',[
 '# Supplementary execution record',
 'The [primary evaluation](../../eswc2027-resource-evaluation.md) remains unchanged. '+scope+' All times are UTC. The protocol is a local pre-execution freeze. It has no external trusted timestamp or preregistration.',
 '## Provenance and isolation',
 grid(['Record','Value'],[
   ['Primary run',q(primary)],['Primary freeze',q(ref.freeze.sha256)],['Primary evidence manifest',q(ref.manifest.sha256)],
   ['Declared software',sw.version+' · unreleased working tree'],['Selected source ('+sw.sourceFiles+' files)',q(sw.sourceSha256)],
   ['Source archive retained in run 03',q(identity.sourceArchive.path)],['Source archive SHA-256',q(identity.sourceArchive.sha256)],
   ['Compiled API/core ('+sw.compiledFiles+' files)',q(sw.compiledApiCoreSha256)],['API build identity',q(sw.apiBuildIdentitySha256)],
   ['Dependency lock',q(sw.lock.sha256)],['Installed inventory ('+sw.dependencyEntries+' entries, array hash)',q(sw.installedEntryArraySha256)],
   ['Node',sw.node+' · '+sw.platform+'/'+sw.arch+' · '+sw.locale+' · '+sw.timezone],['Node executable',q(sw.binary.sha256)],
   ['Host',sw.os.version+' '+sw.os.release+', '+sw.os.cpu+', '+sw.os.logicalCpus+' logical CPUs, '+sw.os.memory+' bytes RAM'],
   ['Supplementary execution',q(run)],['Frozen',q(freeze.frozenAt)],['Freeze SHA-256',q(pin)],['Protocol SHA-256',q(freeze.protocolSha256)],
   ['Execution start',q(end.startedAt)],['Execution end',q(end.finishedAt)],['Post-run identity check',end.unchanged]
 ]),
 'The [freeze](../evidence/freeze.json) binds '+freeze.files.length+' frozen files. They include the protocol, K4 input, all four metadata packages, the profile lock and assets, model, mapping, proposal expectations, decisions and driver. The selected production source, compiled inventory, installed file inventory and Node binary matched the primary references. The preflight used the pinned primary manifest. The end-of-run checks covered software identity, the frozen tree and '+ref.used.length+' selected raw primary files. This is a local inventory check. It does not show that the entire environment can be rebuilt.',
 '## Recorded commands',
 'From the repository root, the two commands below generated and consumed the freeze. They are historical commands. Existing attempt directories and started attempts are protected against reuse.',
 block('text',commands.join('\n')),
 'The [driver](supplement.mjs) sets UTC and uses the existing local engine, profile cache, local executor, an isolated loopback API data directory and scripted technical credentials. No browser, live publisher or external service is needed for these comparisons. The [case records](../results.json) give full child arguments and timings. Raw per-process stdout, stderr and command records are under '+q(run+'/commands/<label>/')+'. The API request and response records are under '+q(run+'/http/')+'. The full semantic snapshot and restored directory remain under '+q(semantic+'/')+' in local storage.',
 grid(['Command label','Exit','Elapsed ms','Start UTC'],cases.flatMap(r=>r.commands.map(c=>[c.label,c.exitCode,c.durationMs.toFixed(3),c.startedAt]))),
 'The SHACL CLI uses 0 for conformance and 1 for a completed non-conforming report. The K4 semantic job used a different review from the primary one. All supplementary cases were executed in attempt 01. There were no incomplete or unsuccessful supplementary attempts. H1–H3 intentionally yielded findings. The negative preview in M1 was expected. The earlier primary attempts remain separate. Run 01 recorded 18 passed, 3 failed and 24 blocked cases. Run 02 recorded 33 passed, 3 failed and 9 blocked cases. The evidence manifest links the original attempt analyses.',
 '## How to inspect the evidence',
 'The [JSON](../results.json) retains the W1 reference separately from the five measured cases. The [CSV](../results.csv) has one row per new case. Empty fields denote inapplicable measures. The elapsed times describe these runs only. The [LaTeX tables](../manuscript-tables.tex) use basic table environments. No TeX engine was available for typesetting.',
 'From the repository root, run the following read-only checks with the existing Node dependencies. The first verifies the documentation bundle, including the native assessment archive. The second additionally needs the local raw evidence trees and the original source files.',
 block('text','node '+out+'/protocol/verify.mjs\nnode '+out+'/protocol/verify.mjs --local'),
 'The [renderer](render.mjs) reads the recorded outcomes without executing product workflows. Its '+q('--check')+' option evaluates data assertions and builds documents in memory. Rendering and evidence verification are post-processing. An early in-memory report check stopped because the verification script was still being written. It created no report files and ran no product case. The first checks of the assembled bundle stopped at two misdirected links in the K4 attribution note. After correcting the paths, a second check exposed a verifier error. It treated the JSON datatype string as an RDF term. The verifier now compares the IRI strings and checks the original Turtle report against the assessment fields. The corrections affected no product execution, measurement or raw record.',
 'The documentation bundle contains the selected evidence needed for the reported comparisons. The complete raw records remain under the repository’s ignored '+q('data/')+' directory. The inventory gives paths and SHA-256 digests for every raw supplementary file. The archived SHACL directories include the locked upstream notices and original files. The semantic snapshot payload, full API tree and raw command logs stay local. Keep raw storage alongside the report for native semantic replay. No publication or archival deposit is implied.'
]);

// Byte-preserving subtree for evidence, including Windows checkouts.
add('.gitattributes','# The manifest binds the exact UTF-8 bytes of these records and scripts.\n* -text\n**/* -text');
const rawFiles=[];
function walk(folder){
  for(const name of fs.readdirSync(folder).sort()){
    const item=folder+'/'+name,stat=fs.lstatSync(item);
    assert(!stat.isSymbolicLink());
    if(stat.isDirectory()) walk(item);
    else {
      assert(stat.isFile());
      const file=proof(item);
      rawFiles.push({...file,path:item.slice(run.length+1)});
    }
  }
}
walk(run);
const rawMap=new Map(rawFiles.map(r=>[run+'/'+r.path,r]));
const rawInventory=add('evidence/raw-inventory.json.gz',gzipSync(Buffer.from(JSON.stringify({root:run,files:rawFiles})+'\n'),{level:9}));
const bundleEntries=[...files].map(([name,value])=>proof(out+'/'+name,value));
const inventoryByFile=new Map(bundleEntries.map(f=>[f.path,f]));
const scriptNames=['render.mjs','supplement.mjs','verify.mjs'];
for(const name of scriptNames) bundleEntries.push(proof(out+'/protocol/'+name));
const copied=Object.entries(copies).map(([name,from])=>{
  const target=inventoryByFile.get(out+'/'+name), originalProof=rawMap.get(from)??book.get(from);
  assert(originalProof && target.bytes===originalProof.bytes && target.sha256===originalProof.sha256,from);
  return {file:target.path,from};
});
const selectDocs = prefix => bundleEntries.filter(d=>d.path.startsWith(out+'/evidence/'+prefix+'/')).map(x=>x.path);
const links = [
  {id:'W1',kind:worked.kind,primaryRecords:usedW1.map(e=>e.path),files:[out+'/worked-example.md',out+'/worked-example.json',...selectDocs('W1'),...selectDocs('K4')],
   key:provenance+'/prov-o.ttl#L71-L93',ids:selected.map(e=>e.id),jsonPointer:'/extraction',texLabel:'tab:sodpub-supp-review'},
  ...cases.map((r,i)=>({
    id:r.id,status:r.status,record:end.cases[i].record,caseDirectory:r.id==='M1'?semantic:run+'/shacl/'+r.id,
    files:[out+'/evidence/cases/'+r.id+'.json',...selectDocs(r.id),...(r.id==='M1'?[out+'/semantic-model-extension.md',...selectDocs('K4')]:
      [out+'/shacl-replay-extension.md',nativeBundle.path,out+'/evidence/profile.lock.json'])],
    rawPrefixes:r.id==='M1'?[semantic+'/',run+'/http/',run+'/commands/M1-']:[run+'/shacl/'+r.id+'/',frozen+'/'+r.id+'/',run+'/commands/'+r.id+'-'],
    input:r.input,protocol:identity.protocol,summary:out+'/results.json',jsonPointer:'/cases/'+i,csvKey:r.id,
    texLabel:r.id==='M1'?'tab:sodpub-supp-rdf':'tab:sodpub-supp-shacl'
  }))
];
const manifest={
 schema:'eswc2027-supplement-evidence-1',title,scope,hashAlgorithm:'SHA-256',pathBase:'Repository root unless a specific root is stated',
 self:'The separate evidence-manifest.sha256 covers this manifest. Neither file includes itself in the bundle list.',
 links,shared:[out+'/results.json',out+'/results.csv',out+'/manuscript-summary.md',out+'/manuscript-tables.tex',out+'/protocol/record.md'],
 raw:{root:run,attempt:'attempt-01',freeze:identity.freeze,protocol:identity.protocol,completion:proof(run+'/completion.json'),fileCount:rawFiles.length,
   totalBytes:rawFiles.reduce((sum,e)=>sum+e.bytes,0),inventory:rawInventory,inventoryFormat:'gzip UTF-8 JSON. Resolve files[].path relative to root.',
   caseCounts:counts,incomplete:[],otherSupplementaryAttempts:[]},
 primary:{root:primary,freeze:ref.freeze,manifest:ref.manifest,retainedInputs:ref.used,unchangedAtEnd:end.unchanged},
 contextualFiles:staticEvidence.map(file=>proof(file)),
 nativeAssessments:{archive:nativeBundle,root:run+'/shacl',entries:nativeFiles.map(file=>({...proof(file),path:file.slice((run+'/shacl/').length)}))},
 copies:copied,bundle:bundleEntries,localOnly:'The source archive, private working data, complete snapshots, API exchanges and command logs stay in local raw storage.',
 postprocessing:'Rendered after collection. Archive timestamps are fixed. Byte hashes refer to the unmodified originals. No case status changed.'};
const manifestProof=add('evidence-manifest.json',manifest);
add('evidence-manifest.sha256',manifestProof.sha256+'  evidence-manifest.json');

assert.deepEqual(fs.readdirSync(path.dirname(run)),['attempt-01']);
assert(['--check','--write'].includes(process.argv[2]),'Select --check or --write');
if(process.argv[2]==='--write'){
  for(const name of files.keys()) assert(!fs.existsSync(out+'/'+name),'Refusing to overwrite '+name);
  for (const [name,value] of files) {
    fs.mkdirSync(path.dirname(out+'/'+name),{recursive:true});
    fs.writeFileSync(out+'/'+name,value,{flag:'wx'});
  }
}
console.log(JSON.stringify({action:process.argv[2],files:files.size,raw:rawFiles.length,rawBytes:manifest.raw.totalBytes,
  rawArchiveFiles:nativeFiles.length,archiveBytes:nativeBundle.bytes,primary:book.size,cases:counts,
  manifest:manifestProof.sha256,extraction:selected.map(e=>e.classification)}));
