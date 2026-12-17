import { completeReview } from './queuedReview.js';
import { queueMetadataValidation } from './queuedMetadata.js';
import { test, expect, type Page, type APIRequestContext } from "@playwright/test";
import { createHash } from "node:crypto";

const api = "http://127.0.0.1:18080";
const headers = { Authorization: "Bearer sodpub-browser-test-token", "x-sodpub-role": "data-steward,operator" };
const csv = 'Display Name,amount\n Alice ," 1,50 "\n';
const artifact = async (request: APIRequestContext, jobId: string, name: string) => {
  const response = await request.get(`${api}/api/jobs/${jobId}/artifacts/file`, { headers, params: { path: name } });
  expect(response.ok()).toBeTruthy();
  return response;
};
const upload = async (page: Page, contents = csv) => {
  await page.goto("/");
  const filename = `individual-review-${Date.now()}.csv`;
  await page.locator('#file-input').setInputFiles({ name: filename, mimeType: "text/csv", buffer: Buffer.from(contents) });
  const created = page.waitForResponse((response) => response.url() === `${api}/api/jobs` && response.request().method() === "POST");
  await page.getByRole("button", { name: /Upload.*starten|Start.*upload/i }).click();
  const response = await created;
  expect(response.status()).toBe(201);
  const job = await response.json();
  await expect.poll(async () => (await (await page.request.get(`${api}/api/jobs/${job.jobId}`, { headers })).json()).status,
    { timeout: 60_000 }).toBe('awaiting_review');
  await expect(page.locator('.jobItem.active')).toContainText(filename);
  await expect(page.getByRole("form", { name: "Änderungen einzeln prüfen" })).toBeVisible();
  await expect(page.getByText("Vorschläge werden geladen …")).toHaveCount(0);
  await page.getByRole("button", { name: "Assistent schließen", exact: true }).click();
  return job.jobId as string;
};

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("sodpub-language", "de");
    localStorage.setItem("sodpub-workbench-mode", "steward");
  });
});

