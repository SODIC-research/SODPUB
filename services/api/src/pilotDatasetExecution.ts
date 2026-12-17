import { createServer, type Server } from "node:http";
import { mkdtemp, readFile, rm, writeFile, mkdir, readdir, stat } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { createSodpubApiApp } from "./createApp.js";

type StepResult = {
  id: string;
  action: string;
  expectedStatus: number;
  actualStatus: number;
  passed: boolean;
  detail: string;
};

type ManifestLike = {
  jobId?: string;
  status?: string;
  packagePath?: string;
  artifacts?: Record<string, string>;
  checksums?: Record<string, string>;
  job?: { status?: string };
};

const token = "sodpub-pilot-dataset-execution-token";

const startApi = async (dataDir: string) => {
  process.env.SODPUB_AUTH_TOKEN = token;
  const { app } = await createSodpubApiApp({ dataDir, autoApprove: false });
  const server = createServer(app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Unable to resolve API server address");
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

const record = (results: StepResult[], id: string, action: string, expectedStatus: number, response: Response, detail: string) => {
  results.push({
    id,
    action,
    expectedStatus,
    actualStatus: response.status,
    passed: response.status === expectedStatus,
    detail
  });
};

const countFiles = async (dir: string): Promise<number> => {
  let count = 0;
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const next = path.join(dir, entry.name);
    if (entry.isDirectory()) count += await countFiles(next);
    if (entry.isFile()) count += 1;
  }
  return count;
};

const getSizeBytes = async (filePath: string) => {
  try {
    return (await stat(filePath)).size;
  } catch {
    return 0;
  }
};

const countChecksumLines = async (filePath: string) => {
  try {
    const raw = await readFile(filePath, "utf-8");
    return raw.split("\n").filter((line) => line.trim().length > 0).length;
  } catch {
    return 0;
  }
};

const main = async () => {
  const datasetPath = path.resolve(process.argv[2] ?? "examples/datasets/accidents-sample.csv");
  const outputDir = path.resolve(process.argv[3] ?? "data/pilot-dataset-execution");
  const tempDir = await mkdtemp(path.join(os.tmpdir(), "sodpub-pilot-dataset-"));
  const results: StepResult[] = [];
  let server: Server | null = null;

  try {
    const { server: apiServer, baseUrl } = await startApi(tempDir);
    server = apiServer;

    const csv = await readFile(datasetPath);
    const form = new FormData();
    form.set("title", "Pilot Dataset Execution");
    form.set("description", "Representative dataset execution run for SODPUB pilot evaluation.");
    form.set("file", new Blob([csv], { type: "text/csv" }), path.basename(datasetPath));

    const createJob = await request(baseUrl, "/api/jobs", { method: "POST", body: form }, "operator");
    record(results, "PILOT-DATASET-001", "create pilot dataset job", 201, createJob, "operator uploads representative pilot dataset");
    const created = await createJob.json() as { jobId: string; status: string };
    const jobId = created.jobId;

    const suggestions = await request(baseUrl, `/api/jobs/${jobId}/suggestions`, {}, "data-steward");
    record(results, "PILOT-DATASET-002", "read generated suggestions", 200, suggestions, "data steward reads generated suggestions before review");

    const review = await request(baseUrl, `/api/jobs/${jobId}/review`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ acceptAll: true })
    }, "data-steward");
    record(results, "PILOT-DATASET-003", "complete human review", 200, review, "data steward accepts generated suggestions");

    const job = await request(baseUrl, `/api/jobs/${jobId}`, {}, "data-steward");
    record(results, "PILOT-DATASET-004", "read completed job manifest", 200, job, "completed job state is readable");

    const evidenceManifestResponse = await request(baseUrl, `/api/jobs/${jobId}/manifest`, {}, "data-steward");
    record(results, "PILOT-DATASET-005", "read evidence manifest", 200, evidenceManifestResponse, "evidence manifest is readable through API");
    const evidenceManifest = await evidenceManifestResponse.json() as ManifestLike;

    const pilotReadinessEvidence = await request(baseUrl, `/api/jobs/${jobId}/pilot-rehearsal-execution`, {}, "auditor");
    record(results, "PILOT-DATASET-006", "read pilot rehearsal execution evidence", 200, pilotReadinessEvidence, "latest pilot rehearsal execution evidence route is readable for the produced job");

    const artifactResponse = await request(baseUrl, `/api/jobs/${jobId}/artifacts/file?path=manifest.json`, {}, "auditor");
    record(results, "PILOT-DATASET-007", "download safe manifest artifact", 200, artifactResponse, "safe artifact download succeeds for pilot dataset execution");

    const packagePath = typeof evidenceManifest.packagePath === "string" ? evidenceManifest.packagePath : path.join(tempDir, jobId, "sodpub-output.zip");
    const jobDir = path.join(tempDir, jobId, "sodpub-output");
    const fileCount = await countFiles(jobDir);
    const packageSizeBytes = packagePath ? await getSizeBytes(packagePath) : 0;
    const artifactCount = evidenceManifest.artifacts && typeof evidenceManifest.artifacts === "object" ? Object.keys(evidenceManifest.artifacts).length : 0;
    const checksumCount = evidenceManifest.checksums && typeof evidenceManifest.checksums === "object" ? Object.keys(evidenceManifest.checksums).length : await countChecksumLines(path.join(jobDir, "checksums-sha256.txt"));

    const passed = results.every((step) => step.passed) && artifactCount > 0 && checksumCount > 0 && fileCount > 0;

    const report = {
      schemaVersion: "sodpub-pilot-dataset-execution-report-1.93.0",
      generatedAt: new Date().toISOString(),
      passed,
      jobId,
      datasetPath,
      jobStatus: evidenceManifest.status ?? evidenceManifest.job?.status ?? "unknown",
      packagePath,
      summary: {
        totalSteps: results.length,
        passedSteps: results.filter((step) => step.passed).length,
        failedSteps: results.filter((step) => !step.passed).length,
        artifactCount,
        checksumCount,
        jobFileCount: fileCount,
        packageSizeBytes
      },
      results
    };

    const evidenceSummary = {
      schemaVersion: "sodpub-pilot-dataset-evidence-summary-1.93.0",
      generatedAt: new Date().toISOString(),
      jobId,
      artifactCount,
      checksumCount,
      jobFileCount: fileCount,
      packageSizeBytes,
      representativeDataset: path.basename(datasetPath),
      evidenceRoutesChecked: [
        "GET /api/jobs/:jobId/manifest",
        "GET /api/jobs/:jobId/pilot-rehearsal-execution",
        "GET /api/jobs/:jobId/artifacts/file?path=manifest.json"
      ]
    };

    const decision = {
      schemaVersion: "sodpub-pilot-dataset-execution-decision-1.93.0",
      generatedAt: new Date().toISOString(),
      readyForObservedPilotDatasetRun: passed,
      decision: passed ? "pilot-dataset-execution-passed" : "pilot-dataset-execution-blocked",
      blockingReasons: passed ? [] : results.filter((step) => !step.passed).map((step) => `${step.id}: ${step.detail}`),
      recommendedNextStep: passed ? "run the same execution with the real pilot dataset and archive the evidence package" : "fix pilot dataset execution blockers before observed pilot run"
    };

    await mkdir(outputDir, { recursive: true });
    await writeFile(path.join(outputDir, "pilot-dataset-execution-report.json"), JSON.stringify(report, null, 2), "utf-8");
    await writeFile(path.join(outputDir, "pilot-dataset-evidence-summary.json"), JSON.stringify(evidenceSummary, null, 2), "utf-8");
    await writeFile(path.join(outputDir, "pilot-dataset-execution-decision.json"), JSON.stringify(decision, null, 2), "utf-8");

    console.log(JSON.stringify(decision, null, 2));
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
