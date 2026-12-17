/** Prespecified technical resource evaluation. No reference judgments or external services. */
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { createHash, randomUUID } from 'node:crypto';
import { spawn, fork } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { performance } from 'node:perf_hooks';
import { observeSourceSnapshot, writeSourceSnapshot } from './sourceSnapshot.mjs';
import { observeBuildInputs } from './buildIdentity.mjs';

process.env.TZ = 'UTC';
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const ACTOR = 'eswc2027-evaluation-harness';
const RATIONALE = 'Prespecified technical evaluation; automated asserted actor, no independent domain judgment.';
const hash = value => createHash('sha256').update(value).digest('hex');
const read = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const relative = file => path.relative(ROOT, file).split(path.sep).join('/');
const write = async (file, value) => { await fsp.mkdir(path.dirname(file), { recursive: true }); await fsp.writeFile(file,
  typeof value === 'string' || Buffer.isBuffer(value) ? value : JSON.stringify(value, null, 2) + '\n', { flag: 'wx', mode: 0o600 }); };
const proof = file => { const bytes = fs.readFileSync(file); return { path: relative(file), bytes: bytes.length, sha256: hash(bytes) }; };
const check = (condition, message) => { if (!condition) throw new Error(message); };
const failure = error => ({ name: error?.name, code: error?.code ?? null, message: error?.message ?? String(error), stack: error?.stack ?? null });
const datasets = [
  { id: 'K2', stem: 'K2-muenster-2024', filename: 'K2-muenster-kommunalwahlbezirke-2024.csv', fields: 5, publisher: 'Stadt Muenster', theme: 'TECH', license: 'http://dcat-ap.de/def/licenses/dl-by-de/2.0' },
  { id: 'K4', stem: 'K4-dwd-2024', filename: 'K4-dwd-wind-2024.csv', fields: 6, publisher: 'Deutscher Wetterdienst', theme: 'TECH', license: 'http://dcat-ap.de/def/licenses/cc-by/4.0' },
  { id: 'K5', stem: 'K5-unfallatlas-2024', filename: 'K5-unfallatlas-sachsen-2024.csv', fields: 7, publisher: 'Statistische Aemter des Bundes und der Laender', theme: 'TECH', license: 'http://dcat-ap.de/def/licenses/dl-by-de/2.0' }
];
const negativeConditions = ['csv-source-modified', 'csv-proposals-missing', 'csv-pin-mismatch', 'csv-software-incompatible',
  'rdf-pin-mismatch', 'rdf-artifact-missing', 'rdf-software-incompatible', 'shacl-input-modified', 'shacl-shapes-modified', 'shacl-vocabulary-missing'];

async function inventory(directory, prefix = '', result = []) {
  for (const entry of (await fsp.readdir(directory, { withFileTypes: true })).sort((a,b) => a.name.localeCompare(b.name, 'en'))) {
    const file = path.join(directory, entry.name), name = prefix + entry.name;
    const stat = await fsp.lstat(file);
    if (stat.isSymbolicLink()) result.push({ path: name, link: await fsp.readlink(file) });
    else if (stat.isDirectory()) await inventory(file, name + '/', result);
    else if (stat.isFile()) { const bytes = await fsp.readFile(file); result.push({ path: name, bytes: bytes.length, sha256: hash(bytes) }); }
    else throw new Error('Unsupported inventory entry: ' + file);
  }
  return result;
}

