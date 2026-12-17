import { test, expect, type Page, type APIRequestContext } from '@playwright/test';

const api = 'http://127.0.0.1:18080/api/jobs';
const headers = { Authorization: 'Bearer sodpub-browser-test-token', 'x-sodpub-role': 'data-steward,operator' };
async function setup(page: Page, request: APIRequestContext, locale = 'de') {
  const create = async (title: string, name: string) => {
    const response = await request.post(api, { headers, multipart: { title, file: { name, mimeType: 'text/csv', buffer: Buffer.from('id,name\n001,Alice\n') } } });
    expect(response.status()).toBe(201); return (await response.json()).jobId as string;
  };
  const first = await create('Verkehrsdaten 2026', 'verkehr-2026.csv');
  const reviewed = await request.post(api + '/' + first + '/review', { headers, data: { acceptAll: true } });
  expect(reviewed.ok(), await reviewed.text()).toBeTruthy();
  await expect.poll(async () => (await (await request.get(api + '/' + first, { headers })).json()).status).toBe('completed');
  const second = await create('Bevölkerungsdaten 2026', 'bevoelkerung-2026.csv');
  await expect.poll(async () => (await (await request.get(api + '/' + second, { headers })).json()).status).toBe('awaiting_review');
  await page.addInitScript(({ first, locale }) => {
    localStorage.setItem('sodpub-active-job', first); localStorage.setItem('sodpub-language', locale);
    localStorage.setItem('sodpub-workbench-mode', 'steward'); localStorage.setItem('sodpub-color-mode', locale === 'de' ? 'light' : 'dark');
  }, { first, locale });
  await page.goto('/'); await page.getByRole('button', { name: /Assistent schlie/, exact: false }).click();
  return { first, second };
}

test('compact access, visible dataset context, styled draft controls and a sidebar that stays in the viewport', async ({ page, request }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { first, second } = await setup(page, request);
  const access = page.getByRole('region', { name: 'Zugang / Access', exact: true });
  await expect(access.locator('details')).not.toHaveAttribute('open');
  expect((await access.boundingBox())!.height).toBeLessThan(60);
  await access.locator('summary').click();
  await expect(access.locator('input[type="password"]')).toBeVisible();
  await access.locator('summary').click(); await expect(access.locator('input[type="password"]')).not.toBeVisible();
  const banner = page.locator('.currentJobBanner');
  await expect(banner).toContainText(first); await expect(banner).toContainText('verkehr-2026.csv');
  await expect(banner.getByRole('status')).toHaveText('Abgeschlossen');
  await page.screenshot({ path: testInfo.outputPath('workbench-desktop-light.png') });
  const hero = page.locator('.hero');
  await page.evaluate(() => window.scrollTo(0, 1800));
  await expect.poll(async () => Math.abs((await hero.boundingBox())!.y - 24)).toBeLessThan(2);
  expect((await hero.boundingBox())!.height).toBeLessThanOrEqual(853);
  expect((await page.locator('.mainContent').boundingBox())!.x).toBeGreaterThan((await hero.boundingBox())!.x + (await hero.boundingBox())!.width);
  await page.screenshot({ path: testInfo.outputPath('workbench-sidebar-scrolled.png') });
  const draft = page.locator('#workbench-draft-metadata');
  await draft.locator(':scope > summary').click();
  const refresh = draft.getByRole('button', { name: 'Serverstand prüfen', exact: true });
  const download = draft.getByRole('button', { name: 'Aktuelle Eingaben als JSON laden', exact: true });
  await expect(refresh).toBeVisible(); await expect(download).toBeVisible();
  expect(await refresh.evaluate(element => getComputedStyle(element).backgroundImage)).not.toBe('none');
  for (const button of [refresh, download]) {
    expect(await button.evaluate(element => parseFloat(getComputedStyle(element).borderRadius))).toBeGreaterThanOrEqual(10);
    expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
  await draft.screenshot({ path: testInfo.outputPath('workbench-draft-actions.png') });
  await page.locator('.jobItem').filter({ hasText: 'Bevölkerungsdaten 2026' }).click();
  await expect(banner).toContainText(second); await expect(banner).toContainText('bevoelkerung-2026.csv');
  await expect(banner.getByRole('status')).toHaveText('Review erforderlich');
  await expect(page.locator('.jobItem[aria-pressed="true"]')).toContainText('Bevölkerungsdaten 2026');
});

test('service status closes next to refresh during a pending check and mobile content stays reachable', async ({ page, request }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await setup(page, request, 'en');
  const banner = page.locator('.currentJobBanner');
  await expect(banner.getByRole('status')).toHaveText('Completed');
  await expect(page.locator('.hero')).toHaveCSS('position', 'relative');
  await testInfo.attach('mobile-layout-metrics.json', { contentType: 'application/json', body: JSON.stringify(await page.evaluate(() => ({
    viewport: window.innerWidth, document: document.documentElement.scrollWidth,
    overflow: [...document.querySelectorAll('body *')].map(element => {
      const bounds = element.getBoundingClientRect(), style = getComputedStyle(element);
      return { tag: element.tagName, class: element.className, right: Math.round(bounds.right), width: Math.round(bounds.width), minWidth: style.minWidth };
    }).filter(bounds => bounds.right > window.innerWidth + 1).sort((a, b) => b.width - a.width).slice(0, 15)
  })), null, 2) });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('workbench-mobile-dark.png') });
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/api/ops/services', async route => { await gate; await route.continue().catch(() => undefined); });
  try {
    const toggle = page.getByRole('button', { name: 'Service status', exact: true });
    await toggle.click();
    const dashboard = page.getByRole('region', { name: 'Service status', exact: true });
    const close = dashboard.getByRole('button', { name: 'Close', exact: true });
    await expect(dashboard.getByRole('button', { name: 'Checking …', exact: true })).toBeDisabled();
    await expect(close).toBeEnabled(); await close.click();
    await expect(dashboard).toHaveCount(0); await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toBeFocused();
  } finally { release(); }
});

