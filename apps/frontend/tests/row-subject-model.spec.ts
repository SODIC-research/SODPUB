import { queueRdfExport } from './queuedRdf.js';
import { test, expect } from '@playwright/test';

for (const mode of ['single', 'multiple', 'conditional', 'numeric']) test(`review ${mode} row classes, apply properties, export RDF and reload evidence`, async ({ page, request }) => {
  const multiClass = mode === 'multiple', numeric = mode === 'numeric', conditional = mode === 'conditional' || numeric;
  const headers = { Authorization: 'Bearer sodpub-browser-test-token', 'x-sodpub-role': 'data-steward,operator' };
  await page.addInitScript(() => { localStorage.setItem('sodpub-language', 'en'); localStorage.setItem('sodpub-workbench-mode', 'steward'); });
  const created = await request.post('http://127.0.0.1:18080/api/jobs', { headers, multipart: {
    title: 'row model fixture', file: { name: 'fixture.csv', mimeType: 'text/csv', buffer: Buffer.from('id,name\n001,Alice\n002,Bob\n') }
  } });
  expect(created.status()).toBe(201);
  const base = `http://127.0.0.1:18080/api/jobs/${(await created.json()).jobId}`;
  expect((await request.get(base + '/row-subject-model', { headers })).status()).toBe(409);
  expect((await request.post(base + '/review', { headers, data: { acceptAll: true } })).status()).toBe(200);
  expect((await request.get(base + '/row-subject-model')).status()).toBe(401);
  expect((await request.post(base + '/row-subject-model/save', { headers: { ...headers, 'x-sodpub-role': 'operator' }, data: {} })).status()).toBe(403);
  expect((await request.get(base + '/row-subject-model/properties', { headers })).status()).toBe(409);
  expect((await request.get(base + '/row-subject-model/properties')).status()).toBe(401);
  expect((await request.post(base + '/row-subject-model/check-property', { headers: { ...headers, 'x-sodpub-role': 'operator' }, data: {} })).status()).toBe(403);
  const source = { turtle: `@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#>.
    @prefix owl: <http://www.w3.org/2002/07/owl#>. @prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
    <Record> a owl:Class. <Tagged> a owl:Class.
    <identifier> a owl:DatatypeProperty; rdfs:domain <Record>${multiClass ? ", <Tagged>" : ""}; rdfs:range xsd:string.
    <special> a owl:DatatypeProperty; rdfs:domain <Tagged>; rdfs:range xsd:string.
    <flag> a owl:DatatypeProperty; rdfs:domain <Record>; rdfs:range xsd:boolean.
    <other> a owl:DatatypeProperty; rdfs:domain <Other>; rdfs:range xsd:string.`, baseIRI: 'https://example.test/' };
  const ontology = await (await request.post(base + '/ontologies/preview', { headers, data: source })).json();
  expect((await request.post(base + '/ontologies/import', { headers, data: { ...source, importId: ontology.importId, sourceName: 'record.ttl', actor: 'Importer', confirmed: true } })).status()).toBe(200);
  await page.goto('/'); await page.getByRole('button', { name: 'Assistent schließen', exact: true }).click();
  const panel = page.getByRole('article', { name: 'Row and entity model', exact: true });
  await panel.getByRole('button', { name: 'Load / refresh row model' }).click();
  await panel.getByRole('combobox', { name: 'Identifier column', exact: true }).selectOption('0');
  await panel.getByRole('combobox', { name: 'Row entity class', exact: true }).selectOption(JSON.stringify([ontology.importId, 'https://example.test/Record']));
  if (multiClass) {
    await panel.getByRole('button', { name: 'Add another class', exact: true }).click();
    const extra = panel.getByRole('combobox', { name: 'Additional class 1', exact: true });
    await expect(extra.locator('option[value="https://example.test/Record"]')).toHaveCount(0);
    await expect(panel.getByRole('button', { name: 'Check row model', exact: true })).toBeDisabled();
    await extra.selectOption('https://example.test/Tagged');
  }
  if (conditional) {
    await panel.getByRole('button', { name: 'Add class rule', exact: true }).click();
    await expect(panel.getByRole('button', { name: 'Check row model', exact: true })).toBeDisabled();
    await panel.getByRole('combobox', { name: 'Condition column 1', exact: true }).selectOption('1');
    await panel.getByRole('textbox', { name: 'Exact comparison value 1', exact: true }).fill('Alice');
    await panel.getByRole('combobox', { name: 'Class on match 1', exact: true }).selectOption('https://example.test/Tagged');
    await panel.getByRole('button', { name: 'Add AND condition 1', exact: true }).click();
    await expect(panel.getByRole('button', { name: 'Check row model', exact: true })).toBeDisabled();
    await panel.getByRole('combobox', { name: 'AND column 1.2', exact: true }).selectOption('0');
    if (numeric) {
      await panel.getByRole('combobox', { name: 'Comparison mode 1.2', exact: true }).selectOption('numeric');
      await expect(panel.getByRole('button', { name: 'Check row model', exact: true })).toBeDisabled();
      await panel.getByRole('textbox', { name: 'Lower bound 1.2', exact: true }).fill('1,0');
      await expect(panel.getByRole('alert').filter({ hasText: 'A valid bound is required' })).toContainText('A valid bound is required');
      await panel.getByRole('textbox', { name: 'Lower bound 1.2', exact: true }).fill('+001.00');
      await panel.getByRole('textbox', { name: 'Upper bound 1.2', exact: true }).fill('2');
      await panel.getByRole('combobox', { name: 'Upper bound inclusion 1.2', exact: true }).selectOption('exclusive');
    } else await panel.getByRole('textbox', { name: 'AND comparison value 1.2', exact: true }).fill('001');
  }
  await panel.getByLabel('HTTP(S) IRI prefix', { exact: false }).fill('https://example.test/records/');
  await panel.getByRole('button', { name: 'Check row model', exact: true }).click();
  await expect(panel.getByText('https://example.test/records/001', { exact: true })).toBeVisible();
  if (conditional) {
    await expect(panel.getByRole('row').filter({ hasText: 'https://example.test/records/001' })).toContainText('https://example.test/Tagged');
    await expect(panel.getByRole('row').filter({ hasText: 'https://example.test/records/002' })).not.toContainText('https://example.test/Tagged');
  }
  const save = panel.getByRole('button', { name: 'Save row model', exact: true });
  await expect(save).toBeDisabled();
  await panel.getByLabel('Model reviewed by', { exact: true }).fill('Model reviewer');
  await panel.getByLabel('Modeling rationale', { exact: true }).fill('Each row represents a record, identified by its unchanged id.');
  await expect(save).toBeDisabled();
  await panel.getByRole('checkbox').check(); await save.click();
  await expect(panel.getByRole('status').filter({ hasText: 'Row model and review history saved.' })).toBeVisible();
  const check = panel.getByRole('region', { name: 'Check imported property against a column', exact: true });
  await check.getByRole('button', { name: 'Load / refresh properties', exact: true }).click();
  await check.getByRole('combobox', { name: 'Column to check', exact: true }).selectOption('0');
  await check.getByRole('combobox', { name: 'Imported property', exact: true }).selectOption('https://example.test/identifier');
  await check.getByRole('button', { name: 'Check applicability', exact: true }).click();
  await expect(check.getByRole('status')).toContainText('Compatible within this limited check');
  await check.getByRole('combobox', { name: 'Imported property', exact: true }).selectOption('https://example.test/flag');
  await expect(check.getByText('Compatible within this limited check', { exact: false })).toHaveCount(0);
  await check.getByRole('button', { name: 'Check applicability', exact: true }).click();
  await expect(check.getByRole('status')).toContainText('Values do not satisfy');
  await expect(check.getByRole('cell').filter({ hasText: '001' })).toBeVisible();
  await check.getByRole('combobox', { name: 'Imported property', exact: true }).selectOption('https://example.test/other');
  await check.getByRole('button', { name: 'Check applicability', exact: true }).click();
  await expect(check.getByRole('status')).toContainText('Applicability is unproven');
  await check.getByRole('combobox', { name: 'Imported property', exact: true }).selectOption('https://example.test/identifier');
  await check.getByRole('button', { name: 'Check applicability', exact: true }).click();
  await expect(check.getByRole('status')).toContainText('Compatible within this limited check');
  if (conditional) {
    await check.getByRole('combobox', { name: 'Imported property', exact: true }).selectOption('https://example.test/special');
    await check.getByRole('button', { name: 'Check applicability', exact: true }).click();
    await expect(check.getByRole('status')).toContainText('Applicability is unproven');
    await expect(check.getByRole('row').filter({ hasText: 'https://example.test/Tagged' })).toContainText('2');
    await check.getByRole('combobox', { name: 'Imported property', exact: true }).selectOption('https://example.test/identifier');
    await check.getByRole('button', { name: 'Check applicability', exact: true }).click();
  }
  const decide = check.getByRole('button', { name: 'Save property decision', exact: true });
  await expect(decide).toBeDisabled();
  await check.getByLabel('Assignment reviewed by', { exact: true }).fill('Property reviewer');
  await check.getByLabel('Assignment rationale', { exact: true }).fill('Preserve lexical record identifiers');
  await expect(decide).toBeDisabled();
  await check.getByRole('checkbox').check(); await decide.click();
  await expect(check.getByRole('status').filter({ hasText: 'Decision saved.' })).toBeVisible();
  await expect(page.getByText('Imported properties are active.', { exact: false })).toBeVisible();
  let mapped = await (await request.get(base + '/semantic-mappings', { headers })).json();
  expect(mapped.appliedProperties[0]).toBe('https://example.test/identifier');
  expect(mapped.importedMappingCount).toBe(1);
  const rdf = page.getByRole('article', { name: 'Export RDF row entities', exact: true });
  await rdf.getByRole('button', { name: 'Load RDF preview', exact: true }).click();
  await expect(rdf.getByText('Excluded columns:', { exact: false })).toContainText('name');
  await expect(rdf.getByText('Distinct RDF statements:', { exact: false })).toContainText(multiClass ? '6' : conditional ? '5' : '4');
  const generate = rdf.getByRole('button', { name: 'Queue confirmed RDF export', exact: true });
  await expect(generate).toBeDisabled();
  await rdf.getByLabel('Export reviewed by', { exact: true }).fill('RDF reviewer');
  await rdf.getByRole('checkbox').check(); await queueRdfExport(page, rdf);
  await expect(rdf.locator('[data-rdf-revision]')).not.toHaveCount(0);
  const downloadEvent = page.waitForEvent('download');
  await rdf.getByRole('button', { name: 'Download checked retained RDF revision', exact: true }).click();
  const downloaded = await downloadEvent;
  expect(downloaded.suggestedFilename()).toMatch(/^sodpub-instances-[a-f0-9]{12}\.ttl$/);
  expect(await downloaded.failure()).toBeNull();
  await check.getByRole('button', { name: 'Load / refresh properties', exact: true }).click();
  await check.getByRole('combobox', { name: 'Column to check', exact: true }).selectOption('0');
  await check.getByRole('combobox', { name: 'Imported property', exact: true }).selectOption('https://example.test/identifier');
  await check.getByRole('button', { name: 'Check applicability', exact: true }).click();
  await check.getByRole('combobox', { name: 'Property decision', exact: true }).selectOption('removed');
  await check.getByLabel('Assignment reviewed by', { exact: true }).fill('Property reviewer');
  await check.getByLabel('Assignment rationale', { exact: true }).fill('Remove explicitly for the next review');
  await check.getByRole('checkbox').check(); await decide.click();
  await expect(check.getByRole('status').filter({ hasText: 'Decision saved.' })).toBeVisible();
  mapped = await (await request.get(base + '/semantic-mappings', { headers })).json();
  expect(mapped.appliedProperties[0]).toBeNull(); expect(mapped.importedMappingCount).toBe(0);
  await page.reload(); await page.getByRole('button', { name: 'Assistent schließen', exact: true }).click();
  await panel.getByRole('button', { name: 'Load / refresh row model' }).click();
  await expect(panel.getByText('Saved model matches current data and ontology sources.', { exact: false })).toBeVisible();
  await expect(panel.getByRole('combobox', { name: 'Identifier column', exact: true })).toHaveValue('0');
  if (multiClass) await expect(panel.getByRole('combobox', { name: 'Additional class 1', exact: true })).toHaveValue('https://example.test/Tagged');
  if (conditional) {
    if (numeric) {
      await expect(panel.getByRole('combobox', { name: 'Comparison mode 1', exact: true })).toHaveValue('numeric');
      await expect(panel.getByRole('textbox', { name: 'Lower bound 1', exact: true })).toHaveValue('1');
      await expect(panel.getByRole('textbox', { name: 'Upper bound 1', exact: true })).toHaveValue('2');
      await expect(panel.getByRole('combobox', { name: 'Upper bound inclusion 1', exact: true })).toHaveValue('exclusive');
    } else await expect(panel.getByRole('textbox', { name: 'Exact comparison value 1', exact: true })).toHaveValue('001');
    await expect(panel.getByRole('textbox', { name: 'AND comparison value 1.2', exact: true })).toHaveValue('Alice');
    await expect(panel.getByRole('combobox', { name: 'AND column 1.2', exact: true })).toHaveValue('1');
    await expect(panel.getByRole('combobox', { name: 'Condition column 1', exact: true })).toHaveValue('0');
    await expect(panel.getByRole('combobox', { name: 'Class on match 1', exact: true })).toHaveValue('https://example.test/Tagged');
  }
  await panel.getByRole('button', { name: 'Check row model', exact: true }).click();
  await expect(save).toBeDisabled();
  // A second reviewer saves after this tab's preview. This tab must not overwrite it.
  const definition = { columnIndex: 0, iriPrefix: 'https://example.test/records/', ontologyImportId: ontology.importId, classIRI: 'https://example.test/Record', ...(conditional ? { conditionalClasses: [{ columnIndex: 1, equals: 'Alice', classIRI: 'https://example.test/Tagged', and: [{ columnIndex: 0, ...(numeric ? { numericRange: { min: '1', max: '2', maxInclusive: false } } : { equals: '001' }) }] }] } : multiClass ? { additionalClassIRIs: ['https://example.test/Tagged'] } : {}) };
  const preview = await (await request.post(base + '/row-subject-model/preview', { headers, data: definition })).json();
  expect((await request.post(base + '/row-subject-model/save', { headers, data: { ...definition, revision: preview.revision, confirmed: true, actor: 'Other reviewer', rationale: 'Concurrent review' } })).status()).toBe(200);
  await panel.getByLabel('Model reviewed by', { exact: true }).fill('First reviewer');
  await panel.getByLabel('Modeling rationale', { exact: true }).fill('Older preview');
  await panel.getByRole('checkbox').check(); await save.click();
  await expect(panel.getByRole('alert')).toContainText('Data, ontology choices or the saved model changed.');
  const result = await request.get(base + '/row-subject-model', { headers });
  expect(result.headers()['cache-control']).toBe('no-store');
  const model = await result.json();
  expect(model.historyCount).toBe(4); expect(model.current.actor).toBe('Other reviewer');
});
