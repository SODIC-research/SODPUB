import { createServer, type Server } from "node:http";
import { mkdtemp, readFile, rm, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { createSodpubApiApp } from "./createApp.js";

type StepResult = {
  id: string;
  route: string;
  expectedStatus: number;
  actualStatus: number;
  passed: boolean;
  contentType: string | null;
  detail: string;
};

const token = "sodpub-connector-smoke-token";

const connectorEnvKeys = [
  "CKAN_BASE_URL",
  "CKAN_API_KEY",
  "RDF_STORE_GRAPH_STORE_ENDPOINT",
  "NEO4J_URI",
  "NEO4J_USER",
  "NEO4J_PASSWORD",
  "S3_ENDPOINT",
  "S3_BUCKET",
  "S3_ACCESS_KEY_ID",
  "S3_SECRET_ACCESS_KEY"
];

const clearConnectorEnvironment = () => {
  for (const key of connectorEnvKeys) delete process.env[key];
};

const startServer = async (dataDir: string) => {
  process.env.SODPUB_AUTH_TOKEN = token;
  clearConnectorEnvironment();
  const { app } = await createSodpubApiApp({ dataDir, autoApprove: false });
  const server = createServer(app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Unable to resolve connector smoke server address");
  return { server, baseUrl: `http://127.0.0.1:${address.port}` };
};

const stopServer = async (server: Server) => {
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
};

const request = async (baseUrl: string, route: string, init: RequestInit = {}, role = "data-steward") => fetch(`${baseUrl}${route}`, {
  ...init,
  headers: {
    Authorization: `Bearer ${token}`,
    "x-sodpub-role": role,
    ...(init.headers ?? {})
  }
});

const jsonRequest = async (baseUrl: string, route: string, body: Record<string, unknown> = {}, role = "data-steward") => request(baseUrl, route, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body)
}, role);

const record = async (results: StepResult[], id: string, route: string, expectedStatus: number, response: Response, detail: string) => {
  const body = response.status === expectedStatus ? "" : await response.clone().text().catch(() => "");
  results.push({
    id,
    route,
    expectedStatus,
    actualStatus: response.status,
    passed: response.status === expectedStatus,
    contentType: response.headers.get("content-type"),
    detail: body ? `${detail}: ${body}` : detail
  });
};

const assertJson = async <T>(response: Response) => await response.json() as T;

const createCompletedJob = async (baseUrl: string) => {
  const csv = await readFile(path.resolve("examples/datasets/accidents-sample.csv"));
  const form = new FormData();
  form.set("title", "Connector Smoke Harness Dataset");
  form.set("description", "Created by SODPUB connector smoke harness");
  form.set("file", new Blob([csv], { type: "text/csv" }), "accidents-sample.csv");

  const createJob = await request(baseUrl, "/api/jobs", { method: "POST", body: form }, "operator");
  if (createJob.status !== 201) {
    throw new Error(`Unable to create connector smoke job: ${createJob.status} ${await createJob.text()}`);
  }
  const created = await assertJson<{ jobId: string }>(createJob);

  const review = await jsonRequest(baseUrl, `/api/jobs/${created.jobId}/review`, { acceptAll: true }, "data-steward");
  if (review.status !== 200) {
    throw new Error(`Unable to complete connector smoke job: ${review.status} ${await review.text()}`);
  }

  return created.jobId;
};

