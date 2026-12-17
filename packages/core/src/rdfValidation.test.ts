import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createDcat, createDcatApDe } from "./metadata.js";
import { createMaterializedDcat, createMaterializedDcatApDe } from "./metadataMaterialization.js";
import { createPublicationMetadataDraft } from "./metadataStewardship.js";
import { createProvO } from "./provenance.js";
import { createRdfContractValidation, createDcatApDeFieldCoverage } from "./semanticValidation.js";
import { attachSemanticValidation, revalidateSemanticPackage, sha256, validateDcatMetadata } from "./shacl.js";
import { parseTurtle, rdf, resource, serializeTurtle, term } from "./rdf.js";
import { completePipelineAfterReview, runInitialPipeline } from "./pipeline.js";
import { createPipelinePaths, prepareJobDirectories } from "./fs.js";
import type { ChangeSuggestion, ValidationResult } from "./types.js";

const metadata = (jobId = "rdf-fixture") => ({ jobId, dcat: createDcat(jobId, "Title", "Description"), dcatApDe: createDcatApDe(jobId, "Title", "Description") });
const value = (graph: ReturnType<typeof parseTurtle>, subject: ReturnType<typeof rdf.namedNode>, predicate: ReturnType<typeof rdf.namedNode>) => graph.getQuads(subject, predicate, null, null)[0]?.object.value;

test("RDF serialization round-trips multiline Unicode and hostile literal text without adding triples", () => {
  const text = 'Grüße 😀\n" ; <urn:injected> <urn:p> <urn:o> . #\r\t\\\u0000';
  const jobId = 'id/> <urn:evil> "';
  const graph = parseTurtle(createDcat(jobId, text, text));
  assert.equal(value(graph, resource("dataset", jobId), term("dcterms", "title")), text);
  assert.equal(value(graph, resource("dataset", jobId), term("dcterms", "description")), text);
  assert.equal(graph.countQuads(rdf.namedNode("urn:injected"), null, null, null), 0);
  assert.equal(graph.size, parseTurtle(createDcat("clean", "Title", "Description")).size);
  assert.throws(() => createDcat("job", "Title", "Description", { distributionUrl: 'https://example.org/> <urn:p> "' }), /Invalid RDF IRI/);
});

test("materialized metadata uses the same safe serializer for all editable fields", () => {
  const draft = { ...createPublicationMetadataDraft({ jobId: "draft", title: 'Title\n"quoted"', description: "Description\nline" }), publisher: 'A "publisher"\nB', license: "CC-BY-4.0", keywords: ['value\n"quote"'], themes: ['TRAN'], contactPoint: 'Contact\nName', spatialCoverage: 'Place\nName', distributionUrl: "https://example.org/data.csv", reviewed: true };
  for (const create of [createMaterializedDcat, createMaterializedDcatApDe]) {
    const graph = parseTurtle(create(draft));
    assert.equal(value(graph, resource("dataset", "draft"), term("dcterms", "title")), draft.title);
    assert.equal(value(graph, resource("dataset", "draft"), term("dcat", "keyword")), draft.keywords[0]);
    assert.equal(graph.countQuads(null, term("foaf", "name"), rdf.literal(draft.publisher), null), 1);
  }
});

