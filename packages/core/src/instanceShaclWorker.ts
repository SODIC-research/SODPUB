import { parentPort, workerData } from 'node:worker_threads';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { Parser, Store, Writer, DataFactory } from 'n3';
import SHACLValidator from 'rdf-validate-shacl';
import { inspectInstanceShaclProfile } from './instanceShaclProfile.js';
import { INSTANCE_SHACL_VERSION, INSTANCE_SHACL_LIMITS as limits, type InstanceShaclTerm, type InstanceShaclResult } from './instanceShaclProtocol.js';

const hash = (value: string) => createHash('sha256').update(value).digest('hex');
async function run() {
  const { data, shapes, baseIRI } = workerData as { data: string; shapes: string; baseIRI: string };
  inspectInstanceShaclProfile(shapes, baseIRI);
  if (typeof data !== 'string' || Buffer.byteLength(data) > limits.dataBytes) throw new Error('data-limit');
  const dataQuads = new Parser({ format: 'text/turtle', baseIRI: 'https://sodpub.invalid/instance-data/', blankNodePrefix: 'instanceData' }).parse(data);
  if (dataQuads.length > limits.dataQuads) throw new Error('data-limit');
  if (dataQuads.some(q => q.subject.termType !== 'NamedNode' || !['NamedNode', 'Literal'].includes(q.object.termType) || q.graph.termType !== 'DefaultGraph')) throw new Error('generated-named-instance-graph-required');
  const shapeQuads = new Parser({ format: 'text/turtle', baseIRI, blankNodePrefix: 'instanceShapes' }).parse(shapes);
  const graph = new Store(dataQuads), validator = new SHACLValidator(new Store(shapeQuads), { maxErrors: limits.resultLimit });
  // No importGraph callback, custom validator registry, SPARQL or JS evaluator.
  const validation = await validator.validate(graph);
  if (validator.validationEngine.validationError) throw new Error('engine-failure');
  const focus = new Map<string, typeof dataQuads[number]['object']>(); let targetPairs = 0, activeTargetShapes = 0;
  for (const shape of validator.shapesGraph.shapesWithTarget) {
    if (shape.deactivated) continue; activeTargetShapes++;
    for (const term of shape.getTargetNodes(validator.$data)) {
      if (++targetPairs > limits.focusPairs) throw new Error('coverage-limit');
      focus.set(JSON.stringify([term.termType, term.value, term.termType === 'Literal' ? [term.language, term.datatype.value] : null]), term as typeof dataQuads[number]['object']);
    }
  }
  const focusNodesInData = [...focus.values()].filter(term => (term.termType !== 'Literal' && graph.countQuads(term as any, null, null, null) > 0) || graph.countQuads(null, null, term, null) > 0).length;
  const blanks = new Map<string, string>();
  const normalize = <T extends { termType: string; value: string }>(term: T) => {
    if (term.termType !== 'BlankNode') return term;
    if (!blanks.has(term.value)) blanks.set(term.value, 'r' + blanks.size);
    return DataFactory.blankNode(blanks.get(term.value)!);
  };
  let previewTruncated = false;
  const clip = (value: string) => { if (value.length <= 2000) return value; previewTruncated = true; return value.slice(0, 2000) + '…'; };
  const describe = (value: any): InstanceShaclTerm => {
    if (!value) return null;
    const v = normalize(value) as any;
    return { kind: v.termType, value: clip(v.value), ...(v.termType === 'Literal' ? { language: clip(v.language), datatype: clip(v.datatype.value) } : {}) };
  };
  const results = validation.results.slice(0, limits.findings).map(result => ({ severity: describe(result.severity), focusNode: describe(result.focusNode),
    path: describe(result.path), value: describe(result.value), shape: describe(result.sourceShape), component: describe(result.sourceConstraintComponent),
    messages: result.message.slice(0, 4).map(term => { if (term.value.length > 500) previewTruncated = true; return term.value.slice(0, 500); }) }));
  if (validation.results.length > results.length || validation.results.some(result => result.message.length > 4)) previewTruncated = true;
  const reportQuads = [...validation.dataset].map(q => DataFactory.quad(normalize(q.subject) as any, q.predicate as any, normalize(q.object) as any, q.graph as any));
  const writer = new Writer({ format: 'N-Triples' });
  const serialize = (quads: typeof reportQuads, maximum: number) => {
    let bytes = 0; const lines: string[] = [];
    for (const q of quads) { const line = writer.quadToString(q.subject, q.predicate, q.object, q.graph); bytes += Buffer.byteLength(line); if (bytes > maximum) throw new Error('report-limit'); lines.push(line); }
    return lines.sort().join('');
  };
  const reportTurtle = serialize(reportQuads, limits.reportBytes);
  const effectiveShapesTurtle = serialize(shapeQuads.map(q => DataFactory.quad(normalize(q.subject) as any, q.predicate, normalize(q.object) as any, q.graph)), limits.jsonBytes);
  const complete = !validator.validationEngine.maxErrorsReached();
  const require = createRequire(import.meta.url), version = (require('rdf-validate-shacl/package.json') as { version: string }).version;
  const summary: InstanceShaclResult = { schemaVersion: INSTANCE_SHACL_VERSION, status: 'completed', engine: { name: 'rdf-validate-shacl', version },
    runtime: { node: process.version, platform: process.platform, arch: process.arch, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, locale: Intl.DateTimeFormat().resolvedOptions().locale },
    dataSha256: hash(data), shapesSha256: hash(shapes), effectiveShapesSha256: hash(effectiveShapesTurtle), dataQuads: graph.size, shapeQuads: new Store(shapeQuads).size,
    engineConforms: validation.conforms, outcome: !complete ? 'result-limit' : !focusNodesInData ? 'no-data-focus' : validation.conforms ? 'conforming' : 'violations', complete,
    resultCount: validation.results.length, previewTruncated, coverage: { activeTargetShapes, targetPairs, distinctFocusNodes: focus.size, focusNodesInData }, results };
  if (Buffer.byteLength(JSON.stringify(summary)) > limits.jsonBytes) throw new Error('report-limit');
  return { summary, reportTurtle, effectiveShapesTurtle };
}
if (parentPort) {
  try { parentPort.postMessage({ ok: true, value: await run() }); }
  catch (error) { parentPort.postMessage({ ok: false, code: error instanceof Error ? error.message.slice(0, 200) : 'engine-failure' }); }
  finally { parentPort.close(); }
}
