import { test, expect, type APIRequestContext } from '@playwright/test';

const headers = { Authorization: 'Bearer sodpub-browser-test-token', 'x-sodpub-role': 'data-steward,operator' };
async function fixture(request: APIRequestContext, count = 2) {
  const api = 'http://127.0.0.1:18080/api/jobs';
  const post = async (base: string, route: string, data: unknown) => {
    const response = await request.post(base + route, { headers, data }); expect(response.ok(), await response.text()).toBeTruthy(); return response.json();
  };
  async function create(title: string) {
    const created = await request.post(api, { headers, multipart: { title, file: { name: 'records.csv', mimeType: 'text/csv', buffer: Buffer.from('id,ref\none,one\n') } } });
    expect(created.status()).toBe(201); const id = (await created.json()).jobId, base = api + '/' + id;
    await post(base, '/review', { acceptAll: true });
    const source = { baseIRI: 'https://example.test/', turtle: '@prefix owl: <http://www.w3.org/2002/07/owl#>. @prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#>. <Record> a owl:Class. <link> a owl:ObjectProperty; rdfs:domain <Record>; rdfs:range <Record>.' };
    const ontology = await post(base, '/ontologies/preview', source);
    await post(base, '/ontologies/import', { ...source, importId: ontology.importId, sourceName: 'fixture.ttl', actor: 'Importer', confirmed: true });
    const definition = { columnIndex: 0, iriPrefix: 'https://example.test/jobs/' + id + '/', classIRI: 'https://example.test/Record', ontologyImportId: ontology.importId };
    const preview = await post(base, '/row-subject-model/preview', definition);
    await post(base, '/row-subject-model/save', { ...definition, revision: preview.revision, actor: 'Reviewer', rationale: 'Reviewed identity', confirmed: true });
    const options = await (await request.get(base + '/row-subject-model/relations', { headers })).json();
    const relation = { revision: options.revision, columnIndex: 1, propertyIRI: 'https://example.test/link' };
    const checked = await post(base, '/row-subject-model/check-relation', relation);
    await post(base, '/row-subject-model/review-relation', { ...relation, assessmentRevision: checked.assessmentRevision, action: 'accepted', actor: 'Reviewer', rationale: 'Reviewed local relationship', confirmed: true });
    return { id, base };
  }
  const a = await create('Browser composition A'), b = await create('Browser composition B'), jobs = [a, b];
  for (let i = 2; i < count; i++) jobs.push(await create('Browser composition ' + (i + 1)));
  for (let i = 0; i < jobs.length - 1; i++) {
    const source = jobs[i], target = jobs[i + 1];
    const options = await post(source.base, '/target-relations/options', { targetJobId: target.id });
    const relation = { targetJobId: target.id, revision: options.revision, columnIndex: 1, propertyIRI: 'https://example.test/link' };
    const checked = await post(source.base, '/target-relations/check', relation);
    await post(source.base, '/target-relations/review', { ...relation, assessmentRevision: checked.assessmentRevision, action: 'accepted', actor: 'Reviewer', rationale: 'Reviewed target', confirmed: true });
  }
  return { a, b, jobs };
}

