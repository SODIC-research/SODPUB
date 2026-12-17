import { test, expect, type APIRequestContext, type Page } from '@playwright/test';
import { createHash } from 'node:crypto';
import { inspectPortableRdfCollection } from '../../../packages/core/dist/index.js';

const jobsUrl = 'http://127.0.0.1:18080/api/jobs';
const headers = { Authorization: 'Bearer sodpub-browser-test-token', 'x-sodpub-role': 'data-steward,operator' };
async function fixture(request: APIRequestContext) {
  const post = async (url: string, data: unknown) => {
    const response = await request.post(url, { headers, data }); expect(response.ok(), await response.text()).toBeTruthy(); return response.json();
  };
  const jobs: { jobId: string; base: string; revision?: string; receiptSha256?: string }[] = [];
  for (const title of ['Multi-anchor Alpha', 'Multi-anchor Beta']) {
    const response = await request.post(jobsUrl, { headers, multipart: { title, file: { name: 'source.csv', mimeType: 'text/csv', buffer: Buffer.from('id,ref\none,one\n') } } });
    expect(response.status()).toBe(201); const jobId = (await response.json()).jobId, base = jobsUrl + '/' + jobId;
    await post(base + '/review', { acceptAll: true });
    const source = { baseIRI: 'https://example.test/', turtle: '@prefix owl: <http://www.w3.org/2002/07/owl#>. @prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#>. <Record> a owl:Class. <link> a owl:ObjectProperty; rdfs:domain <Record>; rdfs:range <Record>.' };
    const ontology = await post(base + '/ontologies/preview', source);
    await post(base + '/ontologies/import', { ...source, importId: ontology.importId, sourceName: 'record.ttl', actor: 'Fixture importer', confirmed: true });
    const definition = { columnIndex: 0, iriPrefix: 'https://example.test/jobs/' + jobId + '/', classIRI: 'https://example.test/Record', ontologyImportId: ontology.importId };
    const preview = await post(base + '/row-subject-model/preview', definition);
    await post(base + '/row-subject-model/save', { ...definition, revision: preview.revision, actor: 'Fixture reviewer', rationale: 'Independently reviewed identity', confirmed: true });
    const options = await (await request.get(base + '/row-subject-model/relations', { headers })).json();
    const relation = { revision: options.revision, columnIndex: 1, propertyIRI: 'https://example.test/link' };
    const checked = await post(base + '/row-subject-model/check-relation', relation);
    await post(base + '/row-subject-model/review-relation', { ...relation, assessmentRevision: checked.assessmentRevision, action: 'accepted', actor: 'Fixture reviewer', rationale: 'Reviewed local relationship', confirmed: true });
    jobs.push({ jobId, base });
  }
  for (const [index, job] of jobs.entries()) {
    const selection = { jobIds: jobs.map(item => item.jobId).sort() };
    const preview = await post(job.base + '/composed-rdf/preview', selection);
    const retained = await post(job.base + '/composed-rdf/exports', { ...selection, revision: preview.revision, actor: 'Original anchor producer ' + index,
      rationale: 'Preserve independent anchor context', confirmed: true });
    job.revision = retained.entry.revision; job.receiptSha256 = retained.entry.receiptSha256;
  }
  return jobs;
}
async function open(page: Page, jobs: Awaited<ReturnType<typeof fixture>>) {
  await page.addInitScript(id => { localStorage.setItem('sodpub-language', 'en'); localStorage.setItem('sodpub-workbench-mode', 'steward'); localStorage.setItem('sodpub-active-job', id); }, jobs[0].jobId);
  await page.route('**/api/jobs', async route => {
    const response = await route.fetch(); await route.fulfill({ response, json: (await response.json()).filter((job: { jobId: string }) => jobs.some(item => item.jobId === job.jobId)) });
  });
  await page.goto('/'); await page.getByRole('button', { name: 'Assistent schließen', exact: true }).click();
  await page.getByRole('button', { name: 'Inspect RDF package locally', exact: true }).click();
  await page.locator('.multiAnchorCollectionTools > summary').click();
  const collection = page.getByRole('region', { name: 'RDF collection across datasets', exact: true });
  for (const job of jobs) await collection.getByRole('combobox', { name: 'Add dataset', exact: true }).selectOption(job.jobId);
  return collection;
}