const main = async () => {
  const outputDir = path.resolve(process.argv[2] ?? "data/connector-smoke");
  const tempDir = await mkdtemp(path.join(os.tmpdir(), "sodpub-connector-smoke-"));
  const results: StepResult[] = [];
  let server: Server | null = null;

  try {
    const started = await startServer(tempDir);
    server = started.server;
    const baseUrl = started.baseUrl;
    const jobId = await createCompletedJob(baseUrl);

    const neo4jRead = await request(baseUrl, `/api/jobs/${jobId}/neo4j`, {}, "data-steward");
    await record(results, "CONN-SMOKE-001", "GET /api/jobs/:jobId/neo4j", 200, neo4jRead, "Neo4j artifact overview remains readable without connector configuration");

    const neo4jImportDenied = await jsonRequest(baseUrl, `/api/jobs/${jobId}/neo4j/import`, { actor: "connector-smoke" }, "operator");
    await record(results, "CONN-SMOKE-002", "POST /api/jobs/:jobId/neo4j/import as operator", 403, neo4jImportDenied, "operator cannot execute Neo4j import");

    const neo4jImportUnconfigured = await jsonRequest(baseUrl, `/api/jobs/${jobId}/neo4j/import`, { actor: "connector-smoke" }, "data-steward");
    await record(results, "CONN-SMOKE-003", "POST /api/jobs/:jobId/neo4j/import unconfigured", 409, neo4jImportUnconfigured, "Neo4j import fails closed when unconfigured");

    const neo4jSmokeDenied = await jsonRequest(baseUrl, `/api/jobs/${jobId}/neo4j/smoke`, { actor: "connector-smoke" }, "operator");
    await record(results, "CONN-SMOKE-004", "POST /api/jobs/:jobId/neo4j/smoke as operator", 403, neo4jSmokeDenied, "operator cannot execute Neo4j smoke queries");

    const neo4jSmokeUnconfigured = await jsonRequest(baseUrl, `/api/jobs/${jobId}/neo4j/smoke`, { actor: "connector-smoke" }, "data-steward");
    await record(results, "CONN-SMOKE-005", "POST /api/jobs/:jobId/neo4j/smoke unconfigured", 409, neo4jSmokeUnconfigured, "Neo4j smoke queries fail closed when unconfigured");

    const rdfDenied = await jsonRequest(baseUrl, `/api/jobs/${jobId}/rdf-store/export?dryRun=true`, { actor: "connector-smoke" }, "operator");
    await record(results, "CONN-SMOKE-006", "POST /api/jobs/:jobId/rdf-store/export as operator", 403, rdfDenied, "operator cannot execute RDF store export");

    const rdfUnconfigured = await jsonRequest(baseUrl, `/api/jobs/${jobId}/rdf-store/export?dryRun=true`, { actor: "connector-smoke" }, "data-steward");
    await record(results, "CONN-SMOKE-007", "POST /api/jobs/:jobId/rdf-store/export unconfigured", 409, rdfUnconfigured, "RDF store export fails closed when unconfigured");

    const ckanDenied = await jsonRequest(baseUrl, `/api/jobs/${jobId}/ckan/publish?dryRun=true`, { actor: "connector-smoke" }, "operator");
    await record(results, "CONN-SMOKE-008", "POST /api/jobs/:jobId/ckan/publish as operator", 403, ckanDenied, "operator cannot execute CKAN publication");

    const ckanUnconfigured = await jsonRequest(baseUrl, `/api/jobs/${jobId}/ckan/publish?dryRun=true`, { actor: "connector-smoke" }, "data-steward");
    await record(results, "CONN-SMOKE-009", "POST /api/jobs/:jobId/ckan/publish unconfigured", 409, ckanUnconfigured, "CKAN publication fails closed when unconfigured");

    const s3Denied = await jsonRequest(baseUrl, `/api/jobs/${jobId}/object-storage/export`, { actor: "connector-smoke" }, "operator");
    await record(results, "CONN-SMOKE-010", "POST /api/jobs/:jobId/object-storage/export as operator", 403, s3Denied, "operator cannot execute object storage export");

    const s3Unconfigured = await jsonRequest(baseUrl, `/api/jobs/${jobId}/object-storage/export`, { actor: "connector-smoke" }, "data-steward");
    await record(results, "CONN-SMOKE-011", "POST /api/jobs/:jobId/object-storage/export unconfigured", 409, s3Unconfigured, "object storage export fails closed when unconfigured");

    const connectorOverview = await request(baseUrl, `/api/jobs/${jobId}/connectors`, {}, "data-steward");
    await record(results, "CONN-SMOKE-012", "GET /api/jobs/:jobId/connectors", 200, connectorOverview, "connector evidence overview remains readable");

    const passed = results.every((step) => step.passed);
    const report = {
      schemaVersion: "sodpub-connector-smoke-test-report-1.86.0",
      generatedAt: new Date().toISOString(),
      passed,
      jobId,
      dataDir: tempDir,
      summary: {
        total: results.length,
        passed: results.filter((step) => step.passed).length,
        failed: results.filter((step) => !step.passed).length
      },
      results
    };

    const coverage = {
      schemaVersion: "sodpub-connector-smoke-coverage-result-1.86.0",
      generatedAt: new Date().toISOString(),
      coveredConnectors: [
        { connector: "CKAN", configuredExecution: false, failClosed: true, roleBoundary: true },
        { connector: "RDF Store", configuredExecution: false, failClosed: true, roleBoundary: true },
        { connector: "Neo4j", configuredExecution: false, failClosed: true, roleBoundary: true },
        { connector: "Object Storage", configuredExecution: false, failClosed: true, roleBoundary: true }
      ],
      remainingCoverage: [
        "configured CKAN publication against disposable CKAN",
        "configured RDF Graph Store upload against disposable triplestore",
        "configured Neo4j import against disposable Neo4j",
        "configured object storage export against disposable S3-compatible service"
      ]
    };

    const environmentMatrix = {
      schemaVersion: "sodpub-connector-smoke-environment-matrix-1.86.0",
      generatedAt: new Date().toISOString(),
      requiredEnvironmentForConfiguredRuns: {
        ckan: ["CKAN_BASE_URL", "CKAN_API_KEY"],
        rdfStore: ["RDF_STORE_GRAPH_STORE_ENDPOINT"],
        neo4j: ["NEO4J_URI", "NEO4J_USER", "NEO4J_PASSWORD"],
        objectStorage: ["S3_ENDPOINT", "S3_BUCKET", "S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY"]
      },
      enforcedInThisRun: "all connector environment variables are cleared to verify fail-closed behavior"
    };

    await mkdir(outputDir, { recursive: true });
    await writeFile(path.join(outputDir, "connector-smoke-test-report.json"), JSON.stringify(report, null, 2), "utf-8");
    await writeFile(path.join(outputDir, "connector-smoke-coverage.json"), JSON.stringify(coverage, null, 2), "utf-8");
    await writeFile(path.join(outputDir, "connector-smoke-environment-matrix.json"), JSON.stringify(environmentMatrix, null, 2), "utf-8");

    console.log(JSON.stringify(report, null, 2));

    if (!passed) process.exitCode = 1;
  } finally {
    if (server) await stopServer(server);
    await rm(tempDir, { recursive: true, force: true });
    delete process.env.SODPUB_AUTH_TOKEN;
  }
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