test('plan dependency scope, explicitly queue retention, download and inspect the historical package locally', async ({ page, request }) => {
  test.setTimeout(120_000);
  const { a, b } = await fixture(request);
  await page.addInitScript(({ jobId }) => { localStorage.setItem('sodpub-language', 'en'); localStorage.setItem('sodpub-workbench-mode', 'steward'); localStorage.setItem('sodpub-active-job', jobId); }, { jobId: a.id });
  await page.goto('/'); await page.getByRole('button', { name: 'Assistent schließen', exact: true }).click();
  const editor = page.getByRole('article', { name: 'Compose RDF from multiple datasets', exact: true });
  const planner = editor.getByRole('region', { name: 'Plan dataset dependencies', exact: true });
  await planner.getByRole('button', { name: 'Inspect dependencies of this selection', exact: true }).click();
  await expect(planner).toContainText(b.id);
  await planner.getByRole('button', { name: 'Apply complete scope to selection', exact: true }).click();
  await expect(editor.getByRole('combobox')).toHaveValue(b.id);
  await editor.getByRole('checkbox', { name: 'Include every recursively linked local dataset', exact: true }).check();
  await editor.getByRole('button', { name: 'Inspect composition', exact: true }).click();
  await editor.getByLabel('Export reviewed by', { exact: true }).fill('Browser package producer');
  await editor.getByLabel('Rationale for control or outcome inspection', { exact: true }).fill('Browser verification of reviewed composition');
  await editor.getByRole('checkbox', { name: /^I want exactly this selection/ }).check();
  const acceptance = page.waitForResponse(response => response.url() === a.base + '/operations' && response.request().method() === 'POST');
  await editor.getByRole('button', { name: 'Queue checked retention', exact: true }).click();
  const accepted = await acceptance; expect(accepted.status()).toBe(202); const operation = await accepted.json();
  await expect.poll(async () => (await (await request.get(a.base + '/operations/' + operation.record.operationId, { headers })).json()).record.phase).toBe('succeeded');
  await editor.getByRole('button', { name: 'Load retained revisions', exact: true }).click();
  const downloadEvent = page.waitForEvent('download');
  await editor.getByRole('button', { name: 'Download and inspect RDF package', exact: true }).click();
  const download = await downloadEvent; expect(await download.failure()).toBeNull(); expect(download.suggestedFilename()).toMatch(/\.zip$/);
  const stream = await download.createReadStream(); const chunks: Buffer[] = []; for await (const chunk of stream!) chunks.push(Buffer.from(chunk)); const bytes = Buffer.concat(chunks);
  await page.getByRole('button', { name: 'Inspect RDF package locally', exact: true }).click();
  const inspector = page.getByRole('region', { name: 'Inspect RDF package locally', exact: true });
  // Ordinary click telemetry is independent of the inspector; no other POST may upload package contents.
  let uploads = 0; page.on('request', request => { if (request.method() === 'POST' && !request.url().endsWith('/api/user-statistics/events')) uploads++; });
  await inspector.getByLabel('Local RDF package', { exact: true }).setInputFiles({ name: 'composition.zip', mimeType: 'application/zip', buffer: bytes });
  await inspector.getByRole('button', { name: 'Inspect package', exact: true }).click();
  await expect(inspector.getByRole('status')).toContainText('Technical package inspection completed');
  await expect(inspector).toContainText('Browser package producer'); expect(uploads).toBe(0);
  await expect(inspector).toContainText('Complete local target selection was required and satisfied in the retained context');
  await inspector.getByText('Optional: compare independently retained checksums', { exact: true }).click();
  await inspector.getByLabel('Expected ZIP package SHA-256', { exact: true }).fill('0'.repeat(64));
  await inspector.getByRole('button', { name: 'Inspect package', exact: true }).click();
  await expect(inspector.getByRole('alert')).toContainText('does not match the package');
  await expect(inspector.getByRole('button', { name: 'Save inspection report as JSON', exact: true })).toHaveCount(0);
});

test('required local closure blocks partial selection and the planner applies all five sources without stale confirmation', async ({ page, request }) => {
  const { a, b, jobs } = await fixture(request, 5);
  await page.addInitScript(({ jobId }) => { localStorage.setItem('sodpub-language', 'en'); localStorage.setItem('sodpub-workbench-mode', 'steward'); localStorage.setItem('sodpub-active-job', jobId); }, { jobId: a.id });
  await page.goto('/'); await page.getByRole('button', { name: /Assistent schlie/, exact: false }).click();
  const editor = page.getByRole('article', { name: 'Compose RDF from multiple datasets', exact: true });
  await editor.getByRole('button', { name: 'Load completed datasets', exact: true }).click();
  await expect(editor.getByRole('combobox').getByRole('option', { name: new RegExp(b.id) })).toHaveCount(1);
  await editor.getByRole('combobox').selectOption(b.id);
  const closedRule = editor.getByRole('checkbox', { name: 'Include every recursively linked local dataset', exact: true });
  await closedRule.check();
  await editor.getByRole('button', { name: 'Inspect composition', exact: true }).click();
  await expect(editor).toContainText('The required local target selection is incomplete');
  await expect(editor.getByRole('button', { name: 'Download checked composition as N-Quads', exact: true })).toBeDisabled();
  await expect(editor.getByRole('button', { name: 'Queue checked retention', exact: true })).toBeDisabled();
  const planner = editor.getByRole('region', { name: 'Plan dataset dependencies', exact: true });
  await planner.getByRole('button', { name: 'Inspect dependencies of this selection', exact: true }).click();
  await expect(planner).toContainText(jobs.at(-1)!.id);
  await planner.getByRole('button', { name: 'Apply complete scope to selection', exact: true }).click();
  await expect(editor.getByRole('combobox')).toHaveCount(4);
  await expect(closedRule).toBeChecked();
  await expect(editor.getByText('The required local target selection is incomplete', { exact: false })).toHaveCount(0);
  await editor.getByRole('button', { name: 'Inspect composition', exact: true }).click();
  await expect(editor).toContainText('The selection includes every local target of its sources and is therefore recursively closed');
  for (const job of jobs) await expect(editor).toContainText('urn:sodpub:graph:job:' + job.id);
  const confirm = editor.getByRole('checkbox', { name: /^I reviewed the selection, provenance graphs/ });
  await confirm.check();
  const downloadEvent = page.waitForEvent('download');
  await editor.getByRole('button', { name: 'Download checked composition as N-Quads', exact: true }).click();
  const download = await downloadEvent; expect(await download.failure()).toBeNull();
  const stream = await download.createReadStream(), chunks: Buffer[] = []; for await (const chunk of stream!) chunks.push(Buffer.from(chunk));
  const output = Buffer.concat(chunks).toString('utf8');
  for (const job of jobs) expect(output).toContain('urn:sodpub:graph:job:' + job.id);
  await closedRule.uncheck();
  await expect(confirm).toHaveCount(0);
  await expect(editor.getByText('The selection includes every local target of its sources and is therefore recursively closed', { exact: false })).toHaveCount(0);
});

