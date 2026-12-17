import { createServer, type Server } from "node:http";
import { mkdtemp, readFile, rm, writeFile, mkdir, symlink } from "node:fs/promises";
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

type DictionaryResponse = {
  draft: {
    dictionary: Array<{
      column: string;
      datatype?: string;
      description?: string;
      required?: boolean;
    }>;
  };
};

type PublicationMetadataResponse = {
  draft: {
    title: string;
    description: string;
    publisher: string;
    license: string | null;
    keywords: string[];
    themes: string[];
    distributionUrl: string;
  };
};

type SignoffLedger = {
  requiredRoles: string[];
  records: Array<{ role: string; decision: string }>;
};

const token = "sodpub-api-integration-token";

const startServer = async (dataDir: string) => {
  process.env.SODPUB_AUTH_TOKEN = token;
  const { app, audit, close } = await createSodpubApiApp({ dataDir, autoApprove: false });
  const server = createServer(app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Unable to resolve integration server address");
  return { server, baseUrl: `http://127.0.0.1:${address.port}`, audit, close };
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

const jsonRequest = async (baseUrl: string, route: string, body: Record<string, unknown>, role = "data-steward") => request(baseUrl, route, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body)
}, role);

const record = async (results: StepResult[], id: string, route: string, expectedStatus: number, response: Response, detail: string) => {
  results.push({
    id,
    route,
    expectedStatus,
    actualStatus: response.status,
    passed: response.status === expectedStatus,
    contentType: response.headers.get("content-type"),
    detail
  });
};

const assertJson = async <T>(response: Response) => await response.json() as T;

