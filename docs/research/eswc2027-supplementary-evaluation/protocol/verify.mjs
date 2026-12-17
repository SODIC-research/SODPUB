// Read-only integrity and internal consistency checks, separate from the experiments.
// node docs/research/eswc2027-supplementary-evaluation/protocol/verify.mjs [--local]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import tar from 'tar-stream';
import { parse } from 'csv-parse/sync';
import { Parser, Store } from 'n3';

const out='docs/research/eswc2027-supplementary-evaluation';
const local=process.argv.includes('--local');
const read=f=>fs.readFileSync(f,'utf8');
const json=f=>JSON.parse(read(f));
const digest=b=>createHash('sha256').update(b).digest('hex');
const checkBytes=(record,b)=>{
  assert.equal(record.bytes,b.length,record.path);
  assert.equal(record.sha256,digest(b),record.path);
};
const safe=f=>{assert(f && !path.isAbsolute(f) && !f.split(/[\\/]/).includes('..'),f);return f;};
const check=e=>checkBytes(e,fs.readFileSync(safe(e.path)));
const file=out+'/evidence-manifest.json', manifest=json(file);
const manifestSha256=digest(fs.readFileSync(file));
assert.equal(read(out+'/evidence-manifest.sha256').trim(),manifestSha256+'  evidence-manifest.json');
const byFile=new Map(manifest.bundle.map(e=>[e.path,e]));
assert.equal(byFile.size,manifest.bundle.length);
for(const e of manifest.bundle) {
  assert(e.path.startsWith(out+'/'));
  check(e);
}
const data=manifest.raw;
const inventory=jsonGzip(data.inventory.path);
function jsonGzip(filename){return JSON.parse(gunzipSync(fs.readFileSync(safe(filename))).toString());}
assert.equal(inventory.root,data.root);
const raw=new Map(inventory.files.map(f=>[inventory.root+'/'+safe(f.path),f]));
assert.equal(raw.size,data.fileCount);
assert.equal(inventory.files.reduce((n,x)=>n+x.bytes,0),data.totalBytes);
const inputs=new Map(manifest.primary.retainedInputs.map(f=>[f.path,f]));
for(const link of manifest.copies){
  const origin=raw.get(link.from)??inputs.get(link.from);
  const target=byFile.get(link.file);
  assert(origin&&target,link.file);
  assert.equal(origin.bytes,target.bytes);
  assert.equal(origin.sha256,target.sha256);
}
for (const link of manifest.links) for(const name of link.files) assert(byFile.has(name),name);
for (const name of manifest.shared) assert(byFile.has(name),name);
for (const e of manifest.bundle.filter(x=>x.path.endsWith('.md'))){
  for(const [,target] of read(e.path).matchAll(/\]\(([^)]+)\)/g)){
    if(/^(https?:|#)/.test(target))continue;
    const f=path.posix.normalize(path.posix.join(path.posix.dirname(e.path),target.split('#')[0]));
    assert(byFile.has(f) || f===file || manifest.contextualFiles.some(x=>x.path===f),'Broken report link '+f);
  }
}
const archive=manifest.nativeAssessments;
const expected=new Map(archive.entries.map(e=>[e.path,e]));
const unpack=tar.extract();
const verifier=(async()=>{
  for await (const entry of unpack) {
    const name=entry.header.name,record=expected.get(name);
    assert(record&&entry.header.type==='file',name);
    const chunks=[];
    for await(const b of entry) chunks.push(b);
    checkBytes(record,Buffer.concat(chunks));
    assert.equal(raw.get(archive.root+'/'+name).sha256,record.sha256);
    expected.delete(name);
  }
})();
unpack.end(gunzipSync(fs.readFileSync(archive.archive.path)));
await verifier;
assert.equal(expected.size,0);

const ev=out+'/evidence', freeze=json(ev+'/freeze.json'), results=json(out+'/results.json');
const protocol=json(ev+'/protocol.json'), end=json(ev+'/completion.json'), profile=json(ev+'/profile.lock.json');
const rows=parse(read(out+'/results.csv'),{columns:true});
const w=json(out+'/worked-example.json'), primary=manifest.primary;
assert.equal(rows.length,5);
assert.deepEqual(rows.map(r=>r.id),['H0','H1','H2','H3','M1']);
assert.deepEqual(results.cases.map(r=>r.id),rows.map(r=>r.id));
assert.deepEqual(results.supplementaryCaseCounts,{passed:5,failed:0,blocked:0,skipped:0,incomplete:0});
assert.equal(results.extraction.includedInTotals,false);
assert.equal(end.unchanged,true);
assert.equal(freeze.primaryPin,primary.freeze.sha256);
assert.equal(freeze.primaryManifestPin,primary.manifest.sha256);
assert.equal(freeze.protocolSha256,byFile.get(ev+'/protocol.json').sha256);
assert.equal(byFile.get(ev+'/freeze.json').sha256,end.freezeSha256);
assert.equal(end.freezeSha256,'aa470eb774edb0ce9911a5ca67390772ae17e9e191eb072bf5caf1f75514e71c');
assert(freeze.frozenAt<end.startedAt && end.startedAt<end.finishedAt);
assert.deepEqual(freeze.software,json(ev+'/software.json'));
for(const f of freeze.files)assert.deepEqual(raw.get(data.root+'/frozen/'+f.path),{...f,path:'frozen/'+f.path});
const labels=new Set();
for (const [i,row] of rows.entries()){
  const rec=json(out+'/'+row.record), details=results.cases[i];
  assert.equal(row.status,rec.status);
  assert.equal(row.status,'passed');
  assert.equal(row.id,rec.id);
  assert.equal(row.input_sha256,rec.input.sha256);
  assert.equal(row.freeze_sha256,end.freezeSha256);
  assert.equal(row.source_sha256,freeze.software.sourceSha256);
  assert.equal(row.duration_ms,rec.durationMs.toFixed(3));
  assert.equal(rec.pin,row.freeze_sha256);
  assert(end.startedAt<=rec.startedAt && rec.startedAt<=rec.finishedAt && rec.finishedAt<=end.finishedAt);
  for(const k of Object.keys(rec)) assert.deepEqual(rec[k],details[k]);
  assert.equal(byFile.get(out+'/'+row.record).sha256,raw.get(row.raw_record).sha256);
  assert.equal(row.exit_codes,rec.commands.map(c=>c.exitCode).join(' '));
  for (const c of rec.commands) {
    assert(!labels.has(c.label)); labels.add(c.label);
    for(const f of [c.stdout,c.stderr,data.root+'/commands/'+c.label+'/command.json'])assert(raw.has(f));
  }
  if(row.id==='M1')continue;
  const dir=ev+'/'+row.id;
  const original=json(dir+'/assessment.json'),replayed=json(dir+'/replayed.json');
  assert.deepEqual(original,rec.original);
  assert.deepEqual(replayed,rec.replayed);
  assert.deepEqual(original.results,replayed.results);
  assert.equal(original.input.sha256,byFile.get(dir+'/input.ttl').sha256);
  assert.equal(original.evidence.reportSha256,byFile.get(dir+'/report.ttl').sha256);
  assert.equal(original.profileLockSha256,byFile.get(ev+'/profile.lock.json').sha256);
  assert(replayed.inputHashesVerified);
  assert.equal(rec.comparison.rawOrderedFindingsEqual,true);
  assert.equal(rec.comparison.rawFindingMultisetsEqual,true);
  assert.equal(rec.comparison.normalizedCompleteFindingsEqual,true);
  assert.equal(row.ordered_findings_equal,'true');
  assert.equal(row.counts_agree,'true');
  const root=archive.root+'/'+row.id+'/assessment/';
  assert.equal(original.evidence.shapesSha256,raw.get(root+'shapes.ttl').sha256);
  for(const file of profile.files) assert.equal(file.sha256,raw.get(root+'profile/'+file.file).sha256);
  for(const [stage,v] of [['expected',rec.expected],['original',original],['replayed',replayed]]) {
    assert.equal(row[stage+'_conforms'],String(v.conforms));
    for(const [key,n] of Object.entries(v.counts))assert.equal(row[stage+'_'+key],String(n));
    assert.deepEqual({conforms:v.conforms,counts:v.counts},protocol.design[i].expected);
  }
  for(const [key,name] of [['violations','Violation'],['warnings','Warning'],['info','Info']]) {
    assert.equal(original.results.filter(x=>x.severity===protocol.namespaces.sh+name).length,original.counts[key]);
  }
  // Inspect the retained original RDF report independently of the JSON comparison.
  const sh=protocol.namespaces.sh;
  const report=new Store(new Parser().parse(read(dir+'/report.ttl')));
  const objects=(node,term)=>report.getObjects(node,sh+term,null);
  const reportNodes=report.getSubjects(protocol.namespaces.rdf+'type',sh+'ValidationReport',null);
  assert.equal(reportNodes.length,1);
  assert.equal(objects(reportNodes[0],'conforms')[0].value,String(original.conforms));
  const found=objects(reportNodes[0],'result');
  assert.equal(found.length,original.results.length);
  for(const finding of original.results) {
    const hits=found.filter(node=>objects(node,'resultPath')[0]?.value===finding.path.value);
    assert.equal(hits.length,1);
    const hit=hits[0];
    for(const [term,value] of [['focusNode',finding.focusNode.value],['resultSeverity',finding.severity],['sourceConstraintComponent',finding.constraint]]) {
      assert.equal(objects(hit,term)[0].value,value);
    }
    // The summary already projects RDF/JS datatype terms to IRI strings.
    assert.deepEqual(objects(hit,'resultMessage').map(v=>({
      termType:v.termType,value:v.value,language:v.language,datatype:v.datatype.value
    })),finding.messages);
    assert.equal(finding.value,null);
    assert.deepEqual(objects(hit,'value'),[]);
    const shape=objects(hit,'sourceShape')[0];
    assert.equal(shape.termType,finding.sourceShape.termType);
    if(shape.termType==='NamedNode')assert.equal(shape.value,finding.sourceShape.value);
    if(shape.termType==='BlankNode'){
      const condition=protocol.conditions.versionInfo;
      assert.equal(objects(shape,'path')[0].value,condition.path);
      assert.equal(objects(shape,'severity')[0].value,condition.severity);
      assert.equal(objects(shape,'maxCount')[0].value,String(condition.count));
    }
  }
}
const base=ev+'/W1/';
const prov=read(base+'prov-o.ttl');
assert.equal(prov.split('\n').slice(70,93).join('\n'),w.provO.exactBlock);
assert.equal(read(base+'change-excerpt.ttl'),w.provO.excerpt);
assert.equal(new Parser().parse(w.provO.excerpt).length,23);
for (const [key,x] of Object.entries(w.sha256Pairs)) {
  for (const stage of ['original','replayed']) {
    assert.equal(x[stage].sha256,byFile.get(base+stage+'-'+key+(key==='reviewedSuggestions'?'.json':'.csv')).sha256);
  }
  assert.equal(x.original.sha256,x.replayed.sha256);
}
const csv=f=>parse(read(f),{delimiter:';'});
for(const e of w.examples){
  const c=e.columnIndex, r=e.rowIndex+1;
  assert.equal(e.originalColumn,csv(base+'original-sourceCsv.csv')[0][c]);
  assert.equal(e.originalValue,csv(base+'original-sourceCsv.csv')[r][c]);
  assert.equal(e.actualValue,csv(base+'original-reviewedCsv.csv')[r][c]);
  assert.equal(e.actualValue,csv(base+'replayed-reviewedCsv.csv')[r][c]);
  assert.deepEqual(e.reviewLedgerEntry,json(base+'review-decision-ledger.json').entries[e.zeroBasedIndices.ledger]);
  assert.equal(e.applied,e.originalValue!==e.actualValue);
  assert.equal(e.applied,prov.includes(e.id));
  assert.deepEqual(json(base+'changeset.json').find(x=>x.id===e.id)??null,e.changeSetEntry);
}
const m=ev+'/M1/', original=fs.readFileSync(m+'export/instances.ttl'),replay=fs.readFileSync(m+'replay/replayed.ttl');
assert(original.equals(replay));
assert(original.equals(fs.readFileSync(m+'replay/reference.ttl')));
const rdf=results.cases.at(-1), last=rows.at(-1);
for(const [stage,b] of [['original',original],['replayed',replay]]){
  assert.equal(digest(b),last[stage+'_turtle_sha256']);
  assert.equal(b.length,Number(last[stage+'_bytes']));
  assert.equal(new Store(new Parser().parse(b.toString())).size,Number(last[stage+'_triples']));
}
assert.equal(read(m+'excerpt.ttl'),rdf.excerpt.map(x=>original.toString().split('\n')[x.line-1]).join('\n')+'\n');
assert.equal(json(m+'inspection.json').resultSha256,byFile.get(m+'replay/result.json').sha256);
assert.equal(json(m+'inspection.json').bytesVerified,true);
assert.equal(json(m+'strict-preview.json').exportable,false);
assert.equal(json(m+'preview.json').exportable,true);
assert.equal(json(m+'replay/replayed-preview.json').exportable,true);
assert.equal(json(m+'replay/result.json').status,'matched');
assert.equal(rdf.graph.triples,222);
assert.equal(rdf.graph.entities,61);
assert.equal(rdf.graph.relations,60);
assert.equal(rdf.graph.decimals,40);
assert(Object.values(rdf.checks).every(x=>x===true));
const tex=read(out+'/manuscript-tables.tex');
assert.equal(tex.split('\\begin{table}').length,4);
assert.equal(tex.split('\\end{table}').length,4);
assert.equal(tex.split('\\begin{tabular}').length,4);
assert.equal(tex.split('\\end{tabular}').length,4);
assert(!tex.match(/%(pairs|cells|measures)%/));
for (const l of manifest.links) assert(tex.includes('\\label{'+l.texLabel+'}'));
for(const h of results.cases.slice(0,4)) {
  const values=Object.values(h.original.counts).join('/');
  assert(tex.includes(values+' & '+values+' \\\\'));
}
for(const x of [rdf.graph.triples,rdf.graph.relations,rdf.graph.observations,rdf.original.turtle.bytes])assert(tex.includes(x+' & '+x+' \\\\'));
if(local) {
  assert.equal(fs.readdirSync(safe(data.root),{recursive:true,withFileTypes:true}).filter(x=>x.isFile()).length,raw.size);
  for(const [file,x] of raw)check({...x,path:file});
  for(const x of [...inputs.values(),primary.manifest,...manifest.contextualFiles])check(x);
}
console.log(JSON.stringify({manifestSha256,scope:local?'bundle+local':'bundle',bundleFiles:byFile.size,
  nativeAssessmentMembers:archive.entries.length,primaryFilesVerified:local?inputs.size:0,rawFilesVerified:local?raw.size:0,
  commandRecords:labels.size,extraction:w.id,supplementaryCases:rows.map(r=>r.id),tex:'structural only'}));
