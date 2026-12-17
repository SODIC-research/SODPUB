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
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-empirical-synthesis"));

  const evaluation = await readJson<GenericReport>(path.join(dataDir, "pilot-evaluation-metrics", "pilot-evaluation-summary.json"));
  const observation = await readJson<GenericReport>(path.join(dataDir, "pilot-observation-analysis", "pilot-observation-metrics.json"));
  const observationDecision = await readJson<GenericReport>(path.join(dataDir, "pilot-observation-analysis", "pilot-observation-decision.json"));
  const feedback = await readJson<GenericReport>(path.join(dataDir, "pilot-participant-feedback", "pilot-participant-feedback-metrics.json"));
  const feedbackDecision = await readJson<GenericReport>(path.join(dataDir, "pilot-participant-feedback", "pilot-participant-feedback-decision.json"));

  const technicalReady = boolAt(evaluation, "evaluable");
  const observationReady = boolAt(observationDecision, "readyForEmpiricalInterpretation");
  const feedbackReady = boolAt(feedbackDecision, "readyForEmpiricalInterpretation");

  const averageFriction = numberAt(observation, "averageFriction");
  const unresolvedSeverity4Count = numberAt(observation, "unresolvedSeverity4Count") ?? 0;
  const averageUsability = numberAt(feedback, "averageUsability");
  const averageTransparency = numberAt(feedback, "averageTransparency");
  const averageEvidenceTrust = numberAt(feedback, "averageEvidenceTrust");
  const wouldUseAgainShare = numberAt(feedback, "wouldUseAgainShare");

  const empiricalCompletenessParts = [technicalReady, observationReady, feedbackReady];
  const empiricalCompletenessScore = empiricalCompletenessParts.filter(Boolean).length / empiricalCompletenessParts.length;

  const usabilityThresholdMet = averageUsability === null ? false : averageUsability >= 3;
  const transparencyThresholdMet = averageTransparency === null ? false : averageTransparency >= 3;
  const trustThresholdMet = averageEvidenceTrust === null ? false : averageEvidenceTrust >= 3;
  const frictionThresholdMet = averageFriction === null ? false : averageFriction <= 2;
  const blockerThresholdMet = unresolvedSeverity4Count === 0;

  const acceptanceParts = [
    technicalReady,
    observationReady,
    feedbackReady,
    usabilityThresholdMet,
    transparencyThresholdMet,
    trustThresholdMet,
    frictionThresholdMet,
    blockerThresholdMet
  ];
  const empiricalAcceptanceScore = acceptanceParts.filter(Boolean).length / acceptanceParts.length;

  const blockers = [
    ...(technicalReady ? [] : ["technical evaluation metrics are not ready"]),
    ...(observationReady ? [] : ["observation analysis is not ready"]),
    ...(feedbackReady ? [] : ["participant feedback is not ready"]),
    ...(usabilityThresholdMet ? [] : ["average usability below threshold or missing"]),
    ...(transparencyThresholdMet ? [] : ["average transparency below threshold or missing"]),
    ...(trustThresholdMet ? [] : ["average evidence trust below threshold or missing"]),
    ...(frictionThresholdMet ? [] : ["average friction above threshold or missing"]),
    ...(blockerThresholdMet ? [] : ["unresolved severity-4 observation blockers remain"])
  ];

  const synthesis = {
    schemaVersion: "sodpub-pilot-empirical-synthesis-1.97.0",
    generatedAt: new Date().toISOString(),
    empiricalCompletenessScore,
    empiricalAcceptanceScore,
    readyForEmpiricalInterpretation: empiricalCompletenessScore === 1,
    acceptedForPilotLearning: blockers.length === 0,
    technical: {
      evaluable: technicalReady,
      compositeReadinessScore: numberAt(evaluation, "compositeReadinessScore"),
      blockerCount: numberAt(evaluation, "blockerCount")
    },
    observation: {
      decision: stringAt(observationDecision, "decision"),
      rowsObserved: numberAt(observation, "rowsObserved"),
      averageFriction,
      maxFriction: numberAt(observation, "maxFriction"),
      severity3PlusCount: numberAt(observation, "severity3PlusCount"),
      unresolvedSeverity4Count
    },
    participantFeedback: {
      decision: stringAt(feedbackDecision, "decision"),
      responsesTotal: numberAt(feedback, "responsesTotal"),
      averageUsability,
      averageTransparency,
      averageControllability: numberAt(feedback, "averageControllability"),
      averageEvidenceTrust,
      averageWorkload: numberAt(feedback, "averageWorkload"),
      wouldUseAgainShare
    },
    blockers,
    interpretation: blockers.length === 0
      ? "The pilot evidence chain, observed friction metrics, and participant feedback are sufficient for pilot learning interpretation."
      : "The empirical pilot synthesis has blockers that should be addressed before treating the rehearsal as accepted pilot learning evidence.",
    recommendedNextStep: blockers.length === 0
      ? "write pilot study findings and compare against baseline publishing process"
      : "resolve synthesis blockers or collect missing observation and feedback data"
  };

  const decision = {
    schemaVersion: "sodpub-pilot-empirical-synthesis-decision-1.97.0",
    generatedAt: new Date().toISOString(),
    decision: blockers.length === 0
      ? "pilot-empirical-synthesis-accepted"
      : empiricalCompletenessScore < 1
        ? "pilot-empirical-synthesis-incomplete"
        : "pilot-empirical-synthesis-needs-action",
    readyForEmpiricalInterpretation: synthesis.readyForEmpiricalInterpretation,
    acceptedForPilotLearning: synthesis.acceptedForPilotLearning,
    blockers,
    recommendedNextStep: synthesis.recommendedNextStep
  };

  const csvRows = [
    ["metric", "value"],
    ["empiricalCompletenessScore", empiricalCompletenessScore],
    ["empiricalAcceptanceScore", empiricalAcceptanceScore],
    ["technicalReady", technicalReady],
    ["observationReady", observationReady],
    ["feedbackReady", feedbackReady],
    ["averageFriction", averageFriction],
    ["unresolvedSeverity4Count", unresolvedSeverity4Count],
    ["averageUsability", averageUsability],
    ["averageTransparency", averageTransparency],
    ["averageEvidenceTrust", averageEvidenceTrust],
    ["wouldUseAgainShare", wouldUseAgainShare],
    ["blockerCount", blockers.length],
    ["decision", decision.decision]
  ];
  const csv = csvRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n";

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-empirical-synthesis.json"), JSON.stringify(synthesis, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-synthesis-decision.json"), JSON.stringify(decision, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-synthesis.csv"), csv, "utf-8");

  console.log(JSON.stringify(decision, null, 2));
  if (decision.decision !== "pilot-empirical-synthesis-accepted") process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
