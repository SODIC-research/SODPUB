// Read-only field and line selections. The browser opens the raw output as text/plain.
// Run in the repository root with the same research directory as capture.mjs.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {parse} from 'csv-parse/sync';
const [name,selection,mode]=process.argv.slice(2);
assert(/^eswc-shots-[a-zA-Z0-9-]+$/.test(name));
const run='data/'+name;
const base='data/eswc2027-resource-evaluation/2026-12-15-run-03',k=base+'/datasets/K4';
const sup='data/eswc2027-supplementary-evaluation/attempt-01';
const files=new Map();
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function read(path){
  const b=fs.readFileSync(path);
  files.set(path,{path,bytes:b.length,sha256:sha(b)});
  return b.toString('utf8');
}
const json=p=>JSON.parse(read(p));
const original=k+'/initial-package';
const pkg=key=>run+'/api/'+json(run+'/'+key+'-job.json').jobId+'/sodpub-output';
const latest=suffix=>run+'/'+fs.readdirSync(run).filter(k=>k.endsWith(suffix)).sort().at(-1);
const choose=(v,keys)=>Object.fromEntries(keys.split(' ').map(key=>{
  assert(Object.hasOwn(v,key),key);return [key,v[key]];
}));
const strings=p=>read(p).split(/\r?\n/);
function query(){
  switch(selection){
  case 'profile':{
    const a=json(pkg('W1')+'/provenance/preparation-stages/profile.json').result;
    const b=json(pkg('W1')+'/preview/column-issue-index.json');
    const before=json(pkg('W1')+'/validation/quality-before.json').metrics;
    return {metrics:choose(before,'rowCount columnCount malformedRowCount duplicateRowCount missingCellCount typedColumnCount'),
      columns:a.columns.map(c=>choose(c,'sourceName datatype missingCount distinctCount')),totalIssues:b.totalIssues};
  }
  case 'decisions':{
    const out=pkg('W1');
    const review=json(out+'/provenance/review-summary.json');
    const decisions=json(out+'/provenance/review-decisions.json');
    const ledger=json(out+'/provenance/review-decision-ledger.json');
    const changes=json(out+'/provenance/changeset.json');
    const parseFile=key=>parse(read(out+'/'+key),{delimiter:';',bom:true,trim:false});
    const src=parseFile('original/dataset.csv'),dst=parseFile('improved/dataset_improved.csv');
    const applied=decisions.filter(x=>x.applied).length;
    const acceptedWithoutChange=decisions.filter(x=>x.accepted&&!x.applied).length;
    assert.equal(applied,changes.length);
    assert.equal(applied+acceptedWithoutChange,review.accepted);
    const entries=ledger.entries.slice(6,9).map(v=>{
      const d=decisions.find(x=>x.suggestionId===v.suggestionId);
      assert.equal(d.accepted,v.accepted);
      const csv=dst[v.rowIndex+1][v.columnIndex];
      assert.equal(src[v.rowIndex+1][v.columnIndex],v.oldValue);
      assert.equal(d.applied,csv!==v.oldValue);
      assert.equal(d.applied,changes.some(x=>x.id===v.suggestionId));
      return {...choose(v,'suggestionId column oldValue proposedNewValue accepted'),applied:d.applied,outputCsvValue:csv};
    });
    return {...choose(review,'totalSuggestions accepted rejected editedDuringReview'),applied,acceptedWithoutChange,entries};
  }
  case 'rdf':{
    const p=json(run+'/M1-graph.json').file;
    const lines=strings(p.path);
    assert.equal(files.get(p.path).sha256,p.sha256);
    return lines.filter(l=>l.includes('K4-00011-11939')||l.startsWith('<https://example.org/k4/station/11>')).join('\n');
  }
  case 'H3':{
    const assessment=json(sup+'/commands/H3-assess/stdout.log');
    return {...choose(assessment,'profile upstreamProfile engine conforms counts'),results:assessment.results.map(
      r=>({...choose(r,'severity path constraint'),messages:r.messages.map(m=>m.value)}))};
  }
  case 'prov':{
    const lines=strings('docs/research/eswc2027-supplementary-evaluation/evidence/W1/prov-o.ttl');
    return [...lines.slice(0,26),...lines.slice(70,93)].join('\n');
  }
  case 'index':{
    const a=json(latest('-extras-artifact-view.json'));
    assert.equal(a.artifactCount,a.artifacts.length);
    return {...choose(a,'schemaVersion artifactCount'),artifacts:a.artifacts.filter(o=>
      /^(originalCsv|improvedCsv|csvwMetadata|dcatApDeTurtle|provOTurtle|changeset|qualityBefore|qualityAfter|checksums|semanticMappingSuggestions|reviewDecisionLedger|reviewSummary|artifactIndex|shaclValidation)$/.test(o.key))
      .map(o=>choose(o,'key relativePath'))};
  }
  case 'checksums':{
    const lines=strings(original+'/checksums-sha256.txt').filter(l=>
      /  (manifest\.json|original\/dataset\.csv|improved\/dataset_improved\.csv|metadata\/(csvw-metadata\.json|dcat-ap-de\.ttl|semantic-mapping-suggestions\.json)|provenance\/(review-decisions\.json|changeset\.json|prov-o\.ttl|review-decision-ledger\.json|review-summary\.json|suggestions\.json)|validation\/quality-(before|after)\.json)$/.test(l));
    for(const text of lines){
      const file=original+'/'+text.slice(66);
      read(file);
      assert.equal(files.get(file).sha256,text.slice(0,64),file);
    }
    assert(lines.length);return lines.join('\n');
  }
  case 'csv-replay':return read(base+'/commands/0004-K4-csv-replay/stdout.log');
  case 'rdf-replay':return choose(json(sup+'/semantic/replay/result.json'),
    'schemaVersion status jobId originalSoftwareMatches expected actual checks');
  case 'shacl-replay':return ['assess','replay'].map(operation=>{
    const a=json(sup+'/commands/H3-'+operation+'/stdout.log');
    return choose(a,'schemaVersion status generatedAt profile profileLockSha256 engine conforms counts'+(operation==='replay'?' inputHashesVerified':''));
  });
  case 'integrity':return read(sup+'/commands/M1-inspect-result/stdout.log');
  case 'paths':{
    const doc=json(latest('-swagger-openapi.json'));
    const paths=Object.fromEntries(Object.entries(doc.paths).filter(([url])=>
      /^\/api\/jobs(\/\{jobId\}\/(workflow|workflow\/semantic|suggestions|review|validation|artifacts|artifacts\/file|download|publication-metadata|metadata-materialization\/run|composed-rdf\/preview))?$/.test(url))
      .map(([url,ops])=>[url,Object.fromEntries(Object.entries(ops).filter(([,v])=>v.operationId)
        .map(([m,v])=>[m,choose(v,'operationId')]))]));
    return {openapi:doc.openapi,info:choose(doc.info,'title version'),paths};
  }
  default:throw Error('Unknown selection');
  }
}
const answer=query();
const output=typeof answer==='string'?answer:JSON.stringify(answer,null,2);
process.stdout.write(mode==='--sources'?JSON.stringify({files:[...files.values()],sha256:sha(output)}):output);
