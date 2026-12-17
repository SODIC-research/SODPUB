import { test, expect, type Page, type APIRequestContext } from '@playwright/test';

const api = 'http://127.0.0.1:18080';
const headers = { Authorization: 'Bearer sodpub-browser-test-token', 'x-sodpub-role': 'data-steward,operator' };
async function setup(page: Page, request: APIRequestContext, csv = 'id,name\n1,Alice\n') {
  await page.addInitScript(() => { localStorage.setItem('sodpub-language', 'de'); localStorage.setItem('sodpub-workbench-mode', 'steward'); });
  const created = await request.post(api + '/api/jobs', { headers, multipart: {
    title: 'Editor recovery fixture', file: { name: 'draft.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) }
  } });
  expect(created.status()).toBe(201);
  const job = api + '/api/jobs/' + (await created.json()).jobId;
  expect((await request.post(job + '/review', { headers, data: { acceptAll: true } })).status()).toBe(200);
  await page.goto('/');
  await page.getByRole('button', { name: 'Assistent schließen', exact: true }).click();
  return job;
}
async function reload(page: Page) {
  page.once('dialog', dialog => dialog.accept());
  await page.reload();
  await page.getByRole('button', { name: 'Assistent schließen', exact: true }).click();
}
for (const kind of ['metadata', 'mapping'] as const) {
  const heading = kind === 'metadata' ? 'Publikationsmetadaten und offizielle DCAT-Prüfung' : 'Spalten mit Vokabularen verknüpfen';
  const field = kind === 'metadata' ? 'Titel' : 'Zuordnung für Spalte 1';
  const actor = kind === 'metadata' ? 'Bearbeitet von' : 'Zuordnung geprüft von';
  const rationale = kind === 'metadata' ? 'Begründung der Änderung' : 'Begründung der Zuordnung';
  const save = kind === 'metadata' ? 'Entwurf speichern' : 'Zuordnungen übernehmen';
  const endpoint = kind === 'metadata' ? '/publication-metadata/update' : '/semantic-mappings';
  const value = kind === 'metadata' ? 'Recovered title' : 'dcterms:identifier';
  async function edit(page: Page) {
    const editor = page.getByRole('article', { name: heading, exact: true });
    if (kind === 'metadata') await editor.getByLabel(field, { exact: true }).fill(value);
    else await editor.getByLabel(field, { exact: true }).selectOption(value);
    await editor.getByLabel(actor, { exact: true }).fill('recovery-reviewer');
    await editor.getByLabel(rationale, { exact: true }).fill('Independent explicit recovery test');
    await editor.getByRole('checkbox').check();
    return editor;
  }
  test(`${kind} draft restores inputs without restoring confirmation, then clears on save`, async ({ page, request }) => {
    const job = await setup(page, request);
    const editor = await edit(page);
    await reload(page);
    await expect(editor.getByRole('button', { name: save, exact: true })).toBeDisabled();
    await editor.getByRole('button', { name: 'Lokalen Entwurf wiederherstellen', exact: true }).click();
    await expect(editor.getByLabel(field, { exact: true })).toHaveValue(value);
    await expect(editor.getByLabel(actor, { exact: true })).toHaveValue('recovery-reviewer');
    await expect(editor.getByLabel(rationale, { exact: true })).toHaveValue('Independent explicit recovery test');
    await expect(editor.getByRole('checkbox')).not.toBeChecked();
    const remote = await (await request.get(job + (kind === 'metadata' ? '/publication-metadata' : '/semantic-mappings'), { headers })).json();
    if (kind === 'metadata') expect(remote.draft.title).toBe('Editor recovery fixture');
    else expect(remote.decisions[0].decision).toBe('pending');
    await editor.getByRole('checkbox').check();
    const saved = page.waitForResponse(r => r.url() === job + endpoint && r.request().method() === 'POST');
    await editor.getByRole('button', { name: save, exact: true }).click();
    expect((await saved).status()).toBe(200);
    await expect.poll(() => page.evaluate(({ kind, job }) => sessionStorage.getItem(`sodpub-editor-draft-v1:${JSON.stringify([kind, job])}`), { kind, job })).toBeNull();
    await page.reload();
    await expect(editor.getByLabel(field, { exact: true })).toHaveValue(value);
    await expect(editor.getByRole('button', { name: 'Lokalen Entwurf wiederherstellen', exact: true })).toHaveCount(0);
  });
  for (const fault of ['revision', 'corrupt', 'shape']) {
    test(`${kind} draft rejects ${fault} copies and allows explicit deletion`, async ({ page, request }) => {
      const job = await setup(page, request);
      const editor = await edit(page);
      if (fault === 'revision') {
        const current = await (await request.get(job + '/publication-metadata', { headers })).json();
        expect((await request.post(job + '/publication-metadata/update', { headers, data: {
          draftRevision: current.draftRevision, description: 'Changed remotely', actor: 'other-reviewer', rationale: 'Revision conflict fixture'
        } })).status()).toBe(200);
      } else await page.evaluate(({ kind, job, fault }) => {
        const key = `sodpub-editor-draft-v1:${JSON.stringify([kind, job])}`;
        if (fault === 'corrupt') { sessionStorage.setItem(key, '{'); return; }
        const copy = JSON.parse(sessionStorage.getItem(key)!);
        if (kind === 'metadata') copy.data.form.title = 17;
        else copy.data.decisions[0].termId = 'unknown:property';
        sessionStorage.setItem(key, JSON.stringify(copy));
      }, { kind, job, fault });
      await reload(page);
      await expect(editor.getByRole('alert').filter({ hasText: 'anderen Versionsstand' })).toBeVisible();
      await expect(editor.getByRole('button', { name: 'Lokalen Entwurf wiederherstellen', exact: true })).toHaveCount(0);
      await expect(editor.getByLabel(field, { exact: true })).toBeDisabled();
      page.once('dialog', dialog => dialog.accept());
      await editor.getByRole('button', { name: 'Lokalen Entwurf löschen und zurücksetzen', exact: true }).click();
      await expect(editor.getByLabel(field, { exact: true })).toBeEnabled();
      await expect(editor.getByLabel(field, { exact: true })).not.toHaveValue(value);
    });
  }
}

test('editor storage failure preserves input and reports missing recovery', async ({ page, request }) => {
  await page.addInitScript(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) {
      if (key.startsWith('sodpub-editor-draft-v1:')) throw new DOMException('Quota fixture', 'QuotaExceededError');
      return original.call(this, key, value);
    };
  });
  await setup(page, request);
  const editor = page.getByRole('article', { name: 'Publikationsmetadaten und offizielle DCAT-Prüfung', exact: true });
  await editor.getByLabel('Titel', { exact: true }).fill('Still editable');
  await expect(editor.getByRole('alert').filter({ hasText: 'nicht gespeichert oder entfernt' })).toBeVisible();
  await expect(editor.getByLabel('Titel', { exact: true })).toHaveValue('Still editable');
});


