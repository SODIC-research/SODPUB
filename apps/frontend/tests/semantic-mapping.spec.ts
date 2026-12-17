import { test, expect } from '@playwright/test';

const api = 'http://127.0.0.1:18080';
const headers = { Authorization: 'Bearer sodpub-browser-test-token', 'x-sodpub-role': 'data-steward,operator' };

test('column mapping review persists explicit choices and keeps conflicting drafts for correction', async ({ page, request }) => {
  await page.addInitScript(() => { localStorage.setItem('sodpub-language', 'de'); localStorage.setItem('sodpub-workbench-mode', 'steward'); });
  const created = await request.post(api + '/api/jobs', { headers, multipart: {
    title: 'Column mapping browser fixture', description: 'Synthetic row resources',
    file: { name: 'mapping.csv', mimeType: 'text/csv', buffer: Buffer.from('id,bezeichnung,monkey\n1,Example,x\n') }
  } });
  expect(created.status()).toBe(201);
  const job = api + '/api/jobs/' + (await created.json()).jobId;
  expect((await request.post(job + '/review', { headers, data: { acceptAll: true } })).status()).toBe(200);
  await page.goto('/');
  await page.getByRole('button', { name: 'Assistent schließen', exact: true }).click();
  const editor = page.getByRole('article', { name: 'Spalten mit Vokabularen verknüpfen' });
  await expect(editor.getByLabel('Zuordnung für Spalte 1', { exact: true })).toHaveValue('pending');
  await expect(editor.getByText(/Mehrere mögliche Eigenschaften/)).toBeVisible();
  await expect(editor.getByText(/Kein passender Vorschlag/)).toBeVisible();
  await editor.getByLabel('Zuordnung für Spalte 1', { exact: true }).selectOption('dcterms:identifier');
  await expect.poll(() => page.evaluate(() => !window.dispatchEvent(new Event('beforeunload', { cancelable: true })))).toBe(true);
  await expect(page.getByRole('article', { name: 'Publikationsmetadaten und offizielle DCAT-Prüfung', exact: true }).getByRole('status').filter({ hasText: 'offenen Spaltenzuordnungen' })).toBeVisible();
  await editor.getByLabel('Zuordnung für Spalte 2', { exact: true }).selectOption('rejected');
  await editor.getByLabel('Zuordnung geprüft von', { exact: true }).fill('browser-steward');
  await editor.getByLabel('Begründung der Zuordnung', { exact: true }).fill('Identifier describes the synthetic row resource.');
  await expect(editor.getByRole('button', { name: 'Zuordnungen übernehmen', exact: true })).toBeDisabled();
  await editor.getByRole('checkbox').check();
  const saved = page.waitForResponse((response) => response.url() === job + '/semantic-mappings' && response.request().method() === 'POST');
  await editor.getByRole('button', { name: 'Zuordnungen übernehmen', exact: true }).click();
  expect((await saved).status()).toBe(200);
  await expect(editor.getByText(/Zuordnungen gespeichert und ZIP aktualisiert/)).toBeVisible();
  await expect.poll(() => page.evaluate(() => !window.dispatchEvent(new Event('beforeunload', { cancelable: true })))).toBe(false);
  const csvw = await (await request.get(job + '/artifact/metadata/csvw-metadata.json', { headers })).json();
  expect(csvw.tableSchema.columns[0].propertyUrl).toBe('http://purl.org/dc/terms/identifier');
  expect(csvw.tableSchema.columns[1].propertyUrl).toBeUndefined();
  expect(csvw.tableSchema.columns[2].propertyUrl).toBeUndefined();
  await page.reload();
  await page.getByRole('button', { name: 'Assistent schließen', exact: true }).click();
  await expect(editor.getByLabel('Zuordnung für Spalte 1', { exact: true })).toHaveValue('dcterms:identifier');
  await expect(editor.getByLabel('Zuordnung für Spalte 2', { exact: true })).toHaveValue('rejected');

  await editor.getByLabel('Zuordnung für Spalte 2', { exact: true }).selectOption('schema:name');
  await editor.getByLabel('Zuordnung geprüft von', { exact: true }).fill('browser-steward');
  await editor.getByLabel('Begründung der Zuordnung', { exact: true }).fill('Retry fixture');
  await editor.getByRole('checkbox').check();
  const metadata = await (await request.get(job + '/publication-metadata', { headers })).json();
  expect((await request.post(job + '/publication-metadata/update', { headers, data: { draftRevision: metadata.draftRevision, description: 'Changed in another browser', actor: 'other-reviewer', rationale: 'Conflict fixture' } })).status()).toBe(200);
  await editor.getByRole('button', { name: 'Zuordnungen übernehmen', exact: true }).click();
  await expect(editor.getByRole('alert')).toContainText('zwischenzeitlich geändert');
  await expect(editor.getByLabel('Zuordnung für Spalte 2', { exact: true })).toHaveValue('schema:name');
  await editor.getByRole('button', { name: 'Ungespeicherte Zuordnungen verwerfen und neu laden' }).click();
  await expect(editor.getByLabel('Zuordnung für Spalte 2', { exact: true })).toHaveValue('rejected');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(editor).toBeVisible();
  expect(await editor.evaluate((element) => element.scrollWidth <= element.clientWidth + 1)).toBeTruthy();
  await editor.screenshot({ path: '../../data/semantic-mapping-mobile.png' });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await editor.screenshot({ path: '../../data/semantic-mapping-desktop.png' });
});
