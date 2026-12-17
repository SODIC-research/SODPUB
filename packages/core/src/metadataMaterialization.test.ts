import test from "node:test";
import assert from "node:assert/strict";
import { createMaterializationReport, createMaterializedDcat, createMaterializedDcatApDe, createMetadataMaterializationApiContract, createMetadataMaterializationPlan, createMetadataMaterializationReadiness, createMetadataSyncStatus } from "./metadataMaterialization.js";
import { createPublicationMetadataDraft } from "./metadataStewardship.js";
import { parseTurtle, resource, term } from "./rdf.js";

const incompleteDraft = createPublicationMetadataDraft({ jobId: "job-1", title: "Dataset", description: "Description" });
const completeDraft = {
  ...incompleteDraft,
  publisher: "Example Publisher",
  license: "CC-BY-4.0",
  keywords: ["open data", "transport"],
  themes: ["TRAN"],
  landingPage: "https://example.org/dataset",
  distributionUrl: "https://example.org/dataset.csv",
  reviewed: true
};

test("creates materialized DCAT", () => {
  const dcat = createMaterializedDcat(completeDraft);
  assert.ok(dcat.includes('dcterms:license "CC-BY-4.0"'));
  assert.ok(dcat.includes('dcat:keyword "transport"'));
  assert.ok(dcat.includes("https://example.org/dataset.csv"));
});

test("creates materialized DCAT-AP.de-oriented metadata", () => {
  const dcatApDe = createMaterializedDcatApDe(completeDraft);
  assert.ok(dcatApDe.includes("adms:identifier"));
  assert.ok(dcatApDe.includes("TRAN"));
});

test("creates materialization plan and readiness", () => {
  const plan = createMetadataMaterializationPlan();
  const incomplete = createMetadataMaterializationReadiness(incompleteDraft);
  const complete = createMetadataMaterializationReadiness(completeDraft);
  assert.ok(plan.targets.some((target) => target.artifact === "metadata/dcat.ttl"));
  assert.equal(incomplete.readyForMaterialization, false);
  assert.equal(complete.readyForMaterialization, true);
});

test("creates materialization report and sync status", () => {
  const report = createMaterializationReport(completeDraft, { materialized: true });
  const status = createMetadataSyncStatus(completeDraft, true);
  assert.equal(report.materialized, true);
  assert.ok(report.generatedTargets.includes("metadata/dcat-ap-de.ttl"));
  assert.equal(status.synchronized, true);
});

test("creates metadata materialization API contract", () => {
  const contract = createMetadataMaterializationApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("metadata-materialization/run")));
});

test("identical metadata retains byte-identical RDF after other materializations", () => {
  const draft = { ...completeDraft, contactPoint: "Data office", contactEmail: "data@example.org", spatialCoverage: "Berlin", temporalStart: "2024-01-01" };
  for (const create of [createMaterializedDcat, createMaterializedDcatApDe]) {
    const before = create(draft);
    create({ ...draft, jobId: "unrelated-job", publisher: "Another publisher" });
    assert.equal(create({ ...draft }), before);
    assert.notEqual(create({ ...draft, description: "Changed description" }), before);
  }
});

test("generated metadata blank nodes cannot merge publishers from different jobs", () => {
  const graph = parseTurtle(createMaterializedDcatApDe(completeDraft) + "\n" + createMaterializedDcatApDe({ ...completeDraft, jobId: "job-2", publisher: "Different publisher" }));
  const first = graph.getQuads(resource("dataset", "job-1"), term("dcterms", "publisher"), null, null)[0].object;
  const second = graph.getQuads(resource("dataset", "job-2"), term("dcterms", "publisher"), null, null)[0].object;
  assert.equal(first.equals(second), false);
  assert.equal(graph.getQuads(first, term("foaf", "name"), null, null).length, 1);
  assert.equal(graph.getQuads(second, term("foaf", "name"), null, null)[0].object.value, "Different publisher");
});
