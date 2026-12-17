import { queueRdfExport } from './queuedRdf.js';
import { test, expect } from '@playwright/test';

test('explain integer bounds, block invalid reviews, preserve exact CSVW and RDF values and remove assignments', async ({ page, request }) => {
  const headers = { Authorization: 'Bearer sodpub-browser-test-token', 'x-sodpub-role': 'data-steward,operator' };
  await page.addInitScript(() => { localStorage.setItem('sodpub-language', 'en'); localStorage.setItem('sodpub-workbench-mode', 'steward'); });
  const total = '18446744073709551615';
  const created = await request.post('http://127.0.0.1:18080/api/jobs', { headers, multipart: { title: 'Restricted integer properties', file: { name: 'integers.csv', mimeType: 'text/csv', buffer: Buffer.from(`id,total,rank,bad\n001,${total},+001,18446744073709551616\n002,-000,002,1e2\n`) } } });
  expect(created.status()).toBe(201);
  const base = `http://127.0.0.1:18080/api/jobs/${(await created.json()).jobId}`;
  // Preserve original lexical forms before checking imported integer properties.
  expect((await request.post(base + '/review', { headers, data: { decisions: [] } })).status()).toBe(200);
  const source = { baseIRI: 'https://example.test/', turtle: `@prefix owl: <http://www.w3.org/2002/07/owl#>. @prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#>. @prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
    <Record> a owl:Class. <total> a owl:DatatypeProperty; rdfs:domain <Record>; rdfs:range xsd:unsignedLong.
    <rank> a owl:DatatypeProperty; rdfs:domain <Record>; rdfs:range xsd:positiveInteger.` };
  const ontology = await (await request.post(base + '/ontologies/preview', { headers, data: source })).json();
  expect((await request.post(base + '/ontologies/import', { headers, data: { ...source, importId: ontology.importId, sourceName: 'integers.ttl', actor: 'Importer', confirmed: true } })).status()).toBe(200);
  const definition = { columnIndex: 0, iriPrefix: 'https://example.test/rows/', ontologyImportId: ontology.importId, classIRI: 'https://example.test/Record' };
  const preview = await (await request.post(base + '/row-subject-model/preview', { headers, data: definition })).json();
  expect((await request.post(base + '/row-subject-model/save', { headers, data: { ...definition, revision: preview.revision, actor: 'Reviewer', rationale: 'Record identities', confirmed: true } })).status()).toBe(200);
  await page.goto('/'); await page.getByRole('button', { name: 'Assistent schließen', exact: true }).click();
  const panel = page.getByRole('region', { name: 'Check imported property against a column', exact: true });
  await panel.getByRole('button', { name: 'Load / refresh properties', exact: true }).click();
  await panel.getByRole('combobox', { name: 'Column to check', exact: true }).selectOption('3');
  await panel.getByRole('combobox', { name: 'Imported property', exact: true }).selectOption('https://example.test/total');
  await expect(panel.getByText('bounds are checked exactly', { exact: false })).toBeVisible();
  await panel.getByRole('button', { name: 'Check applicability', exact: true }).click();
  await expect(panel.getByRole('status')).toContainText('Values do not satisfy');
  await expect(panel.getByRole('cell').filter({ hasText: 'Number is outside the bounds' })).toBeVisible();
  await expect(panel.getByRole('cell').filter({ hasText: 'Integer required' })).toBeVisible();
  await expect(panel.locator('option[value="accepted"]')).toHaveAttribute('disabled', '');

  const options = await (await request.get(base + '/row-subject-model/properties', { headers })).json();
  const invalid = await (await request.post(base + '/row-subject-model/check-property', { headers, data: { revision: options.revision, columnIndex: 3, propertyIRI: 'https://example.test/total' } })).json();
  expect(invalid.assessment.methodVersion).toBe('sodpub-ontology-applicability-7');
  expect(invalid.assessment.literalPolicyVersion).toBe('sodpub-integer-literal-1');
  const denied = await request.post(base + '/row-subject-model/review-property', { headers, data: { assessmentRevision: invalid.assessmentRevision, columnIndex: 3, propertyIRI: 'https://example.test/total', action: 'accepted', actor: 'Reviewer', rationale: 'Attempt invalid assignment', confirmed: true } });
  expect(denied.status()).toBe(400);
  for (const [column, property] of [['1', 'total'], ['2', 'rank']]) {
    if (property === 'rank') await panel.getByRole('button', { name: 'Load / refresh properties', exact: true }).click();
    await panel.getByRole('combobox', { name: 'Column to check', exact: true }).selectOption(column);
    await panel.getByRole('combobox', { name: 'Imported property', exact: true }).selectOption('https://example.test/' + property);
    await panel.getByRole('button', { name: 'Check applicability', exact: true }).click();
    await expect(panel.getByRole('status')).toContainText('Compatible within this limited check');
    await expect(panel.getByText('Allowed numeric range', { exact: false })).toContainText(property === 'total' ? '18446744073709551615' : '1 … +∞');
    await panel.getByLabel('Assignment reviewed by', { exact: true }).fill('Integer reviewer');
    await panel.getByLabel('Assignment rationale', { exact: true }).fill('Retain exact integer values and lexical forms');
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
  expect(turtle).toContain(`"${total}"^^<http://www.w3.org/2001/XMLSchema#unsignedLong>`);
  expect(turtle).toContain('"+001"^^<http://www.w3.org/2001/XMLSchema#positiveInteger>');
  const artifact = async (path: string) => {
    const response = await request.get(base + '/artifacts/file', { headers, params: { path } });
    expect(response.ok()).toBeTruthy(); return response;
  };
  expect(await (await artifact('improved/dataset_improved.csv')).text()).toBe('id,total,rank,bad\n001,18446744073709551615,+001,18446744073709551616\n002,-000,002,1e2\n');
  const csvw = await (await artifact('metadata/csvw-metadata.json')).json();
  expect(csvw.tableSchema.columns.slice(1, 3).map((c: { datatype: string }) => c.datatype)).toEqual(['unsignedLong', 'positiveInteger']);
  expect((await (await request.get(base + '/publication-metadata', { headers })).json()).semanticMappingIntegrity.current).toBe(true);
  await page.reload(); await page.getByRole('button', { name: 'Assistent schließen', exact: true }).click();
  await panel.getByRole('button', { name: 'Load / refresh properties', exact: true }).click();
  await panel.getByRole('combobox', { name: 'Column to check', exact: true }).selectOption('1');
  await panel.getByRole('combobox', { name: 'Imported property', exact: true }).selectOption('https://example.test/total');
  await panel.getByRole('button', { name: 'Check applicability', exact: true }).click();
  await expect(panel.getByText('Existing CSVW property / datatype:', { exact: false })).toContainText('unsignedLong');
  await panel.getByRole('combobox', { name: 'Property decision', exact: true }).selectOption('removed');
  await panel.getByLabel('Assignment reviewed by', { exact: true }).fill('Reviewer');
  await panel.getByLabel('Assignment rationale', { exact: true }).fill('Remove reviewed mapping');
  await panel.getByRole('checkbox').check();
  await panel.getByRole('button', { name: 'Save property decision', exact: true }).click();
  await expect(panel.getByRole('status').filter({ hasText: 'Decision saved.' })).toBeVisible();
  expect((await request.get(base + '/instance-rdf/download?revision=' + exported.revision, { headers })).status()).toBe(409);
});
