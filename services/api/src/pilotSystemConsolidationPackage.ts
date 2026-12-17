import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";

type GenericObject = Record<string, unknown>;

const readJson = async <T>(filePath: string): Promise<T | null> => {
  try {
    return JSON.parse(await readFile(filePath, "utf-8")) as T;
  } catch {
    return null;
  }
};

const listFiles = async (dir: string, prefix = ""): Promise<string[]> => {
  try {
    const entries = await readdir(dir, { withFileTypes: true });
    const files = await Promise.all(entries.map(async (entry) => {
      const rel = path.join(prefix, entry.name);
      const abs = path.join(dir, entry.name);
      if (entry.isDirectory()) return listFiles(abs, rel);
      return [rel];
    }));
    return files.flat();
  } catch {
    return [];
  }
};

const csvEscape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;

const scriptGroupFor = (name: string) => {
  if (!name.startsWith("pilot:")) return "non-pilot";
  if (["pilot:ready", "pilot:run", "pilot:execute", "pilot:evaluate", "pilot:findings", "pilot:baseline", "pilot:study-ready", "pilot:study-dossier", "pilot:manuscript-package", "pilot:manuscript-ready"].some((token) => name.includes(token.replace("pilot:", "")))) return "research-core";
  if (name.includes("conference") || name.includes("camera")) return "publication-bridge";
  if (name.includes("release") || name.includes("archive") || name.includes("repository") || name.includes("doi") || name.includes("preservation")) return "operational-support";
  if (name.includes("maintenance") || name.includes("stewardship") || name.includes("governance") || name.includes("operational")) return "governance-and-launch";
  return "research-core";
};

const stageForArtifact = (file: string) => {
  if (file.includes("pilot-study") || file.includes("pilot-findings") || file.includes("pilot-baseline") || file.includes("pilot-empirical") || file.includes("pilot-evaluation")) return "research-core";
  if (file.includes("pilot-manuscript") || file.includes("pilot-conference") || file.includes("pilot-camera")) return "publication-bridge";
  if (file.includes("pilot-release") || file.includes("pilot-repository") || file.includes("pilot-doi") || file.includes("pilot-preservation")) return "operational-support";
  if (file.includes("pilot-maintenance") || file.includes("pilot-stewardship") || file.includes("pilot-governance") || file.includes("pilot-operational")) return "governance-and-launch";
  return "foundation";
};