test("PROV-O includes every applied change and ordered rule, excludes rejects and no-ops", () => {
  const changes: ChangeSuggestion[] = Array.from({ length: 175 }, (_, index) => ({ id: "s" + index, rowIndex: index, column: "amount", columnIndex: 1, columnTitle: 'Amount\n"EUR"', oldValue: " 1,50 ", newValue: "1.50", rule: "decimal", rules: ["trim", "decimal"], accepted: true, confidence: 0.9, rationale: "Checked\nagainst source" }));
  const graph = parseTurtle(createProvO("large", [...changes, { ...changes[0], id: "rejected", accepted: false }, { ...changes[0], id: "noop", newValue: changes[0].oldValue }]));
  assert.equal(graph.countQuads(null, term("sodpub", "suggestionId"), null, null), changes.length);
  for (const change of changes) {
    const entity = resource("change", "large", "/" + change.id);
    assert.equal(value(graph, entity, term("sodpub", "oldValue")), change.oldValue);
    assert.equal(value(graph, entity, term("sodpub", "newValue")), change.newValue);
    assert.equal(graph.countQuads(entity, term("sodpub", "appliedRule"), null, null), 2);
    const sequence = graph.getQuads(entity, term("sodpub", "ruleSequence"), null, null)[0].object;
    assert.equal(graph.getQuads(sequence, term("rdf", "_1"), null, null)[0].object.value, resource("rule", "trim").value);
    assert.equal(graph.getQuads(sequence, term("rdf", "_2"), null, null)[0].object.value, resource("rule", "decimal").value);
  }
  assert.throws(() => createProvO("duplicate", [changes[0], changes[0]]), /Duplicate provenance/);
});

test("real SHACL validation records engine, profile, exact inputs and linked report results", async () => {
  const input = metadata();
  const checked = await validateDcatMetadata(input);
  assert.equal(checked.summary.conforms, true);
  assert.equal(checked.summary.engine.name, "rdf-validate-shacl");
  assert.equal(checked.summary.profile, "sodpub-dcat-core-1");
  assert.equal(checked.summary.shapes.sha256, sha256(checked.shapesTurtle));
  assert.equal(checked.summary.artifacts[0].sha256, sha256(input.dcat));
  assert.equal(checked.summary.artifacts[1].sha256, sha256(input.dcatApDe));
  assert.equal(checked.summary.results.length, 0);
  assert.equal(parseTurtle(checked.reportTurtle).countQuads(null, term("sh", "conforms"), rdf.literal("true", term("xsd", "boolean")), null), 1);
});

test("SHACL detects missing, empty, wrong-type and disconnected metadata independently per artifact", async (t) => {
  const input = metadata();
  const cases = [
    { name: "missing title", property: term("dcterms", "title"), replacement: null },
    { name: "blank title", property: term("dcterms", "title"), replacement: rdf.literal(" \n ") },
    { name: "wrong title datatype", property: term("dcterms", "title"), replacement: rdf.literal("7", term("xsd", "integer")) },
    { name: "missing description", property: term("dcterms", "description"), replacement: null },
    { name: "disconnected distribution", property: term("dcat", "distribution"), replacement: rdf.namedNode("urn:undescribed") },
    { name: "download is a literal", property: term("dcat", "downloadURL"), replacement: rdf.literal("https://example.org/data.csv") }
  ];
  for (const item of cases) await t.test(item.name, async () => {
    const graph = parseTurtle(input.dcat);
    const affected = graph.getQuads(null, item.property, null, null);
    graph.removeQuads(affected);
    if (item.replacement) graph.add(rdf.quad(affected[0].subject, item.property, item.replacement));
    const checked = await validateDcatMetadata({ ...input, dcat: serializeTurtle(graph) });
    assert.equal(checked.summary.conforms, false);
    assert.equal(checked.summary.artifacts[1].conforms, true);
    assert.ok(checked.summary.results.some((result) => result.path?.value === item.property.value && result.artifact === "metadata/dcat.ttl"));
    const report = parseTurtle(checked.reportTurtle);
    assert.equal(report.countQuads(null, term("sh", "result"), null, null), checked.summary.results.length);
    assert.ok(checked.summary.results.every((result) => result.focusNode && result.sourceShape && result.sourceConstraintComponent));
  });
  const empty = await validateDcatMetadata({ ...input, dcatApDe: "" });
  assert.equal(empty.summary.conforms, false);
  assert.equal(empty.summary.artifacts[0].conforms, true);
  assert.ok(empty.summary.results.some((result) => result.artifact === "metadata/dcat-ap-de.ttl"));
});

