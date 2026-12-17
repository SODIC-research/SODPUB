import { createHash } from 'node:crypto';
import { runOwnedComputation } from './ownedComputation.js';
import { INSTANCE_RDF_VERSION, SHARED_INSTANCE_RDF_VERSION, LANGUAGE_INSTANCE_RDF_VERSION, SHARED_LANGUAGE_INSTANCE_RDF_VERSION } from './instanceRdf.js';
import { LITERAL_LANGUAGE_VERSION } from './literalLanguage.js';
import { shaclProfile } from './shacl.js';
import { COMPOSED_RDF_VERSION, COMPOSED_RDF_LIMITS, composedRdfGraphIRI, normalizeComposedRdfJobs, normalizeComposedRdfPolicy, isComposedRdfPreview } from './composedRdfContract.js';
import { REPORT_RENDER_LIMITS } from './reportContract.js';
import type { OwnedComputationObservation } from './ownedComputationProtocol.js';
import { SEMANTIC_COMPUTATION_PROTOCOL, SEMANTIC_COMPUTATION_METHODS, type SemanticComputationMethod, type SemanticComputationMethods, type SemanticComputationResult } from './semanticComputationProtocol.js';

const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const sha = (value: string) => createHash('sha256').update(value, 'utf8').digest('hex');
type Options = { controllerId: string; coreSha256: string; onLifecycle?: (observation: OwnedComputationObservation) => Promise<void> };