test('select retained revisions, download the checked collection and inspect each original package locally', async ({ page, request }) => {
  const { a, b } = await fixture(request), entries: { revision: string; receiptSha256: string }[] = [];
  for (const [index, policy] of [{}, { closedLocalTargets: true }].entries()) {
    const selection = { jobIds: [a.id, b.id].sort(), policy };
    const response = await request.post(a.base + '/composed-rdf/preview', { headers, data: selection }); expect(response.ok(), await response.text()).toBeTruthy();
    const preview = await response.json();
    const saved = await request.post(a.base + '/composed-rdf/exports', { headers, data: { ...selection, revision: preview.revision, confirmed: true,
      actor: 'Collection producer ' + (index + 1), rationale: 'Retain independently reviewed historical policy' } });
    expect(saved.ok(), await saved.text()).toBeTruthy(); entries.push((await saved.json()).entry);
  }
  await page.addInitScript(({ jobId }) => { localStorage.setItem('sodpub-language', 'en'); localStorage.setItem('sodpub-workbench-mode', 'steward'); localStorage.setItem('sodpub-active-job', jobId); }, { jobId: a.id });
  await page.goto('/'); await page.getByRole('button', { name: /Assistent schlie/, exact: false }).click();
  const editor = page.getByRole('article', { name: 'Compose RDF from multiple datasets', exact: true });
  await editor.getByRole('button', { name: 'Load retained revisions', exact: true }).click();
  const collection = editor.getByRole('region', { name: 'Preserve multiple retained RDF revisions', exact: true });
  await expect(collection.getByRole('button', { name: 'Download checked revision collection', exact: true })).toBeDisabled();
  for (const entry of entries) await collection.getByRole('checkbox', { name: new RegExp(entry.revision) }).check();
  await collection.getByRole('checkbox', { name: /^I want exactly these historical revisions/ }).check();
  const downloadEvent = page.waitForEvent('download');
  await collection.getByRole('button', { name: 'Download checked revision collection', exact: true }).click();
  const download = await downloadEvent; expect(await download.failure()).toBeNull(); expect(download.suggestedFilename()).toMatch(/^sodpub-rdf-collection-.*\.zip$/);
  const stream = await download.createReadStream(), chunks: Buffer[] = []; for await (const chunk of stream!) chunks.push(Buffer.from(chunk)); const bytes = Buffer.concat(chunks);
  await expect(collection.getByRole('checkbox', { name: /^I want exactly these historical revisions/ })).not.toBeChecked();
  await page.getByRole('button', { name: 'Inspect RDF package locally', exact: true }).click();
  const inspector = page.getByRole('region', { name: 'Inspect RDF package locally', exact: true });
  await inspector.getByRole('checkbox', { name: 'Inspect a collection of multiple RDF revisions', exact: true }).check();
  let uploads = 0; page.on('request', request => { if (request.method() === 'POST' && !request.url().endsWith('/api/user-statistics/events')) uploads++; });
  await inspector.getByLabel('Local RDF package', { exact: true }).setInputFiles({ name: 'revisions.zip', mimeType: 'application/zip', buffer: bytes });
  await inspector.getByRole('button', { name: 'Inspect package', exact: true }).click();
  await expect(inspector.getByRole('status')).toContainText('The collection and every included RDF package passed technical inspection');
  for (const entry of entries) await expect(inspector).toContainText(entry.revision);
  await expect(inspector).toContainText('Collection producer 1'); await expect(inspector).toContainText('Collection producer 2'); expect(uploads).toBe(0);
  await inspector.getByText('Optional: compare independently retained checksums', { exact: true }).click();
  await inspector.getByLabel('Expected ZIP package SHA-256', { exact: true }).fill('0'.repeat(64));
  await inspector.getByRole('button', { name: 'Inspect package', exact: true }).click();
  await expect(inspector.getByRole('alert')).toContainText('does not match the package');
  await expect(inspector.getByRole('button', { name: 'Save inspection report as JSON', exact: true })).toHaveCount(0);
});

test('local package inspection rejects malformed input without uploading it', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('sodpub-language', 'en'));
  await page.goto('/'); await page.getByRole('button', { name: 'Assistent schließen', exact: true }).click();
  await page.getByRole('button', { name: 'Inspect RDF package locally', exact: true }).click();
  const inspector = page.getByRole('region', { name: 'Inspect RDF package locally', exact: true });
  await inspector.getByLabel('Local RDF package', { exact: true }).setInputFiles({ name: 'invalid.zip', mimeType: 'application/zip', buffer: Buffer.from('not a ZIP') });
  await inspector.getByRole('button', { name: 'Inspect package', exact: true }).click();
  await expect(inspector.getByRole('alert')).toBeVisible();
  await expect(inspector.getByRole('button', { name: 'Save inspection report as JSON', exact: true })).toHaveCount(0);
});
