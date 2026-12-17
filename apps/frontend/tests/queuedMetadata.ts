import { expect, type Page, type Locator } from '@playwright/test';

export async function queueMetadataValidation(page: Page, editor: Locator, conforms = true) {
  const acceptedResponse = page.waitForResponse(response => response.url().endsWith('/operations') && response.request().method() === 'POST');
  await editor.getByRole('button', { name: 'Gespeicherte Metadaten prüfen', exact: true }).click();
  const accepted = await acceptedResponse; expect(accepted.status()).toBe(202); const operation = await accepted.json();
  expect(operation.record.kind).toBe('metadata-validation');
  const headers = { Authorization: 'Bearer sodpub-browser-test-token', 'x-sodpub-role': 'data-steward,operator' };
  await expect.poll(async () => (await (await page.request.get(accepted.url() + '/' + operation.record.operationId, { headers })).json()).record.phase, { timeout: 30_000 }).toBe('succeeded');
  const outcome = await (await page.request.get(accepted.url() + '/' + operation.record.operationId, { headers })).json();
  expect(outcome.record.result.metadataConforms).toBe(conforms);
  await expect(editor.getByTestId('official-dcat-status')).toContainText(conforms ? 'Prüfung bestanden' : 'Befunde vorhanden');
}
