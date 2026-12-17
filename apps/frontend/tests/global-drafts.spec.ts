import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { METADATA_DRAFT_FIELDS } from '../../../packages/core/dist/index.js';

const api = 'http://127.0.0.1:18080/api/jobs';
const headers = { Authorization: 'Bearer sodpub-browser-test-token', 'x-sodpub-role': 'data-steward,operator' };
async function create(request: APIRequestContext, title: string, saved = true, complete = true) {
  const response = await request.post(api, { headers, multipart: { title, file: { name: title + '.csv', mimeType: 'text/csv', buffer: Buffer.from('id,name\n001,Alice\n') } } });
  expect(response.status()).toBe(201);
  const id = (await response.json()).jobId as string, base = api + '/' + id;
  if (!complete) {
    await expect.poll(async () => (await (await request.get(base, { headers })).json()).status).toBe('awaiting_review');
    return id;
  }
  expect((await request.post(base + '/review', { headers, data: { acceptAll: true } })).ok()).toBeTruthy();
  await expect.poll(async () => (await (await request.get(base, { headers })).json()).status).toBe('completed');
  if (saved) {
    const current = await (await request.get(base + '/drafts/metadata', { headers })).json();
    const result = await request.put(base + '/drafts/metadata', { headers: { ...headers, 'If-Match': '"' + current.revision + '"' }, data: {
      requestId: randomUUID(), contextRevision: current.context.revision,
      data: { form: Object.fromEntries(METADATA_DRAFT_FIELDS.map(field => [field, field === 'title' ? 'Unfinished ' + title : ''])), actor: '', rationale: 'Unfinished fixture input' }
    } });
    expect(result.status(), await result.text()).toBe(200);
  }
  return id;
}
async function setup(page: Page, request: APIRequestContext, awaitingReview = false) {
  const first = await create(request, 'Draft Alpha'), second = await create(request, 'Draft Beta', !awaitingReview, !awaitingReview);
  await page.route('**/api/jobs', async route => {
    const response = await route.fetch();
    await route.fulfill({ response, json: (await response.json()).filter((job: { jobId: string }) => [first, second].includes(job.jobId)) });
  });
  await page.addInitScript(id => {
    localStorage.setItem('sodpub-active-job', id); localStorage.setItem('sodpub-language', 'de');
    localStorage.setItem('sodpub-workbench-mode', 'steward'); localStorage.setItem('sodpub-color-mode', 'light');
  }, first);
  await page.goto('/'); await page.getByRole('button', { name: 'Assistent schließen', exact: true }).click();
  await expect(page.locator('.currentJobBanner')).toContainText(first);
  return { first, second };
}
const openOverview = async (page: Page) => {
  await page.getByRole('button', { name: 'Arbeitsübersicht', exact: true }).click();
  return page.getByRole('region', { name: 'Datensätze und offene Arbeit', exact: true });
};

test('saved work across datasets opens a delayed editor without applying a checkpoint or changing metadata', async ({ page, request }, testInfo) => {
  const { first, second } = await setup(page, request);
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route(api + '/' + second + '/publication-metadata', async route => { await gate; await route.continue().catch(() => undefined); });
  const writes: string[] = [];
  page.on('request', r => { if (r.url().includes('/api/jobs/') && !['GET', 'HEAD'].includes(r.method())) writes.push(r.url()); });
  try {
    const overview = await openOverview(page);
    await expect(overview.locator('.globalDraftCard')).toHaveCount(2);
    await expect(overview.locator(`[data-job-id="${first}"]`)).toContainText('1 gespeicherte Entwürfe');
    const target = overview.locator(`[data-job-id="${second}"]`);
    await expect(target).toContainText('1 gespeicherte Entwürfe');
    await overview.screenshot({ path: testInfo.outputPath('saved-work-desktop.png') });
    await target.getByRole('button', { name: 'Entwurf im Editor prüfen', exact: true }).click();
    await expect(page.locator('.currentJobBanner')).toContainText(second);
    await expect(overview).toHaveCount(0);
    await expect(page.locator('#workbench-draft-metadata')).toHaveAttribute('open');
    await expect(page.getByRole('article', { name: 'Publikationsmetadaten und offizielle DCAT-Prüfung', exact: true }).getByLabel('Titel', { exact: true })).toHaveCount(0);
    release();
    const draft = page.locator('#workbench-draft-metadata');
    await expect(draft).toHaveAttribute('open');
    await expect(draft.locator(':scope > summary')).toBeFocused();
    const editor = page.getByRole('article', { name: 'Publikationsmetadaten und offizielle DCAT-Prüfung', exact: true });
    await expect(editor.getByLabel('Titel', { exact: true })).toHaveValue('Draft Beta');
    await expect(draft.getByRole('button', { name: 'Serverentwurf in den Editor übernehmen', exact: true })).toBeDisabled();
    expect(writes).toEqual([]);
    const metadata = await (await request.get(api + '/' + second + '/publication-metadata', { headers })).json();
    expect(metadata.draft.title).toBe('Draft Beta');
  } finally { release(); }
});