test("malformed Turtle, missing shapes and remote imports never produce a successful validation", async () => {
  const input = metadata();
  await assert.rejects(validateDcatMetadata({ ...input, dcat: '<urn:a> <urn:b> "unterminated' }));
  await assert.rejects(validateDcatMetadata({ ...input, shapesTurtle: "" }), /Missing SODPUB DatasetShape/);
  const shapes = await readFile(new URL("../../../infra/shacl/dcat-dataset-shapes.ttl", import.meta.url), "utf8");
  await assert.rejects(validateDcatMetadata({ ...input, shapesTurtle: shapes + '\n<urn:shapes> <http://www.w3.org/2002/07/owl#imports> <https://invalid.example/shapes> .' }), /importGraph/);
});

test("CSV structure and SHACL conformance remain independent", async () => {
  const checked = await validateDcatMetadata({ ...metadata(), dcat: createDcat("rdf-fixture", " ", "Description") });
  const csv: ValidationResult = { csvwConformant: true, shaclConformant: false, semanticValidation: { status: "not-run", conforms: null }, issues: [] };
  const combined = attachSemanticValidation(csv, checked);
  assert.equal(combined.csvwConformant, true);
  assert.equal(combined.shaclConformant, false);
  assert.equal(combined.semanticValidation?.status, "completed");
  assert.equal(combined.issues[0].source, "shacl");
  assert.equal(attachSemanticValidation(combined, checked).issues.length, combined.issues.length);
});

test("RDF contract checks parse statements instead of accepting tokens inside comments", async () => {
  const input = metadata();
  const semantic = await validateDcatMetadata(input);
  const artifacts = { ...input, prov: createProvO(input.jobId, []), shacl: semantic.reportTurtle };
  assert.equal(createRdfContractValidation({ ...artifacts, dcat: input.dcat.replace(/dcat:/g, "catalog:") }).conformant, true);
  assert.equal(createRdfContractValidation({ ...artifacts, dcat: "# dcat:Dataset dcat:Distribution dcterms:title dcterms:description" }).conformant, false);
  assert.equal(createDcatApDeFieldCoverage("# dcterms:title dcterms:description dcterms:publisher dcat:Distribution").requiredCoverage, 0);
});

test("full pipeline exports all changes, reproducible SHACL evidence and negative findings", async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), "sodpub-rdf-validation-"));
  t.after(async () => {
    if (path.dirname(root) !== os.tmpdir() || !path.basename(root).startsWith("sodpub-rdf-validation-")) throw new Error("Unexpected fixture directory");
    await rm(root, { recursive: true, force: true });
  });
  const paths = createPipelinePaths(root, "many-changes");
  await prepareJobDirectories(paths);
  await writeFile(paths.originalCsvPath, "name\n" + Array.from({ length: 145 }, (_, i) => " Name " + i + " \n").join(""));
  const input = { ...paths, jobId: "many-changes", title: " ", description: "A deliberately invalid metadata title" };
  const initial = await runInitialPipeline(input);
  assert.equal(initial.validation.semanticValidation?.status, "not-run");
  assert.equal(initial.validation.shaclConformant, false);
  const completed = await completePipelineAfterReview({ ...input, decisions: null });
  assert.equal(completed.validationAfter.csvwConformant, true);
  assert.equal(completed.validationAfter.shaclConformant, false);
  const changes = JSON.parse(await readFile(path.join(paths.provenanceDir, "changeset.json"), "utf8"));
  const prov = parseTurtle(await readFile(path.join(paths.provenanceDir, "prov-o.ttl"), "utf8"));
  assert.equal(changes.length, 145);
  assert.equal(prov.countQuads(null, term("sodpub", "suggestionId"), null, null), changes.length);
  const replay = await revalidateSemanticPackage(paths.jobDir);
  assert.equal(replay.inputHashesVerified, true);
  assert.equal(replay.conforms, false);
  const report = await readFile(path.join(paths.reportDir, "report.html"), "utf8");
  assert.match(report, /SHACL engine validation: false/);
  assert.match(report, /http:\/\/purl.org\/dc\/terms\/title/);
  await writeFile(path.join(paths.metadataDir, "dcat.ttl"), createDcat(input.jobId, "Changed", "Changed after snapshot"));
  await assert.rejects(revalidateSemanticPackage(paths.jobDir), /metadata hash mismatch/);
});
