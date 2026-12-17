import { sendSemanticComputationAdmissionFailure } from '../semanticComputationAdmission.js';
import type { Express } from 'express';
import { createPipelinePaths, loadManifest } from '@sodpub/core';
import { requireAnyRole } from '../auth.js';
import { MetadataRevisionConflict } from '../metadataMutation.js';
import { readSemanticMappings, saveSemanticMappings } from '../semanticMappings.js';
import { previewOntology, readOntologyImports, saveOntologyImport } from '../ontologyImports.js';
import { previewOntologyBundle, saveOntologyBundle } from '../ontologyBundles.js';
import { readOntologySourceChoices, readOntologySourceInput } from '../ontologySources.js';
import { registerInstanceShaclRoutes } from './instanceShaclRouter.js';
import { readRowSubjectModel, previewRowSubjectModel, saveRowSubjectModel, readRowPropertyOptions, checkRowProperty, reviewRowProperty, readRowColumnProfile, compareRowProperties, rankRowProperties } from '../rowSubjectModels.js';
import { previewInstanceRdf, exportInstanceRdf, downloadInstanceRdf, readInstanceRdfHistory } from '../instanceRdf.js';
import { createHash } from 'node:crypto';
import { readRowRelationOptions, previewRowRelation, reviewRowRelation } from '../rowRelations.js';
import { readTargetRelationOptions, previewTargetRowRelation, explainTargetRelationRow, readTargetRelationHistory, reviewTargetRowRelation } from '../targetRowRelations.js';
import { readNestedResourceOptions, previewNestedResource, explainNestedResourceRow, reviewNestedResource } from '../nestedResources.js';
import { readNestedRelationOptions, previewNestedRelation, reviewNestedRelation } from '../nestedRelations.js';
import { readModelingOverview } from '../modelingOverview.js';