test('cancelled cross-dataset resumption preserves unfinished current inputs and the chosen dataset', async ({ page, request }) => {
  const { first, second } = await setup(page, request);
  const editor = page.getByRole('article', { name: 'Publikationsmetadaten und offizielle DCAT-Prüfung', exact: true });
  await editor.getByLabel('Titel', { exact: true }).fill('Still editing Alpha');
  const overview = await openOverview(page);
  const open = overview.locator(`[data-job-id="${second}"]`).getByRole('button', { name: 'Entwurf im Editor prüfen', exact: true });
  await expect(open).toBeVisible();
  let prompted = false;
  page.once('dialog', async dialog => { prompted = true; await dialog.dismiss(); });
  await open.click();
  expect(prompted).toBe(true);
  await expect(overview.getByRole('status').filter({ hasText: 'Datensatzwechsel abgebrochen' })).toBeVisible();
  await expect(page.locator('.currentJobBanner')).toContainText(first);
  await expect(editor.getByLabel('Titel', { exact: true })).toHaveValue('Still editing Alpha');
  await overview.getByRole('button', { name: 'Schließen', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Arbeitsübersicht', exact: true })).toBeFocused();
  const metadata = await (await request.get(api + '/' + first + '/publication-metadata', { headers })).json();
  expect(metadata.draft.title).toBe('Draft Alpha');
});

test('paged saved-work search bounds requests, cancels pending reads and fits the mobile viewport', async ({ page, request }, testInfo) => {
  const templateId = await create(request, 'Empty template', false);
  const template = await (await request.get(api + '/' + templateId + '/drafts', { headers })).json();
  const jobs = Array.from({ length: 26 }, (_, i) => ({ jobId: randomUUID(), status: 'queued', title: `Synthetic dataset ${i}`, originalFileName: `dataset-${i}.csv`, createdAt: new Date(Date.UTC(2026, 9, 22) + i * 1000).toISOString() }));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => { localStorage.setItem('sodpub-language', 'en'); localStorage.setItem('sodpub-color-mode', 'dark'); });
  await page.route('**/api/jobs', route => route.fulfill({ json: jobs }));
  let scanning = false, release!: () => void;
  const requested: string[] = [], gate = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/api/jobs/*/drafts', async route => {
    const jobId = route.request().url().split('/').at(-2)!;
    if (scanning) { requested.push(jobId); await gate; }
    await route.fulfill({ json: { ...template, jobId } }).catch(() => undefined);
  });
  try {
    await page.goto('/'); await page.getByRole('button', { name: 'Assistent schließen', exact: true }).click();
    await expect(page.locator('.draftOverview > summary')).toContainText('0 saved drafts');
    scanning = true;
    await page.getByRole('button', { name: 'Work overview', exact: true }).click();
    const overview = page.getByRole('region', { name: 'Datasets and open work', exact: true });
    await expect(overview.locator('.globalDraftCard')).toHaveCount(20);
    await expect.poll(() => requested.length).toBe(3);
    await overview.getByRole('button', { name: 'Stop checking', exact: true }).click();
    await expect(overview.getByRole('status').filter({ hasText: 'Checking stopped' })).toBeVisible();
    release();
    await expect(overview.locator('.globalDraftCard').first()).toContainText('Not checked yet');
    await overview.getByRole('button', { name: 'Next page', exact: true }).click();
    await expect(overview.locator('.globalDraftCard')).toHaveCount(6);
    await expect(overview.locator('.globalDraftCard').filter({ hasText: '0 saved drafts' })).toHaveCount(6);
    expect(requested).toHaveLength(9);
    expect(await overview.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await overview.getByRole('heading', { name: 'Datasets and open work', exact: true }).scrollIntoViewIfNeeded();
    await page.screenshot({ path: testInfo.outputPath('saved-work-mobile-dark.png') });
    await overview.getByRole('searchbox', { name: 'Search datasets', exact: true }).fill('dataset 25');
    await overview.getByRole('button', { name: 'Search', exact: true }).click();
    await expect(overview.locator('.globalDraftCard')).toHaveCount(1);
    await expect(overview.locator('.globalDraftCard')).toContainText('Synthetic dataset 25');
    await expect(overview.locator('.globalDraftControls').first()).toContainText('Page 1 of 1');
  } finally { release(); }
});

test('saved-work search distinguishes unreadable and wrong-owner responses; access denial clears earlier observations', async ({ page, request }) => {
  const { first, second } = await setup(page, request);
  let mode: 'partial' | 'wrong-owner' | 'denied' = 'partial', release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/api/jobs/*/drafts', async route => {
    const id = route.request().url().split('/').at(-2);
    if (id === second && mode === 'partial') { await route.fulfill({ status: 503, json: { error: 'unavailable' } }); return; }
    if (id === second && mode === 'denied') { await gate; await route.fulfill({ status: 403, json: { error: 'denied' } }).catch(() => undefined); return; }
    const response = await route.fetch(), json = await response.json();
    if (id === first && mode === 'wrong-owner') json.owner = { scope: 'personal-account', id: randomUUID() };
    await route.fulfill({ response, json });
  });
  try {
    const overview = await openOverview(page), firstCard = overview.locator(`[data-job-id="${first}"]`), secondCard = overview.locator(`[data-job-id="${second}"]`);
    await expect(firstCard).toContainText('1 gespeicherte Entwürfe');
    await expect(secondCard).toContainText('Serverkopien nicht lesbar');
    await expect(secondCard).not.toContainText('Keine gespeicherten Eingaben');
    mode = 'wrong-owner';
    await overview.getByRole('button', { name: 'Diese Seite neu prüfen', exact: true }).click();
    await expect(firstCard).toContainText('Serverkopien nicht lesbar');
    await expect(secondCard).toContainText('1 gespeicherte Entwürfe');
    mode = 'denied';
    await overview.getByRole('button', { name: 'Diese Seite neu prüfen', exact: true }).click();
    await expect(firstCard).toContainText('1 gespeicherte Entwürfe');
    release();
    await expect(overview.getByRole('alert')).toContainText('Der Zugriff auf die Arbeitsstände ist nicht bestätigt');
    await expect(overview.locator('.globalDraftCard')).toHaveCount(0);
  } finally { release(); }
});

