import { test, expect } from '@playwright/test';

test('ontology preview and retained import are explicit, persistent and do not change mappings', async ({ page, request }) => {
  const headers = { Authorization: 'Bearer sodpub-browser-test-token', 'x-sodpub-role': 'data-steward,operator' };
  await page.addInitScript(() => { localStorage.setItem('sodpub-language', 'en'); localStorage.setItem('sodpub-workbench-mode', 'steward'); });
  const created = await request.post('http://127.0.0.1:18080/api/jobs', { headers, multipart: {
    title: 'ontology fixture', file: { name: 'fixture.csv', mimeType: 'text/csv', buffer: Buffer.from('id,name\n001,Alice\n') }
  } });
  expect(created.status()).toBe(201);
  const base = `http://127.0.0.1:18080/api/jobs/${(await created.json()).jobId}`;
  expect((await request.post(base + '/ontologies/preview', { headers, data: {} })).status()).toBe(409);
  expect((await request.post(base + '/review', { headers, data: { acceptAll: true } })).status()).toBe(200);
  expect((await request.get(base + '/ontologies')).status()).toBe(401);
  expect((await request.get(base + '/ontologies', { headers: { ...headers, 'x-sodpub-role': 'operator' } })).status()).toBe(403);
  expect((await request.post(base + '/ontologies/import', { headers, data: {} })).status()).toBe(400);
  const mappingsBefore = await (await request.get(base + '/semantic-mappings', { headers })).json();
  await page.goto('/'); await page.getByRole('button', { name: 'Assistent schließen', exact: true }).click();
  const panel = page.getByRole('article', { name: 'Inspect additional ontologies', exact: true });
  await panel.getByRole('button', { name: 'Open / refresh ontology imports' }).click();
  await expect(panel.getByText('No ontology imported yet.', { exact: true })).toBeVisible();
  const turtle = `@prefix owl: <http://www.w3.org/2002/07/owl#> .
    @prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .
    <Record> a owl:Class .
    <identifier> a owl:DatatypeProperty; rdfs:domain <Record>; rdfs:range <http://www.w3.org/2001/XMLSchema#string> .
    <related> a owl:ObjectProperty; rdfs:range <Record> .`;
  await panel.getByLabel('Turtle file', { exact: false }).setInputFiles({ name: 'fixture.ttl', mimeType: 'text/turtle', buffer: Buffer.from(turtle) });
  await panel.getByLabel('Absolute HTTP(S) base IRI', { exact: false }).fill('https://example.test/ontology/');
  await panel.getByRole('button', { name: 'Preview ontology', exact: true }).click();
  await expect(panel.getByText('Simple literal datatype recognized; row applicability still requires modeling.', { exact: true })).toBeVisible();
  await expect(panel.getByText('Object property requires a model for linked entities.', { exact: true })).toBeVisible();
  const save = panel.getByRole('button', { name: 'Save ontology source', exact: true });
  await expect(save).toBeDisabled();
  await panel.getByLabel('Reviewer', { exact: true }).fill('Ontology reviewer');
  await expect(save).toBeDisabled();
  await panel.getByRole('checkbox').check();
  await save.click();
  await expect(panel.getByRole('status')).toContainText('Ontology source saved.');
  await expect(save).toBeDisabled();
  await expect(panel.locator('summary').filter({ hasText: 'fixture.ttl' })).toBeVisible();
  const mappingsAfter = await (await request.get(base + '/semantic-mappings', { headers })).json();
  // Suggestion generation timestamps change on every read; content/revision must not.
  delete mappingsBefore.suggestions.generatedAt;
  delete mappingsAfter.suggestions.generatedAt;
  expect(mappingsAfter).toEqual(mappingsBefore);
  await page.reload(); await page.getByRole('button', { name: 'Assistent schließen', exact: true }).click();
  await panel.getByRole('button', { name: 'Open / refresh ontology imports' }).click();
  await panel.locator('summary').filter({ hasText: 'fixture.ttl' }).click();
  await expect(panel.getByText('Object property requires a model for linked entities.', { exact: true })).toBeVisible();
  const result = await request.get(base + '/ontologies', { headers });
  expect(result.headers()['cache-control']).toBe('no-store');
  expect((await result.json()).imports[0].actor).toBe('Ontology reviewer');
});
