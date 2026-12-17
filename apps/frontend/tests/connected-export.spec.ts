import { queueRdfExport } from './queuedRdf.js';
import { test, expect } from '@playwright/test';

test('include isolated rows, explicitly require connectivity and retain the passing combined policy', async ({ page, request }) => {
  const headers = { Authorization: 'Bearer sodpub-browser-test-token', 'x-sodpub-role': 'data-steward,operator' };
  await page.addInitScript(() => { localStorage.setItem('sodpub-language', 'en'); localStorage.setItem('sodpub-workbench-mode', 'steward'); });
  const created = await request.post('http://127.0.0.1:18080/api/jobs', { headers, multipart: {
    title: 'Connected export', file: { name: 'connected.csv', mimeType: 'text/csv', buffer: Buffer.from('id,next,bridge\na,b,\nb,,\nc,,b\n') }
  } });
  expect(created.status()).toBe(201);
  const base = `http://127.0.0.1:18080/api/jobs/${(await created.json()).jobId}`;
  const post = (route: string, data: unknown) => request.post(base + route, { headers, data });
  expect((await post('/review', { decisions: [] })).status()).toBe(200);
  const source = { baseIRI: 'https://example.test/', turtle: `@prefix owl: <http://www.w3.org/2002/07/owl#>. @prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#>.
    <Record> a owl:Class. <next> a owl:ObjectProperty; rdfs:domain <Record>; rdfs:range <Record>.
    <bridge> a owl:ObjectProperty; rdfs:domain <Record>; rdfs:range <Record>.` };
  const ontology = await (await post('/ontologies/preview', source)).json();
  expect((await post('/ontologies/import', { ...source, importId: ontology.importId, sourceName: 'connected.ttl', actor: 'Importer', confirmed: true })).status()).toBe(200);
  const definition = { columnIndex: 0, iriPrefix: 'https://example.test/records/', classIRI: 'https://example.test/Record', ontologyImportId: ontology.importId };
  const model = await (await post('/row-subject-model/preview', definition)).json();
  expect((await post('/row-subject-model/save', { ...definition, revision: model.revision, actor: 'Reviewer', rationale: 'Row identities', confirmed: true })).status()).toBe(200);
  const accept = async (columnIndex: number, name: string) => {
    const options = await (await request.get(base + '/row-subject-model/relations', { headers })).json();
    const input = { revision: options.revision, columnIndex, propertyIRI: 'https://example.test/' + name };
    const checked = await (await post('/row-subject-model/check-relation', input)).json();
    expect((await post('/row-subject-model/review-relation', { ...input, assessmentRevision: checked.assessmentRevision, action: 'accepted', actor: 'Reviewer', rationale: 'Reviewed link', confirmed: true })).status()).toBe(200);
  };
  await accept(1, 'next');
  expect((await request.get(base + '/instance-rdf/preview?connected=invalid', { headers })).status()).toBe(400);
  expect((await request.get(base + '/instance-rdf/preview?connected=true&connected=false', { headers })).status()).toBe(400);
  expect((await (await request.get(base + '/instance-rdf/preview?connected=false', { headers })).json()).graphPolicy).toBeUndefined();
  await page.goto('/'); await page.getByRole('button', { name: 'Assistent schlie\u00dfen', exact: true }).click();
  const rdf = page.getByRole('article', { name: 'Export RDF row entities', exact: true });
  const connected = rdf.getByRole('switch', { name: 'Require one connected export graph (ignore edge directions)', exact: true });
  await connected.check(); await rdf.getByRole('button', { name: 'Load RDF preview', exact: true }).click();
  const graph = rdf.getByRole('region', { name: 'Export graph connectivity', exact: true });
  await expect(graph).toContainText('Separate components: 2'); await expect(graph).toContainText('Isolated entities: 1');
  await graph.getByText('Up to 20 components with one representative IRI each', { exact: true }).first().click();
  await expect(graph.getByRole('table')).toContainText('https://example.test/records/c');
  await expect(rdf.getByRole('alert')).toContainText('Export blocked');
  await rdf.getByRole('textbox', { name: 'Export reviewed by', exact: true }).fill('Exporter');
  await rdf.getByRole('checkbox').check();
  await expect(rdf.getByRole('button', { name: 'Queue confirmed RDF export', exact: true })).toBeDisabled();
  const blocked = await (await request.get(base + '/instance-rdf/preview?connected=true', { headers })).json();
  expect((await post('/instance-rdf/export', { revision: blocked.revision, graphPolicy: { connected: true }, actor: 'Exporter', confirmed: true })).status()).toBe(400);
  await accept(2, 'bridge');
  await page.reload(); await page.getByRole('button', { name: 'Assistent schlie\u00dfen', exact: true }).click();
  await connected.check();
  await rdf.getByRole('switch', { name: 'Require all relationships in this export to be jointly acyclic', exact: true }).check();
  await rdf.getByRole('textbox', { name: 'Maximum distinct source entities per target', exact: true }).fill('2');
  await rdf.getByRole('button', { name: 'Load RDF preview', exact: true }).click();
  await expect(graph).toContainText('Separate components: 1'); await expect(graph).toContainText('Isolated entities: 0');
  await expect(rdf.getByRole('status').filter({ hasText: 'All selected joint export rules passed.' })).toBeVisible();
  await rdf.getByRole('textbox', { name: 'Export reviewed by', exact: true }).fill('Exporter');
  await rdf.getByRole('checkbox').check();
  await queueRdfExport(page, rdf);
  await expect(rdf.locator('[data-rdf-revision]')).not.toHaveCount(0);
  const passing = await (await request.get(base + '/instance-rdf/preview?connected=true&acyclic=true&maxIncomingSources=2', { headers })).json();
  expect(passing.graphPolicy).toEqual({ acyclic: true, maxIncomingSources: 2, connected: true });
  expect((await post('/instance-rdf/export', { revision: passing.revision, graphPolicy: { acyclic: true, maxIncomingSources: 2 }, actor: 'Exporter', confirmed: true })).status()).toBe(409);
  await page.reload(); await page.getByRole('button', { name: 'Assistent schlie\u00dfen', exact: true }).click();
  const history = rdf.getByRole('region', { name: 'Retained RDF exports', exact: true });
  await history.getByRole('button', { name: 'Load retained RDF exports', exact: true }).click();
  const entry = history.locator(`[data-rdf-revision="${passing.revision}"]`);
  await expect(entry).toContainText('Current and checked'); await expect(entry).toContainText('Connected export graph explicitly confirmed');
  const download = page.waitForEvent('download'); await entry.getByRole('button', { name: 'Download checked retained RDF revision', exact: true }).click();
  expect((await download).suggestedFilename()).toMatch(/^sodpub-instances-[a-f0-9]{12}\.ttl$/);
});
