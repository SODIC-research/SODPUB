import { queueRdfExport } from './queuedRdf.js';
import { test, expect } from '@playwright/test';

test('review lexical length bounds, explain violations, restore them and retain export evidence', async ({ page, request }) => {
  const headers = { Authorization: 'Bearer sodpub-browser-test-token', 'x-sodpub-role': 'data-steward,operator' };
  await page.addInitScript(() => { localStorage.setItem('sodpub-language', 'en'); localStorage.setItem('sodpub-workbench-mode', 'steward'); });
  const created = await request.post('http://127.0.0.1:18080/api/jobs', { headers, multipart: { title: 'Literal length rules',
    file: { name: 'length.csv', mimeType: 'text/csv', buffer: Buffer.from('id,code,bad\n001,001,A\n002,002,1234\n003,003,\n') } } });
  expect(created.status()).toBe(201);
  const base = `http://127.0.0.1:18080/api/jobs/${(await created.json()).jobId}`;
  const post = (route: string, data: unknown) => request.post(base + route, { headers, data });
  expect((await post('/review', { decisions: [] })).status()).toBe(200);
  const source = { baseIRI: 'https://example.test/', turtle: `@prefix owl: <http://www.w3.org/2002/07/owl#>. @prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#>.
    <Record> a owl:Class. <code> a owl:DatatypeProperty; rdfs:domain <Record>; rdfs:range <http://www.w3.org/2001/XMLSchema#string>.` };
  const ontology = await (await post('/ontologies/preview', source)).json();
  expect((await post('/ontologies/import', { ...source, importId: ontology.importId, sourceName: 'length.ttl', actor: 'Importer', confirmed: true })).status()).toBe(200);
  const definition = { columnIndex: 0, iriPrefix: 'https://example.test/rows/', ontologyImportId: ontology.importId, classIRI: 'https://example.test/Record' };
  const preview = await (await post('/row-subject-model/preview', definition)).json();
  expect((await post('/row-subject-model/save', { ...definition, revision: preview.revision, actor: 'Reviewer', rationale: 'Row identities', confirmed: true })).status()).toBe(200);
  await page.goto('/'); await page.getByRole('button', { name: 'Assistent schlie\u00dfen', exact: true }).click();
  const panel = page.getByRole('region', { name: 'Check imported property against a column', exact: true });
  const check = panel.getByRole('button', { name: 'Check applicability', exact: true });
  const length = panel.getByRole('switch', { name: 'Limit literal value length', exact: true });
  const minimum = panel.getByRole('spinbutton', { name: 'Minimum length (code points)', exact: true });
  const maximum = panel.getByRole('spinbutton', { name: 'Maximum length (code points)', exact: true });
  const select = async (column: string) => {
    await panel.getByRole('combobox', { name: 'Column to check', exact: true }).selectOption(column);
    await panel.getByRole('combobox', { name: 'Imported property', exact: true }).selectOption('https://example.test/code');
  };
  await panel.getByRole('button', { name: 'Load / refresh properties', exact: true }).click(); await select('2');
  await length.check(); await expect(check).toBeDisabled();
  await expect(panel.getByRole('alert')).toContainText('at least one integer length bound');
  await minimum.fill('4'); await maximum.fill('3'); await expect(check).toBeDisabled();
  await minimum.fill('3'); await check.click();
  await expect(panel.getByText('Values too short: 1', { exact: false })).toContainText('Values too long: 1');
  await expect(panel.getByText('Value shorter than confirmed minimum length', { exact: false })).toContainText('Measured length in code points: 1');
  await expect(panel.locator('option[value="accepted"]')).toHaveAttribute('disabled', '');
  await select('1'); await length.check(); await minimum.fill('3'); await maximum.fill('3'); await check.click();
  await expect(panel.getByRole('status')).toContainText('Compatible within this limited check');
  await maximum.fill('2'); await expect(check).toBeDisabled();
  await expect(panel.getByRole('button', { name: 'Save property decision', exact: true })).toHaveCount(0);
  await maximum.fill('3'); await check.click();
  await panel.getByRole('textbox', { name: 'Assignment reviewed by', exact: true }).fill('Reviewer');
  await panel.getByRole('textbox', { name: 'Assignment rationale', exact: true }).fill('Three-codepoint identifiers');
  await panel.getByRole('checkbox').check(); await panel.getByRole('button', { name: 'Save property decision', exact: true }).click();
  await expect(panel.getByRole('status').filter({ hasText: 'Decision saved.' })).toBeVisible();
  await page.reload(); await page.getByRole('button', { name: 'Assistent schlie\u00dfen', exact: true }).click();
  await panel.getByRole('button', { name: 'Load / refresh properties', exact: true }).click(); await select('1');
  await expect(length).toBeChecked(); await expect(minimum).toHaveValue('3'); await expect(maximum).toHaveValue('3');
  await maximum.fill('4'); await panel.getByRole('button', { name: 'Restore saved value rules', exact: true }).click(); await expect(maximum).toHaveValue('3');
  // Leave the inspection draft explicitly; the saved decision remains active.
  page.once('dialog', dialog => dialog.accept());
  await panel.getByRole('button', { name: 'Discard edits and reload', exact: true }).click();
  const rdf = page.getByRole('article', { name: 'Export RDF row entities', exact: true });
  await rdf.getByRole('button', { name: 'Load RDF preview', exact: true }).click();
  await expect(rdf.getByRole('table', { name: 'Exported columns / properties' })).toContainText('Confirmed length in code points: 3');
  await rdf.getByRole('textbox', { name: 'Export reviewed by', exact: true }).fill('Exporter');
  await rdf.getByRole('checkbox').check(); await queueRdfExport(page, rdf);
  await expect(rdf.locator('[data-rdf-revision]')).not.toHaveCount(0);
  const exported = await (await request.get(base + '/instance-rdf/preview', { headers })).json();
  expect(exported.mappedColumns[0].valuePolicy).toEqual({ lengthRange: { min: 3, max: 3 } });
  expect((await request.get(base + '/instance-rdf/download?revision=' + exported.revision, { headers })).status()).toBe(200);
  const options = await (await request.get(base + '/row-subject-model/properties', { headers })).json();
  expect(options.history[0].valuePolicy).toEqual(exported.mappedColumns[0].valuePolicy);
});