test('multi-anchor collection selects real histories, checks a pinned download and inspects both original contexts offline', async ({ page, request }, testInfo) => {
  const jobs = await fixture(request), collection = await open(page, jobs);
  await collection.getByRole('button', { name: 'Read retained revisions', exact: true }).click();
  for (const job of jobs) await collection.getByRole('checkbox', { name: new RegExp(job.revision!) }).check();
  const confirm = collection.getByRole('checkbox', { name: /^I want exactly these historical revisions across/ });
  await confirm.check();
  const downloadEvent = page.waitForEvent('download');
  await collection.getByRole('button', { name: 'Download checked cross-dataset collection', exact: true }).click();
  const download = await downloadEvent; expect(await download.failure()).toBeNull(); expect(download.suggestedFilename()).toMatch(/^sodpub-rdf-multi-anchor-.*\.zip$/);
  const stream = await download.createReadStream(), chunks: Buffer[] = []; for await (const chunk of stream!) chunks.push(Buffer.from(chunk)); const bytes = Buffer.concat(chunks);
  const report = await inspectPortableRdfCollection(bytes, value => createHash('sha256').update(value).digest('hex'));
  expect(report.schemaVersion).toBe('sodpub-rdf-multi-anchor-collection-inspection-1');
  expect(report.members.map(member => member.jobId).sort()).toEqual(jobs.map(job => job.jobId).sort());
  await expect(confirm).not.toBeChecked(); await expect(page.locator('.currentJobBanner')).toContainText(jobs[0].jobId);
  await collection.screenshot({ path: testInfo.outputPath('multi-anchor-desktop.png') });
  await page.locator('.multiAnchorCollectionTools > summary').click();
  const inspector = page.getByRole('region', { name: 'Inspect RDF package locally', exact: true });
  await inspector.getByRole('checkbox', { name: 'Inspect a collection of multiple RDF revisions', exact: true }).check();
  let uploads = 0; page.on('request', r => { if (r.method() === 'POST' && !r.url().endsWith('/api/user-statistics/events')) uploads++; });
  await inspector.getByLabel('Local RDF package', { exact: true }).setInputFiles({ name: 'multi-anchor.zip', mimeType: 'application/zip', buffer: bytes });
  await inspector.getByRole('button', { name: 'Inspect package', exact: true }).click();
  await expect(inspector.getByRole('status')).toContainText('The collection and every included RDF package passed technical inspection');
  for (const [index, job] of jobs.entries()) { await expect(inspector).toContainText(job.jobId); await expect(inspector).toContainText('Original anchor producer ' + index); }
  expect(uploads).toBe(0);
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await inspector.screenshot({ path: testInfo.outputPath('multi-anchor-inspection-mobile.png') });
  await inspector.getByText('Optional: compare independently retained checksums', { exact: true }).click();
  await inspector.getByLabel('Expected ZIP package SHA-256', { exact: true }).fill('0'.repeat(64));
  await inspector.getByRole('button', { name: 'Inspect package', exact: true }).click();
  await expect(inspector.getByRole('alert')).toContainText('does not match the package');
  await expect(inspector.getByRole('button', { name: 'Save inspection report as JSON', exact: true })).toHaveCount(0);
});

