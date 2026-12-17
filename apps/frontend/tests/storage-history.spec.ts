import { test, expect } from '@playwright/test';

test('storage history is explicit, survives reload and distinguishes incomplete receipts', async ({ page, request }) => {
  const headers = { Authorization: 'Bearer sodpub-browser-test-token', 'x-sodpub-role': 'data-steward,operator' };
  await page.addInitScript(() => { localStorage.setItem('sodpub-language', 'en'); localStorage.setItem('sodpub-workbench-mode', 'steward'); });
  const created = await request.post('http://127.0.0.1:18080/api/jobs', { headers, multipart: {
    title: 'storage history fixture', file: { name: 'fixture.csv', mimeType: 'text/csv', buffer: Buffer.from('id,name\n1,Alice\n') }
  } });
  expect(created.status()).toBe(201);
  const jobId = (await created.json()).jobId;
  const historyUrl = `http://127.0.0.1:18080/api/jobs/${jobId}/object-storage/history`;
  expect((await request.get(historyUrl)).status()).toBe(401);
  expect((await request.get(historyUrl, { headers: { ...headers, 'x-sodpub-role': 'operator' } })).status()).toBe(403);
  const emptyHistory = await request.get(historyUrl, { headers });
  expect(emptyHistory.status()).toBe(200);
  expect(emptyHistory.headers()['cache-control']).toBe('no-store');
  expect((await emptyHistory.json()).attempts).toEqual([]);
  expect((await request.post(`http://127.0.0.1:18080/api/jobs/${jobId}/review`, { headers, data: { acceptAll: true } })).status()).toBe(200);
  let reads = 0;
  await page.route('**/object-storage/history', async route => {
    reads++; expect(route.request().method()).toBe('GET');
    await route.fulfill({ json: { schemaVersion: 'sodpub-object-storage-history-1', total: 2, truncated: false,
      attempts: ['completed', 'uncertain'].map((status, i) => ({ attemptId: 'attempt-' + i, status,
        timestamp: '2026-10-07T12:00:00Z', bucket: 'fixture', prefix: 'shared/job/attempt-' + i + '/',
        uploadedObjects: i ? 1 : 2, totalObjects: 2, pendingPath: i ? 'metadata.ttl' : null })) } });
  });
  await page.route('**/object-storage/export', () => { throw new Error('Reading history must not export'); });
  await page.goto('/');
  await page.getByRole('button', { name: 'Assistent schließen', exact: true }).click();
  const panel = page.getByRole('region', { name: 'Object storage export history', exact: true });
  await expect(panel).toBeVisible(); expect(reads).toBe(0);
  await panel.getByRole('button', { name: 'Load export history', exact: true }).click();
  await expect(panel.getByText('Confirmed / selected files: 1 / 2', { exact: true })).toBeVisible();
  await panel.getByText('Export evidence', { exact: true }).last().click();
  await expect(panel.getByText('metadata.ttl', { exact: true })).toBeVisible();
  await page.reload(); await page.getByRole('button', { name: 'Assistent schließen', exact: true }).click();
  await panel.getByRole('button', { name: 'Load export history', exact: true }).click();
  await expect(panel.getByText('Confirmed / selected files: 1 / 2', { exact: true })).toBeVisible();
  expect(reads).toBe(2);
});
