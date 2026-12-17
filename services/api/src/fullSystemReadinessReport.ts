import { mkdir, readFile, writeFile, readdir, stat } from "node:fs/promises";
import path from "node:path";

type ScriptRow = {
  name: string;
  command: string;
  group: string;
  layer: string;
  role: string;
};

type ArtifactRow = {
  id: string;
  artifact: string;
  layer: string;
  classification: string;
  rationale: string;
  recommendation: string;
};

const readJson = async <T>(filePath: string): Promise<T | null> => {
  try {
    return JSON.parse(await readFile(filePath, "utf-8")) as T;
  } catch {
    return null;
  }
};

const fileExists = async (filePath: string): Promise<boolean> => {
  try {
    const s = await stat(filePath);
    return s.isFile() || s.isDirectory();
  } catch {
    return false;
  }
};

const csvEscape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;

const groupScript = (name: string, command: string): ScriptRow => {
  if (["build", "test", "doctor", "typecheck", "lint"].includes(name) || name.includes("evidence") || name.includes("readiness")) {
    return { name, command, group: "core-quality", layer: "Research Core", role: "required for build, validation, evidence, or readiness verification" };
  }
  if (name.startsWith("pilot:empirical") && (name.includes("evaluation") || name.includes("report") || name.includes("claims") || name.includes("analysis"))) {
    return { name, command, group: "empirical-research", layer: "Research Core", role: "supports empirical evaluation, reporting, or scientific claim control" };
  }
  if (name.startsWith("pilot:empirical") && (name.includes("submission") || name.includes("review") || name.includes("camera") || name.includes("publication") || name.includes("impact") || name.includes("stewardship"))) {
    return { name, command, group: "publication-lifecycle-support", layer: "Operational Support", role: "supports submission, review, publication, impact, or stewardship operations" };
  }
  if (name.startsWith("pilot:")) {
    return { name, command, group: "pilot-support", layer: "Bridge", role: "supports pilot execution or derived pilot artifacts" };
  }
  if (name.startsWith("dev") || name.startsWith("start") || name.includes("frontend") || name.includes("api") || name.includes("worker")) {
    return { name, command, group: "runtime-support", layer: "Operational Support", role: "supports local development or runtime operations" };
  }
  return { name, command, group: "unclassified-support", layer: "Operational Support", role: "requires manual classification" };
};

const collectFiles = async (dir: string, root: string, maxFiles = 4000): Promise<string[]> => {
  const files: string[] = [];
  const walk = async (current: string) => {
    if (files.length >= maxFiles) return;
    let entries: string[] = [];
    try {
      entries = await readdir(current);
    } catch {
      return;
    }
    for (const entry of entries) {
      if (files.length >= maxFiles) break;
      if (["node_modules", "dist", ".git", "data"].includes(entry)) continue;
      const full = path.join(current, entry);
      let s;
      try {
        s = await stat(full);
      } catch {
        continue;
      }
      if (s.isDirectory()) {
        await walk(full);
      } else {
        files.push(path.relative(root, full).replaceAll("\\", "/"));
      }
    }
  };
  await walk(dir);
  return files;
};

const classifyArtifact = (file: string): ArtifactRow => {
  const layer = file.includes("services/api/src") || file.includes("packages/core/src") ? "implementation" :
    file.includes("docs/architecture") ? "architecture-docs" :
    file.includes("api-router") ? "api-router" :
    file.includes("README") || file.includes("CHANGELOG") ? "documentation" :
    "support";

  if (file.includes("long-term") || file.includes("impact") || file.includes("publication") || file.includes("camera") || file.includes("review") || file.includes("submission")) {
    return {
      id: "",
      artifact: file,
      layer,
      classification: "operational-support",
      rationale: "artifact belongs to submission, publication, impact, or stewardship lifecycle support",
      recommendation: "keep as support-only unless directly used in the dissertation evaluation"
    };
  }

  if (file.includes("evidence") || file.includes("pipeline") || file.includes("validator") || file.includes("readiness") || file.includes("doctor")) {
    return {
      id: "",
      artifact: file,
      layer,
      classification: "research-core",
      rationale: "artifact contributes to evidence generation, validation, pipeline execution, or system readiness",
      recommendation: "keep in minimal research architecture"
    };
  }

  if (file.endsWith(".test.ts") || file.endsWith(".test.js")) {
    return {
      id: "",
      artifact: file,
      layer,
      classification: "quality-support",
      rationale: "test artifact supports verifiability but is not itself part of the scientific output",
      recommendation: "keep for CI and reproducibility"
    };
  }

  return {
    id: "",
    artifact: file,
    layer,
    classification: "review-needed",
    rationale: "artifact does not match a high-confidence architecture class",
    recommendation: "manually classify as keep, merge, archive, or remove"
  };
};

