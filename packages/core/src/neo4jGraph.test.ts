import test from "node:test";
import assert from "node:assert/strict";
import { createNeo4jApiContract, createNeo4jConstraintCypher, createNeo4jGraphModel, createNeo4jImportCypher, createNeo4jImportPlan, createNeo4jImportResultPlaceholder, createNeo4jReadiness, createNeo4jSmokeQueryCypher, createNeo4jSmokeQuerySuite } from "./neo4jGraph.js";

const input = {
  jobId: "job-1",
  title: "Dataset",
  description: "Description",
  qualityBefore: { technical: 1, completeness: 0.8, consistency: 0.6, metadata: 0.6, overall: 0.75, metrics: {} },
  qualityAfter: { technical: 1, completeness: 0.9, consistency: 0.9, metadata: 0.9, overall: 0.925, metrics: {} },
  validationAfter: { csvwConformant: true, shaclConformant: true, issues: [{ severity: "warning" as const, message: "Check value", path: "value" }] },
  reviewedSuggestions: [
    { id: "s1", rowIndex: 0, column: "value", oldValue: "1,2", newValue: "1.2", rule: "value.normalize_decimal", confidence: 0.9, accepted: true }
  ]
};

test("creates Neo4j graph model", () => {
  const model = createNeo4jGraphModel();
  assert.ok(model.labels.some((label) => label.label === "SodpubRun"));
  assert.ok(model.relationships.some((relationship) => relationship.type === "PRODUCED"));
});

test("creates Neo4j constraint and import Cypher", () => {
  const constraints = createNeo4jConstraintCypher();
  const cypher = createNeo4jImportCypher(input);
  assert.ok(constraints.includes("CREATE CONSTRAINT"));
  assert.ok(cypher.includes("MERGE (run:SodpubRun"));
  assert.ok(cypher.includes("QualityMetric"));
  assert.ok(cypher.includes("Suggestion"));
});

test("creates Neo4j import plan and readiness", () => {
  const plan = createNeo4jImportPlan(input);
  const readiness = createNeo4jReadiness(input);
  assert.equal(plan.expectedNodes.qualityMetrics, 3);
  assert.equal(readiness.ready, true);
});

test("creates Neo4j smoke query suite and Cypher", () => {
  const suite = createNeo4jSmokeQuerySuite("job-1");
  const cypher = createNeo4jSmokeQueryCypher("job-1");
  assert.ok(suite.queries.some((query) => query.id === "run-exists"));
  assert.ok(cypher.includes("SodpubRun"));
});

test("creates Neo4j placeholder and API contract", () => {
  const placeholder = createNeo4jImportResultPlaceholder();
  const contract = createNeo4jApiContract();
  assert.equal(placeholder.executionState, "not-executed");
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("neo4j/smoke")));
});