test('service status opened from the sticky sidebar stays reachable after deep scrolling', async ({ page, request }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  const { first } = await setup(page, request);
  await page.evaluate(() => window.scrollTo(0, 2200));
  const toggle = page.getByRole('button', { name: 'Service-Status', exact: true });
  await expect(toggle).toBeInViewport();
  await toggle.click();
  const dashboard = page.getByRole('region', { name: 'Service-Status', exact: true });
  const heading = dashboard.getByRole('heading', { name: 'Service-Status', exact: true });
  await expect(heading).toBeFocused();
  await expect(heading).toBeInViewport();
  const close = dashboard.getByRole('button', { name: 'Schließen', exact: true });
  await expect(close).toBeInViewport();
  await close.focus();
  await page.keyboard.press('Enter');
  await expect(dashboard).toHaveCount(0);
  await expect(toggle).toBeFocused();
  await expect(toggle).toBeInViewport();
  await expect(page.locator('.currentJobBanner')).toContainText(first);
});

test('compact access stays expanded for required sign-in and preserves the selected dataset after login', async ({ page, request }) => {
  const { first } = await setup(page, request);
  const access = page.getByRole('region', { name: 'Zugang / Access', exact: true });
  await access.locator('summary').focus();
  await page.keyboard.press('Enter');
  await access.getByRole('button', { name: 'Abmelden / Sign out', exact: true }).click();
  await expect(page.getByRole('main')).toHaveCount(0);
  await expect(access.locator('details')).toHaveAttribute('open');
  const key = access.getByLabel('Persönlicher Schlüssel / Access key', { exact: true });
  await expect(key).toBeVisible();
  await key.fill('invalid-browser-test-key');
  await access.getByRole('button', { name: 'Anmelden / Sign in', exact: true }).click();
  await expect(access.getByRole('alert')).toContainText('Zugang nicht bestätigt');
  await expect(key).toBeVisible();
  await key.fill('sodpub-browser-test-token');
  await access.getByRole('button', { name: 'Anmelden / Sign in', exact: true }).click();
  await expect(page.locator('.currentJobBanner')).toContainText(first);
  await expect(access.locator('details')).not.toHaveAttribute('open');
  await expect(key).toHaveValue('');
  expect((await access.boundingBox())!.height).toBeLessThan(60);
});