const main = async () => {
  const projectRoot = path.resolve(process.argv[2] ?? ".");
  const outputDir = path.resolve(process.argv[3] ?? path.join(projectRoot, "data", "full-system-readiness-report"));

  const rootPackage = await readJson<{ version?: string; scripts?: Record<string, string> }>(path.join(projectRoot, "package.json"));
  const apiPackage = await readJson<{ scripts?: Record<string, string> }>(path.join(projectRoot, "services", "api", "package.json"));
  const corePackage = await readJson<{ scripts?: Record<string, string> }>(path.join(projectRoot, "packages", "core", "package.json"));
  const researchTasks = await readJson<Record<string, string>>(path.join(projectRoot, "scripts", "research-tasks.json"));
  if (!researchTasks) throw new Error("Missing or invalid scripts/research-tasks.json");

  const allScripts = {
    ...(rootPackage?.scripts ?? {}),
    ...Object.fromEntries(Object.keys(researchTasks).map((name) => [name, `npm run research -- ${name}`])),
    ...Object.fromEntries(Object.entries(apiPackage?.scripts ?? {}).map(([key, value]) => [`api:${key}`, value])),
    ...Object.fromEntries(Object.entries(corePackage?.scripts ?? {}).map(([key, value]) => [`core:${key}`, value]))
  };

  const scriptRows = Object.entries(allScripts).sort(([a], [b]) => a.localeCompare(b)).map(([name, command]) => groupScript(name, command));
  const files = await collectFiles(projectRoot, projectRoot);
  const artifactRows = files
    .filter((file) => file.endsWith(".ts") || file.endsWith(".md") || file.endsWith(".json") || file.endsWith(".csv") || file.endsWith(".yml") || file.endsWith(".yaml"))
    .map((file, index) => ({ ...classifyArtifact(file), id: `ART-${String(index + 1).padStart(4, "0")}` }));

  const architectureLayers = [
    { id: "LAYER-001", layer: "Execution Core", classification: "Research Core", purpose: "workflow execution, evidence creation, validation, and persistence contracts", minimal: true },
    { id: "LAYER-002", layer: "Evidence and Readiness Core", classification: "Research Core", purpose: "evidence manifest, readiness gates, API contracts, doctor checks, and validator logic", minimal: true },
    { id: "LAYER-003", layer: "Empirical Evaluation Core", classification: "Research Core", purpose: "pilot study artifacts, empirical reports, claim guards, and reproducibility packages", minimal: true },
    { id: "LAYER-004", layer: "Manuscript and Submission Support", classification: "Operational Support", purpose: "manuscript integration, submission readiness, and final submission archive preparation", minimal: false },
    { id: "LAYER-005", layer: "Review and Camera-Ready Support", classification: "Operational Support", purpose: "review response, camera-ready, DOI, repository, and supplement synchronization", minimal: false },
    { id: "LAYER-006", layer: "Publication and Impact Support", classification: "Operational Support", purpose: "publication release, monitoring, impact evidence, impact report, and dissemination support", minimal: false },
    { id: "LAYER-007", layer: "Long-Term Stewardship Support", classification: "Operational Support", purpose: "preservation, reruns, dependency review, maintenance decisions, and corrections", minimal: false }
  ];

  const researchCoreRows = [
    { id: "CORE-001", component: "Evidence package and validator", classification: "Research Core", includeInMinimalPipeline: true, rationale: "central to auditability and scientific verifiability" },
    { id: "CORE-002", component: "Pipeline and persistence contracts", classification: "Research Core", includeInMinimalPipeline: true, rationale: "central to reproducible workflow execution" },
    { id: "CORE-003", component: "Doctor, build, and core tests", classification: "Research Core", includeInMinimalPipeline: true, rationale: "central to technical reproducibility" },
    { id: "CORE-004", component: "Empirical pilot reporting and claims guard", classification: "Research Core", includeInMinimalPipeline: true, rationale: "central to the dissertation and paper contribution" },
    { id: "CORE-005", component: "Submission, review, camera-ready, publication, impact, and stewardship packages", classification: "Operational Support", includeInMinimalPipeline: false, rationale: "valuable lifecycle support but not necessary for the minimal scientific core" }
  ];

  const redundancyCandidates = artifactRows
    .filter((row) => row.classification === "operational-support" || row.classification === "review-needed")
    .slice(0, 80)
    .map((row, index) => ({
      id: `RED-${String(index + 1).padStart(3, "0")}`,
      artifact: row.artifact,
      classification: row.classification,
      reason: row.classification === "operational-support" ? "support lifecycle artifact may be merged into a grouped operational-support bundle" : "manual architecture classification required",
      recommendation: row.classification === "operational-support" ? "keep but mark support-only" : "review for keep, merge, archive, or remove"
    }));

  const deadOrSupportOnly = artifactRows
    .filter((row) => row.classification === "operational-support" || row.classification === "review-needed")
    .slice(0, 80)
    .map((row, index) => ({
      id: `SUPPORT-${String(index + 1).padStart(3, "0")}`,
      artifact: row.artifact,
      status: row.classification === "review-needed" ? "review-needed" : "support-only",
      action: row.classification === "review-needed" ? "inspect manually" : "exclude from minimal research pipeline"
    }));

  const minimalResearchPipeline = [
    { id: "MIN-001", step: "Install and build", command: "npm install && npm run build", purpose: "compile the monorepo and generated contracts" },
    { id: "MIN-002", step: "Run system doctor", command: "npm run doctor", purpose: "verify core readiness and consistency" },
    { id: "MIN-003", step: "Generate evidence package", command: "use the core pipeline run or demo job that writes evidence manifests", purpose: "produce auditable evidence artifacts" },
    { id: "MIN-004", step: "Validate evidence package", command: "use evidence validator and readiness gates", purpose: "check required artifacts and readiness contracts" },
    { id: "MIN-005", step: "Run empirical evaluation package", command: "run the relevant pilot empirical scripts only", purpose: "generate empirical report, claim guard, and reproducibility artifacts" },
    { id: "MIN-006", step: "Prepare scientific interpretation", command: "use report, claim guard, and data availability artifacts", purpose: "support paper or dissertation writing without operational support overhead" }
  ];

  const criticalFiles = [
    "package.json",
    "packages/core/src/evidence.ts",
    "packages/core/src/evidenceValidator.ts",
    "packages/core/src/pipeline.ts",
    "services/api/src/routes/readinessArtifactsRouter.ts",
    "README.md"
  ];
  const missingCriticalFiles = [];
  for (const file of criticalFiles) {
    if (!(await fileExists(path.join(projectRoot, file)))) missingCriticalFiles.push(file);
  }

  const scriptGroups = scriptRows.reduce<Record<string, number>>((acc, row) => {
    acc[row.group] = (acc[row.group] ?? 0) + 1;
    return acc;
  }, {});

  const artifactClasses = artifactRows.reduce<Record<string, number>>((acc, row) => {
    acc[row.classification] = (acc[row.classification] ?? 0) + 1;
    return acc;
  }, {});

  const ready = missingCriticalFiles.length === 0 && scriptRows.length > 0 && architectureLayers.length >= 7 && researchCoreRows.length >= 5;

  const report = {
    schemaVersion: "sodpub-full-system-readiness-report-1.131.0",
    generatedAt: new Date().toISOString(),
    version: rootPackage?.version ?? "unknown",
    readyForArchitectureConsolidation: ready,
    projectRoot,
    summary: {
      architectureLayers: architectureLayers.length,
      researchCoreComponents: researchCoreRows.filter((row) => row.classification === "Research Core").length,
      operationalSupportComponents: researchCoreRows.filter((row) => row.classification === "Operational Support").length,
      scripts: scriptRows.length,
      scriptGroups,
      scannedArtifacts: artifactRows.length,
      artifactClasses,
      redundancyCandidates: redundancyCandidates.length,
      supportOnlyOrReviewNeededArtifacts: deadOrSupportOnly.length,
      minimalResearchPipelineSteps: minimalResearchPipeline.length,
      missingCriticalFiles
    },
    architectureLayers,
    researchCoreVsOperationalSupport: researchCoreRows,
    minimalResearchPipeline,
    recommendations: [
      "Use the Research Core as the dissertation and paper-facing architecture.",
      "Group submission, review, publication, impact, and stewardship packages as Operational Support.",
      "Keep support-only lifecycle packages out of the minimal scientific pipeline description unless they are needed as reproducibility evidence.",
      "Review redundancy candidates before adding new lifecycle layers.",
      "Use the full-system readiness report as the top-level orientation document."
    ]
  };

  const decision = {
    schemaVersion: "sodpub-full-system-readiness-report-decision-1.131.0",
    generatedAt: report.generatedAt,
    decision: ready ? "full-system-readiness-report-ready" : "full-system-readiness-report-blocked",
    readyForArchitectureConsolidation: ready,
    blockedItems: missingCriticalFiles,
    architectureLayers: architectureLayers.length,
    scripts: scriptRows.length,
    scannedArtifacts: artifactRows.length,
    redundancyCandidates: redundancyCandidates.length,
    supportOnlyOrReviewNeededArtifacts: deadOrSupportOnly.length,
    minimalResearchPipelineSteps: minimalResearchPipeline.length,
    recommendedNextStep: ready
      ? "use the generated layer map, grouped script inventory, and minimal research pipeline as the top-level architecture explanation"
      : "restore missing critical files before using the full-system readiness report"
  };

  const reportMd = [
    "# SODPUB Full-System Readiness Report",
    "",
    `Generated: ${report.generatedAt}`,
    "",
    `Version: ${report.version}`,
    "",
    `Decision: ${decision.decision}`,
    "",
    "## Executive summary",
    "",
    `- Architecture layers: ${report.summary.architectureLayers}`,
    `- Scripts scanned: ${report.summary.scripts}`,
    `- Artifacts scanned: ${report.summary.scannedArtifacts}`,
    `- Redundancy candidates: ${report.summary.redundancyCandidates}`,
    `- Support-only or review-needed artifacts: ${report.summary.supportOnlyOrReviewNeededArtifacts}`,
    `- Minimal research pipeline steps: ${report.summary.minimalResearchPipelineSteps}`,
    "",
    "## Recommended architecture framing",
    "",
    "Use the Research Core for paper and dissertation explanation. Treat manuscript, submission, review, camera-ready, publication, impact, and stewardship layers as Operational Support unless they directly support evaluation evidence.",
    "",
    "## Architecture layers",
    "",
    ...architectureLayers.map((row) => `- ${row.id}: ${row.layer} (${row.classification}). ${row.purpose}`),
    "",
    "## Minimal research pipeline",
    "",
    ...minimalResearchPipeline.map((row) => `- ${row.id}: ${row.step}. Command: ${row.command}. Purpose: ${row.purpose}`),
    "",
    "## Main recommendations",
    "",
    ...report.recommendations.map((item) => `- ${item}`),
    ""
  ].join("\n");

  const minimalPipelineMd = [
    "# SODPUB Minimal Research Pipeline",
    "",
    "This document describes the smallest architecture that should be presented as the scientific core.",
    "",
    ...minimalResearchPipeline.map((row) => `## ${row.id}: ${row.step}\n\nCommand: \`${row.command}\`\n\nPurpose: ${row.purpose}\n`),
    "## Excluded from minimal research core",
    "",
    "Submission, review-response, camera-ready, publication-release, post-publication monitoring, impact reporting, and long-term stewardship packages should be described as operational support unless a specific paper needs them as reproducibility evidence.",
    ""
  ].join("\n");

  const writeCsv = async (fileName: string, rows: unknown[][]) => {
    await writeFile(path.join(outputDir, fileName), rows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  };

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "full-system-readiness-report.json"), JSON.stringify(report, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "full-system-readiness-decision.json"), JSON.stringify(decision, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "full-system-readiness-report.md"), reportMd, "utf-8");
  await writeFile(path.join(outputDir, "minimal-research-pipeline.md"), minimalPipelineMd, "utf-8");

  await writeCsv("architecture-layer-map.csv", [
    ["id", "layer", "classification", "purpose", "minimal"],
    ...architectureLayers.map((row) => [row.id, row.layer, row.classification, row.purpose, String(row.minimal)])
  ]);
  await writeCsv("research-core-vs-operational-support.csv", [
    ["id", "component", "classification", "includeInMinimalPipeline", "rationale"],
    ...researchCoreRows.map((row) => [row.id, row.component, row.classification, String(row.includeInMinimalPipeline), row.rationale])
  ]);
  await writeCsv("script-inventory-grouped.csv", [
    ["name", "command", "group", "layer", "role"],
    ...scriptRows.map((row) => [row.name, row.command, row.group, row.layer, row.role])
  ]);
  await writeCsv("artifact-redundancy-candidates.csv", [
    ["id", "artifact", "classification", "reason", "recommendation"],
    ...redundancyCandidates.map((row) => [row.id, row.artifact, row.classification, row.reason, row.recommendation])
  ]);
  await writeCsv("dead-or-support-only-artifacts.csv", [
    ["id", "artifact", "status", "action"],
    ...deadOrSupportOnly.map((row) => [row.id, row.artifact, row.status, row.action])
  ]);

  console.log(JSON.stringify(decision, null, 2));
  if (!ready) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
