import { expect, test } from '@playwright/test';

test('unavailable access configuration explains the API problem without asking for a key and can be retried', async ({ page }) => {
  let offline = true;
  await page.route('**/api/auth/config', route => offline ? route.abort('connectionrefused') : route.continue());
  await page.goto('/');
  const access = page.getByRole('region', { name: 'Zugang / Access', exact: true });
  await expect(access.getByRole('alert')).toContainText('Die SODPUB-API ist nicht erreichbar');
  await expect(access.locator('input[type="password"]')).toHaveCount(0);
  await expect(access.getByRole('button', { name: 'Anmelden / Sign in', exact: true })).toHaveCount(0);
  await expect(page.getByRole('main')).toHaveCount(0);
  offline = false;
  await access.getByRole('button', { name: 'Erneut laden / Reload', exact: true }).click();
  await expect(page.getByRole('main')).toBeVisible();
  await expect(access.locator('details')).not.toHaveAttribute('open');
  await expect(access.getByRole('alert')).toHaveCount(0);
});

for (const invalid of ['frontend HTML', 'unsupported mode'] as const) {
  test(`invalid access configuration (${invalid}) keeps workbench and key entry closed`, async ({ page }) => {
    await page.route('**/api/auth/config', route => invalid === 'frontend HTML'
      ? route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Frontend</title>' })
      : route.fulfill({ json: { mode: 'invalid-mode' } }));
    await page.goto('/');
    const access = page.getByRole('region', { name: 'Zugang / Access', exact: true });
    await expect(access.getByRole('alert')).toContainText('Die SODPUB-API ist nicht erreichbar');
    await expect(access.locator('input[type="password"]')).toHaveCount(0);
    await expect(page.getByRole('main')).toHaveCount(0);
    await expect(access.getByRole('button', { name: 'Erneut laden / Reload', exact: true })).toBeEnabled();
  });
}

test('local session failure remains retryable without a key and opens the workbench after recovery', async ({ page }) => {
  let offline = true;
  await page.route('**/api/auth/config', route => route.fulfill({ json: { mode: 'local' } }));
  await page.route('**/api/auth/session', route => offline
    ? route.fulfill({ status: 503, json: { error: 'temporarily unavailable' } })
    : route.fulfill({ json: { schemaVersion: 'sodpub-auth-session-1', mode: 'local', principal: null, roles: [], reviewerPolicy: { requireVerified: false, distinctReviewers: false } } }));
  await page.goto('/');
  const access = page.getByRole('region', { name: 'Zugang / Access', exact: true });
  await expect(access.getByRole('alert')).toContainText('Die SODPUB-API ist nicht erreichbar');
  await expect(access.locator('input[type="password"]')).toHaveCount(0);
  await expect(page.getByRole('main')).toHaveCount(0);
  offline = false;
  await access.getByRole('button', { name: 'Erneut laden / Reload', exact: true }).click();
  await expect(page.getByRole('main')).toBeVisible();
  await expect(access.locator('.identityMode')).toHaveText('Lokal / Local');
  await expect(access.locator('input[type="password"]')).toHaveCount(0);
});

test('shared-token session outage is distinct from a rejected key and retry restores the session', async ({ page }) => {
  let offline = true;
  await page.route('**/api/auth/session', route => offline
    ? route.fulfill({ status: 503, json: { error: 'temporarily unavailable' } })
    : route.continue());
  await page.goto('/');
  const access = page.getByRole('region', { name: 'Zugang / Access', exact: true });
  await expect(access.getByRole('alert')).toContainText('Die SODPUB-API ist nicht erreichbar');
  await expect(access.getByRole('alert')).not.toContainText('Zugang nicht bestätigt');
  await expect(access.locator('input[type="password"]')).toBeVisible();
  await expect(page.getByRole('main')).toHaveCount(0);
  offline = false;
  await access.getByRole('button', { name: 'Erneut laden / Reload', exact: true }).click();
  await expect(page.getByRole('main')).toBeVisible();
  await expect(access.getByRole('alert')).toHaveCount(0);
  await expect(access.locator('details')).not.toHaveAttribute('open');
});