test('workflow overview connects real review and metadata steps to the correct job and focuses execution without writes', async ({ page, request }, testInfo) => {
  const { first, second } = await setup(page, request, true);
  const writes: string[] = [];
  page.on('request', r => { if (r.url().includes('/api/jobs/') && !['GET', 'HEAD'].includes(r.method())) writes.push(r.url()); });
  let overview = await openOverview(page);
  const completed = overview.locator(`[data-job-id="${first}"]`), review = overview.locator(`[data-job-id="${second}"]`);
  await expect(completed.getByRole('button', { name: 'Nächsten Schritt öffnen: Metadateneditor', exact: true })).toBeEnabled();
  await expect(review.getByRole('button', { name: 'Nächsten Schritt öffnen: Datenreview', exact: true })).toBeEnabled();
  await expect(overview.locator('.globalWorkflowCounts')).toContainText('2/2 Ablaufstände gelesen');
  await completed.locator('.globalWorkflowSteps > summary').click();
  await expect(completed.locator('.globalWorkflowSteps > ol > li')).toHaveCount(7);
  await expect(completed.locator('.globalWorkflowTargets > article')).toHaveCount(2);
  await expect(completed).toContainText('Das Portal wurde nicht abgefragt');
  await completed.screenshot({ path: testInfo.outputPath('workflow-overview-desktop.png') });
  await review.getByRole('button', { name: 'Nächsten Schritt öffnen: Datenreview', exact: true }).click();
  await expect(page.locator('.currentJobBanner')).toContainText(second);
  await expect(page.locator('.reviewEditor:visible')).toBeFocused();
  await expect(page.getByRole('tab', { name: 'Review', exact: true })).toHaveAttribute('aria-selected', 'true');
  overview = await openOverview(page);
  const current = overview.locator(`[data-job-id="${second}"]`);
  await current.locator('.globalWorkflowSteps > summary').click();
  await current.getByRole('button', { name: 'Öffnen: Ablaufsteuerung', exact: true }).click();
  await expect(page.locator(`.executionPanel[data-job-id="${second}"] h2`)).toBeFocused();
  overview = await openOverview(page);
  await overview.locator(`[data-job-id="${first}"]`).getByRole('button', { name: 'Nächsten Schritt öffnen: Metadateneditor', exact: true }).click();
  await expect(page.locator('.currentJobBanner')).toContainText(first);
  await expect(page.locator('#workflow-destination-metadata h3').first()).toBeFocused();
  await expect(page.getByRole('article', { name: 'Publikationsmetadaten und offizielle DCAT-Prüfung', exact: true }).getByLabel('Titel', { exact: true })).toHaveValue('Draft Alpha');
  expect(writes).toEqual([]);
});

