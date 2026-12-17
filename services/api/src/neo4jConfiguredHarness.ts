import { createServer, type Server } from "node:http";
import { mkdtemp, readFile, rm, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { createSodpubApiApp } from "./createApp.js";

type StepResult = {
  id: string;
  route: string;
  expectedStatus: number | "skipped";
  actualStatus: number | "skipped";
  passed: boolean;
  contentType: string | null;
  detail: string;
};

const token = "sodpub-neo4j-configured-token";

const requiredEnv = ["NEO4J_URI", "NEO4J_USER", "NEO4J_PASSWORD"];

const isEnabled = () => process.env.SODPUB_RUN_NEO4J_CONFIGURED === "true" && requiredEnv.every((key) => Boolean(process.env[key]));

const stopServer = async (server: Server) => {
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
};

const startApi = async (dataDir: string) => {
  process.env.SODPUB_AUTH_TOKEN = token;
  const { app } = await createSodpubApiApp({ dataDir, autoApprove: false });
  const server = createServer(app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Unable to resolve API server address");
  return { server, baseUrl: `http://127.0.0.1:${address.port}` };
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
  form.set("title", "Neo4j Configured Harness Dataset");
  form.set("description", "Created by SODPUB Neo4j configured harness");
  form.set("file", new Blob([csv], { type: "text/csv" }), "accidents-sample.csv");

  const createJob = await request(baseUrl, "/api/jobs", { method: "POST", body: form }, "operator");
  if (createJob.status !== 201) throw new Error(`Unable to create job: ${createJob.status} ${await createJob.text()}`);
  const created = await assertJson<{ jobId: string }>(createJob);
  const review = await jsonRequest(baseUrl, `/api/jobs/${created.jobId}/review`, { acceptAll: true }, "data-steward");
  if (review.status !== 200) throw new Error(`Unable to complete review: ${review.status} ${await review.text()}`);
  return created.jobId;
};

const addSkipped = (results: StepResult[], id: string, route: string, detail: string) => {
  results.push({
    id,
    route,
    expectedStatus: "skipped",
    actualStatus: "skipped",
    passed: true,
    contentType: null,
    detail
  });
};

const main = async () => {
  const outputDir = path.resolve(process.argv[2] ?? "data/neo4j-configured");
  const tempDir = await mkdtemp(path.join(os.tmpdir(), "sodpub-neo4j-configured-"));
  const results: StepResult[] = [];
  let server: Server | null = null;
  let jobId: string | null = null;
  const enabled = isEnabled();

  try {
    if (!enabled) {
      addSkipped(results, "NEO4J-CONF-001", "environment", "configured Neo4j test skipped because SODPUB_RUN_NEO4J_CONFIGURED=true and NEO4J_URI, NEO4J_USER, NEO4J_PASSWORD are required");
    } else {
      const api = await startApi(tempDir);
      server = api.server;
      jobId = await createCompletedJob(api.baseUrl);

      const importDenied = await jsonRequest(api.baseUrl, `/api/jobs/${jobId}/neo4j/import`, { actor: "neo4j-configured-harness" }, "operator");
      await record(results, "NEO4J-CONF-001", "POST /api/jobs/:jobId/neo4j/import as operator", 403, importDenied, "operator cannot execute configured Neo4j import");

      const importAllowed = await jsonRequest(api.baseUrl, `/api/jobs/${jobId}/neo4j/import`, { actor: "neo4j-configured-harness" }, "data-steward");
      await record(results, "NEO4J-CONF-002", "POST /api/jobs/:jobId/neo4j/import configured", 200, importAllowed, "configured Neo4j import succeeds against external Bolt service");

      const smokeDenied = await jsonRequest(api.baseUrl, `/api/jobs/${jobId}/neo4j/smoke`, { actor: "neo4j-configured-harness" }, "operator");
      await record(results, "NEO4J-CONF-003", "POST /api/jobs/:jobId/neo4j/smoke as operator", 403, smokeDenied, "operator cannot execute configured Neo4j smoke queries");

      const smokeAllowed = await jsonRequest(api.baseUrl, `/api/jobs/${jobId}/neo4j/smoke`, { actor: "neo4j-configured-harness" }, "data-steward");
      await record(results, "NEO4J-CONF-004", "POST /api/jobs/:jobId/neo4j/smoke configured", 200, smokeAllowed, "configured Neo4j smoke queries succeed against external Bolt service");

      const overview = await request(api.baseUrl, `/api/jobs/${jobId}/neo4j`, {}, "data-steward");
      await record(results, "NEO4J-CONF-005", "GET /api/jobs/:jobId/neo4j", 200, overview, "Neo4j overview remains readable after configured execution");
    }

    const passed = results.every((step) => step.passed);
    const report = {
      schemaVersion: "sodpub-neo4j-configured-test-report-1.88.0",
      generatedAt: new Date().toISOString(),
      passed,
      enabled,
      jobId,
      dataDir: enabled ? tempDir : null,
      summary: {
        total: results.length,
        passed: results.filter((step) => step.passed).length,
        failed: results.filter((step) => !step.passed).length,
        skipped: results.filter((step) => step.expectedStatus === "skipped").length
      },
      requiredEnvironment: requiredEnv,
      activation: "SODPUB_RUN_NEO4J_CONFIGURED=true",
      results
    };

    const coverage = {
      schemaVersion: "sodpub-neo4j-configured-coverage-result-1.88.0",
      generatedAt: new Date().toISOString(),
      mode: enabled ? "configured-executed" : "configured-skipped",
      coveredWhenEnabled: [
        "POST /api/jobs/:jobId/neo4j/import role boundary",
        "POST /api/jobs/:jobId/neo4j/import configured execution",
        "POST /api/jobs/:jobId/neo4j/smoke role boundary",
        "POST /api/jobs/:jobId/neo4j/smoke configured execution",
        "GET /api/jobs/:jobId/neo4j overview"
      ],
      remainingWhenSkipped: enabled ? [] : ["provide disposable Neo4j Bolt service and enable SODPUB_RUN_NEO4J_CONFIGURED=true"]
    };

    const environment = {
      schemaVersion: "sodpub-neo4j-configured-environment-contract-1.88.0",
      generatedAt: new Date().toISOString(),
      activation: "SODPUB_RUN_NEO4J_CONFIGURED=true",
      requiredEnvironment: {
        NEO4J_URI: "bolt://127.0.0.1:7687",
        NEO4J_USER: "neo4j",
        NEO4J_PASSWORD: "<test-password>"
      },
      recommendedDisposableService: "Neo4j 5 container with Bolt exposed on 7687 and a temporary test password"
    };

    await mkdir(outputDir, { recursive: true });
    await writeFile(path.join(outputDir, "neo4j-configured-test-report.json"), JSON.stringify(report, null, 2), "utf-8");
    await writeFile(path.join(outputDir, "neo4j-configured-coverage.json"), JSON.stringify(coverage, null, 2), "utf-8");
    await writeFile(path.join(outputDir, "neo4j-configured-environment-contract.json"), JSON.stringify(environment, null, 2), "utf-8");

    console.log(JSON.stringify(report, null, 2));

    if (!passed) process.exitCode = 1;
  } finally {
    if (server) await stopServer(server).catch(() => undefined);
    await rm(tempDir, { recursive: true, force: true });
    delete process.env.SODPUB_AUTH_TOKEN;
  }
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
