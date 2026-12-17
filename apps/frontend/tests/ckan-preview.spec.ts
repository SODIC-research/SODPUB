import { test, expect, type APIRequestContext, type Page } from '@playwright/test';

const api = 'http://127.0.0.1:18080';
const headers = { Authorization: 'Bearer sodpub-browser-test-token', 'x-sodpub-role': 'data-steward,operator' };
const panelName = 'CKAN-Veröffentlichung vorbereiten';
async function createJob(request: APIRequestContext) {
  const response = await request.post(api + '/api/jobs', { headers, multipart: {
    title: 'CKAN browser fixture', description: 'Synthetic publication preview',
    file: { name: 'preview.csv', mimeType: 'text/csv', buffer: Buffer.from('id,name\n1,Alice\n') }
  } });
  expect(response.status()).toBe(201);
  const job = api + '/api/jobs/' + (await response.json()).jobId;
  expect((await request.post(job + '/review', { headers, data: { acceptAll: true } })).status()).toBe(200);
  return job;
}
async function openApp(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Assistent schließen', exact: true }).click();
}
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('sodpub-language', 'de'); localStorage.setItem('sodpub-workbench-mode', 'steward'); });
});

test('CKAN preview reads on demand, follows saved metadata and hides unsaved metadata/mappings', async ({ page, request }) => {
  const job = await createJob(request);
  const calls: string[] = [];
  page.on('request', (req) => { if (req.url().includes('/ckan/')) calls.push(req.method() + ' ' + req.url()); });
  await openApp(page);
  const panel = page.getByRole('article', { name: panelName, exact: true });
  await expect(panel.getByRole('button', { name: 'CKAN-Vorschau laden', exact: true })).toBeVisible();
  expect(calls).toEqual([]);
  await panel.getByRole('button', { name: 'CKAN-Vorschau laden', exact: true }).click();
  await expect(panel.getByRole('status')).toHaveText('Veröffentlichung noch nicht freigegeben');
  await expect(panel.getByText(/Verbindung zu CKAN ist noch nicht eingerichtet/)).toBeVisible();
  await expect(panel.getByText(/gespeicherte Lizenz fehlt eine passende Zuordnung/)).toBeVisible();
  await expect(panel.getByRole('region', { name: 'Vorgesehene Dateien', exact: true }).getByRole('listitem')).toHaveCount(6);
  await expect(panel.locator('dd').filter({ hasText: /^CKAN browser fixture$/ })).toBeVisible();
  const editor = page.getByRole('article', { name: 'Publikationsmetadaten und offizielle DCAT-Prüfung', exact: true });
  await editor.getByLabel('Titel', { exact: true }).fill('Changed CKAN preview title');
  await editor.getByLabel('Schlagwörter (kommagetrennt)', { exact: true }).fill('Öffentliche Statistik, Verkehr');
  await editor.getByLabel('Themen', { exact: true }).selectOption('TRAN');
  await expect(panel.getByRole('status')).toContainText('Speichere oder verwirf zuerst');
  await expect(panel.getByRole('region', { name: 'Vorgesehene Metadaten' })).toHaveCount(0);
  await expect(panel.getByRole('button', { name: 'Vorschau aktualisieren', exact: true })).toBeDisabled();
  await editor.getByLabel('Bearbeitet von', { exact: true }).fill('browser-steward');
  await editor.getByLabel('Begründung der Änderung', { exact: true }).fill('Review current CKAN projection');
  const saved = page.waitForResponse((res) => res.url() === job + '/publication-metadata/update' && res.request().method() === 'POST');
  await editor.getByRole('button', { name: 'Entwurf speichern', exact: true }).click();
  expect((await saved).status()).toBe(200);
  await expect(panel.locator('dd').filter({ hasText: /^Changed CKAN preview title$/ })).toBeVisible();
  await expect(panel.locator('dd').filter({ hasText: /^Öffentliche Statistik, Verkehr$/ })).toBeVisible();
  await expect(panel.locator('dd').filter({ hasText: /^Verkehr$/ })).toBeVisible();

  const mapping = page.getByRole('article', { name: 'Spalten mit Vokabularen verknüpfen', exact: true });
  await mapping.getByLabel('Zuordnung für Spalte 1', { exact: true }).selectOption('dcterms:identifier');
  await expect(panel.getByRole('status')).toContainText('Speichere oder verwirf zuerst');
  await mapping.getByRole('button', { name: 'Ungespeicherte Zuordnungen verwerfen und neu laden', exact: true }).click();
  await expect(panel.locator('dd').filter({ hasText: /^Changed CKAN preview title$/ })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(panel).toBeVisible();
  expect(await panel.evaluate((element) => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
  await panel.screenshot({ path: '../../data/ckan-preview-mobile.png' });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await panel.screenshot({ path: '../../data/ckan-preview-desktop.png' });
  expect(calls.length).toBeGreaterThanOrEqual(2);
  expect(calls.every((call) => call === 'GET ' + job + '/ckan/preview')).toBe(true);
});

test('CKAN prerequisites are explained in both languages and the preview is available in expert metadata', async ({ page, request }) => {
  const job = await createJob(request);
  // UI-only fixture for all signoff states; no live connector or approval is created.
  const body = await (await request.get(job + '/ckan/preview', { headers })).json();
  body.blockingReasons = ['missing-signoff:data-steward', 'blocking-signoff:privacy-reviewer', 'missing-rationale:auditor',
    'stale-signoff:admin', 'portal-specific-prerequisite'];
  await page.route(job + '/ckan/preview', (route) => route.fulfill({ json: body }));
  await openApp(page);
  await page.getByRole('group', { name: 'Workbench Modus', exact: true }).getByRole('button', { name: 'Expert', exact: true }).click();
  await page.getByRole('tab', { name: 'Metadata', exact: true }).click();
  const panel = page.getByRole('article', { name: panelName, exact: true });
  await panel.getByRole('button', { name: 'CKAN-Vorschau laden', exact: true }).click();
  await expect(panel.getByText('Freigabe fehlt für: Data Steward.', { exact: true })).toBeVisible();
  await expect(panel.getByText('Blockierende Entscheidung klären mit: Datenschutzprüfung.', { exact: true })).toBeVisible();
  await expect(panel.getByText('Begründung der Freigabe ergänzen für: Audit.', { exact: true })).toBeVisible();
  await expect(panel.getByText('Freigabe nach den Änderungen erneuern für: Administration.', { exact: true })).toBeVisible();
  await expect(panel.getByText('Weitere Voraussetzung prüfen: portal-specific-prerequisite', { exact: true })).toBeVisible();
  await page.getByRole('group', { name: 'Sprache umschalten', exact: true }).getByRole('button', { name: 'EN', exact: true }).click();
  const english = page.getByRole('article', { name: 'Prepare CKAN publication', exact: true });
  await expect(english.getByText('Signoff missing for: Data steward.', { exact: true })).toBeVisible();
  await expect(english.getByText('Resolve the blocking decision with: Privacy review.', { exact: true })).toBeVisible();
  await expect(english.getByText('Add a signoff rationale for: Audit.', { exact: true })).toBeVisible();
  await expect(english.getByText('Renew the signoff after changes for: Administration.', { exact: true })).toBeVisible();
  await expect(english.getByRole('status')).toHaveText('Publication not yet approved');
});

test('loading, errors, malformed responses and cancelled requests never retain a ready CKAN snapshot', async ({ page, request }) => {
  const job = await createJob(request);
  // Only this intercepted browser response is ready. The API job remains unapproved.
  const body = await (await request.get(job + '/ckan/preview', { headers })).json();
  Object.assign(body, { configured: true, readyForPublication: true, blockingReasons: [], target: 'https://ckan.example.org' });
  let mode: 'ready' | 'forbidden' | 'invalid' | 'delayed' = 'ready';
  let release: (() => void) | undefined;
  await page.route(job + '/ckan/preview', async (route) => {
    if (mode === 'forbidden') { await route.fulfill({ status: 403, json: { error: 'fixture' } }); return; }
    if (mode === 'invalid') { await route.fulfill({ json: { readyForPublication: true } }); return; }
    if (mode === 'delayed') await new Promise<void>((resolve) => { release = resolve; });
    await route.fulfill({ json: body }).catch(() => {}); // A cancelled request may already be gone.
  });
  await openApp(page);
  const panel = page.getByRole('article', { name: panelName, exact: true });
  await panel.getByRole('button', { name: 'CKAN-Vorschau laden', exact: true }).click();
  await expect(panel.getByRole('status')).toHaveText('Voraussetzungen beim Abruf erfüllt');
  await expect(panel.getByText(/Portal-Erreichbarkeit und Annahme durch CKAN wurden nicht geprüft/)).toBeVisible();
  mode = 'forbidden';
  await panel.getByRole('button', { name: 'Vorschau aktualisieren', exact: true }).click();
  await expect(panel.getByRole('alert')).toContainText('Data Steward oder Administrator');
  await expect(panel.getByRole('status')).toHaveCount(0);
  await expect(panel.getByRole('region', { name: 'Vorgesehene Metadaten' })).toHaveCount(0);
  mode = 'invalid';
  await panel.getByRole('button', { name: 'Vorschau aktualisieren', exact: true }).click();
  await expect(panel.getByRole('alert')).toContainText('konnte nicht geladen werden');
  mode = 'ready';
  await panel.getByRole('button', { name: 'Vorschau aktualisieren', exact: true }).click();
  await expect(panel.getByRole('status')).toHaveText('Voraussetzungen beim Abruf erfüllt');
  mode = 'delayed';
  await panel.getByRole('button', { name: 'Vorschau aktualisieren', exact: true }).click();
  await expect.poll(() => Boolean(release)).toBe(true);
  await expect(panel.getByRole('status')).toHaveText('Aktuelle CKAN-Vorschau wird geladen …');
  const editor = page.getByRole('article', { name: 'Publikationsmetadaten und offizielle DCAT-Prüfung', exact: true });
  await editor.getByLabel('Titel', { exact: true }).fill('Unsaved during fetch');
  release!();
  await expect(panel.getByRole('status')).toContainText('Speichere oder verwirf zuerst');
  await expect(panel.getByRole('region', { name: 'Vorgesehene Metadaten' })).toHaveCount(0);
  await panel.getByRole('button', { name: 'Vorschau schließen', exact: true }).click();
  await expect(panel.getByRole('button', { name: 'CKAN-Vorschau laden', exact: true })).toBeDisabled();
});
