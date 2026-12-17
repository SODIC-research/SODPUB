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
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-empirical-impact-evidence-package"));

  const monitoringPath = path.join(dataDir, "pilot-empirical-post-publication-monitoring-package", "pilot-empirical-post-publication-monitoring-package.json");
  const monitoringDecisionPath = path.join(dataDir, "pilot-empirical-post-publication-monitoring-package", "pilot-empirical-post-publication-monitoring-package-decision.json");
  const monitoringOverviewPath = path.join(dataDir, "pilot-empirical-post-publication-monitoring-package", "pilot-post-publication-monitoring-overview.md");
  const monitoringPlanPath = path.join(dataDir, "pilot-empirical-post-publication-monitoring-package", "pilot-post-publication-monitoring-plan.csv");
  const metricsSchemaPath = path.join(dataDir, "pilot-empirical-post-publication-monitoring-package", "pilot-post-publication-metrics-schema.csv");
  const disseminationLogPath = path.join(dataDir, "pilot-empirical-post-publication-monitoring-package", "pilot-post-publication-dissemination-log.csv");
  const errataGatePath = path.join(dataDir, "pilot-empirical-post-publication-monitoring-package", "pilot-post-publication-errata-correction-gate.csv");
  const monitoringChecklistPath = path.join(dataDir, "pilot-empirical-post-publication-monitoring-package", "pilot-post-publication-monitoring-checklist.csv");

  const monitoringPackage = await readJson<GenericObject>(monitoringPath);
  const monitoringDecision = await readJson<GenericObject>(monitoringDecisionPath);
  const monitoringOverview = await readText(monitoringOverviewPath);
  const monitoringPlan = await readText(monitoringPlanPath);
  const metricsSchema = await readText(metricsSchemaPath);
  const disseminationLog = await readText(disseminationLogPath);
  const errataGate = await readText(errataGatePath);
  const monitoringChecklist = await readText(monitoringChecklistPath);

  const monitoringReady = textAt(monitoringDecision, "decision") === "pilot-empirical-post-publication-monitoring-package-ready" && boolAt(monitoringDecision, "readyForPostPublicationMonitoring");
  const monitoringTargets = numberAt(monitoringDecision, "monitoringTargets") ?? 0;
  const metricDefinitions = numberAt(monitoringDecision, "metricDefinitions") ?? 0;
  const disseminationChannels = numberAt(monitoringDecision, "disseminationChannels") ?? 0;
  const errataTriggers = numberAt(monitoringDecision, "errataTriggers") ?? 0;
  const monitoringChecks = numberAt(monitoringDecision, "monitoringChecks") ?? 0;
  const portalTitle = textAt(monitoringPackage, "portalTitle") || "SODPUB: Workflow-Driven Evidence Generation for Auditable Open Data Publishing";

  const evidenceClasses = [
    { id: "IMPACT-CLASS-001", class: "identifier-resolution", evidence: "paper, dataset, and software DOI resolution checks", status: "requires-observation" },
    { id: "IMPACT-CLASS-002", class: "indexing", evidence: "observed indexing entries from publisher, OpenAlex, DBLP, Google Scholar, Semantic Scholar, or venue pages", status: "requires-observation" },
    { id: "IMPACT-CLASS-003", class: "citation", evidence: "observed citation signals from named citation sources", status: "requires-observation" },
    { id: "IMPACT-CLASS-004", class: "artifact-usage", evidence: "repository views, downloads, stars, forks, issues, or reuse requests", status: "requires-observation" },
    { id: "IMPACT-CLASS-005", class: "dissemination", evidence: "documented dissemination events and public announcements", status: "requires-observation" },
    { id: "IMPACT-CLASS-006", class: "maintenance", evidence: "errata, corrections, link repairs, and reproducibility support events", status: "requires-observation" }
  ];

  const observationRegisterTemplate = [
    { id: "OBS-001", dateObserved: "YYYY-MM-DD", sourceName: "source to be entered", sourceType: "DOI resolver or publisher page", signalType: "identifier-resolution", observedValue: "pending", evidenceUrlOrNote: "pending manual observation", confidence: "unverified" },
    { id: "OBS-002", dateObserved: "YYYY-MM-DD", sourceName: "source to be entered", sourceType: "indexing service", signalType: "indexing", observedValue: "pending", evidenceUrlOrNote: "pending manual observation", confidence: "unverified" },
    { id: "OBS-003", dateObserved: "YYYY-MM-DD", sourceName: "source to be entered", sourceType: "citation source", signalType: "citation", observedValue: "pending", evidenceUrlOrNote: "pending manual observation", confidence: "unverified" },
    { id: "OBS-004", dateObserved: "YYYY-MM-DD", sourceName: "source to be entered", sourceType: "repository analytics", signalType: "artifact-usage", observedValue: "pending", evidenceUrlOrNote: "pending manual observation", confidence: "unverified" },
    { id: "OBS-005", dateObserved: "YYYY-MM-DD", sourceName: "source to be entered", sourceType: "dissemination channel", signalType: "dissemination", observedValue: "pending", evidenceUrlOrNote: "pending manual observation", confidence: "unverified" }
  ];

  const impactNarrativeGuard = [
    { id: "NARR-001", allowed: "The DOI was observed to resolve on a named date.", forbidden: "The paper has high impact because a DOI exists." },
    { id: "NARR-002", allowed: "The paper appeared in a named index on a named date.", forbidden: "The work is widely indexed unless multiple verified sources support it." },
    { id: "NARR-003", allowed: "A citation signal was observed in a named source.", forbidden: "The paper is influential without observed citation evidence." },
    { id: "NARR-004", allowed: "A repository usage signal was observed from a named analytics source.", forbidden: "The artifact is widely used without verified usage evidence." },
    { id: "NARR-005", allowed: "A dissemination event was logged on a named channel.", forbidden: "The release reached a broad audience without measured reach evidence." }
  ];

  const impactChecklist = [
    { id: "IMPACT-001", item: "Post-publication monitoring package is ready.", status: monitoringReady ? "ready" : "blocked" },
    { id: "IMPACT-002", item: "Monitoring overview is available.", status: monitoringOverview !== null ? "ready" : "blocked" },
    { id: "IMPACT-003", item: "Monitoring plan is available.", status: monitoringPlan !== null && monitoringTargets >= 5 ? "ready" : "blocked" },
    { id: "IMPACT-004", item: "Metrics schema is available.", status: metricsSchema !== null && metricDefinitions >= 6 ? "ready" : "blocked" },
    { id: "IMPACT-005", item: "Dissemination log is available.", status: disseminationLog !== null && disseminationChannels >= 5 ? "ready" : "blocked" },
    { id: "IMPACT-006", item: "Errata gate is available.", status: errataGate !== null && errataTriggers >= 5 ? "ready" : "blocked" },
    { id: "IMPACT-007", item: "Monitoring checklist is available.", status: monitoringChecklist !== null && monitoringChecks >= 12 ? "ready" : "blocked" },
    { id: "IMPACT-008", item: "Impact evidence classes are generated.", status: evidenceClasses.length >= 6 ? "ready" : "blocked" },
    { id: "IMPACT-009", item: "Observation values must be filled manually from named sources.", status: "needs-manual-work" },
    { id: "IMPACT-010", item: "Impact narrative must be manually checked against observed evidence.", status: "needs-manual-work" },
    { id: "IMPACT-011", item: "Citation and usage counts must remain blank until observed.", status: "needs-manual-work" }
  ];

  const blockedItems = impactChecklist.filter((item) => item.status === "blocked");
  const readyForImpactEvidenceCollection = monitoringReady && blockedItems.length === 0;

  const packageReport = {
    schemaVersion: "sodpub-pilot-empirical-impact-evidence-package-1.128.0",
    generatedAt: new Date().toISOString(),
    readyForImpactEvidenceCollection,
    sourcePostPublicationMonitoringPackage: monitoringPath,
    sourcePostPublicationMonitoringDecision: monitoringDecisionPath,
    portalTitle,
    evidenceClasses,
    observationRegisterTemplate,
    impactNarrativeGuard,
    impactChecklist,
    recommendedNextStep: readyForImpactEvidenceCollection
      ? "collect observed post-publication evidence from named sources and fill the observation register without fabricating metrics"
      : "complete post-publication monitoring artifacts before impact evidence collection"
  };

  const decision = {
    schemaVersion: "sodpub-pilot-empirical-impact-evidence-package-decision-1.128.0",
    generatedAt: packageReport.generatedAt,
    decision: readyForImpactEvidenceCollection ? "pilot-empirical-impact-evidence-package-ready" : "pilot-empirical-impact-evidence-package-blocked",
    readyForImpactEvidenceCollection,
    blockedItems: blockedItems.map((item) => item.id),
    manualWorkRemaining: impactChecklist.filter((item) => item.status === "needs-manual-work").map((item) => item.id),
    evidenceClasses: evidenceClasses.length,
    observationTemplateRows: observationRegisterTemplate.length,
    narrativeGuardRules: impactNarrativeGuard.length,
    impactChecks: impactChecklist.length,
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const overviewMd = [
    "# SODPUB Pilot Empirical Impact Evidence Package",
    "",
    `Generated: ${packageReport.generatedAt}`,
    "",
    `Manuscript: ${portalTitle}`,
    "",
    "## Evidence classes",
    "",
    ...evidenceClasses.map((item) => `- ${item.id}: ${item.class}; evidence=${item.evidence}; status=${item.status}`),
    "",
    "## Non-fabrication rule",
    "",
    "Impact evidence is only valid when a source, observation date, observed value, and evidence note or URL are recorded. Citation, indexing, usage, download, and reuse values must remain pending until observed.",
    ""
  ].join("\n");

  const classRows = [
    ["id", "class", "evidence", "status"],
    ...evidenceClasses.map((item) => [item.id, item.class, item.evidence, item.status])
  ];

  const obsRows = [
    ["id", "dateObserved", "sourceName", "sourceType", "signalType", "observedValue", "evidenceUrlOrNote", "confidence"],
    ...observationRegisterTemplate.map((item) => [item.id, item.dateObserved, item.sourceName, item.sourceType, item.signalType, item.observedValue, item.evidenceUrlOrNote, item.confidence])
  ];

  const guardRows = [
    ["id", "allowed", "forbidden"],
    ...impactNarrativeGuard.map((item) => [item.id, item.allowed, item.forbidden])
  ];

  const checklistRows = [
    ["id", "item", "status"],
    ...impactChecklist.map((item) => [item.id, item.item, item.status])
  ];

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-empirical-impact-evidence-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-impact-evidence-package-decision.json"), JSON.stringify(decision, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-impact-evidence-overview.md"), overviewMd, "utf-8");
  await writeFile(path.join(outputDir, "pilot-impact-evidence-classes.csv"), classRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-impact-observation-register-template.csv"), obsRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-impact-narrative-guard.csv"), guardRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-impact-evidence-checklist.csv"), checklistRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");

  console.log(JSON.stringify(decision, null, 2));
  if (!readyForImpactEvidenceCollection) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