test('workflow navigation honours unfinished input guards and a real paused job remains stopped', async ({ page, request }) => {
  const { first, second } = await setup(page, request, true);
  const execution = await (await request.get(api + '/' + second + '/execution', { headers })).json();
  expect(execution.control.canPause).toBe(true);
  const pause = await request.post(api + '/' + second + '/execution/pause', { headers, data: {
    confirmed: true, epoch: execution.control.epoch, controlRevision: execution.control.revision,
    actor: 'Synthetic workflow fixture', rationale: 'Verify stopped observation without resuming work'
  } });
  expect(pause.ok(), await pause.text()).toBeTruthy();
  await expect.poll(async () => (await (await request.get(api + '/' + second, { headers })).json()).status).toBe('paused');
  const editor = page.getByRole('article', { name: 'Publikationsmetadaten und offizielle DCAT-Prüfung', exact: true });
  await editor.getByLabel('Titel', { exact: true }).fill('Keep these local edits');
  const overview = await openOverview(page), target = overview.locator(`[data-job-id="${second}"]`);
  await expect(overview.locator('.globalWorkflowCounts')).toContainText('1 angehalten');
  await target.locator('.globalWorkflowSteps > summary').click();
  await expect(target.locator('.globalWorkflowSteps > ol > li[data-state="stopped"]')).toHaveCount(2);
  const writes: string[] = [];
  page.on('request', r => { if (r.url().includes('/api/jobs/') && !['GET', 'HEAD'].includes(r.method())) writes.push(r.url()); });
  page.once('dialog', dialog => dialog.dismiss());
  await target.getByRole('button', { name: 'Nächsten Schritt öffnen: Ablaufsteuerung', exact: true }).click();
  await expect(overview.getByRole('status').filter({ hasText: 'Datensatzwechsel abgebrochen' })).toBeVisible();
  await expect(page.locator('.currentJobBanner')).toContainText(first);
  await expect(editor.getByLabel('Titel', { exact: true })).toHaveValue('Keep these local edits');
  expect((await (await request.get(api + '/' + second, { headers })).json()).status).toBe('paused');
  expect(writes).toEqual([]);
});