test("timestamp reductions stay pending during bulk selection and retain individual decisions", async ({ page, request }) => {
  const contents = 'id,stamp,name\n001,2026-10-14T12:34:56.123400+02:00, Alice \n002,2026-10-15T09:00:00Z,Bob\n';
  const jobId = await upload(page, contents);
  const reductions = page.locator('.reviewSuggestion').filter({ hasText: 'value.normalize_datetime_to_date' });
  await expect(reductions).toHaveCount(2);
  await expect(reductions.first()).toContainText('Uhrzeit, Sekundenbruchteile');
  const bulk = page.getByRole('button', { name: 'Alle auswählen: annehmen' });
  const submit = page.getByRole('button', { name: 'Entscheidungen speichern und Review abschließen' });
  await bulk.click();
  await expect(reductions.locator('button[aria-pressed="true"]')).toHaveCount(0);
  await expect(submit).toBeDisabled();
  await reductions.first().getByRole('button', { name: 'Akzeptieren', exact: true }).click();
  await reductions.last().getByRole('button', { name: 'Ablehnen', exact: true }).click();
  await bulk.click();
  await expect(reductions.first().getByRole('button', { name: 'Akzeptieren', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(reductions.last().getByRole('button', { name: 'Ablehnen', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await completeReview(page, jobId, () => submit.click());
  await expect(submit).toHaveCount(0);
  expect(await (await artifact(request, jobId, 'improved/dataset_improved.csv')).text()).toBe(
    'id,stamp,name\n001,2026-10-14,Alice\n002,2026-10-15T09:00:00Z,Bob\n');
  await page.reload();
  await expect(reductions.first().getByRole('button', { name: 'Akzeptieren', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(reductions.last().getByRole('button', { name: 'Ablehnen', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test("review API bulk acceptance preserves timestamps and records the skipped reduction", async ({ request }) => {
  const created = await request.post(`${api}/api/jobs`, { headers, multipart: {
    file: { name: 'bulk-timestamp.csv', mimeType: 'text/csv', buffer: Buffer.from(
      'id,stamp,name\n001, 2026-10-14T12:34:56.123400+02:00 , Alice \n') }
  } });
  expect(created.status()).toBe(201);
  const { jobId } = await created.json();
  const reviewed = await request.post(`${api}/api/jobs/${jobId}/review`, { headers, data: { acceptAll: true } });
  expect(reviewed.status()).toBe(200);
  expect(await (await artifact(request, jobId, 'improved/dataset_improved.csv')).text()).toBe(
    'id,stamp,name\n001, 2026-10-14T12:34:56.123400+02:00 ,Alice\n');
  const ledger = await (await artifact(request, jobId, 'provenance/review-decision-ledger.json')).json();
  const reduction = ledger.entries.find((entry: { column: string }) => entry.column === 'stamp');
  expect(reduction.accepted).toBe(false);
  expect(reduction.rationale).toContain('requires an individual decision');
  const decisions = await (await artifact(request, jobId, 'provenance/review-decisions.json')).json();
  expect(decisions.find((entry: { suggestionId: string }) => entry.suggestionId === reduction.suggestionId)).toMatchObject({ accepted: false, applied: false });
});

test("tab-local review draft restores only on request and is removed after submission", async ({ page, request }) => {
  const jobId = await upload(page);
  await page.getByRole("button", { name: "Alle auswählen: ablehnen" }).click();
  const amount = page.locator(".reviewSuggestion").filter({ has: page.locator("legend", { hasText: "amount" }) });
  await amount.getByRole("button", { name: "Akzeptieren", exact: true }).click();
  await amount.getByLabel("Zielwert (bearbeitbar)").fill("1.500");
  await amount.getByLabel("Begründung / Notiz").fill("Draft recovery fixture");
  page.once("dialog", dialog => dialog.accept());
  await page.reload();
  await expect(page.getByRole("button", { name: "Review-Entwurf wiederherstellen" })).toBeVisible();
  const submit = page.getByRole("button", { name: "Entscheidungen speichern und Review abschließen" });
  await expect(submit).toBeDisabled();
  expect((await (await request.get(`${api}/api/jobs/${jobId}`, { headers })).json()).status).toBe("awaiting_review");
  await page.getByRole("button", { name: "Review-Entwurf wiederherstellen" }).click();
  await expect(amount.getByLabel("Zielwert (bearbeitbar)")).toHaveValue("1.500");
  await expect(amount.getByLabel("Begründung / Notiz")).toHaveValue("Draft recovery fixture");
  await expect(submit).toBeEnabled();
  await completeReview(page, jobId, () => submit.click());
  await expect(submit).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => Object.keys(sessionStorage).filter(k => k.startsWith("sodpub-review-draft-v1:")).length)).toBe(0);
  await page.reload();
  await expect(page.getByRole("button", { name: "Review-Entwurf wiederherstellen" })).toHaveCount(0);
  await expect(amount.getByLabel("Zielwert (bearbeitbar)")).toHaveValue("1.500");
});

for (const damage of ["changed-version", "malformed-json", "invalid-decision"]) {
  test(`incompatible local review draft is blocked and can be explicitly deleted: ${damage}`, async ({ page }) => {
    await upload(page);
    await page.getByRole("button", { name: "Alle auswählen: ablehnen" }).click();
    await page.evaluate(damage => {
      const key = Object.keys(sessionStorage).find(k => k.startsWith("sodpub-review-draft-v1:"))!;
      const saved = JSON.parse(sessionStorage.getItem(key)!);
      if (damage === "invalid-decision") saved.drafts[Object.keys(saved.drafts)[0]].accepted = "false";
      if (damage === "changed-version") saved.version = "different suggestions";
      sessionStorage.setItem(key, damage === "malformed-json" ? "{" : JSON.stringify(saved));
    }, damage);
    page.once("dialog", dialog => dialog.accept());
    await page.reload();
    await expect(page.getByRole("alert").filter({ hasText: "passt nicht" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Review-Entwurf wiederherstellen" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Alle auswählen: ablehnen" })).toBeDisabled();
    page.once("dialog", dialog => dialog.accept());
    await page.getByRole("button", { name: "Review-Entwurf löschen und zurücksetzen" }).click();
    await expect(page.getByRole("button", { name: "Alle auswählen: ablehnen" })).toBeEnabled();
    await expect(page.locator('.reviewSuggestion button[aria-pressed="true"]')).toHaveCount(0);
  });
}

test("unavailable draft storage warns without losing the editable review", async ({ page }) => {
  await page.addInitScript(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) {
      if (key.startsWith("sodpub-review-draft-v1:")) throw new DOMException("Quota fixture", "QuotaExceededError");
      return original.call(this, key, value);
    };
  });
  await upload(page);
  await page.getByRole("button", { name: "Alle auswählen: ablehnen" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "nicht gespeichert oder entfernt" })).toBeVisible();
  await expect(page.locator('.reviewSuggestion button[aria-pressed="true"]')).toHaveCount(3);
  await expect(page.getByRole("button", { name: "Entscheidungen speichern und Review abschließen" })).toBeEnabled();
});

test("local review drafts stay isolated when switching between jobs", async ({ page, request }) => {
  for (const title of ["Draft isolation A", "Draft isolation B"]) {
    const result = await request.post(`${api}/api/jobs`, { headers, multipart: {
      title, file: { name: "isolation.csv", mimeType: "text/csv", buffer: Buffer.from(csv) }
    } });
    expect(result.status()).toBe(201);
  }
  await page.goto("/");
  await page.getByRole("button", { name: "Assistent schließen", exact: true }).click();
  await page.locator(".jobItem").filter({ hasText: "Draft isolation A" }).click();
  await page.getByRole("button", { name: "Alle auswählen: ablehnen" }).click();
  page.once("dialog", dialog => dialog.accept());
  await page.locator(".jobItem").filter({ hasText: "Draft isolation B" }).click();
  await expect(page.getByRole("button", { name: "Review-Entwurf wiederherstellen" })).toHaveCount(0);
  await expect(page.locator('.reviewSuggestion button[aria-pressed="true"]')).toHaveCount(0);
  await page.locator(".jobItem").filter({ hasText: "Draft isolation A" }).click();
  await page.getByRole("button", { name: "Review-Entwurf wiederherstellen" }).click();
  await expect(page.locator('.reviewSuggestion button[aria-pressed="true"]')).toHaveCount(3);
});

test("explicit CSV delimiter survives upload, review and semantic mapping reload", async ({ page, request }) => {
  await page.goto("/");
  await page.getByLabel("CSV-Trennzeichen", { exact: true }).selectOption(",");
  await page.locator('#file-input').setInputFiles({ name: "ambiguous.csv", mimeType: "text/csv", buffer: Buffer.from("name;tag,value\nAlice;x,001\n") });
  const created = page.waitForResponse(r => r.url() === `${api}/api/jobs` && r.request().method() === "POST");
  await page.getByRole("button", { name: /Upload.*starten|Start.*upload/i }).click();
  const response = await created;
  expect(response.status()).toBe(201);
  const job = await response.json();
  // Delimiter inference/selection is recorded by the accepted background analysis.
  await expect.poll(async () => (await (await request.get(`${api}/api/jobs/${job.jobId}`, { headers })).json()).status,
    { timeout: 60_000 }).toBe('awaiting_review');
  expect((await (await request.get(`${api}/api/jobs/${job.jobId}`, { headers })).json()).csvDelimiter).toBe(',');
  await expect(page.locator('.jobItem.active')).toContainText('ambiguous.csv');
  await page.getByRole("button", { name: "Alle auswählen: ablehnen" }).click();
  await completeReview(page, job.jobId, () => page.getByRole("button", { name: "Entscheidungen speichern und Review abschließen" }).click());
  const mapping = page.getByRole("article", { name: "Spalten mit Vokabularen verknüpfen" });
  await expect(mapping.getByLabel("Zuordnung für Spalte 2", { exact: true })).toBeVisible();
  const csvw = await (await artifact(request, job.jobId, "metadata/csvw-metadata.json")).json();
  expect(csvw.dialect.delimiter).toBe(",");
  expect(csvw.tableSchema.columns.map((c: { name: string }) => c.name)).toEqual(["name;tag", "value"]);
  const evidence = await (await artifact(request, job.jobId, "provenance/csv-dialect.json")).json();
  expect(evidence.selection).toBe("explicit");
  await page.reload();
  await expect(mapping.getByLabel("Zuordnung für Spalte 2", { exact: true })).toBeVisible();
  const invalid = await request.post(`${api}/api/jobs`, { headers, multipart: {
    delimiter: "::", file: { name: "invalid.csv", mimeType: "text/csv", buffer: Buffer.from("a,b\n1,2\n") }
  } });
  expect(invalid.status()).toBe(422);
});

test("unsaved review warns before leaving and cancellation preserves decisions", async ({ page, request }) => {
  const older = await request.post(`${api}/api/jobs`, { headers, multipart: {
    title: "Other navigation fixture", file: { name: "other.csv", mimeType: "text/csv", buffer: Buffer.from("name\nBob\n") }
  } });
  expect(older.status()).toBe(201);
  await upload(page);
  const leavingIsBlocked = () => page.evaluate(() => !window.dispatchEvent(new Event("beforeunload", { cancelable: true })));
  expect(await leavingIsBlocked()).toBe(false);
  await page.getByRole("button", { name: "Alle auswählen: ablehnen" }).click();
  await expect.poll(leavingIsBlocked).toBe(true);
  const activeTitle = await page.locator(".jobItem.active").textContent();
  page.once("dialog", async dialog => { expect(dialog.type()).toBe("confirm"); await dialog.dismiss(); });
  await page.locator(".jobItem").filter({ hasText: "Other navigation fixture" }).click();
  await expect(page.locator(".jobItem.active")).toHaveText(activeTitle!);
  await expect(page.locator('.reviewSuggestion button[aria-pressed="true"]')).toHaveCount(3);
  page.once("dialog", async dialog => { await dialog.accept(); });
  await page.locator(".jobItem").filter({ hasText: "Other navigation fixture" }).click();
  await expect(page.locator(".jobItem.active")).toContainText("Other navigation fixture");
  await expect.poll(leavingIsBlocked).toBe(false);
});

test("publication editor validates the saved dataset and never keeps approval for changed metadata", async ({ page, request }) => {
  const created = await request.post(`${api}/api/jobs`, { headers, multipart: { title: "Publication editor fixture", description: "Synthetic browser fixture", file: { name: "metadata-editor.csv", mimeType: "text/csv", buffer: Buffer.from("name\nAlice\n") } } });
  expect(created.status()).toBe(201);
  const jobId = (await created.json()).jobId;
  expect((await request.post(`${api}/api/jobs/${jobId}/review`, { headers, data: { decisions: [] } })).status()).toBe(200);
  await page.goto("/");
  const editor = page.getByRole("article", { name: "Publikationsmetadaten und offizielle DCAT-Prüfung" });
  const status = editor.getByTestId("official-dcat-status");
  await expect(status).toContainText("noch nicht ausgeführt");
  await editor.getByLabel("Lizenz auswählen", { exact: true }).selectOption("http://dcat-ap.de/def/licenses/cc-by/4.0");
  await editor.getByLabel("Themen", { exact: true }).selectOption("TRAN");
  await editor.getByLabel("Name der Kontaktstelle", { exact: true }).fill("Example data office");
  await editor.getByLabel("Kontakt-E-Mail", { exact: true }).fill("data@example.org");
  await editor.getByLabel("Zeitraum: Beginn", { exact: true }).fill("2024-02-29");
  await editor.getByLabel("Zeitraum: Ende", { exact: true }).fill("2025-12-31");
  await editor.getByLabel("Bearbeitet von", { exact: true }).fill("browser-steward");
  const save = async () => {
    await editor.getByLabel("Begründung der Änderung", { exact: true }).fill("Checked synthetic fixture metadata");
    await editor.getByRole("checkbox").check();
    const response = page.waitForResponse((result) => result.url().endsWith(`/api/jobs/${jobId}/publication-metadata/update`) && result.request().method() === "POST");
    await editor.getByRole("button", { name: "Entwurf speichern", exact: true }).click();
    expect((await response).status()).toBe(200);
    await expect(editor.getByRole("button", { name: "Gespeicherte Metadaten prüfen", exact: true })).toBeEnabled();
  };
  const validate = (conforms = true) => queueMetadataValidation(page, editor, conforms);
  await save(); await validate();
  await expect(status).toContainText("Prüfung bestanden");
  let state = await (await request.get(`${api}/api/jobs/${jobId}/publication-metadata`, { headers })).json();
  expect(state.approvalState.readyForHarvesting).toBe(true);
  await editor.getByLabel("Titel", { exact: true }).fill("Changed publication title");
  await expect.poll(() => page.evaluate(() => !window.dispatchEvent(new Event("beforeunload", { cancelable: true })))).toBe(true);
  await expect(status).toContainText("Ungespeicherte Änderungen");
  await expect(editor.getByRole("button", { name: "Gespeicherte Metadaten prüfen", exact: true })).toBeDisabled();
  await page.getByRole("group", { name: "Workbench Modus" }).getByRole("button", { name: "Expert", exact: true }).click();
  await page.getByRole("tab", { name: "Metadata", exact: true }).click();
  await expect(editor.getByLabel("Titel", { exact: true })).toHaveValue("Changed publication title");
  await save();
  await expect.poll(() => page.evaluate(() => !window.dispatchEvent(new Event("beforeunload", { cancelable: true })))).toBe(false);
  await expect(status).toContainText("Prüfergebnis veraltet");
  await validate(); await expect(status).toContainText("Prüfung bestanden");
  await editor.getByLabel("Lizenz-URI", { exact: true }).fill("CC-BY-4.0");
  await save(); await validate(false);
  await expect(status).toContainText("Befunde vorhanden");
  await expect(editor.getByText(/http:\/\/purl.org\/dc\/terms\/license/).first()).toBeVisible();
  state = await (await request.get(`${api}/api/jobs/${jobId}/publication-metadata`, { headers })).json();
  expect(state.approvalState.readyForHarvesting).toBe(false);
  await page.reload();
  await expect(editor.getByLabel("Lizenz-URI", { exact: true })).toHaveValue("CC-BY-4.0");
  await expect(status).toContainText("Befunde vorhanden");
});

test("mixed review survives mode changes and retry, then persists in CSV and evidence", async ({ page, request }) => {
  const jobId = await upload(page);
  const cards = page.locator(".reviewSuggestion");
  await expect(cards).toHaveCount(3);
  const submit = page.getByRole("button", { name: "Entscheidungen speichern und Review abschließen" });
  await expect(submit).toBeDisabled();
  await page.getByRole("button", { name: "Alle auswählen: ablehnen" }).click();
  const amount = cards.filter({ has: page.locator("legend", { hasText: "amount" }) });
  await amount.getByRole("button", { name: "Akzeptieren", exact: true }).click();
  await amount.getByLabel("Zielwert (bearbeitbar)").fill("1.500");
  await expect(submit).toBeDisabled();
  await amount.getByLabel("Begründung / Notiz").fill("Präzision anhand der Quelle bestätigt");
  await page.getByRole("group", { name: "Workbench Modus" }).getByRole("button", { name: "Expert", exact: true }).click();
  await page.getByRole("tab", { name: "Review", exact: true }).click();
  await expect(amount.getByLabel("Zielwert (bearbeitbar)")).toHaveValue("1.500");
  await expect(amount.getByRole("button", { name: "Akzeptieren", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.route(`${api}/api/jobs/${jobId}/review`, (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "Temporary test failure" }) }), { times: 1 });
  await submit.click();
  await expect(page.getByText("Temporary test failure").first()).toBeVisible();
  await expect(amount.getByLabel("Begründung / Notiz")).toHaveValue("Präzision anhand der Quelle bestätigt");
  await expect(submit).toBeEnabled();
  const response = await completeReview(page, jobId, () => submit.click());
  const sent = response.request().postDataJSON();
  expect(sent.acceptAll).toBeUndefined();
  expect(sent.decisions.filter((decision: { accepted: boolean }) => decision.accepted)).toHaveLength(1);
  await expect(page.getByText("Review gespeichert. Die dokumentierten Entscheidungen sind schreibgeschützt.")).toBeVisible();
  expect(await (await artifact(request, jobId, "improved/dataset_improved.csv")).text()).toBe("Display Name,amount\n Alice ,1.500\n");
  const changes = await (await artifact(request, jobId, "provenance/changeset.json")).json();
  expect(changes).toHaveLength(1);
  expect(changes[0].newValue).toBe("1.500");
  const decisions = await (await artifact(request, jobId, "provenance/review-decisions.json")).json();
  expect(decisions.filter((decision: { accepted: boolean }) => !decision.accepted)).toHaveLength(2);
  expect(decisions.find((decision: { accepted: boolean }) => decision.accepted).rationale).toContain("Quelle");
  const aggregated = await request.post(`${api}/api/evaluation/aggregate`, { headers, data: { jobIds: [jobId] } });
  expect(aggregated.status()).toBe(200);
  const evaluation = await aggregated.json();
  expect(evaluation.qualityMethodologyVersion).toBe("sodpub-quality-2");
  expect(evaluation.runs[0].dataQualityAfter).toBeDefined();
  await page.getByRole("group", { name: "Workbench Modus" }).getByRole("button", { name: "Open Data Steward", exact: true }).click();
  const downloaded = page.waitForEvent("download");
  await page.getByRole("button", { name: "Paket laden", exact: true }).first().click();
  expect((await downloaded).suggestedFilename()).toBe(`sodpub-${jobId}.zip`);
  await page.reload();
  await expect(page.getByText("Review gespeichert. Die dokumentierten Entscheidungen sind schreibgeschützt.")).toBeVisible();
  await expect(page.locator(".reviewSuggestion").filter({ has: page.locator("legend", { hasText: "amount" }) }).getByLabel("Zielwert (bearbeitbar)")).toHaveValue("1.500");
});

test("zero suggestions still permits explicit review completion", async ({ page, request }) => {
  const jobId = await upload(page, "name\nAlice\n");
  const submit = page.getByRole("button", { name: "Entscheidungen speichern und Review abschließen" });
  await expect(submit).toBeEnabled();
  await completeReview(page, jobId, () => submit.click());
  await expect(page.getByText("Review gespeichert. Die dokumentierten Entscheidungen sind schreibgeschützt.")).toBeVisible();
  expect(await (await artifact(request, jobId, "provenance/changeset.json")).json()).toEqual([]);
});

test("all proposals remain reviewable and rejecting them preserves data quality", async ({ page, request }) => {
  const contents = "name\n A \n B \n C \n D \n E \n F \n";
  const jobId = await upload(page, contents);
  await expect(page.locator(".reviewSuggestion")).toHaveCount(6);
  await page.getByRole("button", { name: "Alle auswählen: ablehnen" }).click();
  const pending = await (await request.get(`${api}/api/jobs/${jobId}`, { headers })).json();
  expect(pending.status).toBe("awaiting_review");
  await completeReview(page, jobId, () => page.getByRole("button", { name: "Entscheidungen speichern und Review abschließen" }).click());
  await expect(page.getByText("Review gespeichert. Die dokumentierten Entscheidungen sind schreibgeschützt.")).toBeVisible();
  expect(await (await artifact(request, jobId, "improved/dataset_improved.csv")).text()).toBe(contents);
  const before = await (await artifact(request, jobId, "validation/quality-before.json")).json();
  const after = await (await artifact(request, jobId, "validation/quality-after.json")).json();
  expect(after.metrics.dataQuality).toBe(before.metrics.dataQuality);
  expect(await (await artifact(request, jobId, "provenance/changeset.json")).json()).toEqual([]);
  expect((await request.post(`${api}/api/jobs/${jobId}/review`, { headers, data: { decisions: [] } })).status()).toBe(409);
});

test("invalid decisions and conflicting values do not mutate an awaiting review", async ({ request }) => {
  const created = await request.post(`${api}/api/jobs`, { headers, multipart: { file: { name: "validation.csv", mimeType: "text/csv", buffer: Buffer.from(csv) } } });
  const jobId = (await created.json()).jobId;
  const suggestions = await (await request.get(`${api}/api/jobs/${jobId}/suggestions`, { headers })).json();
  const decision = { suggestionId: suggestions[0].id, accepted: false };
  for (const decisions of [[{ ...decision, accepted: "false" }], [decision, decision], [{ ...decision, suggestionId: "unknown" }], [{ ...decision, accepted: true, newValue: "amount", rationale: "Conflict test" }]]) {
    const response = await request.post(`${api}/api/jobs/${jobId}/review`, { headers, data: { decisions } });
    expect(response.status()).toBe(400);
    const job = await (await request.get(`${api}/api/jobs/${jobId}`, { headers })).json();
    expect(job.status).toBe("awaiting_review");
    const evidence = await request.get(`${api}/api/jobs/${jobId}/artifact/provenance/review-decisions.json`, { headers });
    expect(evidence.status()).toBe(404);
  }
});

test("malformed CSV upload returns a useful error and records a failed job", async ({ request }) => {
  const response = await request.post(`${api}/api/jobs`, { headers, multipart: { file: { name: "bad-width.csv", mimeType: "text/csv", buffer: Buffer.from("a,b\n1,2,3\n") } } });
  expect(response.status()).toBe(422);
  expect((await response.json()).error).toContain("no fields have been discarded");
  const jobs = await (await request.get(`${api}/api/jobs`, { headers })).json();
  expect(jobs.find((job: { originalFileName: string }) => job.originalFileName === "bad-width.csv").status).toBe("failed");
});

test("SHACL findings are visible and metadata materialization refreshes the validated snapshot", async ({ page, request }) => {
  const created = await request.post(`${api}/api/jobs`, { headers, multipart: { title: " ", description: "Semantic fixture", file: { name: "semantic.csv", mimeType: "text/csv", buffer: Buffer.from("name\nAlice\n") } } });
  expect(created.status()).toBe(201);
  const jobId = (await created.json()).jobId;
  const completed = await request.post(`${api}/api/jobs/${jobId}/review`, { headers, data: { decisions: [] } });
  expect(completed.status()).toBe(200);
  const before = await (await artifact(request, jobId, "validation/shacl-validation.json")).json();
  expect(before.conforms).toBe(false);
  expect(before.results.some((result: { path: { value: string } }) => result.path?.value === "http://purl.org/dc/terms/title")).toBeTruthy();
  await page.goto("/");
  await page.getByRole("group", { name: "Workbench Modus" }).getByRole("button", { name: "Expert", exact: true }).click();
  await page.getByRole("tab", { name: "Quality", exact: true }).click();
  const semantic = page.getByRole("article", { name: "Semantische Prüfung (SHACL)" });
  await expect(semantic.getByText("Ausgeführte SHACL-Prüfung: Verstöße gefunden.")).toBeVisible();
  await expect(semantic.getByText(/Eigenschaft: http:\/\/purl.org\/dc\/terms\/title/).first()).toBeVisible();
  const update = await request.post(`${api}/api/jobs/${jobId}/publication-metadata/update`, { headers, data: {
    actor: "integration-test", rationale: "Verified against source", title: 'Verified title\n"quoted"', publisher: "Fixture publisher", license: "CC-BY-4.0", distributionUrl: "https://example.org/data.csv", reviewed: true
  } });
  expect(update.status()).toBe(200);
  const materialized = await request.post(`${api}/api/jobs/${jobId}/metadata-materialization/run`, { headers, data: { actor: "integration-test" } });
  expect(materialized.status()).toBe(200);
  const after = await (await artifact(request, jobId, "validation/shacl-validation.json")).json();
  expect(after.conforms).toBe(true);
  expect(after.results).toEqual([]);
  const dcat = await (await artifact(request, jobId, "metadata/dcat.ttl")).text();
  expect(after.artifacts[0].sha256).toBe(createHash("sha256").update(dcat).digest("hex"));
  expect(after.artifacts[0].sha256).not.toBe(before.artifacts[0].sha256);
  expect(await (await artifact(request, jobId, "report/report.html")).text()).toContain("SHACL engine validation: true");
  const validation = await (await artifact(request, jobId, "validation/validation-result-after.json")).json();
  expect(validation.issues.filter((issue: { source: string }) => issue.source === "shacl")).toEqual([]);
  await page.getByRole("tab", { name: "Review", exact: true }).click();
  await page.getByRole("tab", { name: "Quality", exact: true }).click();
  await expect(semantic.getByText("Ausgeführte SHACL-Prüfung: Profil erfüllt.")).toBeVisible();

  // A malformed IRI must be rejected before replacing either metadata or its successful snapshot.
  const invalid = await request.post(`${api}/api/jobs/${jobId}/publication-metadata/update`, { headers, data: { actor: "integration-test", rationale: "Invalid IRI fixture", distributionUrl: 'https://example.org/> <urn:p> "', reviewed: true } });
  expect(invalid.status()).toBe(400);
  expect(await (await artifact(request, jobId, "metadata/dcat.ttl")).text()).toBe(dcat);
  expect((await (await artifact(request, jobId, "validation/shacl-validation.json")).json()).artifacts[0].sha256).toBe(after.artifacts[0].sha256);
});


test("theme editor explains legacy findings, preserves invalid values and validates the selected themes", async ({ page, request }) => {
  const created = await request.post(`${api}/api/jobs`, { headers, multipart: { title: "Theme editor fixture", description: "Synthetic fixture", file: { name: "themes.csv", mimeType: "text/csv", buffer: Buffer.from("name\nAlice\n") } } });
  expect(created.status()).toBe(201);
  const jobId = (await created.json()).jobId;
  expect((await request.post(`${api}/api/jobs/${jobId}/review`, { headers, data: { decisions: [] } })).status()).toBe(200);
  // Simulate a saved response from the previous version; writes still use the real API.
  let legacyResponse = true;
  await page.route(`**/api/jobs/${jobId}/publication-metadata`, async (route) => {
    const response = await route.fetch();
    const json = await response.json();
    if (legacyResponse) {
      json.draft.themes = ["http://publications.europa.eu/resource/authority/data-theme/ECON", "NOT_A_THEME"];
      json.officialValidation = { status: "completed", conforms: false, current: true, assessment: {
        profile: "GovData legacy UI fixture", generatedAt: "2026-09-27T00:00:00Z", counts: { violations: 1, warnings: 0, info: 0 },
        results: [{ severity: "http://www.w3.org/ns/shacl#Violation", path: { value: "http://www.w3.org/2004/02/skos/core#inScheme" }, focusNode: { value: "http://publications.europa.eu/resource/authority/data-theme/http%3A%2F%2Fpublications.europa.eu%2Fresource%2Fauthority%2Fdata-theme%2FECON" }, messages: [{ value: "dcat:theme MUSS folgendes Vokabular benutzen" }] }]
      } };
    }
    await route.fulfill({ response, json });
  });
  await page.goto("/");
  const editor = page.getByRole("article", { name: "Publikationsmetadaten und offizielle DCAT-Prüfung" });
  const themes = editor.getByRole("list", { name: "Ausgewählte Themen" });
  await expect(themes).toContainText("Wirtschaft und Finanzen");
  await expect(themes).toContainText("NOT_A_THEME");
  await expect(editor.getByRole("alert")).toContainText("Ein gespeichertes Thema");
  await expect(editor.getByRole("note")).toContainText("doppelt zusammengesetzte Adresse");
  await editor.getByRole("button", { name: "Zur Themenauswahl" }).click();
  await expect(editor.getByLabel("Themen", { exact: true })).toBeFocused();
  await editor.getByLabel("Themen", { exact: true }).selectOption("TRAN");
  await editor.getByLabel("Lizenz auswählen", { exact: true }).selectOption("http://dcat-ap.de/def/licenses/cc-by/4.0");
  await editor.getByLabel("Bearbeitet von", { exact: true }).fill("browser-steward");
  await editor.getByLabel("Begründung der Änderung", { exact: true }).fill("Review imported themes");
  await editor.getByRole("checkbox").check();
  await expect(editor.getByRole("button", { name: "Entwurf speichern", exact: true })).toBeDisabled();
  await editor.getByRole("button", { name: "Thema entfernen: NOT_A_THEME", exact: true }).click();
  await expect(editor.getByRole("checkbox")).not.toBeChecked();
  await editor.getByRole("checkbox").check();
  await expect(themes.getByRole("listitem")).toHaveCount(2);
  legacyResponse = false;
  const saved = page.waitForResponse((response) => response.url().endsWith(`/api/jobs/${jobId}/publication-metadata/update`) && response.request().method() === "POST");
  await editor.getByRole("button", { name: "Entwurf speichern", exact: true }).click();
  expect((await saved).status()).toBe(200);
  const state = await (await request.get(`${api}/api/jobs/${jobId}/publication-metadata`, { headers })).json();
  expect(state.draft.themes).toEqual(["ECON", "TRAN"]);
  const validate = editor.getByRole("button", { name: "Gespeicherte Metadaten prüfen", exact: true });
  await expect(validate).toBeEnabled();
  await queueMetadataValidation(page, editor);
  await expect(editor.getByTestId("official-dcat-status")).toContainText("Prüfung bestanden");
  await expect(editor.getByRole("note")).toHaveCount(0);
  await page.reload();
  await expect(themes).toContainText("Wirtschaft und Finanzen");
  await expect(themes).toContainText("Verkehr");
  await page.getByRole('button', { name: 'Assistent schließen', exact: true }).click();
  await editor.locator(".publicationFields").first().screenshot({ path: test.info().outputPath("metadata-themes-editor.png") });
  for (const filename of ["metadata/dcat.ttl", "metadata/dcat-ap-de.ttl"]) {
    const rdf = await (await artifact(request, jobId, filename)).text();
    expect(rdf).toContain("http://publications.europa.eu/resource/authority/data-theme/ECON");
    expect(rdf).not.toContain("http%3A");
  }
});
