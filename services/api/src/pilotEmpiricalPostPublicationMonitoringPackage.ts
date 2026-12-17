import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

type GenericObject = Record<string, unknown>;

const readJson = async <T>(filePath: string): Promise<T | null> => {
  try {
    return JSON.parse(await readFile(filePath, "utf-8")) as T;
  } catch {
    return null;
  }
};

const readText = async (filePath: string): Promise<string | null> => {
  try {
    return await readFile(filePath, "utf-8");
  } catch {
    return null;
  }
};

const textAt = (obj: unknown, key: string) => {
  if (typeof obj !== "object" || obj === null) return "";
  const value = (obj as Record<string, unknown>)[key];
  return typeof value === "string" ? value : "";
};

const boolAt = (obj: unknown, key: string) => {
  if (typeof obj !== "object" || obj === null) return false;
  return (obj as Record<string, unknown>)[key] === true;
};

const numberAt = (obj: unknown, key: string) => {
  if (typeof obj !== "object" || obj === null) return null;
  const value = (obj as Record<string, unknown>)[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
};

const csvEscape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;

const main = async () => {
  const dataDir = path.resolve(process.argv[2] ?? "data");
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-empirical-post-publication-monitoring-package"));

  const publicationPath = path.join(dataDir, "pilot-empirical-publication-release-package", "pilot-empirical-publication-release-package.json");
  const publicationDecisionPath = path.join(dataDir, "pilot-empirical-publication-release-package", "pilot-empirical-publication-release-package-decision.json");
  const overviewPath = path.join(dataDir, "pilot-empirical-publication-release-package", "pilot-publication-release-overview.md");
  const notesPath = path.join(dataDir, "pilot-empirical-publication-release-package", "pilot-publication-release-notes-draft.md");
  const releasePlanPath = path.join(dataDir, "pilot-empirical-publication-release-package", "pilot-publication-release-plan.csv");
  const identifierRegisterPath = path.join(dataDir, "pilot-empirical-publication-release-package", "pilot-publication-identifier-register.csv");
  const artifactSyncPath = path.join(dataDir, "pilot-empirical-publication-release-package", "pilot-public-artifact-sync.csv");
  const checklistPath = path.join(dataDir, "pilot-empirical-publication-release-package", "pilot-publication-release-checklist.csv");

  const publicationPackage = await readJson<GenericObject>(publicationPath);
  const publicationDecision = await readJson<GenericObject>(publicationDecisionPath);
  const overviewText = await readText(overviewPath);
  const notesText = await readText(notesPath);
  const releasePlanText = await readText(releasePlanPath);
  const identifierRegisterText = await readText(identifierRegisterPath);
  const artifactSyncText = await readText(artifactSyncPath);
  const checklistText = await readText(checklistPath);

  const publicationReady = textAt(publicationDecision, "decision") === "pilot-empirical-publication-release-package-ready" && boolAt(publicationDecision, "readyForPublicationReleasePreparation");
  const releasePlanSteps = numberAt(publicationDecision, "releasePlanSteps") ?? 0;
  const identifierSlots = numberAt(publicationDecision, "identifierSlots") ?? 0;
  const citationUpdates = numberAt(publicationDecision, "citationUpdates") ?? 0;
  const publicArtifactSyncItems = numberAt(publicationDecision, "publicArtifactSyncItems") ?? 0;
  const publicationChecks = numberAt(publicationDecision, "publicationChecks") ?? 0;
  const portalTitle = textAt(publicationPackage, "portalTitle") || "SODPUB: Workflow-Driven Evidence Generation for Auditable Open Data Publishing";

  const monitoringPlan = [
    { id: "MON-001", target: "paper DOI", signal: "DOI resolves and publication metadata are stable", cadence: "weekly until stable, then monthly", status: "needs-manual-work" },
    { id: "MON-002", target: "dataset repository", signal: "landing page, metadata, files, licenses, and access classes are reachable", cadence: "weekly until stable, then quarterly", status: "needs-manual-work" },
    { id: "MON-003", target: "software release", signal: "release tag, archive DOI, installation instructions, and tests remain reachable", cadence: "monthly", status: "needs-manual-work" },
    { id: "MON-004", target: "indexing services", signal: "publisher page, Google Scholar, Semantic Scholar, OpenAlex, DBLP, or venue index entries appear", cadence: "monthly for six months", status: "needs-manual-work" },
    { id: "MON-005", target: "artifact usage", signal: "repository views, downloads, forks, stars, issues, reuse requests, or citations are recorded", cadence: "monthly", status: "needs-manual-work" }
  ];

  const metricsSchema = [
    { id: "MET-001", metric: "paperDoiResolved", type: "boolean", source: "publisher or DOI resolver", interpretation: "publication landing page is reachable" },
    { id: "MET-002", metric: "datasetDoiResolved", type: "boolean", source: "research data repository", interpretation: "dataset landing page is reachable" },
    { id: "MET-003", metric: "softwareReleaseDoiResolved", type: "boolean", source: "software archive", interpretation: "software release archive is reachable" },
    { id: "MET-004", metric: "indexingEntryObserved", type: "boolean", source: "indexing service", interpretation: "bibliographic entry has appeared" },
    { id: "MET-005", metric: "artifactUsageSignalCount", type: "integer", source: "repository analytics or issue tracker", interpretation: "count of observed usage or feedback signals" },
    { id: "MET-006", metric: "citationSignalCount", type: "integer", source: "citation index or manual bibliography check", interpretation: "count of observed citation signals" }
  ];

  const disseminationLogTemplate = [
    { id: "DIS-001", channel: "project website", action: "publish final DOI and artifact links", status: "planned" },
    { id: "DIS-002", channel: "research group website", action: "publish short publication note", status: "planned" },
    { id: "DIS-003", channel: "conference or workshop page", action: "link final paper and artifacts if allowed", status: "planned" },
    { id: "DIS-004", channel: "institutional profile", action: "add publication metadata", status: "planned" },
    { id: "DIS-005", channel: "social or professional network", action: "post non-overclaiming summary with DOI", status: "planned" }
  ];

  const errataCorrectionGate = [
    { id: "ERR-001", trigger: "broken DOI, repository URL, or artifact link", action: "repair link or publish correction note", severity: "medium" },
    { id: "ERR-002", trigger: "metadata mismatch between paper, dataset, and software release", action: "synchronize metadata and note update date", severity: "medium" },
    { id: "ERR-003", trigger: "incorrect public/restricted artifact visibility", action: "restrict affected artifact immediately and document correction", severity: "high" },
    { id: "ERR-004", trigger: "substantive empirical result error", action: "notify venue and publish correction or erratum according to policy", severity: "high" },
    { id: "ERR-005", trigger: "reproducibility instructions fail with released artifacts", action: "create issue, patch instructions, and preserve version history", severity: "medium" }
  ];

  const monitoringChecklist = [
    { id: "POST-001", item: "Publication release package is ready.", status: publicationReady ? "ready" : "blocked" },
    { id: "POST-002", item: "Publication release overview is available.", status: overviewText !== null ? "ready" : "blocked" },
    { id: "POST-003", item: "Publication release notes draft is available.", status: notesText !== null ? "ready" : "blocked" },
    { id: "POST-004", item: "Publication release plan is available.", status: releasePlanText !== null && releasePlanSteps >= 5 ? "ready" : "blocked" },
    { id: "POST-005", item: "Publication identifier register is available.", status: identifierRegisterText !== null && identifierSlots >= 5 ? "ready" : "blocked" },
    { id: "POST-006", item: "Public artifact sync plan is available.", status: artifactSyncText !== null && publicArtifactSyncItems >= 5 ? "ready" : "blocked" },
    { id: "POST-007", item: "Publication release checklist is available.", status: checklistText !== null && publicationChecks >= 10 ? "ready" : "blocked" },
    { id: "POST-008", item: "Citation update plan exists in source release package.", status: citationUpdates >= 5 ? "ready" : "blocked" },
    { id: "POST-009", item: "Monitoring plan is generated.", status: monitoringPlan.length >= 5 ? "ready" : "blocked" },
    { id: "POST-010", item: "Final monitoring values must be collected manually after publication.", status: "needs-manual-work" },
    { id: "POST-011", item: "Indexing and citation signals must not be reported until observed.", status: "needs-manual-work" },
    { id: "POST-012", item: "Errata and correction decisions require manual approval.", status: "needs-manual-work" }
  ];

  const blockedItems = monitoringChecklist.filter((item) => item.status === "blocked");
  const readyForPostPublicationMonitoring = publicationReady && blockedItems.length === 0;

  const packageReport = {
    schemaVersion: "sodpub-pilot-empirical-post-publication-monitoring-package-1.127.0",
    generatedAt: new Date().toISOString(),
    readyForPostPublicationMonitoring,
    sourcePublicationReleasePackage: publicationPath,
    sourcePublicationReleaseDecision: publicationDecisionPath,
    portalTitle,
    monitoringPlan,
    metricsSchema,
    disseminationLogTemplate,
    errataCorrectionGate,
    monitoringChecklist,
    recommendedNextStep: readyForPostPublicationMonitoring
      ? "after publication, collect observed DOI, indexing, citation, repository, and usage signals using the monitoring templates"
      : "complete publication release artifacts before post-publication monitoring"
  };

  const decision = {
    schemaVersion: "sodpub-pilot-empirical-post-publication-monitoring-package-decision-1.127.0",
    generatedAt: packageReport.generatedAt,
    decision: readyForPostPublicationMonitoring ? "pilot-empirical-post-publication-monitoring-package-ready" : "pilot-empirical-post-publication-monitoring-package-blocked",
    readyForPostPublicationMonitoring,
    blockedItems: blockedItems.map((item) => item.id),
    manualWorkRemaining: monitoringChecklist.filter((item) => item.status === "needs-manual-work").map((item) => item.id),
    monitoringTargets: monitoringPlan.length,
    metricDefinitions: metricsSchema.length,
    disseminationChannels: disseminationLogTemplate.length,
    errataTriggers: errataCorrectionGate.length,
    monitoringChecks: monitoringChecklist.length,
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const overviewMd = [
    "# SODPUB Pilot Empirical Post-Publication Monitoring Package",
    "",
    `Generated: ${packageReport.generatedAt}`,
    "",
    `Manuscript: ${portalTitle}`,
    "",
    "## Monitoring plan",
    "",
    ...monitoringPlan.map((item) => `- ${item.id}: ${item.target}; signal=${item.signal}; cadence=${item.cadence}`),
    "",
    "## Metric definitions",
    "",
    ...metricsSchema.map((item) => `- ${item.id}: ${item.metric} (${item.type}); source=${item.source}; interpretation=${item.interpretation}`),
    "",
    "## Non-fabrication rule",
    "",
    "No DOI, indexing, citation, download, or usage metric is reported as observed until it has been manually verified after publication.",
    ""
  ].join("\n");

  const monitoringRows = [
    ["id", "target", "signal", "cadence", "status"],
    ...monitoringPlan.map((item) => [item.id, item.target, item.signal, item.cadence, item.status])
  ];

  const metricRows = [
    ["id", "metric", "type", "source", "interpretation"],
    ...metricsSchema.map((item) => [item.id, item.metric, item.type, item.source, item.interpretation])
  ];

  const disseminationRows = [
    ["id", "channel", "action", "status"],
    ...disseminationLogTemplate.map((item) => [item.id, item.channel, item.action, item.status])
  ];

  const errataRows = [
    ["id", "trigger", "action", "severity"],
    ...errataCorrectionGate.map((item) => [item.id, item.trigger, item.action, item.severity])
  ];

  const checklistRows = [
    ["id", "item", "status"],
    ...monitoringChecklist.map((item) => [item.id, item.item, item.status])
  ];

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-empirical-post-publication-monitoring-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-post-publication-monitoring-package-decision.json"), JSON.stringify(decision, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-post-publication-monitoring-overview.md"), overviewMd, "utf-8");
  await writeFile(path.join(outputDir, "pilot-post-publication-monitoring-plan.csv"), monitoringRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-post-publication-metrics-schema.csv"), metricRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-post-publication-dissemination-log.csv"), disseminationRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-post-publication-errata-correction-gate.csv"), errataRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-post-publication-monitoring-checklist.csv"), checklistRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");

  console.log(JSON.stringify(decision, null, 2));
  if (!readyForPostPublicationMonitoring) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