test('workflow observations reject wrong jobs and oversized bodies independently of drafts; denial clears the page', async ({ page, request }) => {
  const { first, second } = await setup(page, request);
  let mode: 'wrong-job' | 'oversized' | 'partial' | 'denied' = 'wrong-job', release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/api/jobs/*/workflow', async route => {
    if (route.request().url().split('/').at(-2) !== second) { await route.continue(); return; }
    if (mode === 'partial') { await route.fulfill({ status: 503, json: { error: 'unavailable' } }); return; }
    if (mode === 'denied') { await gate; await route.fulfill({ status: 403, json: { error: 'denied' } }).catch(() => undefined); return; }
    const response = await route.fetch(), data = await response.json();
    if (mode === 'wrong-job') data.jobId = first;
    else data.extra = 'x'.repeat(270 * 1024);
    await route.fulfill({ response, json: data });
  });
  try {
    const overview = await openOverview(page), good = overview.locator(`[data-job-id="${first}"]`), bad = overview.locator(`[data-job-id="${second}"]`);
    const refresh = overview.getByRole('button', { name: 'Diese Seite neu prüfen', exact: true });
    for (const state of ['wrong-job', 'oversized', 'partial'] as const) {
      if (state !== 'wrong-job') { mode = state; await refresh.click(); }
      await expect(bad).toContainText('Ablaufstand nicht lesbar');
      await expect(bad).toContainText('1 gespeicherte Entwürfe');
      await expect(bad.getByRole('button', { name: /Nächsten Schritt öffnen/ })).toHaveCount(0);
      await expect(good.getByRole('button', { name: 'Nächsten Schritt öffnen: Metadateneditor', exact: true })).toBeEnabled();
      await expect(refresh).toBeEnabled();
    }
    mode = 'denied'; await refresh.click();
    await expect(good).toContainText('1 gespeicherte Entwürfe');
    release();
    await expect(overview.getByRole('alert')).toContainText('Die bisherigen Ergebnisse dieser Seite wurden verworfen');
    await expect(overview.locator('.globalDraftCard')).toHaveCount(0);
    await expect(overview.locator('.globalWorkflowCounts')).toContainText('0/2 Ablaufstände gelesen');
  } finally { release(); }
});

test('workflow and draft requests share a three-request queue; stop, paging and opt-out remain bounded on mobile', async ({ page, request }, testInfo) => {
  const templateId = await create(request, 'Workflow protocol template', false);
  const draft = await (await request.get(api + '/' + templateId + '/drafts', { headers })).json();
  const workflow = await (await request.get(api + '/' + templateId + '/workflow', { headers })).json();
  const jobs = Array.from({ length: 26 }, (_, index) => ({ jobId: randomUUID(), status: 'completed', title: `Workflow dataset ${index}`, originalFileName: `${index}.csv`, createdAt: new Date(Date.UTC(2026, 9, 22) + index * 1000).toISOString() }));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => { localStorage.setItem('sodpub-language', 'en'); localStorage.setItem('sodpub-color-mode', 'dark'); });
  await page.route('**/api/jobs', route => route.fulfill({ json: jobs }));
  let scanning = false, gated = true, release!: () => void;
  const requests: string[] = [], gate = new Promise<void>(resolve => { release = resolve; });
  await page.route(/\/api\/jobs\/[^/]+\/(drafts|workflow)$/, async route => {
    const parts = route.request().url().split('/'), kind = parts.at(-1)!, jobId = parts.at(-2)!;
    if (scanning) { requests.push(kind); if (gated) await gate; }
    await route.fulfill({ json: { ...(kind === 'drafts' ? draft : workflow), jobId } }).catch(() => undefined);
  });
  try {
    await page.goto('/'); await page.getByRole('button', { name: 'Assistent schließen', exact: true }).click();
    await expect(page.locator('.publicationWorkflow')).toContainText('Observed at');
    scanning = true;
    await page.getByRole('button', { name: 'Work overview', exact: true }).click();
    const overview = page.getByRole('region', { name: 'Datasets and open work', exact: true });
    await expect.poll(() => requests.length).toBe(3);
    expect(requests).toContain('workflow'); expect(requests).toContain('drafts');
    await overview.getByRole('button', { name: 'Stop checking', exact: true }).click();
    gated = false; release();
    await expect(overview.getByRole('status')).toContainText('Checking stopped');
    await expect(overview.locator('.globalWorkflowSummary')).toHaveCount(0);
    expect(requests).toHaveLength(3);
    await overview.getByRole('button', { name: 'Next page', exact: true }).click();
    await expect(overview.locator('.globalWorkflowSummary')).toHaveCount(6);
    await expect(overview.getByRole('button', { name: 'Check this page again', exact: true })).toBeEnabled();
    expect(requests).toHaveLength(15);
    const workflowRequests = requests.filter(kind => kind === 'workflow').length;
    await overview.getByRole('checkbox', { name: 'Include workflow status and next steps', exact: true }).uncheck();
    await expect(overview.locator('.globalWorkflowSummary')).toHaveCount(0);
    await expect(overview.getByRole('button', { name: 'Check this page again', exact: true })).toBeEnabled();
    expect(requests.filter(kind => kind === 'workflow')).toHaveLength(workflowRequests);
    await overview.getByRole('checkbox', { name: 'Include workflow status and next steps', exact: true }).check();
    await expect(overview.locator('.globalWorkflowSummary')).toHaveCount(6);
    const card = overview.locator('.globalDraftCard').first();
    await card.locator('.globalWorkflowSteps > summary').click();
    await expect(card.locator('.globalWorkflowSteps > ol > li')).toHaveCount(7);
    expect(await overview.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    const overflow = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('body *')]
      .filter(element => element.getBoundingClientRect().right > innerWidth + 1 && element.getBoundingClientRect().width > 0)
      .slice(0, 12).map(element => ({ tag: element.tagName, class: element.className, right: element.getBoundingClientRect().right, text: element.textContent?.slice(0, 90) })));
    expect(overflow).toEqual([]);
    await card.screenshot({ path: testInfo.outputPath('workflow-overview-mobile-dark.png') });
  } finally { release(); }
});
