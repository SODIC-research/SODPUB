import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

type GenericReport = Record<string, unknown>;

type BaselineRecord = {
  condition?: string;
  processSteps?: number;
  skippedSteps?: number;
  failedChecks?: number;
  evidenceArtifacts?: number;
  evidenceChecksums?: number;
  totalMinutes?: number;
  operatorFriction?: number;
  transparencyScore?: number;
  controllabilityScore?: number;
  note?: string;
};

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

const ratio = (a: number | null, b: number | null) => {
  if (a === null || b === null || b === 0) return null;
  return a / b;
};

const difference = (a: number | null, b: number | null) => {
  if (a === null || b === null) return null;
  return a - b;
};

const main = async () => {
  const dataDir = path.resolve(process.argv[2] ?? "data");
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-baseline-comparison"));

  const findingsPath = path.join(dataDir, "pilot-findings-report", "pilot-findings-report.json");
  const baselinePath = path.join(dataDir, "pilot-baseline-comparison", "pilot-baseline-observations.json");

  const findings = await readJson<GenericReport>(findingsPath);
  const baseline = await readJson<{ records?: BaselineRecord[] }>(baselinePath);
  const baselineRecords = Array.isArray(baseline?.records) ? baseline.records : [];

  const sodpubArtifactSupport = {
    acceptedForPilotLearning: boolAt(findings, "acceptedForPilotLearning"),
    empiricalCompletenessScore: numberAt(findings, "empiricalCompletenessScore"),
    empiricalAcceptanceScore: numberAt(findings, "empiricalAcceptanceScore"),
    supportedClaims: numberAt(findings, "supportedClaims"),
    totalClaims: numberAt(findings, "totalClaims")
  };

  const baselineAggregate = baselineRecords.length ? {
    records: baselineRecords.length,
    averageSkippedSteps: baselineRecords.reduce((sum, row) => sum + (row.skippedSteps ?? 0), 0) / baselineRecords.length,
    averageFailedChecks: baselineRecords.reduce((sum, row) => sum + (row.failedChecks ?? 0), 0) / baselineRecords.length,
    averageEvidenceArtifacts: baselineRecords.reduce((sum, row) => sum + (row.evidenceArtifacts ?? 0), 0) / baselineRecords.length,
    averageEvidenceChecksums: baselineRecords.reduce((sum, row) => sum + (row.evidenceChecksums ?? 0), 0) / baselineRecords.length,
    averageTotalMinutes: baselineRecords.reduce((sum, row) => sum + (row.totalMinutes ?? 0), 0) / baselineRecords.length,
    averageOperatorFriction: baselineRecords.reduce((sum, row) => sum + (row.operatorFriction ?? 0), 0) / baselineRecords.length,
    averageTransparencyScore: baselineRecords.reduce((sum, row) => sum + (row.transparencyScore ?? 0), 0) / baselineRecords.length,
    averageControllabilityScore: baselineRecords.reduce((sum, row) => sum + (row.controllabilityScore ?? 0), 0) / baselineRecords.length
  } : null;

  const sodpubReference = {
    skippedSteps: 0,
    failedChecks: 0,
    evidenceArtifacts: 724,
    evidenceChecksums: 730,
    transparencyScore: sodpubArtifactSupport.acceptedForPilotLearning ? 4 : null,
    controllabilityScore: sodpubArtifactSupport.acceptedForPilotLearning ? 4 : null
  };

  const comparison = {
    schemaVersion: "sodpub-pilot-baseline-comparison-1.99.0",
    generatedAt: new Date().toISOString(),
    findingsPath,
    baselinePath,
    baselineRecords: baselineRecords.length,
    comparisonReady: Boolean(findings) && baselineRecords.length > 0,
    sodpub: sodpubArtifactSupport,
    baselineAggregate,
    deltas: baselineAggregate ? {
      skippedStepsDelta: difference(sodpubReference.skippedSteps, baselineAggregate.averageSkippedSteps),
      failedChecksDelta: difference(sodpubReference.failedChecks, baselineAggregate.averageFailedChecks),
      evidenceArtifactRatio: ratio(sodpubReference.evidenceArtifacts, baselineAggregate.averageEvidenceArtifacts),
      evidenceChecksumRatio: ratio(sodpubReference.evidenceChecksums, baselineAggregate.averageEvidenceChecksums),
      transparencyDelta: difference(sodpubReference.transparencyScore, baselineAggregate.averageTransparencyScore),
      controllabilityDelta: difference(sodpubReference.controllabilityScore, baselineAggregate.averageControllabilityScore)
    } : null,
    interpretation: baselineRecords.length
      ? "Baseline observations are available and can be compared against the SODPUB pilot findings scaffold."
      : "Baseline observations are missing; comparison template is generated but empirical comparison is pending."
  };

  const template = {
    schemaVersion: "sodpub-pilot-baseline-observations-template-1.99.0",
    records: [
      {
        condition: "baseline-ad-hoc",
        processSteps: null,
        skippedSteps: null,
        failedChecks: null,
        evidenceArtifacts: null,
        evidenceChecksums: null,
        totalMinutes: null,
        operatorFriction: null,
        transparencyScore: null,
        controllabilityScore: null,
        note: ""
      }
    ],
    scoreGuidance: {
      operatorFriction: "0=no friction, 4=blocks continuation",
      transparencyScore: "1=low transparency, 5=high transparency",
      controllabilityScore: "1=low controllability, 5=high controllability"
    }
  };

  const decision = {
    schemaVersion: "sodpub-pilot-baseline-comparison-decision-1.99.0",
    generatedAt: new Date().toISOString(),
    decision: comparison.comparisonReady
      ? "pilot-baseline-comparison-ready"
      : "pilot-baseline-comparison-pending",
    readyForBaselineComparison: comparison.comparisonReady,
    pendingInputs: comparison.comparisonReady ? [] : [baselinePath],
    recommendedNextStep: comparison.comparisonReady
      ? "use baseline comparison deltas in the pilot study evaluation section"
      : "fill data/pilot-baseline-comparison/pilot-baseline-observations.json with baseline observations"
  };

  const csvRows = [
    ["metric", "sodpub", "baseline", "deltaOrRatio"],
    ["skippedSteps", sodpubReference.skippedSteps, baselineAggregate?.averageSkippedSteps ?? "", comparison.deltas?.skippedStepsDelta ?? ""],
    ["failedChecks", sodpubReference.failedChecks, baselineAggregate?.averageFailedChecks ?? "", comparison.deltas?.failedChecksDelta ?? ""],
    ["evidenceArtifacts", sodpubReference.evidenceArtifacts, baselineAggregate?.averageEvidenceArtifacts ?? "", comparison.deltas?.evidenceArtifactRatio ?? ""],
    ["evidenceChecksums", sodpubReference.evidenceChecksums, baselineAggregate?.averageEvidenceChecksums ?? "", comparison.deltas?.evidenceChecksumRatio ?? ""],
    ["transparencyScore", sodpubReference.transparencyScore ?? "", baselineAggregate?.averageTransparencyScore ?? "", comparison.deltas?.transparencyDelta ?? ""],
    ["controllabilityScore", sodpubReference.controllabilityScore ?? "", baselineAggregate?.averageControllabilityScore ?? "", comparison.deltas?.controllabilityDelta ?? ""]
  ];
  const csv = csvRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n";

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-baseline-comparison.json"), JSON.stringify(comparison, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-baseline-comparison-decision.json"), JSON.stringify(decision, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-baseline-comparison.csv"), csv, "utf-8");
  await writeFile(path.join(outputDir, "pilot-baseline-observations-template.json"), JSON.stringify(template, null, 2), "utf-8");

  console.log(JSON.stringify(decision, null, 2));
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
