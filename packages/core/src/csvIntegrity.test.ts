import test, { type TestContext } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { CsvInputError, parseCsvFile, parseCsvBuffer } from "./csv.js";
import { applySuggestions, prepareImprovement } from "./improve.js";
import { generateSuggestions } from "./suggestions.js";
import { profileCsv } from "./profiling.js";
import { preCheckCsv } from "./precheck.js";
import { validateDataset } from "./validation.js";
import { applyReviewDecisions, runInitialPipeline, completePipelineAfterReview } from "./pipeline.js";
import { ReviewValidationError, validateReviewDecisions } from "./reviewDecisions.js";
import { createReviewDecisionLedger } from "./reviewGovernance.js";
import { requiresIndividualReview, unattendedReviewDecision } from "./reviewPolicy.js";
import { createPipelinePaths, prepareJobDirectories } from "./fs.js";

const fixture = async (t: TestContext, csv: string | Uint8Array) => {
  const root = await mkdtemp(path.join(os.tmpdir(), "sodpub-integrity-"));
  t.after(async () => {
    if (path.resolve(path.dirname(root)) !== path.resolve(os.tmpdir()) || !path.basename(root).startsWith("sodpub-integrity-")) throw new Error("Unexpected test directory");
    await rm(root, { recursive: true, force: true });
  });
  const input = path.join(root, "input.csv");
  const output = path.join(root, "output.csv");
  await writeFile(input, csv);
  return { root, input, output };
};

test("timestamp reductions require individual review even inside composed or legacy proposals", () => {
  for (const rules of [undefined, [], ["value.trim"]]) {
    assert.equal(requiresIndividualReview({ rule: "value.normalize_datetime_to_date", rules }), true);
  }
  assert.equal(requiresIndividualReview({ rule: "value.trim", rules: ["value.normalize_datetime_to_date", "value.trim"] }), true);
  assert.equal(requiresIndividualReview({ rule: "value.trim" }), false);
});

for (const mode of ["automatic", "bulk", "individual"] as const) {
  test(`${mode} review records the actual timestamp preservation decision through the full pipeline`, async (t) => {
    const csv = 'id,stamp,name\n001, 2026-10-14T12:34:56.123400+02:00 , Alice \n';
    const f = await fixture(t, csv);
    const paths = createPipelinePaths(f.root, `timestamp-${mode}`);
    await prepareJobDirectories(paths);
    await writeFile(paths.originalCsvPath, csv);
    const input = { ...paths, jobId: `timestamp-${mode}`, title: "Timestamp review", description: "Preserve precision" };
    const initial = await runInitialPipeline(input);
    const timestamp = initial.suggestions.find(s => s.column === "stamp")!;
    assert.ok(timestamp.rules!.includes("value.trim_whitespace"));
    assert.ok(requiresIndividualReview(timestamp));
    const decisions = mode === "automatic" ? null : initial.suggestions.map(s => mode === "bulk"
      ? unattendedReviewDecision(s, "bulk")
      : { suggestionId: s.id, accepted: true, rationale: "Only the date is needed for this output" });
    await completePipelineAfterReview({ ...input, decisions });
    const accepted = mode === "individual";
    assert.deepEqual((await parseCsvFile(paths.improvedCsvPath)).rows[1],
      ["001", accepted ? "2026-10-14" : " 2026-10-14T12:34:56.123400+02:00 ", "Alice"]);
    const ledger = JSON.parse(await readFile(path.join(paths.provenanceDir, "review-decision-ledger.json"), "utf8"));
    const entry = ledger.entries.find((s: { suggestionId: string }) => s.suggestionId === timestamp.id);
    assert.equal(entry.accepted, accepted);
    if (!accepted) assert.match(entry.rationale, /requires an individual decision/);
    const changes = JSON.parse(await readFile(path.join(paths.provenanceDir, "changeset.json"), "utf8"));
    assert.equal(changes.some((s: { id: string }) => s.id === timestamp.id), accepted);
    const saved = JSON.parse(await readFile(path.join(paths.provenanceDir, "review-decisions.json"), "utf8"));
    assert.equal(saved.find((s: { suggestionId: string }) => s.suggestionId === timestamp.id).accepted, accepted);
    assert.equal(await readFile(paths.originalCsvPath, "utf8"), csv);
  });
}

