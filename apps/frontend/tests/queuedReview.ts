import { expect, type Page } from '@playwright/test';

/** The browser requests asynchronous packaging; wait for its result before reading artifacts. */
export async function completeReview(page: Page, jobId: string, submit: () => Promise<unknown>) {
  const base = `http://127.0.0.1:18080/api/jobs/${jobId}`;
  const acceptedResponse = page.waitForResponse(response => response.url() === base + '/review' && response.request().method() === 'POST');
  await submit();
  const accepted = await acceptedResponse;
  expect(accepted.status()).toBe(202);
  const headers = { Authorization: 'Bearer sodpub-browser-test-token', 'x-sodpub-role': 'data-steward,operator' };
  await expect.poll(async () => (await (await page.request.get(base, { headers })).json()).status, { timeout: 90_000 }).toBe('completed');
  await expect(page.getByText('Review gespeichert. Die dokumentierten Entscheidungen sind schreibgeschützt.')).toBeVisible();
  return accepted;
}
