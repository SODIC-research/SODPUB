import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

type GenericReport = Record<string, unknown>;

const readJson = async <T>(filePath: string): Promise<T | null> => {
  try {
    return JSON.parse(await readFile(filePath, "utf-8")) as T;
  } catch {
    return null;
  }
};

const numberAt = (obj: unknown, key: string) => {
  if (typeof obj !== "object" || obj === null) return null;
  const value = (obj as Record<string, unknown>)[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
};

const boolAt = (obj: unknown, key: string) => {
  if (typeof obj !== "object" || obj === null) return false;
  return (obj as Record<string, unknown>)[key] === true;
};

const csvEscape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;

const main = async () => {
  const dataDir = path.resolve(process.argv[2] ?? "data");
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-study-dossier"));

  const findingsPath = path.join(dataDir, "pilot-findings-report", "pilot-findings-report.json");
  const baselinePath = path.join(dataDir, "pilot-baseline-comparison", "pilot-baseline-comparison.json");
  const baselineDecisionPath = path.join(dataDir, "pilot-baseline-comparison", "pilot-baseline-comparison-decision.json");

  const findings = await readJson<GenericReport>(findingsPath);
  const baseline = await readJson<GenericReport>(baselinePath);
  const baselineDecision = await readJson<GenericReport>(baselineDecisionPath);

  const claims = Array.isArray(findings?.claims) ? findings.claims as Array<Record<string, unknown>> : [];
  const supportedClaims = numberAt(findings, "supportedClaims") ?? claims.filter((claim) => claim.status === "supported").length;
  const totalClaims = numberAt(findings, "totalClaims") ?? claims.length;
  const deltas = typeof baseline?.deltas === "object" && baseline.deltas !== null ? baseline.deltas : {};

  const dossierReady = Boolean(findings)
    && boolAt(findings, "readyForFindingsReport")
    && boolAt(findings, "acceptedForPilotLearning")
    && Boolean(baseline)
    && boolAt(baselineDecision, "readyForBaselineComparison");

  const studyDossier = {
    schemaVersion: "sodpub-pilot-study-dossier-1.100.0",
    generatedAt: new Date().toISOString(),
    readyForPilotStudyWriting: dossierReady,
    sources: {
      findingsReport: findingsPath,
      baselineComparison: baselinePath,
      baselineDecision: baselineDecisionPath
    },
    executiveSummary: {
      acceptedForPilotLearning: boolAt(findings, "acceptedForPilotLearning"),
      readyForFindingsReport: boolAt(findings, "readyForFindingsReport"),
      readyForBaselineComparison: boolAt(baselineDecision, "readyForBaselineComparison"),
      supportedClaims,
      totalClaims,
      empiricalCompletenessScore: numberAt(findings, "empiricalCompletenessScore"),
      empiricalAcceptanceScore: numberAt(findings, "empiricalAcceptanceScore"),
      baselineRecords: numberAt(baseline, "baselineRecords")
    },
    comparativeFindings: {
      skippedStepsDelta: numberAt(deltas, "skippedStepsDelta"),
      failedChecksDelta: numberAt(deltas, "failedChecksDelta"),
      evidenceArtifactRatio: numberAt(deltas, "evidenceArtifactRatio"),
      evidenceChecksumRatio: numberAt(deltas, "evidenceChecksumRatio"),
      transparencyDelta: numberAt(deltas, "transparencyDelta"),
      controllabilityDelta: numberAt(deltas, "controllabilityDelta")
    },
    paperSections: [
      {
        section: "Pilot setup",
        content: "Describe the representative SODPUB pilot run, roles, generated evidence package, and observation/feedback instruments."
      },
      {
        section: "Findings",
        content: `Report ${supportedClaims}/${totalClaims} supported pilot claims and provide evidence values for readiness, friction, and participant feedback.`
      },
      {
        section: "Baseline comparison",
        content: "Compare SODPUB against baseline publishing using skipped steps, failed checks, evidence artifacts, transparency, and controllability."
      },
      {
        section: "Limitations",
        content: "Disclose prototype thresholds, mock connector limitations, sample-size dependency, and non-production certification status."
      },
      {
        section: "Next steps",
        content: "Run the same protocol with additional organizations, real portal targets, and baseline repetitions."
      }
    ],
    limitations: [
      "The dossier is an evidence scaffold and does not replace actual prose, statistical interpretation, or reviewer-facing argumentation.",
      "Baseline comparison depends on the quality and number of collected baseline observations.",
      "Pilot thresholds are pragmatic prototype thresholds, not validated psychometric scales.",
      "Connector mock success must not be interpreted as production connector certification."
    ],
    blockers: dossierReady ? [] : [
      ...(!findings ? ["findings report missing"] : []),
      ...(findings && !boolAt(findings, "acceptedForPilotLearning") ? ["findings report is not accepted for pilot learning"] : []),
      ...(!baseline ? ["baseline comparison missing"] : []),
      ...(baselineDecision && !boolAt(baselineDecision, "readyForBaselineComparison") ? ["baseline comparison is not ready"] : []),
      ...(!baselineDecision ? ["baseline comparison decision missing"] : [])
    ],
    recommendedNextStep: dossierReady
      ? "write the pilot evaluation section and align claims with the baseline comparison table"
      : "complete findings report and baseline comparison before study writing"
  };

  const decision = {
    schemaVersion: "sodpub-pilot-study-dossier-decision-1.100.0",
    generatedAt: studyDossier.generatedAt,
    decision: dossierReady ? "pilot-study-dossier-ready" : "pilot-study-dossier-blocked",
    readyForPilotStudyWriting: dossierReady,
    blockers: studyDossier.blockers,
    recommendedNextStep: studyDossier.recommendedNextStep
  };

  const markdown = [
    "# SODPUB Pilot Study Dossier",
    "",
    `Generated: ${studyDossier.generatedAt}`,
    "",
    "## Readiness",
    "",
    `- Ready for pilot study writing: ${studyDossier.readyForPilotStudyWriting}`,
    `- Supported claims: ${supportedClaims}/${totalClaims}`,
    `- Baseline records: ${studyDossier.executiveSummary.baselineRecords ?? "n/a"}`,
    "",
    "## Comparative findings",
    "",
    `- Skipped steps delta: ${studyDossier.comparativeFindings.skippedStepsDelta ?? "n/a"}`,
    `- Failed checks delta: ${studyDossier.comparativeFindings.failedChecksDelta ?? "n/a"}`,
    `- Evidence artifact ratio: ${studyDossier.comparativeFindings.evidenceArtifactRatio ?? "n/a"}`,
    `- Evidence checksum ratio: ${studyDossier.comparativeFindings.evidenceChecksumRatio ?? "n/a"}`,
    `- Transparency delta: ${studyDossier.comparativeFindings.transparencyDelta ?? "n/a"}`,
    `- Controllability delta: ${studyDossier.comparativeFindings.controllabilityDelta ?? "n/a"}`,
    "",
    "## Paper section scaffold",
    "",
    ...studyDossier.paperSections.flatMap((section) => [
      `### ${section.section}`,
      "",
      section.content,
      ""
    ]),
    "## Limitations",
    "",
    ...studyDossier.limitations.map((limitation) => `- ${limitation}`),
    "",
    "## Blockers",
    "",
    studyDossier.blockers.length ? studyDossier.blockers.map((blocker) => `- ${blocker}`).join("\n") : "- none",
    ""
  ].join("\n");

  const csvRows = [
    ["metric", "value"],
    ["readyForPilotStudyWriting", dossierReady],
    ["supportedClaims", supportedClaims],
    ["totalClaims", totalClaims],
    ["baselineRecords", studyDossier.executiveSummary.baselineRecords ?? ""],
    ["skippedStepsDelta", studyDossier.comparativeFindings.skippedStepsDelta ?? ""],
    ["failedChecksDelta", studyDossier.comparativeFindings.failedChecksDelta ?? ""],
    ["evidenceArtifactRatio", studyDossier.comparativeFindings.evidenceArtifactRatio ?? ""],
    ["evidenceChecksumRatio", studyDossier.comparativeFindings.evidenceChecksumRatio ?? ""],
    ["transparencyDelta", studyDossier.comparativeFindings.transparencyDelta ?? ""],
    ["controllabilityDelta", studyDossier.comparativeFindings.controllabilityDelta ?? ""],
    ["blockerCount", studyDossier.blockers.length]
  ];

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-study-dossier.json"), JSON.stringify(studyDossier, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-study-dossier-decision.json"), JSON.stringify(decision, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-study-dossier.md"), markdown, "utf-8");
  await writeFile(path.join(outputDir, "pilot-study-dossier-metrics.csv"), csvRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");

  console.log(JSON.stringify(decision, null, 2));
  if (!dossierReady) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