for (const delimiter of [";", ",", "\t", "|"]) {
  test(`consistent ${JSON.stringify(delimiter)} records beat wider inconsistent alternatives`, () => {
    const distracting = delimiter === "," ? ";" : ",";
    const label = Array.from({ length: 160 }, (_, i) => `label${i}`).join(distracting);
    const raw = `id${delimiter}${label}\n001${delimiter}value\n002${delimiter}other\n`;
    const parsed = parseCsvBuffer(Buffer.from(raw));
    assert.equal(parsed.delimiter, delimiter);
    assert.deepEqual(parsed.sourceHeader, ["id", label]);
    assert.deepEqual(parsed.rows.slice(1), [["001", "value"], ["002", "other"]]);
  });
}

test("delimiter detection does not conceal inconsistent widths as a single column", () => {
  assert.throws(() => parseCsvBuffer(Buffer.from("a;b\n1;2;3\n4;5\n")), /record 2 has 3 fields/);
});

test("explicit delimiter resolves ambiguous input and never weakens encoding or width checks", () => {
  const bytes = Buffer.from("name;tag,value\nAlice;x,001\n");
  assert.equal(parseCsvBuffer(bytes).delimiter, ";");
  assert.deepEqual(parseCsvBuffer(bytes, { delimiter: "," }).rows, [["name;tag", "value"], ["Alice;x", "001"]]);
  for (const delimiter of ["", "auto", "::", "\n"]) assert.throws(() => parseCsvBuffer(bytes, { delimiter }), CsvInputError);
  assert.throws(() => parseCsvBuffer(Buffer.from("a,b\n1,2,3\n"), { delimiter: "," }), /record 2/);
  assert.throws(() => parseCsvBuffer(new Uint8Array([0xff]), { delimiter: "," }), /UTF-8/);
});

test("duplicate headers preserve every value when all renames are rejected", async (t) => {
  const f = await fixture(t, "name,name,name_2\nAlice,Bob,Carol\n");
  const parsed = await parseCsvFile(f.input);
  assert.equal(new Set(parsed.header).size, 3);
  assert.deepEqual(parsed.header.map((key) => parsed.records[0][key]), ["Alice", "Bob", "Carol"]);
  const proposals = generateSuggestions(parsed, profileCsv(parsed));
  await applySuggestions(parsed, applyReviewDecisions(proposals, []), f.output);
  const result = await parseCsvFile(f.output);
  assert.deepEqual(result.rows, parsed.rows);
  assert.equal(validateDataset(preCheckCsv(result), profileCsv(result)).csvwConformant, false);
});

test("approved duplicate renames are unique even with an existing suffix", async (t) => {
  const f = await fixture(t, "name,name,name_2\nAlice,Bob,Carol\n");
  const parsed = await parseCsvFile(f.input);
  const proposals = generateSuggestions(parsed, profileCsv(parsed));
  const result = await applySuggestions(parsed, applyReviewDecisions(proposals, null), f.output);
  assert.equal(result.appliedChanges.length, 1);
  const output = await parseCsvFile(f.output);
  assert.deepEqual(output.sourceHeader, ["name", "name_3", "name_2"]);
  assert.deepEqual(output.rows[1], ["Alice", "Bob", "Carol"]);
});

test("empty and prototype-shaped header labels retain their values", async (t) => {
  const f = await fixture(t, ",,__proto__,constructor\nA,B,C,D\n");
  const parsed = await parseCsvFile(f.input);
  await applySuggestions(parsed, [], f.output);
  assert.deepEqual((await parseCsvFile(f.output)).rows, parsed.rows);
  assert.equal(parsed.records[0]["__proto__"], "C");
});

test("quoted delimiters, multiline cells and UTF-8 survive a rejected review", async (t) => {
  const f = await fixture(t, '\uFEFF"text;with;semicolons",value\r\n"Grüße\nzweite Zeile",0\r\n');
  const parsed = await parseCsvFile(f.input);
  assert.equal(parsed.delimiter, ",");
  assert.equal(parsed.hasBom, true);
  await applySuggestions(parsed, [], f.output);
  assert.deepEqual((await parseCsvFile(f.output)).rows, parsed.rows);
});