test('multi-anchor history failures stay unknown; denied access clears selections and cancelled reads cannot return late', async ({ page, request }) => {
  const jobs = await fixture(request), collection = await open(page, jobs);
  await page.setViewportSize({ width: 390, height: 844 });
  let mode: 'wrong-job' | 'denied' | 'stopped' = 'wrong-job', release!: () => void;
  let gate = new Promise<void>(resolve => { release = resolve; });
  await page.route(jobs[1].base + '/composed-rdf/exports', async route => {
    if (mode !== 'wrong-job') await gate;
    if (mode === 'denied') { await route.fulfill({ status: 403, json: { error: 'denied' } }).catch(() => undefined); return; }
    const response = await route.fetch(), data = await response.json();
    if (mode === 'wrong-job') data.jobId = jobs[0].jobId;
    await route.fulfill({ response, json: data }).catch(() => undefined);
  });
  const load = collection.getByRole('button', { name: 'Read retained revisions', exact: true });
  try {
    await load.click();
    await expect(collection.getByRole('status')).toContainText('History unreadable; state unknown');
    await collection.getByRole('checkbox', { name: new RegExp(jobs[0].revision!) }).check();
    await expect(collection.getByRole('checkbox', { name: /^I want exactly these/ })).toBeDisabled();
    mode = 'denied'; await load.click();
    await expect(collection.locator('[data-anchor-job-id]')).toHaveCount(1);
    release();
    await expect(collection.getByRole('alert')).toContainText('Earlier results and selections were discarded');
    await expect(collection.locator('[data-anchor-job-id]')).toHaveCount(0);
    mode = 'stopped'; gate = new Promise<void>(resolve => { release = resolve; });
    await load.click(); await expect(collection.locator('[data-anchor-job-id]')).toHaveCount(1);
    await collection.getByRole('button', { name: 'Cancel inspection', exact: true }).click();
    release();
    await expect(collection.getByRole('status')).toContainText('Checking ended or was cancelled');
    await expect(collection.locator('[data-anchor-job-id]')).toHaveCount(1);
    await expect(collection.getByRole('checkbox', { name: new RegExp(jobs[1].revision!) })).toHaveCount(0);
    expect(await collection.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    const overflow = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('body *')]
      .filter(element => element.getBoundingClientRect().right > innerWidth + 1 && element.getBoundingClientRect().width > 0)
      .slice(0, 10).map(element => ({ tag: element.tagName, type: element.getAttribute('type'), id: element.id,
        parent: element.parentElement?.className, right: element.getBoundingClientRect().right })));
    expect(overflow).toEqual([]);
  } finally { release(); }
});

async function retentionForm(page: Page, jobs: Awaited<ReturnType<typeof fixture>>) {
  const collection = await open(page, jobs);
  await collection.getByRole('button', { name: 'Read retained revisions', exact: true }).click();
  for (const job of jobs) await collection.getByRole('checkbox', { name: new RegExp(job.revision!) }).check();
  const retention = collection.locator('.rdfCollectionRetention'); await retention.locator(':scope > summary').click();
  await retention.getByRole('button', { name: 'Check retention preview', exact: true }).click();
  await retention.getByRole('textbox', { name: 'Collection name', exact: true }).fill('Retained multi-anchor browser collection');
  await retention.getByRole('textbox', { name: 'Responsible person', exact: true }).fill('Collection browser curator');
  await retention.getByRole('textbox', { name: 'Rationale', exact: true }).fill('Keep original packages independently of mutable jobs');
  return retention;
}

