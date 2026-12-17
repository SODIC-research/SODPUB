import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

type GenericObject = Record<string, unknown>;
type Row = Record<string, string>;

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

const parseCsv = (text: string): Row[] => {
  const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length < 2) return [];
  const parseLine = (line: string) => {
    const values: string[] = [];
    let current = "";
    let quoted = false;
    for (let index = 0; index < line.length; index += 1) {
      const char = line[index];
      const next = line[index + 1];
      if (char === '"' && quoted && next === '"') {
        current += '"';
        index += 1;
      } else if (char === '"') {
        quoted = !quoted;
      } else if (char === "," && !quoted) {
        values.push(current);
        current = "";
      } else {
        current += char;
      }
    }
    values.push(current);
    return values;
  };
  const header = parseLine(lines[0]).map((value) => value.trim());
  return lines.slice(1).map((line) => {
    const values = parseLine(line);
    return Object.fromEntries(header.map((key, index) => [key, values[index] ?? ""]));
  });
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

const parseNumber = (value: string) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const formatMaybe = (value: string | number | null | undefined) => {
  if (value === null || value === undefined || value === "") return "n/a";
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) return String(value);
  return Number.isInteger(parsed) ? String(parsed) : parsed.toFixed(3);
};

const csvEscape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;

const main = async () => {
  const dataDir = path.resolve(process.argv[2] ?? "data");
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-empirical-results-reporting-package"));
  const computationPath = path.join(dataDir, "pilot-empirical-results-computation-package", "pilot-empirical-results-computation-package.json");
  const computationDecisionPath = path.join(dataDir, "pilot-empirical-results-computation-package", "pilot-empirical-results-computation-package-decision.json");
  const kpiSummaryPath = path.join(dataDir, "pilot-empirical-results-computation-package", "pilot-empirical-condition-kpi-summary.csv");

  const computationPackage = await readJson<GenericObject>(computationPath);
  const computationDecision = await readJson<GenericObject>(computationDecisionPath);
  const summaryText = await readText(kpiSummaryPath);
  const summaryRows = summaryText ? parseCsv(summaryText) : [];

  const computationReady = textAt(computationDecision, "decision") === "pilot-empirical-results-computation-package-ready";
  const readyForResultsInterpretation = boolAt(computationDecision, "readyForResultsInterpretation");
  const observedRows = numberAt(computationDecision, "observedRows") ?? summaryRows.reduce((sum, row) => sum + (parseNumber(row.runsAnalyzed) ?? 0), 0);
  const conditionsObserved = numberAt(computationDecision, "conditionsObserved") ?? summaryRows.length;
  const summariesAvailable = summaryRows.length > 0;

  const resultTableRows = summaryRows.map((row) => ({
    conditionId: row.conditionId,
    runsAnalyzed: row.runsAnalyzed,
    medianSkippedStepRate: row.medianSkippedStepRate,
    medianEvidenceCompletenessRatio: row.medianEvidenceCompletenessRatio,
    medianQualityPassRate: row.medianQualityPassRate,
    medianExceptionDocumentationRate: row.medianExceptionDocumentationRate,
    medianTaskDurationMinutes: row.medianTaskDurationMinutes,
    medianManualCorrections: row.medianManualCorrections,
    medianTransparencyRating: row.medianTransparencyRating,
    medianControllabilityRating: row.medianControllabilityRating,
    medianWorkloadRating: row.medianWorkloadRating,
    compliantReleaseShare: row.compliantReleaseShare
  }));

  const conditionById = Object.fromEntries(resultTableRows.map((row) => [row.conditionId, row]));
  const sodpub = conditionById["COND-SODPUB"];
  const adhoc = conditionById["COND-ADHOC"];
  const portal = conditionById["COND-PORTAL"];

  const comparisonStatements = [
    {
      id: "OBS-001",
      comparison: "SODPUB vs ad hoc",
      metric: "median skipped-step rate",
      observation: sodpub && adhoc ? `SODPUB=${formatMaybe(sodpub.medianSkippedStepRate)}, ad hoc=${formatMaybe(adhoc.medianSkippedStepRate)}` : "not computable",
      claimStrength: "descriptive pilot observation"
    },
    {
      id: "OBS-002",
      comparison: "SODPUB vs portal-native",
      metric: "median evidence completeness ratio",
      observation: sodpub && portal ? `SODPUB=${formatMaybe(sodpub.medianEvidenceCompletenessRatio)}, portal-native=${formatMaybe(portal.medianEvidenceCompletenessRatio)}` : "not computable",
      claimStrength: "descriptive pilot observation"
    },
    {
      id: "OBS-003",
      comparison: "all conditions",
      metric: "median transparency rating",
      observation: resultTableRows.map((row) => `${row.conditionId}=${formatMaybe(row.medianTransparencyRating)}`).join("; ") || "not computable",
      claimStrength: "descriptive pilot observation"
    },
    {
      id: "OBS-004",
      comparison: "all conditions",
      metric: "median task duration",
      observation: resultTableRows.map((row) => `${row.conditionId}=${formatMaybe(row.medianTaskDurationMinutes)}`).join("; ") || "not computable",
      claimStrength: "trade-off observation only"
    }
  ];

  const resultsNarrative = [
    {
      id: "RES-001",
      section: "Results overview",
      draft: `The pilot result computation processed ${observedRows} measurement rows across ${conditionsObserved} publishing conditions. The results should be interpreted as descriptive pilot observations, not as evidence of production readiness or broad causal effectiveness.`
    },
    {
      id: "RES-002",
      section: "Process completeness",
      draft: sodpub && adhoc
        ? `For process completeness, the computed median skipped-step rate was ${formatMaybe(sodpub.medianSkippedStepRate)} for SODPUB and ${formatMaybe(adhoc.medianSkippedStepRate)} for ad hoc publishing. This supports a descriptive comparison of the observed pilot runs, provided that missing-data and validity checks are reported.`
        : "Process-completeness comparison could not be drafted because the required condition summaries were incomplete."
    },
    {
      id: "RES-003",
      section: "Evidence completeness",
      draft: sodpub && portal
        ? `For evidence completeness, the computed median evidence-completeness ratio was ${formatMaybe(sodpub.medianEvidenceCompletenessRatio)} for SODPUB and ${formatMaybe(portal.medianEvidenceCompletenessRatio)} for portal-native publishing. This should be phrased as an observed pilot difference unless the executed study design justifies stronger inference.`
        : "Evidence-completeness comparison could not be drafted because the required condition summaries were incomplete."
    },
    {
      id: "RES-004",
      section: "Interpretation boundary",
      draft: "The reporting layer permits descriptive claims about analyzed pilot runs. It does not permit claims about production readiness, general effectiveness beyond participating organizations, connector coverage, or causal effects unless these are supported by the executed study design and data quality."
    }
  ];

  const claimsGuard = [
    { id: "CLAIM-001", claim: "SODPUB showed lower skipped-step rates in the analyzed pilot runs.", allowedWhen: "SODPUB and baseline summaries exist and data quality checks pass.", status: sodpub && adhoc ? "conditionally-allowed" : "not-supported" },
    { id: "CLAIM-002", claim: "SODPUB produced more complete evidence in the analyzed pilot runs.", allowedWhen: "SODPUB and baseline evidence completeness summaries exist and data quality checks pass.", status: sodpub && (adhoc || portal) ? "conditionally-allowed" : "not-supported" },
    { id: "CLAIM-003", claim: "SODPUB is production-ready.", allowedWhen: "Never from this pilot result package alone.", status: "forbidden" },
    { id: "CLAIM-004", claim: "SODPUB is generally effective for all open data portals.", allowedWhen: "Never from a small pilot without broader sampling.", status: "forbidden" },
    { id: "CLAIM-005", claim: "SODPUB has validated connector coverage.", allowedWhen: "Only after separate live connector validation.", status: "forbidden" }
  ];

  const limitations = [
    { id: "LIM-001", limitation: "The result package reports descriptive summaries and does not by itself establish causal effects." },
    { id: "LIM-002", limitation: "The interpretation depends on actual study execution quality, counterbalancing, and dataset comparability." },
    { id: "LIM-003", limitation: "Small or uneven condition samples limit generalizability." },
    { id: "LIM-004", limitation: "Self-reported ratings should be interpreted as secondary outcomes." },
    { id: "LIM-005", limitation: "Production readiness and connector coverage require separate validation evidence." }
  ];

  const discussionPrompts = [
    { id: "DISC-001", prompt: "Did SODPUB reduce skipped steps without increasing workload beyond an acceptable level?" },
    { id: "DISC-002", prompt: "Which evidence artifacts contributed most to perceived transparency and auditability?" },
    { id: "DISC-003", prompt: "Were exceptions documented more consistently under workflow-based publishing?" },
    { id: "DISC-004", prompt: "Which connector, metadata, or organizational bottlenecks remained outside the workflow layer?" },
    { id: "DISC-005", prompt: "How should the prototype be narrowed for a real deployment-oriented follow-up study?" }
  ];

  const reportingChecklist = [
    { id: "REPORT-001", item: "Results computation package is ready.", status: computationReady && readyForResultsInterpretation ? "ready" : "blocked" },
    { id: "REPORT-002", item: "KPI summary CSV is available.", status: summariesAvailable ? "ready" : "blocked" },
    { id: "REPORT-003", item: "At least two conditions are available.", status: summaryRows.length >= 2 ? "ready" : "blocked" },
    { id: "REPORT-004", item: "Result table rows are generated.", status: resultTableRows.length > 0 ? "ready" : "blocked" },
    { id: "REPORT-005", item: "Claims guard is generated.", status: claimsGuard.length >= 5 ? "ready" : "blocked" },
    { id: "REPORT-006", item: "Limitations are generated.", status: limitations.length >= 5 ? "ready" : "blocked" },
    { id: "REPORT-007", item: "Manual statistical and wording review remains required.", status: "needs-manual-work" },
    { id: "REPORT-008", item: "Final paper tables and figures must be checked against the real executed study design.", status: "needs-manual-work" }
  ];

  const blockedItems = reportingChecklist.filter((item) => item.status === "blocked");
  const readyForResultsReporting = computationReady && readyForResultsInterpretation && blockedItems.length === 0;

  const packageReport = {
    schemaVersion: "sodpub-pilot-empirical-results-reporting-package-1.117.0",
    generatedAt: new Date().toISOString(),
    readyForResultsReporting,
    sourceResultsComputationPackage: computationPath,
    sourceResultsComputationDecision: computationDecisionPath,
    sourceKpiSummary: kpiSummaryPath,
    observedRows,
    conditionsObserved,
    resultTableRows,
    comparisonStatements,
    resultsNarrative,
    claimsGuard,
    limitations,
    discussionPrompts,
    reportingChecklist,
    sourceOverclaimGuard: typeof computationPackage?.overclaimGuard === "object" ? computationPackage.overclaimGuard : null,
    recommendedNextStep: readyForResultsReporting
      ? "review wording manually, then insert the result table and narrative into the paper or dissertation chapter"
      : "compute valid empirical results before generating the reporting package"
  };

  const decision = {
    schemaVersion: "sodpub-pilot-empirical-results-reporting-package-decision-1.117.0",
    generatedAt: packageReport.generatedAt,
    decision: readyForResultsReporting ? "pilot-empirical-results-reporting-package-ready" : "pilot-empirical-results-reporting-package-blocked",
    readyForResultsReporting,
    observedRows,
    conditionsObserved,
    blockedItems: blockedItems.map((item) => item.id),
    manualWorkRemaining: reportingChecklist.filter((item) => item.status === "needs-manual-work").map((item) => item.id),
    resultRows: resultTableRows.length,
    narrativeSections: resultsNarrative.length,
    forbiddenClaims: claimsGuard.filter((claim) => claim.status === "forbidden").length,
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const reportMd = [
    "# SODPUB Pilot Empirical Results Report Draft",
    "",
    `Generated: ${packageReport.generatedAt}`,
    "",
    "## Result table",
    "",
    "| Condition | Runs | Skipped-step rate | Evidence completeness | Quality pass rate | Task duration | Transparency | Controllability | Workload | Compliance share |",
    "|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|",
    ...resultTableRows.map((row) => `| ${row.conditionId} | ${row.runsAnalyzed} | ${formatMaybe(row.medianSkippedStepRate)} | ${formatMaybe(row.medianEvidenceCompletenessRatio)} | ${formatMaybe(row.medianQualityPassRate)} | ${formatMaybe(row.medianTaskDurationMinutes)} | ${formatMaybe(row.medianTransparencyRating)} | ${formatMaybe(row.medianControllabilityRating)} | ${formatMaybe(row.medianWorkloadRating)} | ${formatMaybe(row.compliantReleaseShare)} |`),
    "",
    "## Narrative draft",
    "",
    ...resultsNarrative.flatMap((section) => [`### ${section.section}`, "", section.draft, ""]),
    "## Claims guard",
    "",
    ...claimsGuard.map((claim) => `- ${claim.id}: ${claim.claim} (${claim.status}; allowed when: ${claim.allowedWhen})`),
    "",
    "## Limitations",
    "",
    ...limitations.map((item) => `- ${item.id}: ${item.limitation}`),
    "",
    "## Discussion prompts",
    "",
    ...discussionPrompts.map((item) => `- ${item.id}: ${item.prompt}`),
    ""
  ].join("\n");

  const resultRowsCsv = [
    [
      "conditionId",
      "runsAnalyzed",
      "medianSkippedStepRate",
      "medianEvidenceCompletenessRatio",
      "medianQualityPassRate",
      "medianExceptionDocumentationRate",
      "medianTaskDurationMinutes",
      "medianManualCorrections",
      "medianTransparencyRating",
      "medianControllabilityRating",
      "medianWorkloadRating",
      "compliantReleaseShare"
    ],
    ...resultTableRows.map((row) => [
      row.conditionId,
      row.runsAnalyzed,
      row.medianSkippedStepRate,
      row.medianEvidenceCompletenessRatio,
      row.medianQualityPassRate,
      row.medianExceptionDocumentationRate,
      row.medianTaskDurationMinutes,
      row.medianManualCorrections,
      row.medianTransparencyRating,
      row.medianControllabilityRating,
      row.medianWorkloadRating,
      row.compliantReleaseShare
    ])
  ];

  const claimRows = [
    ["id", "claim", "allowedWhen", "status"],
    ...claimsGuard.map((claim) => [claim.id, claim.claim, claim.allowedWhen, claim.status])
  ];

  const checklistRows = [
    ["id", "item", "status"],
    ...reportingChecklist.map((item) => [item.id, item.item, item.status])
  ];

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-empirical-results-reporting-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-results-reporting-package-decision.json"), JSON.stringify(decision, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-results-report-draft.md"), reportMd, "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-paper-result-table.csv"), resultRowsCsv.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-claims-guard.csv"), claimRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-reporting-checklist.csv"), checklistRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");

  console.log(JSON.stringify(decision, null, 2));
  if (!readyForResultsReporting) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