for (const csv of ["a,b\n1,2,3\n", "a,b\n1\n", ""]) {
  test(`rejects ambiguous row structure without discarding values: ${JSON.stringify(csv)}`, async (t) => {
    const f = await fixture(t, csv);
    await assert.rejects(parseCsvFile(f.input), CsvInputError);
    assert.equal(await readFile(f.input, "utf8"), csv);
  });
}

test("invalid UTF-8 is rejected instead of silently inserting replacement characters", async (t) => {
  const f = await fixture(t, new Uint8Array([0x61, 0x0a, 0xff]));
  await assert.rejects(parseCsvFile(f.input), /not valid UTF-8/);
});

test("blank records in a single-column file are retained as missing observations", async (t) => {
  const f = await fixture(t, "name\nAlice\n\nBob\n");
  const parsed = await parseCsvFile(f.input);
  assert.equal(parsed.records.length, 3);
  assert.equal(profileCsv(parsed).columns[0].missingCount, 1);
  await applySuggestions(parsed, [], f.output);
  assert.deepEqual((await parseCsvFile(f.output)).rows, parsed.rows);
});

test("accepting an edited source value is documented without inventing a change", async (t) => {
  const f = await fixture(t, "name\n Alice \n");
  const parsed = await parseCsvFile(f.input);
  const proposals = generateSuggestions(parsed, profileCsv(parsed));
  const reviewed = applyReviewDecisions(proposals, [{ suggestionId: proposals[0].id, accepted: true, newValue: " Alice ", rationale: "Original whitespace is meaningful" }]);
  const result = await applySuggestions(parsed, reviewed, f.output);
  assert.deepEqual(result.appliedChanges, []);
  assert.deepEqual((await parseCsvFile(f.output)).rows, parsed.rows);
});

test("whitespace and decimal normalization produce one complete auditable change", async (t) => {
  const f = await fixture(t, 'amount\n" 1,50 "\n');
  const parsed = await parseCsvFile(f.input);
  const proposals = generateSuggestions(parsed, profileCsv(parsed));
  assert.equal(proposals.length, 1);
  assert.deepEqual(proposals[0].rules, ["value.trim_whitespace", "value.normalize_decimal_separator"]);
  assert.equal(proposals[0].newValue, "1.50");
  const result = await applySuggestions(parsed, applyReviewDecisions(proposals, null), f.output);
  assert.equal((await parseCsvFile(f.output)).records[0].amount, "1.50");
  assert.equal(result.appliedChanges[0].oldValue, " 1,50 ");
  assert.equal(result.appliedChanges[0].newValue, "1.50");
});

test("conflicting legacy proposals and edited header collisions are rejected before output", async (t) => {
  const f = await fixture(t, "Bad Header,other\n x ,y\n");
  const parsed = await parseCsvFile(f.input);
  const proposals = applyReviewDecisions(generateSuggestions(parsed, profileCsv(parsed)), null);
  assert.throws(() => prepareImprovement(parsed, [...proposals, { ...proposals[0], id: "duplicate" }]), ReviewValidationError);
  assert.throws(() => prepareImprovement(parsed, [{ ...proposals[0], newValue: "other" }]), /conflicts/);
  await assert.rejects(readFile(f.output), { code: "ENOENT" });
});

test("invalid review types, duplicate IDs and unrecognized IDs cannot enter the ledger", async (t) => {
  const f = await fixture(t, "Bad Header\n value \n");
  const parsed = await parseCsvFile(f.input);
  const suggestions = generateSuggestions(parsed, profileCsv(parsed));
  const decision = { suggestionId: suggestions[0].id, accepted: false };
  for (const input of [null, [{}], [{ ...decision, accepted: "false" }], [decision, decision], [{ ...decision, suggestionId: "unknown" }], [{ ...decision, newValue: 4 }]]) {
    assert.throws(() => validateReviewDecisions(suggestions, input), ReviewValidationError);
  }
  assert.throws(() => validateReviewDecisions(suggestions, [{ ...decision, accepted: true, newValue: "edited" }]), /rationale/);
  assert.equal(createReviewDecisionLedger(suggestions, null).entries[0].accepted, true);
});

