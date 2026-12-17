import { queueRdfExport } from './queuedRdf.js';
import { test, expect } from '@playwright/test';

test('explain temporal findings, apply reviewed timestamps and times, export and reload', async ({ page, request }) => {
  const headers = { Authorization: 'Bearer sodpub-browser-test-token', 'x-sodpub-role': 'data-steward,operator' };
  await page.addInitScript(() => { localStorage.setItem('sodpub-language', 'en'); localStorage.setItem('sodpub-workbench-mode', 'steward'); });
  const stamp = '2024-02-29T10:20:30.000123456789+02:00';
  const created = await request.post('http://127.0.0.1:18080/api/jobs', { headers, multipart: { title: 'Temporal properties', file: { name: 'times.csv', mimeType: 'text/csv', buffer: Buffer.from(`id,stamp,clock,bad\n001,${stamp},10:20:30Z,2025-02-29T10:20:30Z\n002,2024-01-01T10:20:30,12:00:00,2024-01-01T10:20:30+14:01\n`) } } });
  expect(created.status()).toBe(201);
  const base = `http://127.0.0.1:18080/api/jobs/${(await created.json()).jobId}`;
  // Reject proposed datetime-to-date reductions to retain the clock and zone.
  expect((await request.post(base + '/review', { headers, data: { decisions: [] } })).status()).toBe(200);
  const source = { baseIRI: 'https://example.test/', turtle: `@prefix owl: <http://www.w3.org/2002/07/owl#>. @prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#>. @prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
    <Record> a owl:Class. <stamp> a owl:DatatypeProperty; rdfs:domain <Record>; rdfs:range xsd:dateTime.
    <clock> a owl:DatatypeProperty; rdfs:domain <Record>; rdfs:range xsd:time.` };
  const ontology = await (await request.post(base + '/ontologies/preview', { headers, data: source })).json();
  expect((await request.post(base + '/ontologies/import', { headers, data: { ...source, importId: ontology.importId, sourceName: 'times.ttl', actor: 'Importer', confirmed: true } })).status()).toBe(200);
  const definition = { columnIndex: 0, iriPrefix: 'https://example.test/rows/', ontologyImportId: ontology.importId, classIRI: 'https://example.test/Record' };
  const preview = await (await request.post(base + '/row-subject-model/preview', { headers, data: definition })).json();
  expect((await request.post(base + '/row-subject-model/save', { headers, data: { ...definition, revision: preview.revision, actor: 'Reviewer', rationale: 'Record identities', confirmed: true } })).status()).toBe(200);
  await page.goto('/'); await page.getByRole('button', { name: 'Assistent schließen', exact: true }).click();
  const panel = page.getByRole('region', { name: 'Check imported property against a column', exact: true });
  await panel.getByRole('button', { name: 'Load / refresh properties', exact: true }).click();
  await panel.getByRole('combobox', { name: 'Column to check', exact: true }).selectOption('3');
  await panel.getByRole('combobox', { name: 'Imported property', exact: true }).selectOption('https://example.test/stamp');
  await expect(panel.getByText('An absent zone stays absent.', { exact: false })).toBeVisible();
  await panel.getByRole('button', { name: 'Check applicability', exact: true }).click();
  await expect(panel.getByRole('status')).toContainText('Values do not satisfy');
  await expect(panel.getByRole('cell').filter({ hasText: 'This calendar date does not exist' })).toBeVisible();
  await expect(panel.getByRole('cell').filter({ hasText: 'Timezone offset exceeds' })).toBeVisible();
  await expect(panel.locator('option[value="accepted"]')).toHaveAttribute('disabled', '');
  for (const [column, property] of [['1', 'stamp'], ['2', 'clock']]) {
    if (property === 'clock') await panel.getByRole('button', { name: 'Load / refresh properties', exact: true }).click();
    await panel.getByRole('combobox', { name: 'Column to check', exact: true }).selectOption(column);
    await panel.getByRole('combobox', { name: 'Imported property', exact: true }).selectOption('https://example.test/' + property);
    await panel.getByRole('button', { name: 'Check applicability', exact: true }).click();
    await expect(panel.getByRole('status')).toContainText('Compatible within this limited check');
    await expect(panel.getByText('Matching values with timezone: 1', { exact: false })).toContainText('Matching values without timezone: 1');
    await panel.getByLabel('Assignment reviewed by', { exact: true }).fill('Temporal reviewer');
    await panel.getByLabel('Assignment rationale', { exact: true }).fill('Preserve timestamps and explicit offsets');
    await panel.getByRole('checkbox').check();
    await panel.getByRole('button', { name: 'Save property decision', exact: true }).click();
    await expect(panel.getByRole('status').filter({ hasText: 'Decision saved.' })).toBeVisible();
  }
  const rdf = page.getByRole('article', { name: 'Export RDF row entities', exact: true });
  await rdf.getByRole('button', { name: 'Load RDF preview', exact: true }).click();
  await rdf.getByLabel('Export reviewed by', { exact: true }).fill('Exporter');
  await rdf.getByRole('checkbox').check();
  await queueRdfExport(page, rdf);
  await expect(rdf.locator('[data-rdf-revision]')).not.toHaveCount(0);
  const download = page.waitForEvent('download');
  await rdf.getByRole('button', { name: 'Download checked retained RDF revision', exact: true }).click();
  expect(await (await download).failure()).toBeNull();
  const exported = await (await request.get(base + '/instance-rdf/preview', { headers })).json();
  const turtle = await (await request.get(base + '/instance-rdf/download?revision=' + exported.revision, { headers })).text();
  expect(turtle).toContain(`"${stamp}"^^<http://www.w3.org/2001/XMLSchema#dateTime>`);
  expect(turtle).toContain('"12:00:00"^^<http://www.w3.org/2001/XMLSchema#time>');
  await page.reload(); await page.getByRole('button', { name: 'Assistent schließen', exact: true }).click();
  await panel.getByRole('button', { name: 'Load / refresh properties', exact: true }).click();
  await panel.getByRole('combobox', { name: 'Column to check', exact: true }).selectOption('1');
  await panel.getByRole('combobox', { name: 'Imported property', exact: true }).selectOption('https://example.test/stamp');
  await panel.getByRole('button', { name: 'Check applicability', exact: true }).click();
  await expect(panel.getByText('Existing CSVW property / datatype:', { exact: false })).toContainText('dateTime');
});
