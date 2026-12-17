import { test, expect } from '@playwright/test';

test('piveau publication queues explicit intent without claiming remote acceptance or file upload', async ({ page, request }) => {
  const headers = { Authorization: 'Bearer sodpub-browser-test-token', 'x-sodpub-role': 'data-steward,operator' };
  await page.addInitScript(() => { localStorage.setItem('sodpub-language', 'de'); localStorage.setItem('sodpub-workbench-mode', 'steward'); });
  const created = await request.post('http://127.0.0.1:18080/api/jobs', { headers, multipart: {
    title: 'piveau browser fixture', file: { name: 'fixture.csv', mimeType: 'text/csv', buffer: Buffer.from('id,name\n1,Alice\n') }
  } });
  expect(created.status()).toBe(201);
  const jobId = (await created.json()).jobId;
  expect((await request.post(`http://127.0.0.1:18080/api/jobs/${jobId}/review`, { headers, data: { acceptAll: true } })).status()).toBe(200);
  const preview = { schemaVersion: 'sodpub-piveau-preview-1', revision: 'a'.repeat(64), fileUpload: false,
    readyForPublication: true, blockingReasons: [], target: 'https://portal.example.test/repo', catalogue: 'fixture',
    distributionUrl: 'https://data.example.test/fixture.csv', originalId: 'sodpub-' + jobId, sha256: 'fixture-hash' };
  let checks = 0;
  await page.route('**/piveau/status', async route => {
    checks++;
    expect(route.request().method()).toBe('GET');
    await route.fulfill({ json: { schemaVersion: 'sodpub-piveau-status-1', status: checks === 1 ? 'available' : 'not-found',
      comparison: checks === 1 ? { localSha256: 'fixture-local-hash', fields: ['title', 'description', 'license', 'accessURL', 'downloadURL', 'distributions'].map(field => ({ field, equal: !['title', 'description'].includes(field), local: field === 'distributions' ? [JSON.stringify({ accessURL: [JSON.stringify(['NamedNode', 'https://example.test/fixture.csv'])], license: [] })] : field === 'title' ? ['["Literal","Local title","en","http://www.w3.org/2001/XMLSchema#string"]'] : [], remote: field === 'distributions' ? [JSON.stringify({ accessURL: [JSON.stringify(['NamedNode', 'https://example.test/fixture.csv'])], license: [] })] : field === 'description' ? [JSON.stringify(['Literal', 'Portal description', 'en', 'http://www.w3.org/2001/XMLSchema#string'])] : field === 'title' ? ['["Literal","Remote title","en","http://www.w3.org/2001/XMLSchema#string"]'] : [] })) } : null,
      indexing: 'not-checked', target: preview.target, catalogue: preview.catalogue, originalId: preview.originalId,
      checkedAt: '2026-10-06T12:00:00Z', httpStatus: checks === 1 ? 200 : 404 } });
  });
  let calls = 0;
  await page.route('**/piveau/preview', route => route.fulfill({ json: preview }));
  const preflight = { schemaVersion: 'sodpub-local-operation-preview-1', jobId, kind: 'piveau-publication', observedAt: new Date().toISOString(),
    revision: 'b'.repeat(64), inventorySha256: 'c'.repeat(64), implementation: 'd'.repeat(64), profileLockSha256: 'e'.repeat(64), draftRevision: 'f'.repeat(64),
    fileCount: 1, sourceBytes: 1, identityPolicy: { requireVerified: false, distinctReviewers: false }, ready: true, reasons: [], publication: { target: 'piveau', revision: preview.revision } };
  await page.route('**/operations/preview?kind=piveau-publication', route => route.fulfill({ json: preflight }));
  await page.route(`**/api/jobs/${jobId}/operations`, async route => {
    if (route.request().method() !== 'POST') { await route.continue(); return; }
    calls++;
    const intent = route.request().postDataJSON();
    expect(intent).toMatchObject({ kind: 'piveau-publication', revision: preflight.revision, publicationRevision: preview.revision, actor: 'browser-reviewer', rationale: 'Explicit queued publication fixture', confirmed: true });
    await route.fulfill({ status: 202, json: { revision: '1'.repeat(64), record: { schemaVersion: 'sodpub-local-operation-1', operationId: intent.operationId,
      jobId, kind: intent.kind, revision: preflight.revision, implementation: preflight.implementation, requestSha256: '2'.repeat(64), actor: intent.actor,
      rationale: intent.rationale, retryOf: null, uncertaintyAcknowledged: false, phase: 'queued', createdAt: preflight.observedAt, updatedAt: preflight.observedAt,
      history: [{ at: preflight.observedAt, event: 'queued' }], remoteEffects: 'not-started', input: preflight } } });
  });
  await page.goto('/'); await page.getByRole('button', { name: 'Assistent schließen', exact: true }).click();
  const panel = page.getByRole('article', { name: 'Mit piveau veröffentlichen', exact: true });
  await panel.getByRole('button', { name: 'piveau-Vorschau laden', exact: true }).click();
  const publish = panel.getByRole('button', { name: 'Metadaten an piveau übertragen', exact: true });
  await expect(publish).toBeDisabled();
  await panel.getByLabel('Veröffentlicht von', { exact: true }).fill('browser-reviewer');
  await expect(publish).toBeDisabled();
  await panel.getByLabel('Begründung', { exact: true }).fill('Explicit queued publication fixture');
  await panel.getByRole('checkbox').check(); await publish.click();
  await expect(panel.getByRole('status').filter({ hasText: 'Aufgabe angenommen.' })).toBeVisible();
  await expect(panel.getByRole('checkbox')).not.toBeChecked();
  await expect(publish).toBeDisabled(); expect(calls).toBe(1);
  expect(checks).toBe(0);
  await panel.getByRole('button', { name: 'Portalstand jetzt prüfen', exact: true }).click();
  await expect(panel.getByRole('status').filter({ hasText: 'Datensatzmetadaten sind im Zielkatalog abrufbar.' })).toBeVisible();
  await expect(panel.getByRole('cell', { name: 'Abweichend', exact: true })).toBeVisible();
  await expect(panel.getByRole('cell').filter({ hasText: 'Local title' })).toBeVisible();
  await expect(panel.getByRole('cell', { name: 'Nur im Portal vorhanden', exact: true })).toBeVisible();
  await panel.getByText('Verteilung 1', { exact: true }).first().click();
  await expect(panel.getByText('https://example.test/fixture.csv', { exact: true }).first()).toBeVisible();
  await panel.getByRole('button', { name: 'Portalstand jetzt prüfen', exact: true }).click();
  await expect(panel.getByRole('status').filter({ hasText: 'Katalog oder Datensatz wurde nicht gefunden.' })).toBeVisible();
  await expect(panel.getByRole('table')).toHaveCount(0);
  expect(checks).toBe(2); expect(calls).toBe(1);
});
