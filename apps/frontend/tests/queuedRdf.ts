import { expect, type Locator, type Page } from '@playwright/test';

/** Exercise real queue acceptance and completion; acceptance alone is not export success. */
export async function queueRdfExport(page: Page, rdf: Locator) {
  await rdf.getByLabel('Rationale for control or outcome inspection', { exact: true }).fill('Explicit browser verification of the displayed RDF revision');
  await rdf.getByRole('checkbox').check();
  const response = page.waitForResponse(response => response.url().endsWith('/operations') && response.request().method() === 'POST');
  await rdf.getByRole('button', { name: 'Queue confirmed RDF export', exact: true }).click();
  const accepted = await response;
  expect(accepted.status()).toBe(202);
  const request = await accepted.json(), headers = { Authorization: 'Bearer sodpub-browser-test-token', 'x-sodpub-role': 'data-steward,operator' };
  await expect.poll(async () => {
    const observed = await page.request.get(accepted.url() + '/' + request.record.operationId, { headers });
    expect(observed.ok()).toBeTruthy(); return (await observed.json()).record.phase;
  }, { timeout: 30_000 }).toBe('succeeded');
  const result = await (await page.request.get(accepted.url() + '/' + request.record.operationId, { headers })).json();
  expect(result.record.result.rdf.revision).toBe(request.record.input.rdf.revision);
  await rdf.getByRole('button', { name: 'Load retained RDF exports', exact: true }).click();
  await expect(rdf.locator('[data-rdf-revision]')).not.toHaveCount(0);
}
