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

const stringAt = (obj: unknown, key: string) => {
  if (typeof obj !== "object" || obj === null) return "";
  const value = (obj as Record<string, unknown>)[key];
  return typeof value === "string" ? value : "";
};

const csvEscape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;

const main = async () => {
  const dataDir = path.resolve(process.argv[2] ?? "data");
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-findings-report"));

  const synthesisPath = path.join(dataDir, "pilot-empirical-synthesis", "pilot-empirical-synthesis.json");
  const decisionPath = path.join(dataDir, "pilot-empirical-synthesis", "pilot-empirical-synthesis-decision.json");
  const synthesis = await readJson<GenericReport>(synthesisPath);
  const decision = await readJson<GenericReport>(decisionPath);

  const accepted = boolAt(decision, "acceptedForPilotLearning");
  const ready = boolAt(decision, "readyForEmpiricalInterpretation");
  const empiricalCompletenessScore = numberAt(synthesis, "empiricalCompletenessScore");
  const empiricalAcceptanceScore = numberAt(synthesis, "empiricalAcceptanceScore");
  const technical = typeof synthesis?.technical === "object" && synthesis.technical !== null ? synthesis.technical : {};
  const observation = typeof synthesis?.observation === "object" && synthesis.observation !== null ? synthesis.observation : {};
  const feedback = typeof synthesis?.participantFeedback === "object" && synthesis.participantFeedback !== null ? synthesis.participantFeedback : {};
  const blockers = Array.isArray(synthesis?.blockers) ? synthesis.blockers.map(String) : [];

  const claims = [
    {
      id: "FINDING-001",
      type: "technical-readiness",
      claim: "The pilot evidence chain reached technical evaluation readiness.",
      support: {
        compositeReadinessScore: numberAt(technical, "compositeReadinessScore"),
        blockerCount: numberAt(technical, "blockerCount")
      },
      status: boolAt(technical, "evaluable") ? "supported" : "not-supported"
    },
    {
      id: "FINDING-002",
      type: "observed-friction",
      claim: "Observed workflow friction stayed within the pilot acceptance threshold.",
      support: {
        averageFriction: numberAt(observation, "averageFriction"),
        unresolvedSeverity4Count: numberAt(observation, "unresolvedSeverity4Count")
      },
      status: (numberAt(observation, "averageFriction") ?? 99) <= 2 && (numberAt(observation, "unresolvedSeverity4Count") ?? 99) === 0 ? "supported" : "not-supported"
    },
    {
      id: "FINDING-003",
      type: "participant-feedback",
      claim: "Participants reported sufficient usability, transparency, and evidence trust for pilot learning.",
      support: {
        averageUsability: numberAt(feedback, "averageUsability"),
        averageTransparency: numberAt(feedback, "averageTransparency"),
        averageEvidenceTrust: numberAt(feedback, "averageEvidenceTrust"),
        wouldUseAgainShare: numberAt(feedback, "wouldUseAgainShare")
      },
      status: (numberAt(feedback, "averageUsability") ?? 0) >= 3 && (numberAt(feedback, "averageTransparency") ?? 0) >= 3 && (numberAt(feedback, "averageEvidenceTrust") ?? 0) >= 3 ? "supported" : "not-supported"
    }
  ];

  const supportedClaims = claims.filter((claim) => claim.status === "supported").length;
  const findingsReport = {
    schemaVersion: "sodpub-pilot-findings-report-1.98.0",
    generatedAt: new Date().toISOString(),
    sourceSynthesis: synthesisPath,
    sourceDecision: decisionPath,
    readyForFindingsReport: ready,
    acceptedForPilotLearning: accepted,
    empiricalCompletenessScore,
    empiricalAcceptanceScore,
    supportedClaims,
    totalClaims: claims.length,
    claims,
    blockers,
    limitations: [
      "Findings are derived from generated pilot artifacts and must be interpreted with actual study context.",
      "Prototype thresholds are pragmatic and not validated psychometric cutoffs.",
      "Local connector mocks do not certify production connector behavior.",
      "Participant feedback results depend on sample size and role coverage."
    ],
    recommendedPaperUse: accepted
      ? "Use as a structured findings scaffold for the pilot study section and compare against baseline publishing."
      : "Use as a blocker report and avoid presenting the pilot as accepted empirical evidence."
  };

  const markdown = [
    "# SODPUB Pilot Findings Report",
    "",
    `Generated: ${findingsReport.generatedAt}`,
    "",
    "## Decision",
    "",
    `- Ready for findings report: ${findingsReport.readyForFindingsReport}`,
    `- Accepted for pilot learning: ${findingsReport.acceptedForPilotLearning}`,
    `- Empirical completeness score: ${empiricalCompletenessScore ?? "n/a"}`,
    `- Empirical acceptance score: ${empiricalAcceptanceScore ?? "n/a"}`,
    `- Supported claims: ${supportedClaims}/${claims.length}`,
    "",
    "## Findings",
    "",
    ...claims.flatMap((claim) => [
      `### ${claim.id}: ${claim.type}`,
      "",
      `Claim: ${claim.claim}`,
      "",
      `Status: ${claim.status}`,
      "",
      "Support:",
      "",
      "```json",
      JSON.stringify(claim.support, null, 2),
      "```",
      ""
    ]),
    "## Blockers",
    "",
    blockers.length ? blockers.map((blocker) => `- ${blocker}`).join("\n") : "- none",
    "",
    "## Limitations",
    "",
    ...findingsReport.limitations.map((limitation) => `- ${limitation}`),
    "",
    "## Recommended Paper Use",
    "",
    findingsReport.recommendedPaperUse,
    ""
  ].join("\n");

  const csvRows = [
    ["id", "type", "status", "claim"],
    ...claims.map((claim) => [claim.id, claim.type, claim.status, claim.claim])
  ];
  const csv = csvRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n";

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-findings-report.json"), JSON.stringify(findingsReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-findings-report.md"), markdown, "utf-8");
  await writeFile(path.join(outputDir, "pilot-findings-claims.csv"), csv, "utf-8");

  console.log(JSON.stringify({
    schemaVersion: "sodpub-pilot-findings-report-decision-1.98.0",
    generatedAt: findingsReport.generatedAt,
    readyForFindingsReport: findingsReport.readyForFindingsReport,
    acceptedForPilotLearning: findingsReport.acceptedForPilotLearning,
    supportedClaims,
    totalClaims: claims.length,
    blockers
  }, null, 2));

  if (!findingsReport.readyForFindingsReport || !findingsReport.acceptedForPilotLearning) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