async function prepare(destination) {
  const run = path.resolve(destination); await fsp.mkdir(path.dirname(run), { recursive: true }); await fsp.mkdir(run, { mode: 0o700 });
  try {
    await write(path.join(run, 'preparation-start.json'), { at: new Date().toISOString(), run: relative(run), command: process.argv, purpose: RATIONALE });
    const sources = await observeBuildInputs();
    const components = ['api','worker','frontend','monitor'].map(name => read(path.join(ROOT, '.sodpub-build', name + '.json')));
    check(components.every(c => c.source.sha256 === sources.sha256), 'Current source differs from retained compiled build identity; do not collect results');
    for (const c of components) for (const e of c.output.entries) {
      const b = await fsp.readFile(path.join(ROOT, e.path)); check(hash(b) === e.sha256 && b.length === e.bytes, 'Compiled output mismatch: ' + e.path);
    }
    const inputRecords = [];
    for (const d of datasets) {
      const dir = path.join(run, 'inputs', d.id); await fsp.mkdir(dir, { recursive: true });
      const input = path.join(ROOT, 'examples/datasets/evaluation-candidates', d.filename);
      const selection = read(path.join(ROOT, 'docs/research/corpus', d.stem + '.selection.json'));
      const original = await fsp.readFile(input); check(hash(original) === selection.outputSha256, d.id + ' sample differs from recorded selection');
      await write(path.join(dir, 'source.csv'), original);
      for (const suffix of ['.selection.json','.intake.json','.md']) await fsp.copyFile(path.join(ROOT, 'docs/research/corpus', d.stem + suffix), path.join(dir, 'source' + suffix), fs.constants.COPYFILE_EXCL);
      const ontology = '@prefix owl: <http://www.w3.org/2002/07/owl#>.\n@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#>.\n'
        + '<Observation> a owl:Class.\n' + Array.from({ length: d.fields }, (_, i) => `<column${i}> a owl:DatatypeProperty; rdfs:domain <Observation>; rdfs:range <http://www.w3.org/2001/XMLSchema#string>.`).join('\n') + '\n';
      await write(path.join(dir, 'ontology.ttl'), ontology);
      inputRecords.push({ ...d, selectedRows: selection.selectedRows, sourceRows: selection.sourceRows, eligibleRows: selection.eligibleRows,
        input: proof(path.join(dir, 'source.csv')), providerSourceSha256: selection.sourceSha256,
        selection: proof(path.join(dir, 'source.selection.json')), intake: proof(path.join(dir, 'source.intake.json')), ontology: proof(path.join(dir, 'ontology.ttl')) });
    }
    const profile = path.join(run, 'validation-profile'); await fsp.cp(path.join(ROOT, 'data/shacl-profiles/dcat-ap-de-3.0'), profile, { recursive: true, errorOnExist: true, force: false });
    const lockPath = path.join(ROOT, 'infra/shacl/dcat-ap-de-3.0.lock.json'), lock = read(lockPath);
    for (const entry of lock.files) check(hash(await fsp.readFile(path.join(profile, entry.file))) === entry.sha256, 'Validation asset mismatch: ' + entry.file);
    await write(path.join(run, 'validation-assets.json'), { lock: proof(lockPath), profile: lock.profile, engine: lock.engine, upstream: lock.upstream, files: await inventory(profile) });
    await fsp.mkdir(path.join(run, 'software')); const manifest = await observeSourceSnapshot(ROOT, read(path.join(ROOT, 'package.json')).version);
    const sourceArchive = await writeSourceSnapshot(ROOT, path.join(run, 'software'), manifest);
    for (const directory of ['packages/core/dist','services/api/dist']) await fsp.cp(path.join(ROOT, directory), path.join(run, 'software/compiled', directory), { recursive: true, errorOnExist: true, force: false });
    await write(path.join(run, 'compiled-files.json'), await inventory(path.join(run, 'software/compiled')));
    await write(path.join(run, 'installed-dependencies.json'), { scope: 'Actual installed node_modules file bytes and non-followed link targets, not lockfile-only; workspace targets covered separately', files: await inventory(path.join(ROOT, 'node_modules')) });
    const incompatible = path.join(run, 'incompatible-software'); await fsp.mkdir(incompatible);
    for (const directory of ['packages/core/dist','services/api/dist']) await fsp.cp(path.join(ROOT, directory), path.join(incompatible, directory), { recursive: true, errorOnExist: true, force: false });
    for (const file of ['package.json','package-lock.json','LICENSE','NOTICE','packages/core/package.json','services/api/package.json']) {
      await fsp.mkdir(path.dirname(path.join(incompatible, file)), { recursive: true }); await fsp.copyFile(path.join(ROOT, file), path.join(incompatible, file), fs.constants.COPYFILE_EXCL);
    }
    await fsp.appendFile(path.join(incompatible, 'packages/core/dist/version.js'), '\n// Prespecified inert-comment control: incompatible observed software bytes, unchanged declared version.\n');
    await fsp.symlink(path.join(ROOT, 'node_modules'), path.join(incompatible, 'node_modules'), process.platform === 'win32' ? 'junction' : 'dir');
    await write(path.join(run, 'incompatible-software.json'), { control: 'One inert comment appended to private compiled core/version.js; no release version change; installed dependencies shared with frozen tree', files: await inventory(incompatible) });
    const environment = { node: process.version, versions: process.versions, execPath: process.execPath, executable: proof(process.execPath),
      platform: process.platform, arch: process.arch, os: { type: os.type(), release: os.release(), version: os.version(), cpu: os.cpus()[0]?.model, logicalCpus: os.cpus().length, totalMemory: os.totalmem() },
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, locale: Intl.DateTimeFormat().resolvedOptions().locale, execArgv: process.execArgv,
      servicePolicy: 'Isolated compiled API factory on loopback ephemeral port, fixture bearer token and asserted admin role; external connector variables removed; no live portals, broker or browser',
      childEnvironmentKeys: ['PATH','SystemRoot','COMSPEC','TEMP','TMP','PATHEXT','TZ','LANG','SODPUB_AUTH_TOKEN','SODPUB_DCAT_PROFILE_CACHE','SODPUB_EXECUTOR','SODPUB_AUTO_APPROVE'] };
    await write(path.join(run, 'environment.json'), environment);
    const protocol = { schemaVersion: 'sodpub-eswc-resource-evaluation-protocol-1', datasets: inputRecords.map(d => d.id), repetitions: 1,
      requirements: { R1: 'Input bytes preserved', R2: 'Decisions trace to actual modifications, rejects/no-ops excluded', R3: 'Reviewed CSV and reviewed-suggestion replay digests match',
        R4: 'RDF bytes/count/generator/source/graph-policy replay bindings match', R5: 'Locked SHACL assessment findings replay unchanged', R6: 'Controlled relevant integrity mismatches detected and rejected' },
      decisionPolicy: 'Original proposal order, one first proposal per (rowIndex,columnIndex); later conflicting targets rejected. Ordinal modulo 3: 0 accept proposed value, 1 reject, 2 accept explicit original value (no-op). Remaining cycles repeat. No new or seeded proposals. Zero observed categories are reported as such.',
      decisionActor: ACTOR, decisionInterpretation: 'Automated explicitly submitted technical decisions; internal human-review schema label is not evidence of human assessment',
      semanticPolicy: 'One primary Observation per study_row_id in column 0; each positional column mapped explicitly to an xsd:string property; no inferred domain semantics; original and replay graphPolicy={acyclic:true}',
      metadataPolicy: 'Technical sample descriptions, source-specific recorded license URI, configured TECH theme, evaluation placeholder contact. SHACL conformance may be true or false; R5 tests replay equality, not guaranteed conformance.',
      snapshotCapacity: 'standard', snapshotCapacityRationale: 'Prior complete three-job research snapshot restored successfully but native semantic replay plan rejected its 11,224-file namespace. This amended configuration uses one NEW complete API namespace per dataset with the existing standard capacity. Every namespace file is retained; no filtered snapshot or application fix. The larger-namespace limitation remains a failed result in the retained preceding attempt.',
      namespacePolicy: 'One isolated API factory and complete data directory per dataset; close each server cleanly, snapshot its entire namespace, restore into a NEW disjoint directory before any replay. No snapshot file omission or pruning.',
      experimentLimitations: {
        E1: 'Byte preservation of the provided 20-row prepared sample, including the added study ID; not validation of all provider-source records or domain correctness.',
        E2: 'Prespecified automated technical decisions, not human or independent reference judgments; auxiliary oracle shares CSV parser; observed modifications are not quality improvements.',
        E3: 'Within-implementation replay under the same frozen installed environment; only improved CSV and canonical reviewed suggestions compared. UUIDs, timestamps, other artifacts and later publication are outside the equivalence claim.',
        E4: 'Complete small per-dataset standard-capacity namespaces only. The preceding 11,224-file research snapshot still fails native plan validation. Generic xsd:string primary entities, no child/foreign/cross-dataset relations; acyclicity binding on literal-only graphs does not exercise cycle rejection.',
        E5: 'Replay equality under one locked engine/profile, not independent validation-engine correctness, portal acceptance, domain quality or FAIR compliance. Report actual severities; zero findings do not exercise nonzero severity replay.',
        E6: 'Ten prespecified controls per dataset, not exhaustive adversarial/security coverage. Private inert-comment control tests differing observed software bytes at the same declared version, with shared dependencies.'
      },
      negativeConditions, negativeSoftware: 'Private compiled API/core copy with inert comment in core/version.js, same declared software version, different observed identity',
      scope: 'Three provided 20-row real-data candidates, no independent reference labels, human study, tool comparison, domain-quality/FAIR/superiority claim or independent reproduction',
      durations: 'Wall-clock elapsed milliseconds per actual case, includes recorded preparation/commands within case; not a throughput or performance benchmark',
      skipPolicy: 'No silent omission. Missing prerequisite yields blocked case with dependency; attempted contract mismatch or unexpected error is failed. Successful negative requires targeted guard signal and valid positive prerequisite.',
      expectedCases: inputRecords.length * (5 + negativeConditions.length), outputDirectory: 'docs/research/eswc2027-resource-evaluation',
      allowedPostFreezeAdditions: ['Raw run outputs under this data directory', 'Requested evaluation Markdown/JSON/CSV/LaTeX/manifest outputs'],
      noApplicationCodeChanges: true };
    await write(path.join(run, 'protocol.json'), protocol);
    const frozen = { schemaVersion: 'sodpub-eswc-resource-evaluation-freeze-1', frozenAt: new Date().toISOString(), run: relative(run), version: manifest.version,
      sourceSha256: sources.sha256, sourceArchive, sourceManifestFiles: manifest.files.length, components,
      inputs: inputRecords, protocol: proof(path.join(run, 'protocol.json')), environment: proof(path.join(run, 'environment.json')),
      validationAssets: proof(path.join(run, 'validation-assets.json')), installedDependencies: proof(path.join(run, 'installed-dependencies.json')),
      incompatibleSoftware: proof(path.join(run, 'incompatible-software.json')), compiledFiles: proof(path.join(run, 'compiled-files.json')),
      harness: ['eswcResourceEvaluation.mjs','eswcResourceEvaluationServer.mjs','eswcResourceEvaluationReport.mjs'].map(name => proof(path.join(ROOT, 'scripts', name))) };
    await write(path.join(run, 'freeze-manifest.json'), frozen); const pin = proof(path.join(run, 'freeze-manifest.json')).sha256;
    await write(path.join(run, 'freeze-manifest.sha256'), pin + '  freeze-manifest.json\n');
    console.log(JSON.stringify({ prepared: true, run: relative(run), freezeSha256: pin, expectedCases: protocol.expectedCases }));
  } catch (error) { await write(path.join(run, 'preparation-failure.json'), { at: new Date().toISOString(), error: failure(error) }); throw error; }
}

