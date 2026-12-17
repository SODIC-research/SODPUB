import { test, expect } from '@playwright/test';

test('storage export requires a current preview and explicit confirmation; refreshes history without retry', async ({ page, request }) => {
  const headers = { Authorization: 'Bearer sodpub-browser-test-token', 'x-sodpub-role': 'data-steward,operator' };
  await page.addInitScript(() => { localStorage.setItem('sodpub-language', 'en'); localStorage.setItem('sodpub-workbench-mode', 'steward'); });
  const created = await request.post('http://127.0.0.1:18080/api/jobs', { headers, multipart: {
    title: 'storage export fixture', file: { name: 'fixture.csv', mimeType: 'text/csv', buffer: Buffer.from('id,name\n1,Alice\n') }
  } });
  expect(created.status()).toBe(201);
  const jobId = (await created.json()).jobId;
  expect((await request.post(`http://127.0.0.1:18080/api/jobs/${jobId}/review`, { headers, data: { acceptAll: true } })).status()).toBe(200);
  const base = `http://127.0.0.1:18080/api/jobs/${jobId}/object-storage`;
  expect((await request.get(base + '/preview')).status()).toBe(401);
  expect((await request.post(base + '/export-reviewed', { headers, data: {} })).status()).toBe(400);
  expect((await request.post(base + '/export-reviewed', { headers: { ...headers, 'x-sodpub-role': 'operator' }, data: {} })).status()).toBe(403);
  let exports = 0, historyReads = 0;
  const revision = 'a'.repeat(64);
  await page.route('**/object-storage/preview', route => route.fulfill({ json: {
    schemaVersion: 'sodpub-storage-preview-1', endpoint: 'https://storage.example.test/', bucket: 'fixture', prefix: 'sodpub/job/', totalObjects: 3, totalBytes: 1234, revision
  } }));
  await page.route('**/object-storage/history', route => { historyReads++; return route.fulfill({ json: {
    schemaVersion: 'sodpub-object-storage-history-1', total: 0, truncated: false, attempts: []
  } }); });
  await page.route('**/object-storage/export-reviewed', route => {
    exports++;
    expect(route.request().postDataJSON()).toEqual({ revision, actor: 'Reviewer', confirmed: true });
    return exports === 1 ? route.fulfill({ json: { status: 'completed', attemptId: 'attempt-1' } })
      : route.fulfill({ status: 409, json: { error: 'Changed revision' } });
  });
  await page.goto('/'); await page.getByRole('button', { name: 'Assistent schließen', exact: true }).click();
  const panel = page.getByRole('article', { name: 'Export to object storage', exact: true });
  await panel.getByRole('button', { name: 'Load export history', exact: true }).click();
  await expect(panel.getByText('No export attempts recorded yet.', { exact: true })).toBeVisible();
  await panel.getByRole('button', { name: 'Load export preview', exact: true }).click();
  const submit = panel.getByRole('button', { name: 'Export confirmed revision', exact: true });
  await expect(submit).toBeDisabled();
  await panel.getByLabel('Exported by', { exact: true }).fill('Reviewer');
  await expect(submit).toBeDisabled();
  await panel.getByRole('checkbox').check(); await submit.click();
  await expect(panel.getByRole('status').filter({ hasText: 'All selected uploads confirmed.' })).toBeVisible();
  await expect(submit).toBeDisabled();
  await expect.poll(() => historyReads).toBeGreaterThan(1);
  expect(exports).toBe(1);
  await panel.getByRole('checkbox').check(); await submit.click();
  await expect(panel.getByRole('status').filter({ hasText: 'Files or destination changed.' })).toBeVisible();
  await expect(submit).toBeDisabled(); expect(exports).toBe(2);
});