test('retained collection joins explicit selection, guarded naming, durable history and worker-checked download', async ({ page, request }, testInfo) => {
  const jobs = await fixture(request), retention = await retentionForm(page, jobs);
  page.once('dialog', dialog => dialog.dismiss());
  await page.getByRole('button', { name: 'Inspect RDF package locally', exact: true }).click();
  await expect(retention.getByRole('textbox', { name: 'Collection name', exact: true })).toHaveValue('Retained multi-anchor browser collection');
  await retention.getByRole('checkbox', { name: /^I confirm retaining this exact checked collection/ }).check();
  const submitted = page.waitForResponse(response => response.url().endsWith('/api/rdf-collections') && response.request().method() === 'POST');
  await retention.getByRole('button', { name: 'Retain collection', exact: true }).click();
  const result = await (await submitted).json(); expect(result.schemaVersion).toBe('sodpub-rdf-collection-retained-1');
  await expect(retention).toContainText('The collection and its receipt are retained');
  await expect(retention).toContainText(result.receipt.collectionId);
  await page.locator('.multiAnchorCollectionTools > summary').click();
  await page.locator('.retainedCollectionTools > summary').click();
  const library = page.getByRole('region', { name: 'Retained RDF collections', exact: true });
  await library.getByRole('button', { name: 'Check complete collection history', exact: true }).click();
  await library.locator('li').filter({ hasText: result.receipt.collectionId }).getByRole('button', { name: 'Check collection and receipt', exact: true }).click();
  const detail = library.locator('[data-collection-id="' + result.receipt.collectionId + '"]');
  await expect(detail).toContainText('Collection browser curator');
  const downloaded = page.waitForEvent('download'); await detail.getByRole('button', { name: 'Download checked retained collection', exact: true }).click();
  const download = await downloaded; expect(await download.failure()).toBeNull();
  const stream = await download.createReadStream(), chunks: Buffer[] = []; for await (const chunk of stream!) chunks.push(Buffer.from(chunk));
  const bytes = Buffer.concat(chunks); expect(createHash('sha256').update(bytes).digest('hex')).toBe(result.receipt.preview.collectionSha256);
  const inspected = await inspectPortableRdfCollection(bytes, value => createHash('sha256').update(value).digest('hex'));
  expect(inspected.members.map(member => member.entry.actor).sort()).toEqual(['Original anchor producer 0', 'Original anchor producer 1']);
  await library.screenshot({ path: testInfo.outputPath('retained-collection-desktop.png') });
  await page.setViewportSize({ width: 390, height: 844 });
  await detail.getByRole('button', { name: 'Download retention receipt as JSON', exact: true }).scrollIntoViewIfNeeded();
  const layout = await page.evaluate(() => ({ width: innerWidth, document: document.documentElement.scrollWidth }));
  expect(layout.document).toBeLessThanOrEqual(layout.width + 1);
  await page.screenshot({ path: testInfo.outputPath('retained-collection-mobile.png') });
  await page.unroute('**/api/jobs'); await page.route('**/api/jobs', route => route.fulfill({ json: [] }));
  await page.reload();
  const assistant = page.getByRole('button', { name: 'Assistent schließen', exact: true }); if (await assistant.isVisible()) await assistant.click();
  await page.getByRole('button', { name: 'Inspect RDF package locally', exact: true }).click(); await page.locator('.retainedCollectionTools > summary').click();
  await library.getByRole('button', { name: 'Check complete collection history', exact: true }).click();
  await expect(library.locator('li').filter({ hasText: result.receipt.collectionId })).toContainText('Retained multi-anchor browser collection');
});

test('unknown retention response survives reload and reconciles the exact account-scoped ID without resubmitting', async ({ page, request }) => {
  const jobs = await fixture(request); let submissions = 0, collectionId = '';
  await page.route('**/api/rdf-collections', async route => {
    if (route.request().method() !== 'POST') { await route.continue(); return; }
    submissions++; collectionId = route.request().postDataJSON().collectionId;
    const response = await route.fetch(); expect(response.status()).toBe(200); await route.abort('failed');
  });
  const retention = await retentionForm(page, jobs);
  await retention.getByRole('checkbox', { name: /^I confirm retaining this exact checked collection/ }).check();
  await retention.getByRole('button', { name: 'Retain collection', exact: true }).click();
  await expect(retention).toContainText('This retention attempt is unconfirmed');
  await expect(retention.getByRole('alert')).toContainText('The current state could not be confirmed'); expect(submissions).toBe(1);
  page.once('dialog', dialog => dialog.accept()); await page.reload();
  const assistant = page.getByRole('button', { name: 'Assistent schließen', exact: true }); if (await assistant.isVisible()) await assistant.click();
  await page.getByRole('button', { name: 'Inspect RDF package locally', exact: true }).click();
  await page.locator('.multiAnchorCollectionTools > summary').click();
  const restored = page.locator('.rdfCollectionRetention'); await restored.locator(':scope > summary').click();
  await expect(restored).toContainText(collectionId);
  await restored.getByRole('button', { name: 'Look up attempt without writing', exact: true }).click();
  await expect(restored).toContainText('The existing collection exactly matches the saved request'); expect(submissions).toBe(1);
  expect(await page.evaluate(() => Object.keys(sessionStorage).filter(key => key.startsWith('sodpub-rdf-collection-intent-1:')).map(key => sessionStorage.getItem(key)))).toEqual([]);
});