function childEnv(run) {
  const env = {}; for (const name of ['PATH','SystemRoot','COMSPEC','TEMP','TMP','PATHEXT']) if (process.env[name] !== undefined) env[name] = process.env[name];
  return { ...env, TZ: 'UTC', LANG: 'en_US.UTF-8', SODPUB_AUTH_TOKEN: 'eswc-2027-isolated-evaluation', SODPUB_DCAT_PROFILE_CACHE: path.join(run, 'validation-profile'),
    SODPUB_EXECUTOR: 'local', SODPUB_AUTO_APPROVE: 'false' };
}
async function runEvaluation(run, pin) {
  run = path.resolve(run); check(hash(fs.readFileSync(path.join(run, 'freeze-manifest.json'))) === pin, 'Wrong freeze pin');
  const frozen = read(path.join(run, 'freeze-manifest.json')), protocol = read(path.join(run, 'protocol.json'));
  check(!fs.existsSync(path.join(run, 'execution-start.json')), 'Run already attempted; retain it and prepare a new run instead');
  for (const p of [...frozen.harness, frozen.protocol, frozen.environment, frozen.validationAssets, frozen.installedDependencies, frozen.incompatibleSoftware, frozen.compiledFiles]) check(proof(path.join(ROOT, p.path)).sha256 === p.sha256, 'Frozen file changed: ' + p.path);
  check((await observeBuildInputs()).sha256 === frozen.sourceSha256, 'Frozen production source changed');
  check(hash(JSON.stringify(await inventory(path.join(ROOT, 'node_modules')))) === hash(JSON.stringify(read(path.join(run, 'installed-dependencies.json')).files)), 'Installed dependency bytes changed');
  for (const component of frozen.components) for (const entry of component.output.entries) check(proof(path.join(ROOT, entry.path)).sha256 === entry.sha256, 'Frozen compiled output changed: ' + entry.path);
  for (const d of frozen.inputs) for (const p of [d.input,d.selection,d.intake,d.ontology]) check(proof(path.join(ROOT,p.path)).sha256===p.sha256, 'Frozen dataset/configuration changed: '+p.path);
  for (const entry of read(path.join(run,'validation-assets.json')).files) check(proof(path.join(run,'validation-profile',entry.path)).sha256===entry.sha256, 'Frozen validation asset changed: '+entry.path);
  await write(path.join(run, 'execution-start.json'), { startedAt: new Date().toISOString(), argv: process.argv, freezeSha256: pin });
  const results = [], setup = [], state = {}, commands = []; let currentCase = null, commandCounter = 0, api = null, transcriptCounter = 0;
  const core = await import(pathToFileURL(path.join(ROOT, 'packages/core/dist/index.js')).href);
  const { parse } = await import('csv-parse/sync');
  const { Parser } = await import('n3');
  const env = childEnv(run);
  const command = async (args, label = 'command') => {
    const id = String(++commandCounter).padStart(4,'0'), dir = path.join(run, 'commands', id + '-' + label); await fsp.mkdir(dir, { recursive: true });
    const startedAt = new Date().toISOString(), start = performance.now();
    const child = spawn(process.execPath, args, { cwd: ROOT, env, stdio: ['ignore','pipe','pipe'] });
    const chunks = { out: [], err: [] }; child.stdout.on('data', b => chunks.out.push(b)); child.stderr.on('data', b => chunks.err.push(b));
    const timer = setTimeout(() => child.kill('SIGTERM'), 600000); let code, signal, spawnError;
    try { [code, signal] = await once(child, 'close'); } catch (e) { spawnError = failure(e); } finally { clearTimeout(timer); }
    const stdout = Buffer.concat(chunks.out), stderr = Buffer.concat(chunks.err);
    await write(path.join(dir, 'stdout.log'), stdout); await write(path.join(dir, 'stderr.log'), stderr);
    const record = { id, executable: process.execPath, args, cwd: ROOT, environmentSha256: frozen.environment.sha256, startedAt,
      finishedAt: new Date().toISOString(), durationMs: performance.now() - start, exitCode: code ?? null, signal: signal ?? null,
      ...(spawnError ? { spawnError } : {}), stdout: relative(path.join(dir, 'stdout.log')), stderr: relative(path.join(dir, 'stderr.log')) };
    await write(path.join(dir, 'command.json'), record); commands.push(record); currentCase?.commands.push(record);
    return { ...record, text: stdout.toString('utf8'), errorText: stderr.toString('utf8') };
  };
  const jsonCommand = async (args, label) => { const c = await command(args, label); check(c.exitCode === 0, label + ' exited ' + c.exitCode + ': ' + c.errorText.slice(-1000)); return JSON.parse(c.text); };
  const recordCase = async (experiment, dataset, condition, expected, action, prerequisite = true) => {
    const row = { caseId: `${experiment}-${dataset}-${condition}`, experiment, requirement: 'R' + experiment.slice(1), dataset, condition,
      freezeSha256: pin, sourceSha256: frozen.sourceSha256, inputSha256: frozen.inputs.find(d=>d.id===dataset).input.sha256,
      startedAt: new Date().toISOString(), expected, limitations:protocol.experimentLimitations[experiment], status: 'blocked', observed: null, error: null, commands: [], evidencePaths: [] };
    currentCase = row; const start = performance.now();
    if (!prerequisite) row.error = { message: 'A required retained positive/setup artifact is unavailable; see setup records and preceding cases' };
    else try { const value = await action(row); row.observed = value.observed ?? value; row.evidencePaths = [...row.evidencePaths, ...(value.evidencePaths ?? [])]; row.status = value.passed === false ? 'failed' : 'passed'; }
    catch (error) { row.status = 'failed'; row.error = failure(error); }
    row.finishedAt = new Date().toISOString(); row.durationMs = performance.now() - start; currentCase = null; results.push(row);
    await write(path.join(run, 'cases', row.caseId + '.json'), row);
    console.log(JSON.stringify({ caseId: row.caseId, status: row.status, durationMs: Math.round(row.durationMs), error: row.error?.message }));
    return row;
  };
  const startServer = async (namespace) => {
    await fsp.mkdir(namespace,{recursive:true});
    const child = fork(path.join(ROOT, 'scripts/eswcResourceEvaluationServer.mjs'), [ROOT, namespace], { cwd: ROOT, env, execArgv: [], silent: true });
    const out = fs.createWriteStream(path.join(namespace, 'api-stdout.log'), { flags: 'wx' }), err = fs.createWriteStream(path.join(namespace, 'api-stderr.log'), { flags: 'wx' });
    child.stdout.pipe(out); child.stderr.pipe(err);
    const closed = new Promise(resolve => child.once('close', (code, signal) => resolve({ code, signal })));
    const ready = await Promise.race([new Promise((resolve,reject) => { child.on('message', m => { if(m?.type==='ready')resolve(m); }); child.once('error',reject); child.once('close',code=>reject(new Error('API closed before ready: '+code))); }), new Promise((_,reject)=>setTimeout(()=>reject(new Error('API startup timed out')),120000).unref())]);
    return { child, closed, base: `http://127.0.0.1:${ready.port}/api/jobs`, out, err, namespace };
  };
  const stopServer = async () => { if(!api)return; api.child.send({type:'stop'}); const exit = await api.closed; await write(path.join(api.namespace,'api-close.json'),{...exit,at:new Date().toISOString()}); api=null; check(exit.code===0,'Isolated API did not stop cleanly'); };
  const request = async (url, body, method = body === undefined ? 'GET' : 'POST') => {
    const id = String(++transcriptCounter).padStart(4,'0'), startedAt = new Date().toISOString(), start=performance.now();
    const headers={Authorization:'Bearer '+env.SODPUB_AUTH_TOKEN,'x-sodpub-role':'admin',Connection:'close',...(body!==undefined&&!(body instanceof FormData)?{'Content-Type':'application/json'}:{})};
    const response=await fetch(url,{method,headers,body:body===undefined?undefined:body instanceof FormData?body:JSON.stringify(body),signal:AbortSignal.timeout(300000)});
    const text=await response.text();let value;try{value=JSON.parse(text);}catch{value={text};}
    const record={id,url,method,request:body instanceof FormData?'multipart original frozen CSV, title/description':body??null,role:'asserted admin fixture',startedAt,status:response.status,durationMs:performance.now()-start,response:value};
    await write(path.join(run,'http',id+'.json'),record);currentCase?.evidencePaths.push(relative(path.join(run,'http',id+'.json')));
    check(response.ok,`HTTP ${response.status} ${url}: ${text.slice(0,1000)}`); return value;
  };
  const csvRows = file => parse(fs.readFileSync(file),{bom:true,delimiter:';',columns:false,skip_empty_lines:true});
  const canonicalReviewed = async (packageRoot, destination) => {
    const m=read(path.join(packageRoot,'reproducibility/reviewed-replay.json')),p=read(path.join(packageRoot,'provenance/suggestions.json'));
    const bytes=Buffer.from(JSON.stringify(core.applyReviewDecisions(p,m.decisions)));check(hash(bytes)===m.reviewedSuggestionsSha256,'Observed product review projection differs from retained digest');await write(destination,bytes);return proof(destination);
  };
  const genericSetup = async (name, action) => { const start=performance.now();const r={name,startedAt:new Date().toISOString(),status:'failed'};try{r.observed=await action();r.status='passed';}catch(e){r.error=failure(e);}r.durationMs=performance.now()-start;setup.push(r);await write(path.join(run,'setup',name+'.json'),r);console.log(JSON.stringify({setup:name,status:r.status,error:r.error?.message}));return r; };
  try {
    for(const d of frozen.inputs){
      const context=state[d.id]={};const input=path.join(run,'inputs',d.id,'source.csv'),dir=path.join(run,'datasets',d.id);await fsp.mkdir(dir,{recursive:true});context.dir=dir;
      context.namespace=path.join(dir,'namespace');context.dataDir=path.join(context.namespace,'api-data');
      const serverSetup=await genericSetup(d.id+'-isolated-api-start',async()=>{api=await startServer(context.namespace);return read(path.join(context.namespace,'server-ready.json'));});
      const upload=await genericSetup(d.id+'-upload',async()=>{
        check(serverSetup.status==='passed','Isolated API unavailable');const form=new FormData();form.append('file',new Blob([fs.readFileSync(input)]),d.filename);form.append('title',`Technical resource evaluation sample ${d.id}`);form.append('description',RATIONALE);form.append('delimiter',';');
        const created=await request(api.base,form);context.jobId=created.jobId;check(typeof context.jobId==='string','Upload returned no job ID');context.job=api.base+'/'+context.jobId;context.jobDir=path.join(context.dataDir,context.jobId,'sodpub-output');
        const deadline=Date.now()+240000;while(!fs.existsSync(path.join(context.jobDir,'provenance/suggestions.json'))&&Date.now()<deadline)await new Promise(r=>setTimeout(r,250));
        context.proposals=await request(context.job+'/suggestions');check(Array.isArray(context.proposals),'Proposal response is not array');await write(path.join(dir,'proposals.json'),context.proposals);return {jobId:context.jobId,proposals:context.proposals.length};
      });
      await recordCase('E1',d.id,'source-preservation',{inputSha256:d.input.sha256,relation:'Exact frozen 20-row input bytes equal actual retained original artifact'},async()=>{
        const a=proof(input),b=proof(path.join(context.jobDir,'original/dataset.csv'));return{passed:a.sha256===b.sha256&&a.bytes===b.bytes,observed:{input:a,retained:b},evidencePaths:[a.path,b.path]};
      },upload.status==='passed');
      const e2=await recordCase('E2',d.id,'decision-traceability',{policy:protocol.decisionPolicy,allUnmodifiedCellsPreserved:true,provenanceContainsActualModificationsOnly:true},async()=>{
        const seen=new Set(),decisions=context.proposals.map((p,i)=>{const target=JSON.stringify([p.rowIndex,p.columnIndex]),duplicate=seen.has(target);seen.add(target);return {suggestionId:p.id,accepted:!duplicate&&i%3!==1,rationale:RATIONALE,...(!duplicate&&i%3===2?{newValue:p.oldValue}:{})};});
        await write(path.join(dir,'decisions.json'),decisions);context.decisions=decisions;const completed=await request(context.job+'/review',{decisions});await write(path.join(dir,'completion-response.json'),completed);
        const original=csvRows(input),actual=csvRows(path.join(context.jobDir,'improved/dataset_improved.csv')),expected=original.map(r=>[...r]),ledger=read(path.join(context.jobDir,'provenance/review-decision-ledger.json'));
        const decisionMap=new Map(decisions.map(x=>[x.suggestionId,x])),entries=ledger.entries;check(entries.length===context.proposals.length,'Ledger/proposal coverage differs');
        const modifications=[],rejected=[],noops=[];
        for(const p of context.proposals){const dec=decisionMap.get(p.id),entry=entries.find(x=>x.suggestionId===p.id),value=dec.newValue??p.newValue;
          check(entry&&entry.accepted===dec.accepted&&entry.finalNewValue===value&&entry.oldValue===p.oldValue,'Ledger decision linkage differs');
          if(!dec.accepted){rejected.push(p.id);continue;}if(value===p.oldValue){noops.push(p.id);continue;}modifications.push(p.id);const r=p.rowIndex===null?0:p.rowIndex+1;check(expected[r][p.columnIndex]===p.oldValue,'Proposal does not bind actual source position');expected[r][p.columnIndex]=value;}
        const graph=new Parser().parse(fs.readFileSync(path.join(context.jobDir,'provenance/prov-o.ttl'),'utf8'));
        const provenanceIds=graph.filter(q=>q.predicate.value.endsWith('suggestionId')).map(q=>q.object.value).sort();
        const cellsMatch=JSON.stringify(expected)===JSON.stringify(actual),provMatches=JSON.stringify([...modifications].sort())===JSON.stringify(provenanceIds);
        await write(path.join(dir,'traceability-oracle.json'),{method:'Independent field-position and ledger/PROV checks; shares CSV parser but does not call applySuggestions',decisionsSource:'automated technical policy',proposals:context.proposals.length,modifications,rejected,acceptedNoops:noops,cellsMatch,provMatches,expectedRows:expected,observedRows:actual});
        context.initial=path.join(dir,'initial-package');await fsp.cp(context.jobDir,context.initial,{recursive:true,errorOnExist:true,force:false});
        return {passed:cellsMatch&&provMatches,observed:{proposals:context.proposals.length,actualModifications:modifications.length,rejected:rejected.length,acceptedNoops:noops.length,cellsMatch,provMatches,internalReviewMode:ledger.mode,independentDomainReview:false},evidencePaths:[relative(path.join(dir,'traceability-oracle.json')),relative(path.join(context.jobDir,'provenance/review-decision-ledger.json')),relative(path.join(context.jobDir,'provenance/prov-o.ttl'))]};
      },upload.status==='passed');
      await recordCase('E3',d.id,'reviewed-csv-replay',{status:'matched',csvDigestEqual:true,reviewedSuggestionArtifactDigestEqual:true},async()=>{
        const inspected=await jsonCommand([path.join(ROOT,'packages/core/dist/reviewedReplayCli.js'),'inspect','--package',context.initial],d.id+'-csv-inspect');
        const output=path.join(dir,'csv-replay');const result=await jsonCommand([path.join(ROOT,'packages/core/dist/reviewedReplayCli.js'),'run','--package',context.initial,'--output',output,'--manifest-sha256',inspected.manifestSha256],d.id+'-csv-replay');
        const replayRoot=path.join(path.dirname(path.join(output,result.packageRelativePath)),'sodpub-output'),a=await canonicalReviewed(context.initial,path.join(dir,'source-reviewed-suggestions.json')),b=await canonicalReviewed(replayRoot,path.join(dir,'replay-reviewed-suggestions.json'));
        context.csvReplay=result;
        return {passed:result.status==='matched'&&result.csvMatches&&result.reviewedSuggestionsMatch&&a.sha256===b.sha256,observed:{...result,sourceReviewedArtifact:a,replayReviewedArtifact:b,artifactMethod:'Exported product review projection on separately reread package proposals/decisions, checked against each retained protocol digest; not an independent review algorithm'},evidencePaths:[relative(path.join(output,'replay-result.json')),a.path,b.path]};
      },e2.status==='passed'&&!!context.initial);
      await recordCase('E5',d.id,'official-shacl-replay',{conformanceFlagEqual:true,severityCountsEqual:true,inputHashesVerified:true,allInputsConformIsNotRequired:true},async()=>{
        const metadata=await request(context.job+'/publication-metadata');await request(context.job+'/publication-metadata/update',{actor:ACTOR,rationale:RATIONALE,draftRevision:metadata.draftRevision,
          license:d.license,publisher:d.publisher,themes:[d.theme],contactPoint:'SODPUB technical evaluation contact',contactEmail:'evaluation@example.org',reviewed:true});
        const saved=await request(context.job+'/publication-metadata');const materialized=await request(context.job+'/metadata-materialization/run',{draftRevision:saved.draftRevision});
        const assessmentPath=materialized.officialValidation?.assessmentPath;check(typeof assessmentPath==='string','Materialization returned no retained official assessment path');context.assessment=path.dirname(path.join(context.jobDir,assessmentPath));
        const original=read(path.join(context.assessment,'assessment.json')),replayed=await core.replayDcatAssessment(context.assessment);await write(path.join(dir,'shacl-replay.json'),replayed);
        const same=original.conforms===replayed.conforms&&JSON.stringify(original.counts)===JSON.stringify(replayed.counts);
        return {passed:same&&replayed.inputHashesVerified===true,observed:{original:{conforms:original.conforms,counts:original.counts,engine:original.engine,input:original.input,profileLockSha256:original.profileLockSha256},replayed:{conforms:replayed.conforms,counts:replayed.counts,engine:replayed.engine,inputHashesVerified:replayed.inputHashesVerified}},evidencePaths:[relative(path.join(context.assessment,'assessment.json')),relative(path.join(dir,'shacl-replay.json')),relative(context.assessment)]};
      },e2.status==='passed');
      await genericSetup(d.id+'-reviewed-semantic-model',async()=>{
        check(e2.status==='passed','Completed CSV unavailable');const baseIRI=`https://example.org/sodpub-evaluation/${d.id}/`,source={baseIRI,turtle:fs.readFileSync(path.join(run,'inputs',d.id,'ontology.ttl'),'utf8')};
        const imported=await request(context.job+'/ontologies/preview',source);await request(context.job+'/ontologies/import',{...source,importId:imported.importId,sourceName:d.id+'-technical-string-model.ttl',actor:ACTOR,confirmed:true});
        const definition={columnIndex:0,iriPrefix:baseIRI+'rows/',ontologyImportId:imported.importId,classIRI:baseIRI+'Observation'},preview=await request(context.job+'/row-subject-model/preview',definition);
        await request(context.job+'/row-subject-model/save',{...definition,revision:preview.revision,actor:ACTOR,rationale:RATIONALE,confirmed:true});
        for(let columnIndex=0;columnIndex<d.fields;columnIndex++){const options=await request(context.job+'/row-subject-model/properties'),propertyIRI=baseIRI+'column'+columnIndex;
          const checked=await request(context.job+'/row-subject-model/check-property',{revision:options.revision,columnIndex,propertyIRI});check(checked.assessment?.status==='compatible-within-scope','String mapping was not compatible');
          await request(context.job+'/row-subject-model/review-property',{assessmentRevision:checked.assessmentRevision,columnIndex,propertyIRI,action:'accepted',actor:ACTOR,rationale:RATIONALE,confirmed:true});}
        const rdf=await request(context.job+'/instance-rdf/preview?acyclic=true');await request(context.job+'/instance-rdf/export',{revision:rdf.revision,graphPolicy:{acyclic:true},actor:ACTOR,rationale:RATIONALE,confirmed:true});
        context.rdfRevision=rdf.revision;await write(path.join(dir,'original-rdf-preview.json'),rdf);return {revision:rdf.revision,triples:rdf.triples,bytes:rdf.bytes,subjects:rdf.subjects,methodVersion:rdf.methodVersion,graphPolicy:rdf.graphPolicy};
      });
      await stopServer();
    }
    for(const d of frozen.inputs){const context=state[d.id];
    const snapshotSetup=await genericSetup(d.id+'-complete-offline-api-snapshot',async()=>{
      const flags=['--data-dir',context.dataDir,'--all-processes-stopped','true','--capacity',protocol.snapshotCapacity],tool=path.join(ROOT,'services/api/dist/manageDataSnapshots.js');
      const preview=await jsonCommand([tool,'preview',...flags],d.id+'-snapshot-preview');
      const snapshot=path.join(context.dir,'api-snapshot');await jsonCommand([tool,'create',...flags,'--output',snapshot,'--revision',preview.revision,'--actor',ACTOR,'--rationale',RATIONALE],d.id+'-snapshot-create');
      const restored=path.join(context.dir,'restored-data'),manifestPin=proof(path.join(snapshot,'manifest.json')).sha256;await jsonCommand([tool,'restore','--snapshot',snapshot,'--output',restored,'--manifest-sha256',manifestPin,'--actor',ACTOR,'--rationale',RATIONALE,'--all-processes-stopped','true'],d.id+'-snapshot-restore');
      context.snapshot=snapshot;context.snapshotPin=manifestPin;context.restored=restored;return {snapshot:relative(snapshot),manifestSha256:manifestPin,restoredData:relative(restored),files:preview.files.length,bytes:preview.bytes};
    });
    const semanticInput={snapshot:context.snapshot,dataDir:context.restored,manifestSha256:context.snapshotPin,jobId:context.jobId,referenceRevision:context.rdfRevision,policy:'recorded',confirmedStopped:true};context.semanticInput=semanticInput;
      await recordCase('E4',d.id,'semantic-rdf-replay',{status:'matched',rdfDigestLengthTriplesGeneratorSourcePolicyEqual:true,softwarePolicy:'recorded'},async()=>{
        const tool=path.join(ROOT,'services/api/dist/manageSemanticReplay.js'),flags=['--snapshot',context.snapshot,'--data-dir',semanticInput.dataDir,'--manifest-sha256',context.snapshotPin,'--job-id',context.jobId,'--rdf-revision',context.rdfRevision,'--software-policy','recorded','--all-processes-stopped','true'];
        const plan=await jsonCommand([tool,'inspect',...flags],d.id+'-rdf-inspect');await write(path.join(context.dir,'rdf-replay-plan.json'),plan);
        const output=path.join(context.dir,'rdf-replay');const result=await jsonCommand([tool,'run',...flags,'--plan-sha256',plan.revision,'--output',output,'--actor',ACTOR,'--rationale',RATIONALE],d.id+'-rdf-replay');
        const retained=read(path.join(output,'result.json')),preview=read(path.join(output,'replayed-preview.json'));
        check(proof(path.join(output,'result.json')).sha256===result.resultSha256,'RDF result does not match native CLI result pin');
        const bindingChecks={turtleSha256:retained.expected.turtleSha256===retained.actual.turtleSha256,byteLength:retained.expected.bytes===retained.actual.bytes,triples:retained.expected.triples===retained.actual.triples,generator:retained.expected.methodVersion===retained.actual.methodVersion,source:retained.expected.sourceSha256===retained.actual.sourceSha256,csvw:retained.expected.csvwSha256===retained.actual.csvwSha256,graphPolicy:JSON.stringify(retained.expected.graphPolicy)===JSON.stringify(preview.graphPolicy),graphPolicyPassed:retained.actual.graphPolicyPassed===true};
        context.rdfReplay=result;
        return {passed:result.status==='matched'&&Object.values(retained.checks).every(v=>v===true)&&Object.values(bindingChecks).every(v=>v===true),observed:{summary:result,expected:retained.expected,actual:retained.actual,checks:retained.checks,bindingChecks},evidencePaths:[relative(path.join(context.dir,'rdf-replay-plan.json')),relative(path.join(output,'result.json')),relative(output)]};
      },snapshotSetup.status==='passed'&&!!context.rdfRevision);
      for(const condition of protocol.negativeConditions)await recordCase('E6',d.id,condition,{mismatchDetectedAndRejected:true,condition,applicationSourceUnchanged:true},async()=>{
        const negativeDir=path.join(context.dir,'negative',condition);await fsp.mkdir(negativeDir,{recursive:true});let expected,observed,positiveControl=null;
        const attempt=async(fn,pattern)=>{try{const result=await fn();return {rejected:false,result};}catch(error){const detail=failure(error);return {rejected:true,targeted:pattern.test([detail.code,detail.message].join(' ')),error:detail};}};
        if(condition.startsWith('csv-')){
          check(context.csvReplay?.status==='matched','CSV negative requires successful actual CSV replay positive control');
          if(condition==='csv-source-modified'||condition==='csv-proposals-missing'){
            const copy=path.join(negativeDir,'package');await fsp.cp(context.initial,copy,{recursive:true,errorOnExist:true,force:false});
            if(condition==='csv-source-modified'){const file=path.join(copy,'original/dataset.csv');const before=proof(file);await fsp.appendFile(file,'\n');expected={before,after:proof(file),mutation:'one added LF byte'};}else{const file=path.join(copy,'provenance/suggestions.json');expected={before:proof(file),mutation:'one required proposal artifact removed'};await fsp.unlink(file);}
            const {inspectReviewedReplay}=await import(pathToFileURL(path.join(ROOT,'packages/core/dist/reviewedReplay.js')).href);observed=await attempt(()=>inspectReviewedReplay(copy),condition==='csv-source-modified'?/Retained CSV differs/:/ENOENT|no such file/i);
          }else{
            const source=read(path.join(context.initial,'reproducibility/reviewed-replay.json')),actualPin=proof(path.join(context.initial,'reproducibility/reviewed-replay.json')).sha256;
            const tool=path.join(condition==='csv-software-incompatible'?path.join(run,'incompatible-software'):ROOT,'packages/core/dist/reviewedReplayCli.js');
            const wrong='0'.repeat(64),result=await command([tool,'run','--package',context.initial,'--output',path.join(negativeDir,'replay-output'),'--manifest-sha256',condition==='csv-pin-mismatch'?wrong:actualPin],d.id+'-'+condition);
            expected={actualPin,suppliedPin:condition==='csv-pin-mismatch'?wrong:actualPin,softwareControl:condition==='csv-software-incompatible'?frozen.incompatibleSoftware:null};
            observed={rejected:result.exitCode!==0,targeted:(condition==='csv-pin-mismatch'?/Replay manifest differs from the explicit pin/:/Recorded core.*differ.*trusted build/).test(result.errorText),exitCode:result.exitCode,stderr:result.errorText,outputCreated:fs.existsSync(path.join(negativeDir,'replay-output'))};
          }
        }else if(condition.startsWith('rdf-')){
          check(context.rdfReplay?.status==='matched','RDF negative requires successful actual semantic replay positive control');
          const currentModule=await import(pathToFileURL(path.join(ROOT,'services/api/dist/semanticReplay.js')).href);
          if(condition==='rdf-pin-mismatch'){expected={actualPin:context.snapshotPin,suppliedPin:'0'.repeat(64)};observed=await attempt(()=>currentModule.inspectSemanticReplay({...semanticInput,manifestSha256:'0'.repeat(64)},AbortSignal.timeout(180000)),/snapshot-pin-mismatch/);}
          else if(condition==='rdf-artifact-missing'){
            const dataDir=path.join(negativeDir,'restored-data');await jsonCommand([path.join(ROOT,'services/api/dist/manageDataSnapshots.js'),'restore','--snapshot',context.snapshot,'--output',dataDir,'--manifest-sha256',context.snapshotPin,'--actor',ACTOR,'--rationale',RATIONALE,'--all-processes-stopped','true'],d.id+'-negative-restore');
            positiveControl=await currentModule.inspectSemanticReplay({...semanticInput,dataDir},AbortSignal.timeout(180000));
            const file=path.join(dataDir,context.jobId,'sodpub-output/metadata/instance-rdf',context.rdfRevision,'instances.ttl');expected={before:proof(file),mutation:'one retained RDF file removed after a valid restored-namespace inspection'};await fsp.unlink(file);
            observed=await attempt(()=>currentModule.inspectSemanticReplay({...semanticInput,dataDir},AbortSignal.timeout(180000)),/restor|snapshot|ENOENT/i);
          }else{
            const changed=await import(pathToFileURL(path.join(run,'incompatible-software/services/api/dist/semanticReplay.js')).href),plan=await changed.inspectSemanticReplay(semanticInput,AbortSignal.timeout(180000));
            check(plan.softwareMatches===false,'Control did not change observed semantic software identity');expected={original:plan.originalSoftware,current:plan.currentSoftware,softwareMatches:plan.softwareMatches};
            observed=await attempt(()=>changed.runSemanticReplay({...semanticInput,planRevision:plan.revision,output:path.join(negativeDir,'replay-output'),actor:ACTOR,rationale:RATIONALE},AbortSignal.timeout(180000)),/semantic-replay-recorded-software-required/);
          }
        }else{
          check(context.assessment,'SHACL positive assessment unavailable');const copy=path.join(negativeDir,'assessment');await fsp.cp(context.assessment,copy,{recursive:true,errorOnExist:true,force:false});
          const lock=read(path.join(ROOT,'infra/shacl/dcat-ap-de-3.0.lock.json'));let file;
          if(condition==='shacl-input-modified')file=path.join(copy,'input.ttl');else file=path.join(copy,'profile',lock.files.find(x=>x.role===(condition==='shacl-shapes-modified'?'shapes':'vocabulary')).file);
          expected={before:proof(file),mutation:condition==='shacl-vocabulary-missing'?'one context file removed':'one LF byte appended'};
          if(condition==='shacl-vocabulary-missing')await fsp.unlink(file);else await fsp.appendFile(file,'\n');
          observed=await attempt(()=>core.replayDcatAssessment(copy),/DCAT replay input hash mismatch|hash mismatch|checksum|ENOENT|profile.*(?:differ|mismatch|invalid)/i);
        }
        await write(path.join(negativeDir,'observation.json'),{expected,positiveControl,observed});
        return {passed:observed.rejected===true&&observed.targeted===true,observed:{controlledMutation:expected,positiveControl,contract:observed},evidencePaths:[relative(path.join(negativeDir,'observation.json'))]};
      },condition.startsWith('csv-')?context.csvReplay?.status==='matched':condition.startsWith('rdf-')?context.rdfReplay?.status==='matched':!!context.assessment);
    }
  } catch(error){await write(path.join(run,'execution-failure.json'),{at:new Date().toISOString(),error:failure(error)});setup.push({name:'unhandled-execution-failure',status:'failed',error:failure(error)});}
  finally{if(api)try{await stopServer();}catch(e){setup.push({name:'api-close',status:'failed',error:failure(e)});}}
  for(const d of frozen.inputs)for(const e of ['E1','E2','E3','E4','E5','E6'])for(const condition of e==='E6'?protocol.negativeConditions:[{E1:'source-preservation',E2:'decision-traceability',E3:'reviewed-csv-replay',E4:'semantic-rdf-replay',E5:'official-shacl-replay'}[e]])if(!results.some(r=>r.caseId===`${e}-${d.id}-${condition}`))await recordCase(e,d.id,condition,{requirement:protocol.requirements['R'+e.slice(1)]},async()=>{},false);
  const afterDependencies=await inventory(path.join(ROOT,'node_modules')),sourceAfter=await observeBuildInputs();
  const identity={observedAt:new Date().toISOString(),productionSourceUnchanged:sourceAfter.sha256===frozen.sourceSha256,compiledOutputsUnchanged:frozen.components.every(c=>c.output.entries.every(e=>proof(path.join(ROOT,e.path)).sha256===e.sha256)),installedDependenciesUnchanged:hash(JSON.stringify(afterDependencies))===hash(JSON.stringify(read(path.join(run,'installed-dependencies.json')).files)),harnessUnchanged:frozen.harness.every(p=>proof(path.join(ROOT,p.path)).sha256===p.sha256),executableUnchanged:proof(process.execPath).sha256===read(path.join(run,'environment.json')).executable.sha256};
  await write(path.join(run,'post-execution-identity.json'),identity);
  const final={schemaVersion:'sodpub-eswc-resource-evaluation-results-1',run:relative(run),freezeSha256:pin,frozenAt:frozen.frozenAt,finishedAt:new Date().toISOString(),sourceSha256:frozen.sourceSha256,version:frozen.version,protocol,environment:read(path.join(run,'environment.json')),datasets:frozen.inputs,setup,identity,commands,results,independentReproduction:false,domainEffectivenessClaim:false};
  await write(path.join(run,'results.json'),final);console.log(JSON.stringify({finished:true,run:relative(run),counts:results.reduce((a,r)=>(a[r.status]=(a[r.status]??0)+1,a),{}),identity}));
}

const [action,destination,pin]=process.argv.slice(2);
try {
  if(action==='prepare'&&destination)await prepare(destination);
  else if(action==='run'&&destination&&pin)await runEvaluation(destination,pin);
  else throw new Error('Usage: node scripts/eswcResourceEvaluation.mjs prepare NEW_RUN_PATH | run RUN_PATH FREEZE_SHA256');
}catch(error){console.error(JSON.stringify(failure(error)));process.exitCode=1;}
