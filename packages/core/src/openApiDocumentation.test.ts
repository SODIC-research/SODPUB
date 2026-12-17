import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createApiClientGenerationPlan, createApiDocsReadinessGate, createApiDocumentationPortalSpec, createApiExampleRequests, createOpenApiApiContract, createOpenApiEndpointIndex, createOpenApiSpec, createPostmanCollection } from "./openApiDocumentation.js";

test("creates OpenAPI spec", () => {
  const spec = createOpenApiSpec();
  assert.equal(spec.openapi, "3.1.0");
  assert.equal(spec.info.version, JSON.parse(readFileSync(new URL("../../../package.json", import.meta.url), "utf8")).version);
  assert.ok(spec.paths["/api/jobs"]);
  assert.ok(spec.components.securitySchemes.bearerAuth);
  assert.ok(spec.paths["/api/user-statistics/events"]);
  assert.ok(spec.components.schemas.FrontendUserStatisticsEvent);
});

test("creates OpenAPI endpoint index", () => {
  const index = createOpenApiEndpointIndex();
  assert.ok(index.endpointCount > 10);
  assert.ok(index.groups.some((group) => group.group === "jobs"));
});

test("creates API client generation plan and portal spec", () => {
  const plan = createApiClientGenerationPlan();
  const portal = createApiDocumentationPortalSpec();
  assert.ok(plan.recommendedGenerators.some((generator) => generator.language === "typescript-fetch"));
  assert.ok(portal.pages.some((page) => page.page === "OpenAPI"));
});

test("creates API example requests", () => {
  const examples = createApiExampleRequests();
  assert.ok(examples.examples.some((example) => example.id === "upload-csv"));
});

test("creates Postman collection", () => {
  const collection = createPostmanCollection();
  assert.equal(collection.info.name, "SODPUB API");
  assert.ok(collection.item.length > 10);
});

test("creates API docs readiness gate and API contract", () => {
  const gate = createApiDocsReadinessGate();
  const contract = createOpenApiApiContract();
  assert.equal(gate.passed, true);
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path === "/api/docs/openapi.json"));
});
