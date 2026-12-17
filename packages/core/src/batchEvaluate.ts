import path from "node:path";
import { readdir, readFile, writeFile, mkdir } from "node:fs/promises";
import { v4 as uuidv4 } from "uuid";
import { copyOriginalCsv, createPipelinePaths, prepareJobDirectories } from "./fs.js";
import { completePipelineAfterReview, runInitialPipeline } from "./pipeline.js";
import { createBatchEvaluationSummary, EvaluationRunSummary } from "./evaluationSuite.js";

const inputDir = process.argv[2];
const outputDir = process.argv[3] ?? "./data/batch-evaluation";

if (!inputDir) {
  console.error("Usage: node dist/batchEvaluate.js <dataset-directory> [output-directory]");
  process.exit(1);
}

await mkdir(path.resolve(outputDir), { recursive: true });
const files = (await readdir(path.resolve(inputDir)))
  .filter((file) => file.toLowerCase().endsWith(".csv"))
  .sort();

const runs: EvaluationRunSummary[] = [];

for (const file of files) {
  const input = path.join(path.resolve(inputDir), file);
  const jobId = uuidv4();
  const paths = createPipelinePaths(path.resolve(outputDir), jobId);
  await prepareJobDirectories(paths);
  await copyOriginalCsv(input, paths);
  await runInitialPipeline({
    jobId,
    title: file,
    description: "SODPUB batch evaluation run",
    originalCsvPath: paths.originalCsvPath,
    metadataDir: paths.metadataDir,
    provenanceDir: paths.provenanceDir,
    validationDir: paths.validationDir
  });
  const result = await completePipelineAfterReview({
    jobId,
    title: file,
    description: "SODPUB batch evaluation run",
    originalCsvPath: paths.originalCsvPath,
    improvedCsvPath: paths.improvedCsvPath,
    metadataDir: paths.metadataDir,
    provenanceDir: paths.provenanceDir,
    validationDir: paths.validationDir,
    reportDir: paths.reportDir,
    jobDir: paths.jobDir,
    packagePath: paths.packagePath,
    decisions: null
  });

  const qualityBefore = JSON.parse(await readFile(path.join(paths.validationDir, "quality-before.json"), "utf-8"));
  const qualityAfter = JSON.parse(await readFile(path.join(paths.validationDir, "quality-after.json"), "utf-8"));
  const manifest = JSON.parse(await readFile(path.join(paths.jobDir, "manifest.json"), "utf-8"));
  runs.push({
    jobId,
    datasetTitle: file,
    rows: Number(qualityAfter.metrics?.rowCount ?? 0),
    columns: Number(qualityAfter.metrics?.columnCount ?? 0),
    qualityBefore: Number(qualityBefore.overall),
    qualityAfter: Number(qualityAfter.overall),
    qualityMethodologyVersion: qualityAfter.measurement?.version ?? "legacy-unversioned",
    dataQualityBefore: qualityBefore.metrics?.dataQuality,
    dataQualityAfter: qualityAfter.metrics?.dataQuality,
    acceptedChanges: Number(manifest.review?.acceptedChanges ?? 0),
    rejectedChanges: Number(manifest.review?.rejectedChanges ?? 0),
    validationIssuesAfter: Number(result.validationAfter.issues.length)
  });
}

const summary = createBatchEvaluationSummary(runs);
await writeFile(path.join(path.resolve(outputDir), "batch-evaluation-summary.json"), JSON.stringify(summary, null, 2), "utf-8");
await writeFile(path.join(path.resolve(outputDir), "batch-evaluation-summary.csv"), [
  "jobId,datasetTitle,rows,columns,qualityBefore,qualityAfter,qualityDelta,acceptedChanges,rejectedChanges,validationIssuesAfter,qualityMethodologyVersion,dataQualityBefore,dataQualityAfter",
  ...runs.map((run) => [
    run.jobId,
    JSON.stringify(run.datasetTitle),
    run.rows,
    run.columns,
    run.qualityBefore,
    run.qualityAfter,
    Number((run.qualityAfter - run.qualityBefore).toFixed(3)),
    run.acceptedChanges,
    run.rejectedChanges,
    run.validationIssuesAfter,
    run.qualityMethodologyVersion,
    run.dataQualityBefore,
    run.dataQualityAfter
  ].join(","))
].join("\n"), "utf-8");

console.log(JSON.stringify(summary, null, 2));