export function registerSemanticMappingRoutes(app: Express, deps: { dataDir: string; audit: { recordEvent(event: { jobId: string; eventType: string; payload: Record<string, unknown> }): Promise<unknown> } }) {
  registerInstanceShaclRoutes(app, deps);
  app.get('/api/jobs/:jobId/modeling/overview', requireAnyRole(['data-steward', 'admin']), async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(req.params.jobId) || Object.keys(req.query).length) {
      res.status(400).json({ error: 'modeling-overview-request-invalid' }); return;
    }
    try {
      const manifest = await loadManifest(deps.dataDir, req.params.jobId);
      if (manifest.status !== 'completed') throw new MetadataRevisionConflict('Complete CSV review first');
      res.json(await readModelingOverview(createPipelinePaths(deps.dataDir, req.params.jobId).jobDir, req.params.jobId));
    } catch (error) { if (sendSemanticComputationAdmissionFailure(error, res)) return; res.status(error instanceof MetadataRevisionConflict ? 409 : 503).json({ error: 'modeling-overview-unavailable' }); }
  });
  for (const action of ['options', 'preview', 'review'] as const) {
    app[action === 'options' ? 'get' : 'post']('/api/jobs/:jobId/nested-relations/' + action, requireAnyRole(['data-steward', 'admin']), async (req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      try {
        if (!/^[0-9a-f-]{36}$/i.test(req.params.jobId)) throw new Error('Invalid job ID');
        const manifest = await loadManifest(deps.dataDir, req.params.jobId);
        if (manifest.status !== 'completed') throw new MetadataRevisionConflict('Complete CSV review first');
        const directory = createPipelinePaths(deps.dataDir, req.params.jobId).jobDir, input = req.body ?? {};
        const result = action === 'options' ? await readNestedRelationOptions(directory) : action === 'preview' ? await previewNestedRelation(directory, input) : await reviewNestedRelation(directory, input);
        if (action === 'review') await deps.audit.recordEvent({ jobId: req.params.jobId, eventType: 'nested_relation.reviewed', payload: { key: input.key ?? input.definition?.key, action: input.action, actor: input.actor } });
        res.json(result);
      } catch (error) { if (sendSemanticComputationAdmissionFailure(error, res)) return; res.status(error instanceof MetadataRevisionConflict ? 409 : 400).json({ error: 'Nested relationship rejected. Reload current model/history and exact confirmation. Reconfirm child models first. Retained relationships remain removable by key and history revision when models are unavailable.' }); }
    });
  }
  for (const action of ['options', 'preview', 'explain-row', 'review'] as const) {
    app[action === 'options' ? 'get' : 'post']('/api/jobs/:jobId/nested-resources/' + action, requireAnyRole(['data-steward', 'admin']), async (req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      try {
        if (!/^[0-9a-f-]{36}$/i.test(req.params.jobId)) throw new Error('Invalid job ID');
        const manifest = await loadManifest(deps.dataDir, req.params.jobId);
        if (manifest.status !== 'completed') throw new MetadataRevisionConflict('Complete CSV review first');
        const directory = createPipelinePaths(deps.dataDir, req.params.jobId).jobDir, input = req.body ?? {};
        const result = action === 'options' ? await readNestedResourceOptions(directory) : action === 'preview' ? await previewNestedResource(directory, input) : action === 'explain-row' ? await explainNestedResourceRow(directory, input) : await reviewNestedResource(directory, input);
        if (action === 'review') await deps.audit.recordEvent({ jobId: req.params.jobId, eventType: 'nested_resource.reviewed', payload: { key: input.key ?? input.definition?.key, action: input.action, actor: input.actor } });
        res.json(result);
      } catch (error) { if (sendSemanticComputationAdmissionFailure(error, res)) return; res.status(error instanceof MetadataRevisionConflict ? 409 : 400).json({ error: 'Nested resource request rejected. Reload model/history, check definitions/topology and exact confirmation, and reconfirm ancestors first. Stale leaf models can be removed with their key and history revision; remove or reparent dependent children before removing a parent.' }); }
    });
  }
  const url = '/api/jobs/:jobId/semantic-mappings';
  const ontologyUrl = '/api/jobs/:jobId/ontologies';
  for (const selected of [false, true]) {
    app.get(ontologyUrl + (selected ? '/:importId/input' : '/sources'), requireAnyRole(['data-steward', 'admin']), async (req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(req.params.jobId)
        || (selected ? !/^[a-f0-9]{64}$/.test(req.params.importId) || typeof req.query.recordSha256 !== 'string'
          || !/^[a-f0-9]{64}$/.test(req.query.recordSha256) || Object.keys(req.query).some(key => key !== 'recordSha256') : Object.keys(req.query).length > 0)) {
        res.status(400).json({ error: 'ontology-source-request-invalid' }); return;
      }
      try {
        const manifest = await loadManifest(deps.dataDir, req.params.jobId);
        if (manifest.status !== 'completed') { res.status(409).json({ error: 'Complete source CSV review first' }); return; }
        const directory = createPipelinePaths(deps.dataDir, req.params.jobId).jobDir;
        const input = selected ? await readOntologySourceInput(directory, req.params.importId, String(req.query.recordSha256)) : await readOntologySourceChoices(directory);
        res.json({ jobId: req.params.jobId, ...input });
      } catch (error) {
        if (sendSemanticComputationAdmissionFailure(error, res)) return;
        res.status(error instanceof MetadataRevisionConflict ? 409 : 503).json({ error: 'ontology-source-unavailable' });
      }
    });
  }
  for (const action of ['options', 'check', 'explain-row', 'history', 'review'] as const) {
    app[action === 'history' ? 'get' : 'post']('/api/jobs/:jobId/target-relations/' + action, requireAnyRole(['data-steward', 'admin']), async (req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      try {
        const input = req.body ?? {};
        const result = action === 'history' ? await readTargetRelationHistory(deps.dataDir, req.params.jobId)
          : await (action === 'options' ? readTargetRelationOptions : action === 'check' ? previewTargetRowRelation : action === 'explain-row' ? explainTargetRelationRow : reviewTargetRowRelation)(deps.dataDir, req.params.jobId, input);
        if (action === 'review') await deps.audit.recordEvent({ jobId: req.params.jobId, eventType: 'target_relation.reviewed', payload: { actor: input.actor, action: input.action, targetJobId: input.targetJobId, columnIndex: input.columnIndex, columnIndices: input.columnIndices, propertyIRI: input.propertyIRI, ...(input.targetResourceKey !== undefined ? { targetResourceKey: input.targetResourceKey } : {}), ...(input.sourceResourceKey !== undefined ? { sourceResourceKey: input.sourceResourceKey } : {}) } });
        res.json(result);
      } catch (error) {
        if (sendSemanticComputationAdmissionFailure(error, res)) return;
        res.status(error instanceof MetadataRevisionConflict ? 409 : 400).json({ error: 'Target relationship request rejected. Reload model contexts and decision history; check the exact assessment and explicit confirmation. Unavailable targets can be removed using the source history revision.' });
      }
    });
  }
  for (const action of ['preview', 'export', 'download', 'history'] as const) {
    app[action === 'export' ? 'post' : 'get']('/api/jobs/:jobId/instance-rdf/' + action, requireAnyRole(['data-steward', 'admin']), async (req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      try {
        if (!/^[0-9a-f-]{36}$/i.test(req.params.jobId)) throw new Error('Invalid job ID');
        const manifest = await loadManifest(deps.dataDir, req.params.jobId);
        if (manifest.status !== 'completed') throw new MetadataRevisionConflict('Complete CSV review first');
        const directory = createPipelinePaths(deps.dataDir, req.params.jobId).jobDir;
        if (action === 'history') { res.json(await readInstanceRdfHistory(directory)); return; }
        if (action === 'download') {
          const turtle = await downloadInstanceRdf(directory, req.query.revision);
          res.set({ 'X-SODPUB-RDF-SHA256': createHash('sha256').update(turtle).digest('hex'), 'X-SODPUB-RDF-Revision': String(req.query.revision),
            'Content-Length': String(turtle.length), 'Access-Control-Expose-Headers': 'X-SODPUB-RDF-SHA256,X-SODPUB-RDF-Revision,Content-Length' });
          res.setHeader('Content-Disposition', 'attachment; filename="sodpub-instances.ttl"');
          res.type('text/turtle').send(turtle); return;
        }
        if (action === 'preview' && req.query.acyclic !== undefined && !['true', 'false'].includes(req.query.acyclic as string)) throw new Error('Invalid acyclic query');
        if (action === 'preview' && req.query.connected !== undefined && !['true', 'false'].includes(req.query.connected as string)) throw new Error('Invalid connected query');
        if (action === 'preview' && req.query.requireOutgoingReferences !== undefined && (typeof req.query.requireOutgoingReferences !== 'string' || !['true', 'false'].includes(req.query.requireOutgoingReferences))) throw new Error('Invalid primary-source coverage query');
        const maximum = req.query.maxIncomingSources;
        const outgoingMaximum = req.query.maxOutgoingTargets;
        if (action === 'preview' && maximum !== undefined && (typeof maximum !== 'string' || !/^(0|[1-9][0-9]{0,5})$/.test(maximum) || Number(maximum) > 100000)) throw new Error('Invalid incoming-source maximum');
        if (action === 'preview' && outgoingMaximum !== undefined && (typeof outgoingMaximum !== 'string' || !/^(0|[1-9][0-9]{0,5})$/.test(outgoingMaximum) || Number(outgoingMaximum) > 100000)) throw new Error('Invalid outgoing-target maximum');
        const result = action === 'preview' ? await previewInstanceRdf(directory, { graphPolicy: { ...(req.query.acyclic === 'true' ? { acyclic: true } : {}), ...(maximum !== undefined ? { maxIncomingSources: Number(maximum) } : {}), ...(req.query.connected === 'true' ? { connected: true } : {}), ...(outgoingMaximum !== undefined ? { maxOutgoingTargets: Number(outgoingMaximum) } : {}), ...(req.query.requireOutgoingReferences === 'true' ? { requireOutgoingReferences: true } : {}) } }) : await exportInstanceRdf(directory, req.body ?? {});
        if (action === 'export') await deps.audit.recordEvent({ jobId: req.params.jobId, eventType: 'instance_rdf.exported', payload: { revision: result.revision, actor: req.body.actor } });
        res.json(result);
      } catch (error) { if (sendSemanticComputationAdmissionFailure(error, res)) return; res.status(error instanceof MetadataRevisionConflict ? 409 : 400).json({ error: 'RDF export unavailable. Check current row model, imported assignments, preview confirmation and export limits.' }); }
    });
  }
  for (const action of ['read', 'preview', 'save', 'properties', 'profile-column', 'compare-properties', 'rank-properties', 'check-property', 'review-property', 'relations', 'check-relation', 'review-relation'] as const) {
    app[action === 'read' || action === 'properties' || action === 'relations' ? 'get' : 'post']('/api/jobs/:jobId/row-subject-model' + (action === 'read' ? '' : '/' + action), requireAnyRole(['data-steward', 'admin']), async (req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      try {
        if (!/^[0-9a-f-]{36}$/i.test(req.params.jobId)) throw new Error('Invalid job ID');
        const manifest = await loadManifest(deps.dataDir, req.params.jobId);
        if (manifest.status !== 'completed') { res.status(409).json({ error: 'Complete CSV review first' }); return; }
        const directory = createPipelinePaths(deps.dataDir, req.params.jobId).jobDir;
        const input = req.body ?? {};
        const result = action === 'read' ? await readRowSubjectModel(directory) : action === 'preview' ? await previewRowSubjectModel(directory, input)
          : action === 'properties' ? await readRowPropertyOptions(directory) : action === 'profile-column' ? await readRowColumnProfile(directory, input) : action === 'compare-properties' ? await compareRowProperties(directory, input) : action === 'rank-properties' ? await rankRowProperties(directory, input) : action === 'check-property' ? await checkRowProperty(directory, input) : action === 'review-property' ? await reviewRowProperty(directory, input)
          : action === 'relations' ? await readRowRelationOptions(directory) : action === 'check-relation' ? await previewRowRelation(directory, input)
          : action === 'review-relation' ? await reviewRowRelation(directory, input) : await saveRowSubjectModel(directory, input);
        if (action === 'save') await deps.audit.recordEvent({ jobId: req.params.jobId, eventType: 'row_subject_model.reviewed', payload: { actor: input.actor, ontologyImportId: input.ontologyImportId, classIRI: input.classIRI, additionalClassIRIs: input.additionalClassIRIs } });
        if (action === 'review-property') await deps.audit.recordEvent({ jobId: req.params.jobId, eventType: 'imported_property.reviewed', payload: { actor: input.actor, action: input.action, columnIndex: input.columnIndex, propertyIRI: input.propertyIRI } });
        if (action === 'review-relation') await deps.audit.recordEvent({ jobId: req.params.jobId, eventType: 'row_relation.reviewed', payload: { actor: input.actor, action: input.action, columnIndex: input.columnIndex, propertyIRI: input.propertyIRI } });
        res.json(result);
      } catch (error) { if (sendSemanticComputationAdmissionFailure(error, res)) return; res.status(error instanceof MetadataRevisionConflict ? 409 : 400).json({ error: 'Row model request rejected; reload and check identifier column, imported class, IRI prefix and confirmation.' }); }
    });
  }
  app.get(ontologyUrl, requireAnyRole(['data-steward', 'admin']), async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      if (!/^[0-9a-f-]{36}$/i.test(req.params.jobId)) throw new Error('Invalid job ID');
      await loadManifest(deps.dataDir, req.params.jobId);
      res.json(await readOntologyImports(createPipelinePaths(deps.dataDir, req.params.jobId).jobDir));
    } catch (caughtAdmissionError) { if (sendSemanticComputationAdmissionFailure(caughtAdmissionError, res)) return; res.status(400).json({ error: 'Ontology imports unavailable' }); }
  });
  for (const action of ['preview', 'import']) app.post(ontologyUrl + '/' + action, requireAnyRole(['data-steward', 'admin']), async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      if (!/^[0-9a-f-]{36}$/i.test(req.params.jobId)) throw new Error('Invalid job ID');
      const manifest = await loadManifest(deps.dataDir, req.params.jobId);
      if (manifest.status !== 'completed') { res.status(409).json({ error: 'Complete CSV review before importing an ontology' }); return; }
      const input = req.body ?? {};
      const result = action === 'preview' ? previewOntology(input)
        : await saveOntologyImport(createPipelinePaths(deps.dataDir, req.params.jobId).jobDir, input);
      if (action === 'import') await deps.audit.recordEvent({ jobId: req.params.jobId, eventType: 'ontology.imported', payload: { importId: result.importId, actor: input.actor } });
      res.json(result);
    } catch (caughtAdmissionError) { if (sendSemanticComputationAdmissionFailure(caughtAdmissionError, res)) return; res.status(400).json({ error: 'Ontology request rejected. Check Turtle, absolute base IRI, size limits, preview and confirmation.' }); }
  });
  for (const action of ['preview', 'import']) app.post(ontologyUrl + '/bundles/' + action, requireAnyRole(['data-steward', 'admin']), async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(req.params.jobId) || Object.keys(req.query).length) throw new Error('Invalid bundle request');
      const manifest = await loadManifest(deps.dataDir, req.params.jobId);
      if (manifest.status !== 'completed') { res.status(409).json({ error: 'Complete CSV review before bundling ontology sources' }); return; }
      const input = req.body ?? {}, jobDir = createPipelinePaths(deps.dataDir, req.params.jobId).jobDir;
      const result = action === 'preview' ? await previewOntologyBundle(jobDir, input) : await saveOntologyBundle(jobDir, input);
      if (action === 'import') await deps.audit.recordEvent({ jobId: req.params.jobId, eventType: 'ontology.imported', payload: {
        importId: result.importId, actor: input.actor, bundle: true, sourceImportIds: result.inspection.bundle.sources.map(source => source.importId) } });
      res.json(result);
    } catch (error) { if (sendSemanticComputationAdmissionFailure(error, res)) return; res.status(error instanceof MetadataRevisionConflict ? 409 : 400).json({ error: 'Ontology bundle rejected. Reload original imports, select two to four distinct pinned sources, check complete size limits and reconfirm the preview.' }); }
  });
  app.get(url, async (req, res) => {
    try {
      if (!/^[0-9a-f-]{36}$/i.test(req.params.jobId)) throw new Error('Invalid job ID');
      const manifest = await loadManifest(deps.dataDir, req.params.jobId);
      if (manifest.status !== 'completed') { res.status(409).json({ error: 'Complete the CSV review before mapping columns.' }); return; }
      res.json(await readSemanticMappings(createPipelinePaths(deps.dataDir, req.params.jobId).jobDir));
    } catch (error) { if (sendSemanticComputationAdmissionFailure(error, res)) return; res.status(400).json({ error: error instanceof Error ? error.message : 'Mappings could not be loaded.' }); }
  });
  app.post(url, requireAnyRole(['data-steward', 'admin']), async (req, res) => {
    try {
      if (!/^[0-9a-f-]{36}$/i.test(req.params.jobId)) throw new Error('Invalid job ID');
      const manifest = await loadManifest(deps.dataDir, req.params.jobId);
      if (manifest.status !== 'completed' || !manifest.packagePath) { res.status(409).json({ error: 'Complete the CSV review before mapping columns.' }); return; }
      const result = await saveSemanticMappings(createPipelinePaths(deps.dataDir, req.params.jobId).jobDir, manifest.packagePath, req.body);
      await deps.audit.recordEvent({ jobId: req.params.jobId, eventType: 'semantic_mappings.reviewed', payload: { actor: req.body.actor, revision: result.revision } });
      res.json(result);
    } catch (error) { if (sendSemanticComputationAdmissionFailure(error, res)) return; res.status(error instanceof MetadataRevisionConflict ? 409 : 400).json({ error: error instanceof Error ? error.message : 'Mappings could not be saved.' }); }
  });
}
