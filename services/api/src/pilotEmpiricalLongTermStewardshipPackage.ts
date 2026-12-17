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
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-empirical-long-term-stewardship-package"));

  const impactReportPath = path.join(dataDir, "pilot-empirical-impact-report-package", "pilot-empirical-impact-report-package.json");
  const impactReportDecisionPath = path.join(dataDir, "pilot-empirical-impact-report-package", "pilot-empirical-impact-report-package-decision.json");
  const reportDraftPath = path.join(dataDir, "pilot-empirical-impact-report-package", "pilot-impact-report-draft.md");
  const summaryTablePath = path.join(dataDir, "pilot-empirical-impact-report-package", "pilot-impact-summary-table-template.csv");
  const claimLimitsPath = path.join(dataDir, "pilot-empirical-impact-report-package", "pilot-impact-report-claim-limits.csv");
  const disseminationTextPath = path.join(dataDir, "pilot-empirical-impact-report-package", "pilot-impact-dissemination-text-blocks.csv");
  const reportChecklistPath = path.join(dataDir, "pilot-empirical-impact-report-package", "pilot-impact-report-checklist.csv");

  const impactReportPackage = await readJson<GenericObject>(impactReportPath);
  const impactReportDecision = await readJson<GenericObject>(impactReportDecisionPath);
  const reportDraft = await readText(reportDraftPath);
  const summaryTable = await readText(summaryTablePath);
  const claimLimits = await readText(claimLimitsPath);
  const disseminationText = await readText(disseminationTextPath);
  const reportChecklist = await readText(reportChecklistPath);

  const impactReportReady = textAt(impactReportDecision, "decision") === "pilot-empirical-impact-report-package-ready" && boolAt(impactReportDecision, "readyForImpactReportPreparation");
  const reportSections = numberAt(impactReportDecision, "reportSections") ?? 0;
  const summaryRows = numberAt(impactReportDecision, "summaryRows") ?? 0;
  const claimLimitRules = numberAt(impactReportDecision, "claimLimitRules") ?? 0;
  const disseminationTextBlocks = numberAt(impactReportDecision, "disseminationTextBlocks") ?? 0;
  const reportChecks = numberAt(impactReportDecision, "reportChecks") ?? 0;
  const portalTitle = textAt(impactReportPackage, "portalTitle") || "SODPUB: Workflow-Driven Evidence Generation for Auditable Open Data Publishing";

  const stewardshipSchedule = [
    { id: "STEW-001", activity: "DOI and URL resolution check", cadence: "quarterly", evidence: "named resolver or landing page check", status: "planned" },
    { id: "STEW-002", activity: "Repository metadata and license review", cadence: "quarterly for first year, then annually", evidence: "repository landing page and metadata snapshot", status: "planned" },
    { id: "STEW-003", activity: "Reproducibility rerun", cadence: "annually or after major dependency change", evidence: "rerun log and environment notes", status: "planned" },
    { id: "STEW-004", activity: "Dependency and security review", cadence: "quarterly", evidence: "package audit and dependency update notes", status: "planned" },
    { id: "STEW-005", activity: "Impact evidence refresh", cadence: "semi-annually", evidence: "observation register update from named sources", status: "planned" },
    { id: "STEW-006", activity: "Errata and correction review", cadence: "event-driven", evidence: "issue log, correction note, or venue communication", status: "planned" }
  ];

  const preservationChecklist = [
    { id: "PRES-001", item: "Final public artifacts are stored in a persistent repository.", status: "needs-manual-work" },
    { id: "PRES-002", item: "Repository metadata include title, authors, license, keywords, version, and citation.", status: "needs-manual-work" },
    { id: "PRES-003", item: "Software release tag and archival snapshot remain available.", status: "needs-manual-work" },
    { id: "PRES-004", item: "Restricted raw data controls are rechecked and documented.", status: "needs-manual-work" },
    { id: "PRES-005", item: "Reproducibility instructions are tested against the archived artifacts.", status: "needs-manual-work" },
    { id: "PRES-006", item: "Checksum or file inventory is retained for released artifacts.", status: "needs-manual-work" }
  ];

  const rerunPlan = [
    { id: "RERUN-001", step: "Create a clean environment from documented dependencies.", expectedEvidence: "environment log" },
    { id: "RERUN-002", step: "Run core validation and doctor commands.", expectedEvidence: "validation log" },
    { id: "RERUN-003", step: "Regenerate empirical report and evidence packages from archived inputs.", expectedEvidence: "artifact diff report" },
    { id: "RERUN-004", step: "Compare regenerated outputs against archived outputs.", expectedEvidence: "difference summary" },
    { id: "RERUN-005", step: "Record any failures, patches, or dependency changes.", expectedEvidence: "maintenance note" }
  ];

  const maintenanceDecisionLog = [
    { id: "MAINT-001", decisionType: "no-action", condition: "all links resolve and rerun succeeds", action: "record check date and source" },
    { id: "MAINT-002", decisionType: "metadata-update", condition: "repository metadata drift is detected", action: "update metadata and record change" },
    { id: "MAINT-003", decisionType: "patch-release", condition: "reproducibility instructions fail but data/results remain valid", action: "publish patch release and change log" },
    { id: "MAINT-004", decisionType: "correction", condition: "substantive empirical or artifact error is confirmed", action: "prepare correction note and notify venue if needed" },
    { id: "MAINT-005", decisionType: "restriction-change", condition: "public/restricted artifact status changes", action: "document access-control decision and rationale" }
  ];

  const stewardshipChecklist = [
    { id: "LTS-001", item: "Impact report package is ready.", status: impactReportReady ? "ready" : "blocked" },
    { id: "LTS-002", item: "Impact report draft is available.", status: reportDraft !== null && reportSections >= 6 ? "ready" : "blocked" },
    { id: "LTS-003", item: "Impact summary table template is available.", status: summaryTable !== null && summaryRows >= 6 ? "ready" : "blocked" },
    { id: "LTS-004", item: "Impact report claim limits are available.", status: claimLimits !== null && claimLimitRules >= 5 ? "ready" : "blocked" },
    { id: "LTS-005", item: "Impact dissemination text blocks are available.", status: disseminationText !== null && disseminationTextBlocks >= 3 ? "ready" : "blocked" },
    { id: "LTS-006", item: "Impact report checklist is available.", status: reportChecklist !== null && reportChecks >= 10 ? "ready" : "blocked" },
    { id: "LTS-007", item: "Stewardship schedule is generated.", status: stewardshipSchedule.length >= 6 ? "ready" : "blocked" },
    { id: "LTS-008", item: "Preservation checklist is generated.", status: preservationChecklist.length >= 6 ? "ready" : "blocked" },
    { id: "LTS-009", item: "Actual long-term checks must be executed manually.", status: "needs-manual-work" },
    { id: "LTS-010", item: "Maintenance decisions require manual approval.", status: "needs-manual-work" },
    { id: "LTS-011", item: "Any public correction must follow venue and repository policy.", status: "needs-manual-work" }
  ];

  const blockedItems = stewardshipChecklist.filter((item) => item.status === "blocked");
  const readyForLongTermStewardship = impactReportReady && blockedItems.length === 0;

  const packageReport = {
    schemaVersion: "sodpub-pilot-empirical-long-term-stewardship-package-1.130.0",
    generatedAt: new Date().toISOString(),
    readyForLongTermStewardship,
    sourceImpactReportPackage: impactReportPath,
    sourceImpactReportDecision: impactReportDecisionPath,
    portalTitle,
    stewardshipSchedule,
    preservationChecklist,
    rerunPlan,
    maintenanceDecisionLog,
    stewardshipChecklist,
    recommendedNextStep: readyForLongTermStewardship
      ? "execute the first quarterly stewardship review, record observations from named sources, and document maintenance decisions"
      : "complete impact report artifacts before long-term stewardship preparation"
  };

  const decision = {
    schemaVersion: "sodpub-pilot-empirical-long-term-stewardship-package-decision-1.130.0",
    generatedAt: packageReport.generatedAt,
    decision: readyForLongTermStewardship ? "pilot-empirical-long-term-stewardship-package-ready" : "pilot-empirical-long-term-stewardship-package-blocked",
    readyForLongTermStewardship,
    blockedItems: blockedItems.map((item) => item.id),
    manualWorkRemaining: stewardshipChecklist.filter((item) => item.status === "needs-manual-work").map((item) => item.id),
    stewardshipActivities: stewardshipSchedule.length,
    preservationChecks: preservationChecklist.length,
    rerunSteps: rerunPlan.length,
    maintenanceDecisionTypes: maintenanceDecisionLog.length,
    stewardshipChecks: stewardshipChecklist.length,
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const overviewMd = [
    "# SODPUB Pilot Empirical Long-Term Stewardship Package",
    "",
    `Generated: ${packageReport.generatedAt}`,
    "",
    `Manuscript: ${portalTitle}`,
    "",
    "## Stewardship schedule",
    "",
    ...stewardshipSchedule.map((item) => `- ${item.id}: ${item.activity}; cadence=${item.cadence}; evidence=${item.evidence}`),
    "",
    "## Rerun plan",
    "",
    ...rerunPlan.map((item) => `- ${item.id}: ${item.step}; evidence=${item.expectedEvidence}`),
    "",
    "## Manual gate",
    "",
    "This package prepares stewardship work. It does not assert that long-term checks have already been executed.",
    ""
  ].join("\n");

  const scheduleRows = [
    ["id", "activity", "cadence", "evidence", "status"],
    ...stewardshipSchedule.map((item) => [item.id, item.activity, item.cadence, item.evidence, item.status])
  ];

  const preservationRows = [
    ["id", "item", "status"],
    ...preservationChecklist.map((item) => [item.id, item.item, item.status])
  ];

  const rerunRows = [
    ["id", "step", "expectedEvidence"],
    ...rerunPlan.map((item) => [item.id, item.step, item.expectedEvidence])
  ];

  const decisionRows = [
    ["id", "decisionType", "condition", "action"],
    ...maintenanceDecisionLog.map((item) => [item.id, item.decisionType, item.condition, item.action])
  ];

  const checklistRows = [
    ["id", "item", "status"],
    ...stewardshipChecklist.map((item) => [item.id, item.item, item.status])
  ];

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-empirical-long-term-stewardship-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-long-term-stewardship-package-decision.json"), JSON.stringify(decision, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-long-term-stewardship-overview.md"), overviewMd, "utf-8");
  await writeFile(path.join(outputDir, "pilot-long-term-stewardship-schedule.csv"), scheduleRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-long-term-preservation-checklist.csv"), preservationRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-long-term-rerun-plan.csv"), rerunRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-long-term-maintenance-decision-log.csv"), decisionRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-long-term-stewardship-checklist.csv"), checklistRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");

  console.log(JSON.stringify(decision, null, 2));
  if (!readyForLongTermStewardship) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