test('text datatype choices restore with postal mapping and reset assignments on type changes', async ({ page, request }) => {
  const job = await setup(page, request, 'id,plz\n00123,01234\n');
  const editor = page.getByRole('article', { name: 'Spalten mit Vokabularen verknüpfen', exact: true });
  const type = editor.getByLabel('Datentyp für Spalte 2', { exact: false });
  const property = editor.getByLabel('Zuordnung für Spalte 2', { exact: true });
  await expect(property.locator('option[value="schema:postalCode"]')).toHaveCount(0);
  await type.selectOption('string');
  await property.selectOption('schema:postalCode');
  await editor.getByLabel('Zuordnung geprüft von', { exact: true }).fill('datatype-reviewer');
  await editor.getByLabel('Begründung der Zuordnung', { exact: true }).fill('Postal codes are text');
  await reload(page);
  await editor.getByRole('button', { name: 'Lokalen Entwurf wiederherstellen', exact: true }).click();
  await expect(type).toHaveValue('string');
  await expect(property).toHaveValue('schema:postalCode');
  await expect(editor.getByRole('checkbox')).not.toBeChecked();
  await type.selectOption('automatic');
  await expect(property).toHaveValue('pending');
  await expect(property.locator('option[value="schema:postalCode"]')).toHaveCount(0);
  await type.selectOption('string');
  await property.selectOption('schema:postalCode');
  await editor.getByRole('checkbox').check();
  const response = page.waitForResponse(r => r.url() === job + '/semantic-mappings' && r.request().method() === 'POST');
  await editor.getByRole('button', { name: 'Zuordnungen übernehmen', exact: true }).click();
  expect((await response).status()).toBe(200);
  const saved = await (await request.get(job + '/semantic-mappings', { headers })).json();
  expect(saved.datatypeOverrides).toEqual([null, 'string']);
  expect(saved.decisions[1].termId).toBe('schema:postalCode');
  await expect(type).toHaveValue('string');
});