test('retained library clears stale observations on denial and preserves failed history as unknown', async ({ page, request }) => {
  const jobs = await fixture(request), retention = await retentionForm(page, jobs);
  await retention.getByRole('checkbox', { name: /^I confirm retaining this exact checked collection/ }).check();
  await retention.getByRole('button', { name: 'Retain collection', exact: true }).click(); await expect(retention).toContainText('The collection and its receipt are retained');
  await page.locator('.multiAnchorCollectionTools > summary').click(); await page.locator('.retainedCollectionTools > summary').click();
  const library = page.getByRole('region', { name: 'Retained RDF collections', exact: true });
  const load = library.getByRole('button', { name: 'Check complete collection history', exact: true }); await load.click();
  await expect(library.getByRole('heading', { name: 'Retained multi-anchor browser collection' }).first()).toBeVisible();
  let denied = false;
  await page.route('**/api/rdf-collections', async route => { await route.fulfill({ status: denied ? 403 : 503, json: { error: 'Synthetic history failure' } }); });
  await load.click(); await expect(library.getByRole('alert')).toContainText('The current state could not be confirmed');
  await expect(library).not.toContainText('This check found no collections');
  denied = true; await load.click(); await expect(library.getByRole('alert')).toContainText('Access is unconfirmed');
  await expect(library.getByRole('heading', { name: 'Retained multi-anchor browser collection' })).toHaveCount(0);
});

test('the shared selector retains two single-anchor revisions without changing the original portable format', async ({ page, request }) => {
  const jobs = await fixture(request), anchor = jobs[0];
  const selection = { jobIds: jobs.map(job => job.jobId).sort(), policy: { closedLocalTargets: true } };
  const previewResponse = await request.post(anchor.base + '/composed-rdf/preview', { headers, data: selection });
  expect(previewResponse.ok()).toBeTruthy(); const preview = await previewResponse.json(); expect(preview.report.exportable).toBe(true);
  const retainedResponse = await request.post(anchor.base + '/composed-rdf/exports', { headers, data: { ...selection, revision: preview.revision,
    actor: 'Second revision producer', rationale: 'Preserve a separately confirmed closure rule', confirmed: true } });
  expect(retainedResponse.ok(), await retainedResponse.text()).toBeTruthy();
  const second = await retainedResponse.json(); expect(second.entry.revision).not.toBe(anchor.revision);
  const collection = await open(page, [anchor]);
  await collection.getByRole('button', { name: 'Read retained revisions', exact: true }).click();
  for (const revision of [anchor.revision!, second.entry.revision]) await collection.getByRole('checkbox', { name: new RegExp(revision) }).check();
  await expect(collection.getByRole('button', { name: 'Download checked cross-dataset collection', exact: true })).toBeDisabled();
  const retention = collection.locator('.rdfCollectionRetention'); await retention.locator(':scope > summary').click();
  await retention.getByRole('button', { name: 'Check retention preview', exact: true }).click();
  await retention.getByRole('textbox', { name: 'Collection name', exact: true }).fill('Single-anchor retained browser collection');
  await retention.getByRole('textbox', { name: 'Responsible person', exact: true }).fill('Single-anchor curator');
  await retention.getByRole('textbox', { name: 'Rationale', exact: true }).fill('Preserve two independent original revisions');
  await retention.getByRole('checkbox', { name: /^I confirm retaining this exact checked collection/ }).check();
  const response = page.waitForResponse(value => value.url().endsWith('/api/rdf-collections') && value.request().method() === 'POST');
  await retention.getByRole('button', { name: 'Retain collection', exact: true }).click();
  const result = await (await response).json(); expect(result.receipt.preview.format).toBe('sodpub-rdf-collection-1');
  expect(result.receipt.preview.entries.map((entry: { jobId: string }) => entry.jobId)).toEqual([anchor.jobId, anchor.jobId]);
  await expect(retention).toContainText('The collection and its receipt are retained');
  await page.locator('.multiAnchorCollectionTools > summary').click(); await page.locator('.retainedCollectionTools > summary').click();
  const library = page.getByRole('region', { name: 'Retained RDF collections', exact: true });
  await library.getByRole('button', { name: 'Check complete collection history', exact: true }).click();
  await library.locator('li').filter({ hasText: result.receipt.collectionId }).getByRole('button', { name: 'Check collection and receipt', exact: true }).click();
  const downloaded = page.waitForEvent('download'); await library.getByRole('button', { name: 'Download checked retained collection', exact: true }).click();
  const download = await downloaded, stream = await download.createReadStream(), chunks: Buffer[] = [];
  for await (const chunk of stream!) chunks.push(Buffer.from(chunk));
  const inspected = await inspectPortableRdfCollection(Buffer.concat(chunks), value => createHash('sha256').update(value).digest('hex'));
  expect(inspected.manifest.schemaVersion).toBe('sodpub-rdf-collection-1');
  expect(inspected.members.map(member => member.entry.actor).sort()).toEqual(['Original anchor producer 0', 'Second revision producer']);
});

