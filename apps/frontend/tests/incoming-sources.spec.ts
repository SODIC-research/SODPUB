import { queueRdfExport } from './queuedRdf.js';
import { test, expect } from '@playwright/test';

test('confirm a joint incoming-source maximum across properties and retain it after reload', async ({ page, request }) => {
  const headers = { Authorization: 'Bearer sodpub-browser-test-token', 'x-sodpub-role': 'data-steward,operator' };
  await page.addInitScript(() => { localStorage.setItem('sodpub-language', 'en'); localStorage.setItem('sodpub-workbench-mode', 'steward'); });
  const created = await request.post('http://127.0.0.1:18080/api/jobs', { headers, multipart: {
    title: 'Joint target use', file: { name: 'joint-target-use.csv', mimeType: 'text/csv', buffer: Buffer.from('id,next,other\na,c,\nb,,c\nc,,\n') }
  } });
  expect(created.status()).toBe(201);
  const base = `http://127.0.0.1:18080/api/jobs/${(await created.json()).jobId}`;
  const post = (route: string, data: unknown) => request.post(base + route, { headers, data });
  expect((await post('/review', { decisions: [] })).status()).toBe(200);
  const source = { baseIRI: 'https://example.test/', turtle: `@prefix owl: <http://www.w3.org/2002/07/owl#>. @prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#>.
    <Record> a owl:Class. <next> a owl:ObjectProperty; rdfs:domain <Record>; rdfs:range <Record>.
    <other> a owl:ObjectProperty; rdfs:domain <Record>; rdfs:range <Record>.` };
  const ontology = await (await post('/ontologies/preview', source)).json();
  expect((await post('/ontologies/import', { ...source, importId: ontology.importId, sourceName: 'joint.ttl', actor: 'Importer', confirmed: true })).status()).toBe(200);
  const definition = { columnIndex: 0, iriPrefix: 'https://example.test/records/', classIRI: 'https://example.test/Record', ontologyImportId: ontology.importId };
  const model = await (await post('/row-subject-model/preview', definition)).json();
  expect((await post('/row-subject-model/save', { ...definition, revision: model.revision, actor: 'Reviewer', rationale: 'Row identities', confirmed: true })).status()).toBe(200);
  for (const [columnIndex, name] of [[1, 'next'], [2, 'other']] as const) {
    const options = await (await request.get(base + '/row-subject-model/relations', { headers })).json();
    const input = { revision: options.revision, columnIndex, propertyIRI: 'https://example.test/' + name, referencePolicy: { uniqueTargets: true } };
    const checked = await (await post('/row-subject-model/check-relation', input)).json();
    expect((await post('/row-subject-model/review-relation', { ...input, assessmentRevision: checked.assessmentRevision, action: 'accepted', actor: 'Reviewer', rationale: 'Unique per mapping', confirmed: true })).status()).toBe(200);
  }
  for (const maximum of ['-1', '1.5', '100001', 'abc', '01']) expect((await request.get(base + '/instance-rdf/preview?maxIncomingSources=' + maximum, { headers })).status()).toBe(400);
  await page.goto('/'); await page.getByRole('button', { name: 'Assistent schlie\u00dfen', exact: true }).click();
  const rdf = page.getByRole('article', { name: 'Export RDF row entities', exact: true });
  const limit = rdf.getByRole('textbox', { name: 'Maximum distinct source entities per target', exact: true });
  await limit.fill('1.5'); await expect(rdf.getByRole('button', { name: 'Load RDF preview', exact: true })).toBeDisabled();
  await limit.fill('1'); await rdf.getByRole('button', { name: 'Load RDF preview', exact: true }).click();
  await expect(rdf.getByRole('alert')).toContainText('Export blocked');
  const assessment = rdf.getByRole('region', { name: 'Combined target use assessment', exact: true });
  await expect(assessment).toContainText('Targets above the maximum: 1');
  await expect(assessment.getByRole('table')).toContainText('https://example.test/records/c');
  await rdf.getByRole('textbox', { name: 'Export reviewed by', exact: true }).fill('Exporter');
  await rdf.getByRole('checkbox').check();
  await expect(rdf.getByRole('button', { name: 'Queue confirmed RDF export', exact: true })).toBeDisabled();
  const blocked = await (await request.get(base + '/instance-rdf/preview?maxIncomingSources=1', { headers })).json();
  expect((await post('/instance-rdf/export', { revision: blocked.revision, graphPolicy: { maxIncomingSources: 1 }, actor: 'Exporter', confirmed: true })).status()).toBe(400);
  await limit.fill('2'); await expect(rdf.getByRole('button', { name: 'Queue confirmed RDF export', exact: true })).toHaveCount(0);
  await rdf.getByRole('switch', { name: 'Require all relationships in this export to be jointly acyclic', exact: true }).check();
  await rdf.getByRole('button', { name: 'Load RDF preview', exact: true }).click();
  await expect(rdf.getByRole('status').filter({ hasText: 'All selected joint export rules passed.' })).toBeVisible();
  await rdf.getByRole('textbox', { name: 'Export reviewed by', exact: true }).fill('Exporter');
  await rdf.getByRole('checkbox').check();
  await queueRdfExport(page, rdf);
  await expect(rdf.locator('[data-rdf-revision]')).not.toHaveCount(0);
  const accepted = await (await request.get(base + '/instance-rdf/preview?acyclic=true&maxIncomingSources=2', { headers })).json();
  expect(accepted.graphPolicy).toEqual({ acyclic: true, maxIncomingSources: 2 });
  expect((await post('/instance-rdf/export', { revision: accepted.revision, graphPolicy: { acyclic: true }, actor: 'Exporter', confirmed: true })).status()).toBe(409);
  await page.reload(); await page.getByRole('button', { name: 'Assistent schlie\u00dfen', exact: true }).click();
  const history = rdf.getByRole('region', { name: 'Retained RDF exports', exact: true });
  await history.getByRole('button', { name: 'Load retained RDF exports', exact: true }).click();
  const entry = history.locator(`[data-rdf-revision="${accepted.revision}"]`);
  await expect(entry).toContainText('Current and checked');
  await expect(entry).toContainText('Maximum distinct source entities per target: 2');
  await expect(entry).toContainText('Joint acyclicity confirmed');
  const download = page.waitForEvent('download');
  await entry.getByRole('button', { name: 'Download checked retained RDF revision', exact: true }).click();
  expect((await download).suggestedFilename()).toMatch(/^sodpub-instances-[a-f0-9]{12}\.ttl$/);
});