test("full pipeline honors mixed decisions and records exactly the applied edited value", async (t) => {
  const f = await fixture(t, 'Display Name,amount\n Alice ," 1,50 "\n');
  const paths = createPipelinePaths(f.root, "mixed-review");
  await prepareJobDirectories(paths);
  const original = await readFile(f.input);
  await writeFile(paths.originalCsvPath, original);
  const input = { ...paths, jobId: "mixed-review", title: "Review fixture", description: "Measured fixture" };
  const initial = await runInitialPipeline(input);
  const decisions = initial.suggestions.map((suggestion) => ({
    suggestionId: suggestion.id,
    accepted: suggestion.column === "amount",
    rationale: suggestion.column === "amount" ? "Verified against source; preserve two decimal places" : "Preserve original name and whitespace",
    ...(suggestion.column === "amount" ? { newValue: "1.50" } : {})
  }));
  await completePipelineAfterReview({ ...input, decisions });
  assert.deepEqual((await parseCsvFile(paths.improvedCsvPath)).rows, [["Display Name", "amount"], [" Alice ", "1.50"]]);
  assert.deepEqual(await readFile(paths.originalCsvPath), original);
  const changes = JSON.parse(await readFile(path.join(paths.provenanceDir, "changeset.json"), "utf8"));
  assert.equal(changes.length, 1);
  assert.equal(changes[0].newValue, "1.50");
  const saved = JSON.parse(await readFile(path.join(paths.provenanceDir, "review-decisions.json"), "utf8"));
  assert.equal(saved.filter((item: { applied: boolean }) => item.applied).length, 1);
  assert.equal(saved.filter((item: { accepted: boolean }) => !item.accepted).length, 2);
  const quality = JSON.parse(await readFile(path.join(paths.validationDir, "quality-after.json"), "utf8"));
  assert.equal(quality.measurement.version, "sodpub-quality-2");
  assert.equal(quality.metrics.metadataChecksPassed, 7);
  const report = await readFile(path.join(paths.reportDir, "report.html"), "utf8");
  assert.match(report, /sodpub-quality-2/);
  assert.match(report, /Data indicators excluding metadata/);
  assert.match(report, /SHACL engine validation: true/);
  const semantic = JSON.parse(await readFile(path.join(paths.validationDir, "shacl-validation.json"), "utf8"));
  assert.equal(semantic.status, "completed");
  assert.equal(semantic.profile, "sodpub-dcat-core-1");
  assert.equal(semantic.conforms, true);
  assert.equal(semantic.artifacts.length, 2);
});

test("completion restores the retained dialect and refuses a conflicting override", async (t) => {
  const f = await fixture(t, "name;tag,value\nAlice;x,001\n");
  const paths = createPipelinePaths(f.root, "explicit-dialect");
  await prepareJobDirectories(paths);
  await writeFile(paths.originalCsvPath, await readFile(f.input));
  const input = { ...paths, jobId: "explicit-dialect", title: "Dialect fixture", description: "Ambiguous separators" };
  const initial = await runInitialPipeline({ ...input, delimiter: "," });
  const decisions = initial.suggestions.map(s => ({ suggestionId: s.id, accepted: false }));
  await assert.rejects(completePipelineAfterReview({ ...input, delimiter: ";", decisions }), /differs from the initial review/);
  await completePipelineAfterReview({ ...input, decisions });
  const csvw = JSON.parse(await readFile(path.join(paths.metadataDir, "csvw-metadata.json"), "utf8"));
  assert.equal(csvw.dialect.delimiter, ",");
  assert.deepEqual(csvw.tableSchema.columns.map((c: { name: string }) => c.name), ["name;tag", "value"]);
  assert.deepEqual((await parseCsvFile(paths.improvedCsvPath, { delimiter: "," })).rows,
    [["name;tag", "value"], ["Alice;x", "001"]]);
  const retained = JSON.parse(await readFile(path.join(paths.provenanceDir, "csv-dialect.json"), "utf8"));
  assert.equal(retained.selection, "explicit");
});