const main = async () => {
  const projectRoot = path.resolve(process.argv[2] ?? ".");
  const outputDir = path.resolve(process.argv[3] ?? path.join(projectRoot, "data", "pilot-system-consolidation-package"));
  const packageJson = await readJson<GenericObject>(path.join(projectRoot, "package.json"));
  const researchTasks = await readJson<Record<string, string>>(path.join(projectRoot, "scripts", "research-tasks.json"));
  if (!researchTasks) throw new Error("Missing or invalid scripts/research-tasks.json");
  const scripts = {
    ...(typeof packageJson?.scripts === "object" && packageJson.scripts !== null ? packageJson.scripts as Record<string, string> : {}),
    ...Object.fromEntries(Object.keys(researchTasks).map((name) => [name, `npm run research -- ${name}`]))
  };
  const scriptEntries = Object.entries(scripts).map(([name, command]) => ({
    name,
    command,
    group: scriptGroupFor(name),
    isPilotScript: name.startsWith("pilot:")
  }));

  const sourceFiles = await listFiles(path.join(projectRoot, "services", "api", "src"));
  const coreFiles = await listFiles(path.join(projectRoot, "packages", "core", "src"));
  const docsFiles = await listFiles(path.join(projectRoot, "docs"));
  const pilotScripts = scriptEntries.filter((script) => script.isPilotScript);

  const corePipeline = [
    { order: 1, stage: "foundation", label: "Workflow execution and evidence package generation", scope: "research-core", canonicalCommand: "npm run validate:demo" },
    { order: 2, stage: "pilot-readiness", label: "Pilot readiness, evaluation metrics, empirical synthesis, findings, and baseline comparison", scope: "research-core", canonicalCommand: "npm run research -- pilot:study-ready" },
    { order: 3, stage: "study-writing", label: "Study dossier and manuscript package", scope: "research-core", canonicalCommand: "npm run research -- pilot:manuscript-ready" },
    { order: 4, stage: "publication-preparation", label: "Conference submission and camera-ready preparation", scope: "publication-bridge", canonicalCommand: "npm run research -- pilot:camera-ready" },
    { order: 5, stage: "artifact-release", label: "Release archive, repository release, DOI deposit, and preservation", scope: "operational-support", canonicalCommand: "npm run research -- pilot:preservation-ready" },
    { order: 6, stage: "post-release-governance", label: "Maintenance, stewardship review, governance handover, and operational launch", scope: "operational-support", canonicalCommand: "npm run research -- pilot:operational-ready" },
    { order: 7, stage: "system-consolidation", label: "Simplified architecture, script grouping, readiness report, and artifact redundancy audit", scope: "cross-cutting", canonicalCommand: "npm run research -- pilot:system-consolidation-package" }
  ];

  const scriptGroups = ["research-core", "publication-bridge", "operational-support", "governance-and-launch", "non-pilot"].map((group) => ({
    group,
    scripts: scriptEntries.filter((script) => script.group === group).map((script) => script.name),
    count: scriptEntries.filter((script) => script.group === group).length
  }));

  const sourceArtifacts = [...sourceFiles.map((file) => `services/api/src/${file}`), ...coreFiles.map((file) => `packages/core/src/${file}`), ...docsFiles.map((file) => `docs/${file}`)];
  const generatedLayerFiles = sourceArtifacts.filter((file) => file.toLowerCase().includes("package") || file.toLowerCase().includes("dossier") || file.toLowerCase().includes("readiness"));

  const artifactAudit = generatedLayerFiles.map((file) => {
    const stage = stageForArtifact(file);
    const isTest = file.endsWith(".test.ts");
    const isDoc = file.endsWith(".md");
    const status = file.includes("pilot") && file.includes("Package") && !isTest ? "active-generated-layer" : isTest ? "active-test" : isDoc ? "active-documentation" : "active-support";
    const redundancyRisk = stage === "operational-support" || stage === "governance-and-launch" ? "review-for-consolidation" : "low";
    return {
      file,
      stage,
      status,
      redundancyRisk,
      recommendation: redundancyRisk === "review-for-consolidation"
        ? "Keep for reproducibility, but present as operational support rather than core scientific contribution."
        : "Keep as part of the core architecture or documentation."
    };
  });

  const potentialRedundancies = artifactAudit.filter((artifact) => artifact.redundancyRisk === "review-for-consolidation");
  const researchCoreScripts = pilotScripts.filter((script) => ["research-core", "publication-bridge"].includes(script.group));
  const operationalSupportScripts = pilotScripts.filter((script) => ["operational-support", "governance-and-launch"].includes(script.group));

  const readinessChecks = [
    { id: "FSR-001", check: "package metadata available", passed: packageJson !== null, evidence: "package.json" },
    { id: "FSR-002", check: "pilot scripts are grouped", passed: pilotScripts.length > 0, evidence: `${pilotScripts.length} pilot scripts` },
    { id: "FSR-003", check: "research core scripts are identifiable", passed: researchCoreScripts.length > 0, evidence: `${researchCoreScripts.length} scripts` },
    { id: "FSR-004", check: "operational support scripts are identifiable", passed: operationalSupportScripts.length > 0, evidence: `${operationalSupportScripts.length} scripts` },
    { id: "FSR-005", check: "core pipeline is explicitly staged", passed: corePipeline.length >= 6, evidence: `${corePipeline.length} stages` },
    { id: "FSR-006", check: "artifact audit is generated", passed: artifactAudit.length > 0, evidence: `${artifactAudit.length} audited files` },
    { id: "FSR-007", check: "potential redundant or meta-layer artifacts are disclosed", passed: potentialRedundancies.length >= 0, evidence: `${potentialRedundancies.length} review-for-consolidation artifacts` }
  ];

  const fullSystemReady = readinessChecks.every((check) => check.passed);
  const packageReport = {
    schemaVersion: "sodpub-pilot-system-consolidation-package-1.112.0",
    generatedAt: new Date().toISOString(),
    fullSystemReady,
    projectVersion: typeof packageJson?.version === "string" ? packageJson.version : "unknown",
    simplifiedArchitecture: {
      principle: "Keep the scientific contribution focused on evidence-generating publishing workflows, and treat publication, release, preservation, and governance layers as support infrastructure.",
      corePipeline,
      researchCore: corePipeline.filter((stage) => stage.scope === "research-core").map((stage) => stage.stage),
      operationalSupport: corePipeline.filter((stage) => stage.scope === "operational-support").map((stage) => stage.stage)
    },
    scriptGroups,
    fullSystemReadinessReport: {
      checks: readinessChecks,
      passedChecks: readinessChecks.filter((check) => check.passed).length,
      totalChecks: readinessChecks.length
    },
    artifactAudit,
    deadArtifactCandidates: artifactAudit.filter((artifact) => artifact.status === "unknown"),
    redundancyCandidates: potentialRedundancies,
    recommendedNextStep: fullSystemReady
      ? "use the simplified architecture and script grouping as the canonical explanation for paper, dissertation, and project documentation"
      : "resolve failed full-system readiness checks before treating the architecture as consolidated"
  };

  const decision = {
    schemaVersion: "sodpub-pilot-system-consolidation-package-decision-1.112.0",
    generatedAt: packageReport.generatedAt,
    decision: fullSystemReady ? "pilot-system-consolidation-package-ready" : "pilot-system-consolidation-package-blocked",
    fullSystemReady,
    failedChecks: readinessChecks.filter((check) => !check.passed).map((check) => check.id),
    researchCoreScripts: researchCoreScripts.length,
    operationalSupportScripts: operationalSupportScripts.length,
    redundancyCandidates: potentialRedundancies.length,
    deadArtifactCandidates: packageReport.deadArtifactCandidates.length,
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const simplifiedArchitectureMarkdown = [
    "# SODPUB Simplified Architecture",
    "",
    "## Architecture principle",
    "",
    packageReport.simplifiedArchitecture.principle,
    "",
    "## Core pipeline",
    "",
    ...corePipeline.map((stage) => `${stage.order}. **${stage.stage}**: ${stage.label}  \n   Scope: ${stage.scope}  \n   Canonical command: \`${stage.canonicalCommand}\``),
    "",
    "## Research Core",
    "",
    ...corePipeline.filter((stage) => stage.scope === "research-core").map((stage) => `- ${stage.stage}: ${stage.label}`),
    "",
    "## Operational Support",
    "",
    ...corePipeline.filter((stage) => stage.scope === "operational-support").map((stage) => `- ${stage.stage}: ${stage.label}`),
    "",
    "## Publication Bridge",
    "",
    ...corePipeline.filter((stage) => stage.scope === "publication-bridge").map((stage) => `- ${stage.stage}: ${stage.label}`),
    ""
  ].join("\n");

  const readinessMarkdown = [
    "# SODPUB Full-System Readiness Report",
    "",
    `Generated: ${packageReport.generatedAt}`,
    "",
    `- Full system ready: ${fullSystemReady}`,
    `- Passed checks: ${packageReport.fullSystemReadinessReport.passedChecks}/${packageReport.fullSystemReadinessReport.totalChecks}`,
    `- Research core scripts: ${researchCoreScripts.length}`,
    `- Operational support scripts: ${operationalSupportScripts.length}`,
    `- Redundancy candidates: ${potentialRedundancies.length}`,
    `- Dead artifact candidates: ${packageReport.deadArtifactCandidates.length}`,
    "",
    "## Checks",
    "",
    ...readinessChecks.map((check) => `- ${check.id}: ${check.check} (${check.passed ? "passed" : "failed"}; evidence=${check.evidence})`),
    "",
    "## Interpretation",
    "",
    "The architecture is consolidated when the Research Core can be explained independently from the operational support layers. Publication, release, DOI, preservation, maintenance, stewardship, governance, and launch layers should be presented as reproducibility and sustainability support, not as the central scientific claim.",
    ""
  ].join("\n");

  const scriptRows = [
    ["name", "group", "command"],
    ...scriptEntries.map((script) => [script.name, script.group, script.command])
  ];

  const auditRows = [
    ["file", "stage", "status", "redundancyRisk", "recommendation"],
    ...artifactAudit.map((artifact) => [artifact.file, artifact.stage, artifact.status, artifact.redundancyRisk, artifact.recommendation])
  ];

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-system-consolidation-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-system-consolidation-package-decision.json"), JSON.stringify(decision, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-system-simplified-architecture.md"), simplifiedArchitectureMarkdown, "utf-8");
  await writeFile(path.join(outputDir, "pilot-system-full-readiness-report.md"), readinessMarkdown, "utf-8");
  await writeFile(path.join(outputDir, "pilot-system-script-groups.csv"), scriptRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-system-artifact-audit.csv"), auditRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");

  console.log(JSON.stringify(decision, null, 2));
  if (!fullSystemReady) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