const main = async () => {
  const outputDir = path.resolve(process.argv[2] ?? "data/api-integration");
  const tempDir = await mkdtemp(path.join(os.tmpdir(), "sodpub-api-integration-"));
  const results: StepResult[] = [];
  let server: Server | null = null;
  let closeApp: (() => Promise<void>) | undefined;

  try {
    const started = await startServer(tempDir);
    closeApp = started.close;
    server = started.server;
    const baseUrl = started.baseUrl;

    const missingAuth = await fetch(`${baseUrl}/api/auth/status`);
    await record(results, "API-INT-001", "GET /api/auth/status without token", 401, missingAuth, "auth boundary rejects missing token");

    const health = await fetch(`${baseUrl}/health`);
    await record(results, "API-INT-002", "GET /health", 200, health, "public health route is reachable");

    const csv = await readFile(path.resolve("examples/datasets/accidents-sample.csv"));
    const form = new FormData();
    form.set("title", "API Integration Harness Dataset");
    form.set("description", "Created by SODPUB API integration harness");
    form.set("file", new Blob([csv], { type: "text/csv" }), "accidents-sample.csv");

    const createJob = await request(baseUrl, "/api/jobs", { method: "POST", body: form }, "operator");
    await record(results, "API-INT-003", "POST /api/jobs", 201, createJob, "operator can create a job");
    const created = await assertJson<{ jobId: string; status: string }>(createJob);
    const jobId = created.jobId;

    const suggestions = await request(baseUrl, `/api/jobs/${jobId}/suggestions`, {}, "data-steward");
    await record(results, "API-INT-004", "GET /api/jobs/:jobId/suggestions", 200, suggestions, "suggestions available after initial pipeline");

    const deniedReview = await jsonRequest(baseUrl, `/api/jobs/${jobId}/review`, { acceptAll: true }, "operator");
    await record(results, "API-INT-005", "POST /api/jobs/:jobId/review as operator", 403, deniedReview, "operator cannot complete steward review");

    const review = await jsonRequest(baseUrl, `/api/jobs/${jobId}/review`, { acceptAll: true }, "data-steward");
    await record(results, "API-INT-006", "POST /api/jobs/:jobId/review as data-steward", 200, review, "data-steward can complete review");

    const manifest = await request(baseUrl, `/api/jobs/${jobId}/manifest`, {}, "data-steward");
    await record(results, "API-INT-007", "GET /api/jobs/:jobId/manifest", 200, manifest, "completed evidence manifest is available");

    const harness = await request(baseUrl, `/api/jobs/${jobId}/api-integration-harness`, {}, "auditor");
    await record(results, "API-INT-008", "GET /api/jobs/:jobId/api-integration-harness", 200, harness, "integration harness evidence route is available");

    const dictionaryRead = await request(baseUrl, `/api/jobs/${jobId}/data-dictionary`, {}, "data-steward");
    await record(results, "API-INT-009", "GET /api/jobs/:jobId/data-dictionary", 200, dictionaryRead, "data dictionary can be read");
    const dictionary = await assertJson<DictionaryResponse>(dictionaryRead);
    const firstColumn = dictionary.draft.dictionary[0]?.column;
    if (!firstColumn) throw new Error("No dictionary column available for integration update");

    const dictionaryBody = {
      column: firstColumn,
      actor: "api-integration-harness",
      rationale: "Executable integration test for data dictionary stewardship mutation",
      description: "Reviewed by the executable SODPUB API integration harness.",
      datatype: dictionary.draft.dictionary[0]?.datatype ?? "string",
      required: dictionary.draft.dictionary[0]?.required ?? false,
      reviewed: true,
      stewardNote: "API integration harness review"
    };

    const dictionaryDenied = await jsonRequest(baseUrl, `/api/jobs/${jobId}/data-dictionary/update`, dictionaryBody, "operator");
    await record(results, "API-INT-010", "POST /api/jobs/:jobId/data-dictionary/update as operator", 403, dictionaryDenied, "operator cannot update steward dictionary");

    const dictionaryUpdate = await jsonRequest(baseUrl, `/api/jobs/${jobId}/data-dictionary/update`, dictionaryBody, "data-steward");
    await record(results, "API-INT-011", "POST /api/jobs/:jobId/data-dictionary/update as data-steward", 200, dictionaryUpdate, "data-steward can update dictionary");

    const metadataRead = await request(baseUrl, `/api/jobs/${jobId}/publication-metadata`, {}, "data-steward");
    await record(results, "API-INT-012", "GET /api/jobs/:jobId/publication-metadata", 200, metadataRead, "publication metadata can be read");
    const metadata = await assertJson<PublicationMetadataResponse>(metadataRead);

    const metadataBody = {
      actor: "api-integration-harness",
      rationale: "Executable integration test for publication metadata stewardship mutation",
      title: metadata.draft.title,
      description: metadata.draft.description,
      publisher: metadata.draft.publisher || "SODPUB Integration Harness",
      license: metadata.draft.license ?? "CC-BY-4.0",
      keywords: metadata.draft.keywords.length ? metadata.draft.keywords : ["open-data", "integration-test"],
      themes: metadata.draft.themes.length ? metadata.draft.themes : ["TRAN"],
      distributionUrl: metadata.draft.distributionUrl,
      reviewed: true
    };

    const metadataDenied = await jsonRequest(baseUrl, `/api/jobs/${jobId}/publication-metadata/update`, metadataBody, "operator");
    await record(results, "API-INT-013", "POST /api/jobs/:jobId/publication-metadata/update as operator", 403, metadataDenied, "operator cannot update publication metadata");

    const metadataUpdate = await jsonRequest(baseUrl, `/api/jobs/${jobId}/publication-metadata/update`, metadataBody, "data-steward");
    await record(results, "API-INT-014", "POST /api/jobs/:jobId/publication-metadata/update as data-steward", 200, metadataUpdate, "data-steward can update publication metadata");

    const signoffsRead = await request(baseUrl, `/api/jobs/${jobId}/approval/signoffs`, {}, "privacy-reviewer");
    await record(results, "API-INT-015", "GET /api/jobs/:jobId/approval/signoffs", 200, signoffsRead, "signoff ledger can be read");
    const ledger = await assertJson<SignoffLedger>(signoffsRead);
    const signoffRole = ledger.requiredRoles[0] ?? "data-steward";
    const signoffBody = {
      role: signoffRole,
      actor: "api-integration-harness",
      decision: "approved",
      rationale: "Executable integration test approval signoff"
    };

    const signoffDenied = await jsonRequest(baseUrl, `/api/jobs/${jobId}/approval/signoff`, signoffBody, "operator");
    await record(results, "API-INT-016", "POST /api/jobs/:jobId/approval/signoff as operator", 403, signoffDenied, "operator cannot record approval signoff");

    const signoffAllowedRole = signoffRole === "privacy-reviewer" ? "privacy-reviewer" : "data-steward";
    const signoff = await jsonRequest(baseUrl, `/api/jobs/${jobId}/approval/signoff`, signoffBody, signoffAllowedRole);
    await record(results, "API-INT-017", "POST /api/jobs/:jobId/approval/signoff as allowed role", 200, signoff, "allowed approval role can record signoff");

    const runtimeCompareDenied = await jsonRequest(baseUrl, `/api/jobs/${jobId}/runtime-equivalence/compare`, { actor: "api-integration-harness" }, "operator");
    await record(results, "API-INT-018", "POST /api/jobs/:jobId/runtime-equivalence/compare as operator", 403, runtimeCompareDenied, "operator cannot recompute runtime equivalence");

    const runtimeCompare = await jsonRequest(baseUrl, `/api/jobs/${jobId}/runtime-equivalence/compare`, { actor: "api-integration-harness" }, "data-steward");
    const runtimeCompareBody = runtimeCompare.status === 200 ? "" : await runtimeCompare.clone().text();
    await record(results, "API-INT-019", "POST /api/jobs/:jobId/runtime-equivalence/compare as data-steward", 200, runtimeCompare, `data-steward can recompute runtime equivalence${runtimeCompareBody ? `: ${runtimeCompareBody}` : ""}`);

    const packageRefreshDenied = await jsonRequest(baseUrl, `/api/jobs/${jobId}/package-refresh/run`, { actor: "api-integration-harness", rationale: "denied role boundary check" }, "operator");
    await record(results, "API-INT-020", "POST /api/jobs/:jobId/package-refresh/run as operator", 403, packageRefreshDenied, "operator cannot refresh evidence package");

    const packageRefresh = await jsonRequest(baseUrl, `/api/jobs/${jobId}/package-refresh/run`, { actor: "api-integration-harness", rationale: "refresh package after integration harness mutations" }, "data-steward");
    await record(results, "API-INT-021", "POST /api/jobs/:jobId/package-refresh/run as data-steward", 200, packageRefresh, "data-steward can refresh evidence package after mutations");

    const safeDownload = await request(baseUrl, `/api/jobs/${jobId}/artifacts/file?path=manifest.json`, {}, "auditor");
    await record(results, "API-INT-022", "GET /api/jobs/:jobId/artifacts/file safe path", 200, safeDownload, "safe artifact download succeeds");

    const unsafeDownload = await request(baseUrl, `/api/jobs/${jobId}/artifacts/file?path=../secret`, {}, "auditor");
    await record(results, "API-INT-023", "GET /api/jobs/:jobId/artifacts/file unsafe path", 400, unsafeDownload, "path traversal is rejected");

    // Reproduce the former string-prefix bypass with a real sibling directory.
    const sibling = path.join(tempDir, jobId, "sodpub-output-other");
    await mkdir(sibling);
    await writeFile(path.join(sibling, "private.txt"), "must not be returned");
    let artifactCheck = 27;
    for (const variant of ["query", "wildcard"]) {
      for (const [artifactPath, expected] of [
        ["manifest.json", 200], ["missing-fixture.json", 404],
        ["../sodpub-output-other/private.txt", 400], ["..\\sodpub-output-other\\private.txt", 400]
      ] as const) {
        const route = `/api/jobs/${jobId}/artifact${variant === "query" ? "?path=" : "/"}${encodeURIComponent(artifactPath)}`;
        const response = await request(baseUrl, route, {}, "auditor");
        await record(results, `API-INT-${String(artifactCheck++).padStart(3, "0")}`, route, expected, response,
          "legacy artifact route confines reads to the selected job and reports missing files");
        if (expected !== 200) {
          const body = await response.text();
          if (body.includes("must not be returned") || body.includes(tempDir)) throw new Error("Artifact response leaked private content or filesystem path");
        }
      }
    }
    // Directory junctions work without Windows symlink privileges; on Unix this
    // creates a directory symlink. Both must stay within the selected job.
    await symlink(sibling, path.join(tempDir, jobId, "sodpub-output", "external-link"), "junction");
    for (const suffix of ["artifact?path=external-link/private.txt", "artifact/external-link/private.txt", "artifacts/file?path=external-link/private.txt"]) {
      const route = `/api/jobs/${jobId}/${suffix}`;
      const response = await request(baseUrl, route, {}, "auditor");
      await record(results, `API-INT-${String(artifactCheck++).padStart(3, "0")}`, route, 400, response,
        "symbolic links and junctions cannot expose a sibling artifact directory");
      if ((await response.text()).includes("must not be returned")) throw new Error("Artifact symlink exposed sibling content");
    }

    const connectorDryRun = await request(baseUrl, `/api/jobs/${jobId}/ckan/publish`, { method: "POST" }, "data-steward");
    await record(results, "API-INT-024", "POST /api/jobs/:jobId/ckan/publish dry-run", 409, connectorDryRun, "unconfigured CKAN connector fails closed");

    const evaluationAggregate = await jsonRequest(baseUrl, "/api/evaluation/aggregate", { jobIds: [jobId], condition: "sodpub" }, "data-steward");
    await record(results, "API-INT-025", "POST /api/evaluation/aggregate", 200, evaluationAggregate, "evaluation aggregation succeeds");

    const evaluationCsv = await request(baseUrl, "/api/evaluation/export/runs.csv", {}, "data-steward");
    await record(results, "API-INT-026", "GET /api/evaluation/export/runs.csv", 200, evaluationCsv, "evaluation CSV export succeeds");

    const passed = results.every((step) => step.passed);
    const routeCoverage = {
      schemaVersion: "sodpub-api-integration-route-coverage-result-1.84.0",
      generatedAt: new Date().toISOString(),
      coveredGroups: [
        "ops-health",
        "job-lifecycle",
        "auth",
        "readiness-artifacts",
        "stewardship-mutation",
        "approval-operator-mutation",
        "runtime-worker-mutation",
        "publication-package-refresh",
        "artifact-access",
        "connector-fail-closed",
        "evaluation"
      ],
      uncoveredGroups: ["configured-external-connectors", "browser-ui-flows", "load-testing"],
      note: "This executable harness now covers the critical smoke path plus stewardship, approval, runtime-worker, and package-refresh mutations."
    };
    const auditEventSummary = {
      schemaVersion: "sodpub-api-integration-audit-event-summary-1.84.0",
      generatedAt: new Date().toISOString(),
      expectedEventTypes: [
        "job.created",
        "review.submitted",
        "package.completed",
        "data_dictionary.entry.updated",
        "publication_metadata.updated",
        "approval.signoff.recorded",
        "approval.final_decision.updated",
        "runtime_equivalence.compared",
        "package.refreshed",
        "artifact.downloaded",
        "evaluation.aggregated"
      ],
      databaseBackedAuditEnabled: Boolean(started.audit.enabled),
      note: "When no PostgreSQL audit backend is configured, API safety behavior is still tested while persisted audit lookup remains disabled."
    };
    const report = {
      schemaVersion: "sodpub-api-integration-test-report-1.84.0",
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

    await mkdir(outputDir, { recursive: true });
    await writeFile(path.join(outputDir, "api-integration-test-report.json"), JSON.stringify(report, null, 2), "utf-8");
    await writeFile(path.join(outputDir, "api-integration-route-coverage.json"), JSON.stringify(routeCoverage, null, 2), "utf-8");
    await writeFile(path.join(outputDir, "api-integration-audit-event-summary.json"), JSON.stringify(auditEventSummary, null, 2), "utf-8");

    console.log(JSON.stringify(report, null, 2));

    if (!passed) {
      process.exitCode = 1;
    }
  } finally {
    if (server) await stopServer(server);
    await closeApp?.();
    if (path.resolve(path.dirname(tempDir)) !== path.resolve(os.tmpdir()) || !path.basename(tempDir).startsWith("sodpub-api-integration-")) {
      throw new Error("Unexpected API integration test directory");
    }
    await rm(tempDir, { recursive: true, force: true });
    delete process.env.SODPUB_AUTH_TOKEN;
  }
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
