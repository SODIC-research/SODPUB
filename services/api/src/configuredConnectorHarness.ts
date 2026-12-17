import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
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

type MockRecord = {
  method: string;
  url: string;
  bodyBytes: number;
};

const token = "sodpub-configured-connector-token";

const readBody = async (req: IncomingMessage) => {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  return Buffer.concat(chunks);
};

const json = (res: ServerResponse, status: number, body: unknown) => {
  const payload = JSON.stringify(body);
  res.writeHead(status, { "content-type": "application/json", "content-length": Buffer.byteLength(payload) });
  res.end(payload);
};

const startMockServer = async (handler: (req: IncomingMessage, res: ServerResponse, records: MockRecord[]) => Promise<void> | void) => {
  const records: MockRecord[] = [];
  const server = createServer(async (req, res) => {
    try {
      await handler(req, res, records);
    } catch (error) {
      json(res, 500, { error: error instanceof Error ? error.message : "mock server failed" });
    }
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Unable to resolve mock server address");
  return { server, records, baseUrl: `http://127.0.0.1:${address.port}` };
};

const stopServer = async (server: Server) => {
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
};

const startCkanMock = () => startMockServer(async (req, res, records) => {
  const body = await readBody(req);
  records.push({ method: req.method ?? "GET", url: req.url ?? "/", bodyBytes: body.length });
  if (req.url?.includes('/api/3/action/package_show')) {
    json(res, 404, { success: false, error: { __type: 'Not Found Error' } });
    return;
  }
  if (req.url?.includes("/api/3/action/package_create")) {
    json(res, 200, { success: true, result: { id: "mock-package-id", name: "mock-package" } });
    return;
  }
  if (req.url?.includes("/api/3/action/resource_create")) {
    json(res, 200, { success: true, result: { id: `mock-resource-${records.length}` } });
    return;
  }
  json(res, 404, { success: false, error: "unknown CKAN action" });
});

const startRdfMock = () => startMockServer(async (req, res, records) => {
  const body = await readBody(req);
  records.push({ method: req.method ?? "GET", url: req.url ?? "/", bodyBytes: body.length });
  if (req.method === "PUT" && req.url?.startsWith("/graph")) {
    res.writeHead(200, { "content-type": "text/plain" });
    res.end("ok");
    return;
  }
  json(res, 404, { error: "unknown RDF graph store request" });
});

const startS3Mock = () => startMockServer(async (req, res, records) => {
  const body = await readBody(req);
  records.push({ method: req.method ?? "GET", url: req.url ?? "/", bodyBytes: body.length });
  if (req.method === "PUT") {
    res.writeHead(200, {
      etag: "\"mock-etag\"",
      "x-amz-request-id": "mock-request-id",
      "x-amz-id-2": "mock-id"
    });
    res.end();
    return;
  }
  json(res, 200, { ok: true });
});

const startApi = async (dataDir: string, endpoints: { ckan: string; rdf: string; s3: string }) => {
  for (const key of Object.keys(process.env)) if (/^(POSTGRES_|ZEEBE_)/.test(key) || key === 'DATABASE_URL') delete process.env[key];
  process.env.SODPUB_DCAT_PROFILE_CACHE = path.resolve(process.env.SODPUB_DCAT_PROFILE_CACHE ?? 'data/shacl-profiles/dcat-ap-de-3.0');
  process.env.SODPUB_MONITOR_INTERVAL_MS = '0';
  process.env.SODPUB_AUTH_TOKEN = token;
  process.env.CKAN_BASE_URL = endpoints.ckan;
  process.env.CKAN_API_KEY = "mock-api-key";
  process.env.CKAN_OWNER_ORG = 'mock-office';
  process.env.CKAN_LICENSE_URI = 'http://dcat-ap.de/def/licenses/cc-by/4.0';
  process.env.CKAN_LICENSE_ID = 'cc-by';
  process.env.RDF_STORE_GRAPH_STORE_ENDPOINT = `${endpoints.rdf}/graph`;
  process.env.S3_ENDPOINT = endpoints.s3;
  process.env.S3_BUCKET = "sodpub-configured-connector-test";
  process.env.S3_ACCESS_KEY_ID = "mock-access-key";
  process.env.S3_SECRET_ACCESS_KEY = "mock-secret-key";
  process.env.S3_REGION = "us-east-1";
  process.env.S3_FORCE_PATH_STYLE = "true";
  delete process.env.NEO4J_URI;
  delete process.env.NEO4J_USER;
  delete process.env.NEO4J_PASSWORD;

  const { app, close } = await createSodpubApiApp({ dataDir, autoApprove: false });
  const server = createServer(app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Unable to resolve API server address");
  return { server, baseUrl: `http://127.0.0.1:${address.port}`, close };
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
  form.set("title", "Configured Connector Harness Dataset");
  form.set("description", "Created by SODPUB configured connector harness");
  form.set("file", new Blob([csv], { type: "text/csv" }), "accidents-sample.csv");

  const createJob = await request(baseUrl, "/api/jobs", { method: "POST", body: form }, "operator");
  if (createJob.status !== 201) throw new Error(`Unable to create job: ${createJob.status} ${await createJob.text()}`);
  const created = await assertJson<{ jobId: string }>(createJob);
  const review = await jsonRequest(baseUrl, `/api/jobs/${created.jobId}/review`, { acceptAll: true }, "data-steward");
  if (review.status !== 200) throw new Error(`Unable to complete review: ${review.status} ${await review.text()}`);
  const job = `/api/jobs/${created.jobId}`;
  const metadata = await assertJson<{ draftRevision: string }>(await request(baseUrl, job + '/publication-metadata'));
  const edited = await jsonRequest(baseUrl, job + '/publication-metadata/update', {
    draftRevision: metadata.draftRevision, actor: 'mock-steward', rationale: 'Synthetic connector test metadata',
    license: process.env.CKAN_LICENSE_URI, publisher: 'Mock office', themes: ['TRAN'], reviewed: true
  });
  if (edited.status !== 200) throw new Error('Metadata edit failed: ' + await edited.text());
  const current = await assertJson<{ draftRevision: string }>(edited);
  const validated = await jsonRequest(baseUrl, job + '/metadata-materialization/run', { draftRevision: current.draftRevision });
  const validation = await assertJson<{ approvalState?: { readyForHarvesting: boolean } }>(validated);
  if (!validation.approvalState?.readyForHarvesting) throw new Error('Configured connector fixture requires the locked local DCAT profile. Run npm run profile:fetch.');
  const ledger = await assertJson<{ requiredRoles: string[] }>(await request(baseUrl, job + '/approval/signoffs'));
  for (const role of ledger.requiredRoles) {
    const response = await jsonRequest(baseUrl, job + '/approval/signoff', { role, actor: 'mock-reviewer', rationale: 'Synthetic test approval', decision: 'approved' }, role);
    if (response.status !== 200) throw new Error('Fixture signoff failed: ' + await response.text());
  }
  return created.jobId;
};

const main = async () => {
  const outputDir = path.resolve(process.argv[2] ?? "data/configured-connectors");
  const tempDir = await mkdtemp(path.join(os.tmpdir(), "sodpub-configured-connectors-"));
  const results: StepResult[] = [];
  const servers: Server[] = [];
  let closeApi: (() => Promise<void>) | undefined;

  try {
    const ckan = await startCkanMock();
    const rdf = await startRdfMock();
    const s3 = await startS3Mock();
    servers.push(ckan.server, rdf.server, s3.server);

    const api = await startApi(tempDir, { ckan: ckan.baseUrl, rdf: rdf.baseUrl, s3: s3.baseUrl });
    closeApi = api.close;
    servers.push(api.server);

    const jobId = await createCompletedJob(api.baseUrl);

    const ckanDenied = await jsonRequest(api.baseUrl, `/api/jobs/${jobId}/ckan/publish?dryRun=false`, { actor: "configured-connector-harness" }, "operator");
    await record(results, "CONF-CONN-001", "POST /api/jobs/:jobId/ckan/publish configured as operator", 403, ckanDenied, "operator cannot execute configured CKAN publication");

    const ckanPreview = await assertJson<{ revision: string }>(await request(api.baseUrl, `/api/jobs/${jobId}/ckan/preview`));
    const ckanPublish = await jsonRequest(api.baseUrl, `/api/jobs/${jobId}/ckan/publish?dryRun=false`, { actor: "configured-connector-harness", revision: ckanPreview.revision }, "data-steward");
    await record(results, "CONF-CONN-002", "POST /api/jobs/:jobId/ckan/publish configured", 200, ckanPublish, "configured CKAN publication succeeds against local mock");

    const rdfDenied = await jsonRequest(api.baseUrl, `/api/jobs/${jobId}/rdf-store/export?dryRun=false`, { actor: "configured-connector-harness" }, "operator");
    await record(results, "CONF-CONN-003", "POST /api/jobs/:jobId/rdf-store/export configured as operator", 403, rdfDenied, "operator cannot execute configured RDF store export");

    const rdfExport = await jsonRequest(api.baseUrl, `/api/jobs/${jobId}/rdf-store/export?dryRun=false`, { actor: "configured-connector-harness" }, "data-steward");
    await record(results, "CONF-CONN-004", "POST /api/jobs/:jobId/rdf-store/export configured", 200, rdfExport, "configured RDF store export succeeds against local mock");

    const s3Denied = await jsonRequest(api.baseUrl, `/api/jobs/${jobId}/object-storage/export`, { actor: "configured-connector-harness" }, "operator");
    await record(results, "CONF-CONN-005", "POST /api/jobs/:jobId/object-storage/export configured as operator", 403, s3Denied, "operator cannot execute configured object storage export");

    const s3Export = await jsonRequest(api.baseUrl, `/api/jobs/${jobId}/object-storage/export`, { actor: "configured-connector-harness" }, "data-steward");
    await record(results, "CONF-CONN-006", "POST /api/jobs/:jobId/object-storage/export configured", 200, s3Export, "configured object storage export succeeds against local mock");

    const neo4jConfiguredStatus = await request(api.baseUrl, `/api/jobs/${jobId}/neo4j`, {}, "data-steward");
    await record(results, "CONF-CONN-007", "GET /api/jobs/:jobId/neo4j with Neo4j intentionally unconfigured", 200, neo4jConfiguredStatus, "Neo4j overview remains readable while configured Bolt test remains planned");

    const connectors = await request(api.baseUrl, `/api/jobs/${jobId}/connectors`, {}, "data-steward");
    await record(results, "CONF-CONN-008", "GET /api/jobs/:jobId/connectors after configured connector calls", 200, connectors, "connector evidence overview remains readable after configured mock calls");

    const ckanCalls = ckan.records.filter((entry) => entry.url.includes("/api/3/action/"));
    const rdfPuts = rdf.records.filter((entry) => entry.method === "PUT");
    const s3Puts = s3.records.filter((entry) => entry.method === "PUT");

    const mockAssertions: StepResult[] = [
      {
        id: "CONF-CONN-MOCK-001",
        route: "CKAN mock calls",
        expectedStatus: 1,
        actualStatus: ckanCalls.length >= 1 ? 1 : 0,
        passed: ckanCalls.length >= 1,
        contentType: null,
        detail: `observed ${ckanCalls.length} CKAN action calls`
      },
      {
        id: "CONF-CONN-MOCK-002",
        route: "RDF mock PUT calls",
        expectedStatus: 1,
        actualStatus: rdfPuts.length >= 1 ? 1 : 0,
        passed: rdfPuts.length >= 1,
        contentType: null,
        detail: `observed ${rdfPuts.length} RDF PUT calls`
      },
      {
        id: "CONF-CONN-MOCK-003",
        route: "S3 mock PUT calls",
        expectedStatus: 1,
        actualStatus: s3Puts.length >= 1 ? 1 : 0,
        passed: s3Puts.length >= 1,
        contentType: null,
        detail: `observed ${s3Puts.length} S3 PUT calls`
      }
    ];
    results.push(...mockAssertions);

    const passed = results.every((step) => step.passed);
    const report = {
      schemaVersion: "sodpub-configured-connector-test-report-1.87.0",
      generatedAt: new Date().toISOString(),
      passed,
      jobId,
      dataDir: tempDir,
      summary: {
        total: results.length,
        passed: results.filter((step) => step.passed).length,
        failed: results.filter((step) => !step.passed).length
      },
      mockSummary: {
        ckanCalls: ckan.records,
        rdfCalls: rdf.records,
        s3Calls: s3.records
      },
      results
    };

    const coverage = {
      schemaVersion: "sodpub-configured-connector-coverage-result-1.87.0",
      generatedAt: new Date().toISOString(),
      coveredConfiguredConnectors: [
        { connector: "CKAN", mode: "configured local mock", sideEffectObserved: ckanCalls.length >= 1 },
        { connector: "RDF Store", mode: "configured local mock", sideEffectObserved: rdfPuts.length >= 1 },
        { connector: "Object Storage", mode: "configured local S3-compatible mock", sideEffectObserved: s3Puts.length >= 1 }
      ],
      remainingConfiguredConnectors: [
        { connector: "Neo4j", reason: "requires Bolt-compatible disposable Neo4j service rather than HTTP mock" }
      ]
    };

    const mockServiceContract = {
      schemaVersion: "sodpub-configured-connector-mock-service-contract-1.87.0",
      generatedAt: new Date().toISOString(),
      mockServices: {
        ckan: { baseUrl: ckan.baseUrl, expectedActions: ["package_create", "resource_create"] },
        rdfStore: { graphStoreEndpoint: `${rdf.baseUrl}/graph`, expectedMethod: "PUT" },
        objectStorage: { endpoint: s3.baseUrl, expectedMethod: "PUT", protocol: "S3-compatible HTTP" }
      }
    };

    await mkdir(outputDir, { recursive: true });
    await writeFile(path.join(outputDir, "configured-connector-test-report.json"), JSON.stringify(report, null, 2), "utf-8");
    await writeFile(path.join(outputDir, "configured-connector-coverage.json"), JSON.stringify(coverage, null, 2), "utf-8");
    await writeFile(path.join(outputDir, "configured-connector-mock-service-contract.json"), JSON.stringify(mockServiceContract, null, 2), "utf-8");

    console.log(JSON.stringify(report, null, 2));

    if (!passed) process.exitCode = 1;
  } finally {
    await closeApi?.();
    for (const server of servers.reverse()) await stopServer(server).catch(() => undefined);
    if (path.dirname(path.resolve(tempDir)) !== path.resolve(os.tmpdir()) || !path.basename(tempDir).startsWith('sodpub-configured-connectors-')) throw new Error('Unexpected fixture directory');
    await rm(tempDir, { recursive: true, force: true });
    delete process.env.SODPUB_AUTH_TOKEN;
    delete process.env.CKAN_BASE_URL;
    delete process.env.CKAN_API_KEY;
    delete process.env.CKAN_OWNER_ORG;
    delete process.env.CKAN_LICENSE_URI;
    delete process.env.CKAN_LICENSE_ID;
    delete process.env.RDF_STORE_GRAPH_STORE_ENDPOINT;
    delete process.env.S3_ENDPOINT;
    delete process.env.S3_BUCKET;
    delete process.env.S3_ACCESS_KEY_ID;
    delete process.env.S3_SECRET_ACCESS_KEY;
    delete process.env.S3_REGION;
    delete process.env.S3_FORCE_PATH_STYLE;
  }
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
