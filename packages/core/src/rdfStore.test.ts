import test from "node:test";
import assert from "node:assert/strict";
import { createNamedGraphIndex, createRdfStoreExportPlan, createRdfStoreReadiness, createSparqlSmokeQueries, rdfArtifacts } from "./rdfStore.js";

test("creates RDF store export plan", () => {
  const plan = createRdfStoreExportPlan({ jobId: "job-1", title: "Dataset" });
  assert.equal(plan.graphCount, rdfArtifacts.length);
  assert.ok(plan.graphs[0].namedGraph.includes("job-1"));
});

test("creates named graph index", () => {
  const index = createNamedGraphIndex({ jobId: "job-1", title: "Dataset" });
  assert.equal(index.namedGraphs.length, rdfArtifacts.length);
  assert.ok(index.namedGraphs.some((graph) => graph.localPath === "metadata/dcat.ttl"));
});

test("creates SPARQL smoke queries", () => {
  const queries = createSparqlSmokeQueries("job-1");
  assert.ok(queries.includes("ASK WHERE"));
  assert.ok(queries.includes("dcat:Dataset"));
});

test("creates RDF store readiness gate", () => {
  const readiness = createRdfStoreReadiness({
    rdfArtifactCount: rdfArtifacts.length,
    contractConformant: true,
    dcatRequiredCoverage: 1
  });
  assert.equal(readiness.ready, true);
});