test('complete-attempt UI shows original evidence and renews exact confirmation after an invalid response', async ({ page, request }) => {
  const jobs = await fixture(request), base = 'http://127.0.0.1:18080/api/rdf-collections';
  const previewResponse = await request.post(base + '/preview', { headers, data: { entries: jobs.map(job => ({ jobId: job.jobId, revision: job.revision, receiptSha256: job.receiptSha256 })) } });
  expect(previewResponse.ok()).toBeTruthy(); const preview = await previewResponse.json();
  const response = await request.post(base, { headers, data: { collectionId: crypto.randomUUID(), entries: preview.entries,
    previewRevision: preview.revision, title: 'Complete-attempt protocol fixture', actor: 'Original collection curator',
    rationale: 'Original retention rationale', confirmed: true } });
  expect(response.ok()).toBeTruthy(); const result = await response.json(), id = result.receipt.collectionId;
  // Only the history/attempt presentation is a protocol fixture. Functional API tests
  // independently perform the actual partial-directory rename. No user/test files are moved here.
  await page.route(base, route => route.fulfill({ json: { schemaVersion: 'sodpub-rdf-collection-history-1',
    observedAt: new Date().toISOString(), limit: 20, entries: [], incomplete: [id] } }));
  await page.route(base + '/' + id + '/attempt', route => route.fulfill({ json: { schemaVersion: 'sodpub-rdf-collection-attempt-1', collectionId: id,
    state: 'partial-complete', detail: { schemaVersion: 'sodpub-rdf-collection-detail-1', receipt: result.receipt, receiptSha256: result.receiptSha256 } } }));
  let finalizations = 0;
  await page.route(base + '/' + id + '/finalize', async route => {
    finalizations++; const intent = route.request().postDataJSON();
    expect(intent).toEqual({ actor: 'Recovery reviewer', rationale: 'Confirm the displayed complete attempt', confirmed: true,
      receiptSha256: result.receiptSha256, requestSha256: result.receipt.requestSha256 });
    if (finalizations === 1) await route.fulfill({ json: { ...result, receiptSha256: '0'.repeat(64) } });
    else { const confirmed = await route.fetch(); await route.fulfill({ response: confirmed }); }
  });
  await open(page, jobs); await page.locator('.multiAnchorCollectionTools > summary').click(); await page.locator('.retainedCollectionTools > summary').click();
  const library = page.getByRole('region', { name: 'Retained RDF collections', exact: true });
  await library.getByRole('button', { name: 'Check complete collection history', exact: true }).click();
  await library.getByRole('button', { name: 'Inspect existing attempt', exact: true }).click();
  await expect(library).toContainText('Existing attempt fully checked; explicit finalization is available');
  for (const text of [result.receipt.title, result.receipt.actor, result.receipt.rationale, result.receiptSha256, result.receipt.preview.collectionSha256]) await expect(library).toContainText(text);
  const finalize = library.getByRole('button', { name: 'Finalize existing attempt', exact: true }); await expect(finalize).toBeDisabled();
  await library.getByRole('textbox', { name: 'Responsible person', exact: true }).fill('Recovery reviewer');
  await library.getByRole('textbox', { name: 'Rationale', exact: true }).fill('Confirm the displayed complete attempt');
  page.once('dialog', dialog => dialog.dismiss()); await page.getByRole('button', { name: 'Inspect RDF package locally', exact: true }).click();
  await expect(finalize).toBeVisible();
  const confirm = library.getByRole('checkbox', { name: /^I confirm finalizing exactly/ }); await confirm.check(); await finalize.click();
  await expect(library.getByRole('alert')).toContainText('The current state could not be confirmed');
  await expect(confirm).not.toBeChecked(); await expect(finalize).toBeDisabled(); expect(finalizations).toBe(1);
  await confirm.check(); await finalize.click(); await expect(library).toContainText('The existing retention attempt is finalized');
  await expect(library.locator('[data-collection-id="' + id + '"]')).toContainText('Original collection curator');
  await expect(library.getByRole('textbox', { name: 'Responsible person', exact: true })).toHaveCount(0); expect(finalizations).toBe(2);
});