/** Immutable semantic arguments only. The API caller retains every original domain lock and write. */
export async function runSemanticComputation<M extends SemanticComputationMethod>(
  selection: { method: M; args: SemanticComputationMethods[M]['args'] }, options: Options
): Promise<SemanticComputationMethods[M]['output']> {
  if (!SEMANTIC_COMPUTATION_METHODS.includes(selection.method)) throw new Error('Unsupported semantic computation method.');
  if (selection.method === 'dcat-validation' && typeof (selection.args as SemanticComputationMethods['dcat-validation']['args'])[0]?.shapesTurtle !== 'string') throw new Error('Explicit SHACL source bytes required.');
  const result = await runOwnedComputation<SemanticComputationResult>({
    entry: 'semantic', protocol: SEMANTIC_COMPUTATION_PROTOCOL, controllerId: options.controllerId, coreSha256: options.coreSha256,
    onLifecycle: options.onLifecycle ?? (async () => {}),
    request: runtime => ({ protocol: SEMANTIC_COMPUTATION_PROTOCOL, requestId: runtime.requestId, type: 'run', runtime, method: selection.method, args: selection.args }),
    validateResult: value => {
      if (!object(value) || value.method !== selection.method || !object(value.output)) throw new Error('Mismatched semantic computation result.');
      const output = value.output;
      if (selection.method === 'dcat-validation') {
        const input = (selection.args as SemanticComputationMethods['dcat-validation']['args'])[0];
        const summary = output.summary;
        if (typeof output.reportTurtle !== 'string' || typeof output.shapesTurtle !== 'string' || !object(summary)
          || summary.status !== 'completed' || summary.profile !== shaclProfile || typeof summary.conforms !== 'boolean'
          || !object(summary.shapes) || summary.shapes.sourceSha256 !== sha(input.shapesTurtle!) || summary.shapes.sha256 !== sha(output.shapesTurtle)
          || !Array.isArray(summary.artifacts) || summary.artifacts.length !== 2
          || !object(summary.artifacts[0]) || summary.artifacts[0].path !== 'metadata/dcat.ttl' || summary.artifacts[0].sha256 !== sha(input.dcat)
          || !object(summary.artifacts[1]) || summary.artifacts[1].path !== 'metadata/dcat-ap-de.ttl' || summary.artifacts[1].sha256 !== sha(input.dcatApDe)) throw new Error('Mismatched semantic validation inputs/result.');
      } else if (selection.method === 'official-dcat-validation') {
        const input = (selection.args as SemanticComputationMethods['official-dcat-validation']['args'])[0];
        const lock = JSON.parse(Buffer.from(input.profile.lockBytes).toString('utf8')) as { profile: string; upstreamProfile: string; engine: { name: string; version: string } };
        const summary = output.summary;
        const counts = object(summary) ? summary.counts : undefined;
        if (typeof output.reportTurtle !== 'string' || typeof output.shapesTurtle !== 'string' || !object(summary)
          || summary.schemaVersion !== 'sodpub-official-dcat-validation-1' || summary.status !== 'completed' || summary.jobId !== input.jobId
          || summary.profile !== lock.profile || summary.upstreamProfile !== lock.upstreamProfile || summary.profileLockSha256 !== input.profile.lockSha256
          || !object(summary.engine) || summary.engine.name !== lock.engine.name || summary.engine.version !== lock.engine.version
          || typeof summary.conforms !== 'boolean' || !Array.isArray(summary.results) || !object(counts)
          || ['violations', 'warnings', 'info'].some(key => !Number.isSafeInteger(counts[key]) || Number(counts[key]) < 0)
          || !object(summary.input) || summary.input.artifact !== 'metadata/dcat-ap-de.ttl' || summary.input.sha256 !== sha(input.turtle)
          || !Number.isSafeInteger(summary.shapeQuads) || Number(summary.shapeQuads) <= 0
          || !Number.isSafeInteger(summary.contextQuads) || Number(summary.contextQuads) < 0) throw new Error('Mismatched official DCAT profile/input/result.');
      } else if (selection.method === 'publication-reports') {
        if (output.schemaVersion !== 'sodpub-publication-reports-1' || output.inputSha256 !== sha(JSON.stringify(selection.args))
          || typeof output.html !== 'string' || !output.html.startsWith('<!doctype html>') || Buffer.byteLength(output.html, 'utf8') > REPORT_RENDER_LIMITS.htmlBytes
          || !(output.pdf instanceof Uint8Array) || output.pdf.byteLength < 12 || output.pdf.byteLength > REPORT_RENDER_LIMITS.pdfBytes
          || output.htmlSha256 !== sha(output.html) || output.pdfSha256 !== createHash('sha256').update(output.pdf).digest('hex')
          || Object.keys(output).some(key => !['schemaVersion','inputSha256','html','pdf','htmlSha256','pdfSha256'].includes(key))) throw new Error('Invalid publication report input/bytes/hash binding.');
        const pdf = Buffer.from(output.pdf);
        if (pdf.subarray(0, 5).toString('ascii') !== '%PDF-' || !pdf.subarray(-6).equals(Buffer.from('%%EOF\n'))) throw new Error('Invalid publication PDF report framing.');
      } else if (selection.method === 'composed-instance-rdf') {
        const args = selection.args as SemanticComputationMethods['composed-instance-rdf']['args'];
        if (output.schemaVersion !== 'sodpub-composed-calculation-1' || output.inputSha256 !== sha(JSON.stringify(args))) throw new Error('Mismatched composed RDF calculation inputs.');
        if (output.status === 'rejected') {
          if ((output.code !== 'budget' && output.code !== 'invalid-component') || typeof output.message !== 'string' || output.message.length > 2000
            || Object.keys(output).some(key => !['schemaVersion','inputSha256','status','code','message'].includes(key))) throw new Error('Invalid composed RDF calculation rejection.');
        } else {
          const value = output.value;
          if (output.status !== 'completed' || !object(value) || typeof value.nquads !== 'string' || Buffer.byteLength(value.nquads, 'utf8') > COMPOSED_RDF_LIMITS.outputBytes
            || Object.keys(output).some(key => !['schemaVersion','inputSha256','status','value'].includes(key))
            || Object.keys(value).some(key => !['nquads','components','policy','report'].includes(key))) throw new Error('Invalid composed RDF calculation result.');
          const jobIds = normalizeComposedRdfJobs(args[0], args[1].map(component => component.jobId));
          const expected = jobIds.map(jobId => {
            const input = args[1].find(component => component.jobId === jobId)!;
            return { jobId, graphIRI: composedRdfGraphIRI(jobId), revision: input.revision, turtleSha256: input.turtleSha256,
              triples: input.triples, subjects: input.subjects, allSubjects: input.allSubjects };
          });
          if (JSON.stringify(value.components) !== JSON.stringify(expected) || JSON.stringify(value.policy) !== JSON.stringify(normalizeComposedRdfPolicy(args[2]))) throw new Error('Composed RDF source selection or policy changed.');
          // Structural candidate only. The API still creates its authoritative preview/revision under the original locks.
          const content = { methodVersion: COMPOSED_RDF_VERSION, jobId: args[0], jobIds, validationJobIds: args[3],
            components: value.components, policy: value.policy, report: value.report, nquadsSha256: sha(value.nquads), bytes: Buffer.byteLength(value.nquads, 'utf8') };
          if (!isComposedRdfPreview({ ...content, schemaVersion: 'sodpub-composed-rdf-preview-1', observedAt: new Date().toISOString(),
            revision: sha(JSON.stringify(content)), sample: '', limitations: { selection: 'explicit-local-jobs', namedGraphs: 'source-job-provenance',
              targetTraversal: 'not-performed', domainApproval: 'not-granted', retention: 'not-stored' } })) throw new Error('Invalid composed RDF report structure.');
        }
      } else {
        const input = selection.args as SemanticComputationMethods['shared-instance-rdf']['args'];
        const languageApplied = input[2].some(assignment => assignment.language !== undefined)
          || (input[5] ?? []).some(entry => entry.definition.assignments.some(assignment => assignment.language !== undefined));
        const expectedVersion = selection.method === 'shared-instance-rdf' ? languageApplied ? SHARED_LANGUAGE_INSTANCE_RDF_VERSION : SHARED_INSTANCE_RDF_VERSION
          : languageApplied ? LANGUAGE_INSTANCE_RDF_VERSION : INSTANCE_RDF_VERSION;
        if (output.methodVersion !== expectedVersion || output.literalLanguageVersion !== (languageApplied ? LITERAL_LANGUAGE_VERSION : undefined)
          || typeof output.turtle !== 'string' || Buffer.byteLength(output.turtle, 'utf8') > 16 * 1024 * 1024
          || output.subjects !== input[0].records.length || !Number.isSafeInteger(output.triples) || Number(output.triples) < 0 || Number(output.triples) > 100000) throw new Error('Mismatched instance RDF inputs/result.');
      }
      return value as SemanticComputationResult;
    }
  });
  return result.output as SemanticComputationMethods[M]['output'];
}
