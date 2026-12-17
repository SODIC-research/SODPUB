import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

type FeedbackRow = {
  id?: string;
  role?: string;
  usabilityScore?: number | null;
  transparencyScore?: number | null;
  controllabilityScore?: number | null;
  evidenceTrustScore?: number | null;
  workloadScore?: number | null;
  wouldUseAgain?: boolean | null;
  comment?: string;
};

type FeedbackWorkbook = {
  rows?: FeedbackRow[];
};

const readJson = async <T>(filePath: string): Promise<T | null> => {
  try {
    return JSON.parse(await readFile(filePath, "utf-8")) as T;
  } catch {
    return null;
  }
};

const numberOrNull = (value: unknown) => typeof value === "number" && Number.isFinite(value) ? value : null;

const average = (values: Array<number | null>) => {
  const usable = values.filter((value): value is number => typeof value === "number");
  return usable.length ? usable.reduce((sum, value) => sum + value, 0) / usable.length : null;
};

const csvEscape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;

const main = async () => {
  const dataDir = path.resolve(process.argv[2] ?? "data");
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-participant-feedback"));
  const feedbackPath = path.join(dataDir, "pilot-participant-feedback", "pilot-participant-feedback-workbook.json");
  const workbook = await readJson<FeedbackWorkbook>(feedbackPath);

  const rows = Array.isArray(workbook?.rows) ? workbook.rows : [];
  const normalizedRows = rows.map((row) => ({
    id: row.id ?? "",
    role: row.role ?? "",
    usabilityScore: numberOrNull(row.usabilityScore),
    transparencyScore: numberOrNull(row.transparencyScore),
    controllabilityScore: numberOrNull(row.controllabilityScore),
    evidenceTrustScore: numberOrNull(row.evidenceTrustScore),
    workloadScore: numberOrNull(row.workloadScore),
    wouldUseAgain: row.wouldUseAgain === true ? true : row.wouldUseAgain === false ? false : null,
    comment: row.comment ?? ""
  }));

  const scoredRows = normalizedRows.filter((row) => [
    row.usabilityScore,
    row.transparencyScore,
    row.controllabilityScore,
    row.evidenceTrustScore,
    row.workloadScore
  ].some((value) => value !== null));

  const roleSummaries = Array.from(new Set(normalizedRows.map((row) => row.role).filter(Boolean))).sort().map((role) => {
    const roleRows = normalizedRows.filter((row) => row.role === role);
    return {
      role,
      responses: roleRows.length,
      averageUsability: average(roleRows.map((row) => row.usabilityScore)),
      averageTransparency: average(roleRows.map((row) => row.transparencyScore)),
      averageControllability: average(roleRows.map((row) => row.controllabilityScore)),
      averageEvidenceTrust: average(roleRows.map((row) => row.evidenceTrustScore)),
      averageWorkload: average(roleRows.map((row) => row.workloadScore)),
      wouldUseAgainShare: roleRows.filter((row) => row.wouldUseAgain !== null).length
        ? roleRows.filter((row) => row.wouldUseAgain === true).length / roleRows.filter((row) => row.wouldUseAgain !== null).length
        : null
    };
  });

  const metrics = {
    schemaVersion: "sodpub-pilot-participant-feedback-metrics-1.96.0",
    generatedAt: new Date().toISOString(),
    feedbackPath,
    responsesTotal: rows.length,
    scoredResponses: scoredRows.length,
    pendingFeedback: scoredRows.length === 0,
    averageUsability: average(normalizedRows.map((row) => row.usabilityScore)),
    averageTransparency: average(normalizedRows.map((row) => row.transparencyScore)),
    averageControllability: average(normalizedRows.map((row) => row.controllabilityScore)),
    averageEvidenceTrust: average(normalizedRows.map((row) => row.evidenceTrustScore)),
    averageWorkload: average(normalizedRows.map((row) => row.workloadScore)),
    wouldUseAgainShare: normalizedRows.filter((row) => row.wouldUseAgain !== null).length
      ? normalizedRows.filter((row) => row.wouldUseAgain === true).length / normalizedRows.filter((row) => row.wouldUseAgain !== null).length
      : null,
    roleSummaries
  };

  const decision = {
    schemaVersion: "sodpub-pilot-participant-feedback-decision-1.96.0",
    generatedAt: new Date().toISOString(),
    decision: metrics.pendingFeedback
      ? "pilot-participant-feedback-pending"
      : (metrics.averageUsability ?? 0) >= 3 && (metrics.averageTransparency ?? 0) >= 3 && (metrics.averageEvidenceTrust ?? 0) >= 3
        ? "pilot-participant-feedback-accepted"
        : "pilot-participant-feedback-needs-action",
    readyForEmpiricalInterpretation: !metrics.pendingFeedback,
    pendingFeedback: metrics.pendingFeedback,
    actionReasons: metrics.pendingFeedback
      ? ["no scored participant feedback rows available"]
      : [
        ...((metrics.averageUsability ?? 0) < 3 ? ["average usability below 3"] : []),
        ...((metrics.averageTransparency ?? 0) < 3 ? ["average transparency below 3"] : []),
        ...((metrics.averageEvidenceTrust ?? 0) < 3 ? ["average evidence trust below 3"] : [])
      ],
    recommendedNextStep: metrics.pendingFeedback
      ? "collect participant feedback after the observed pilot rehearsal"
      : "merge participant feedback with observation and execution metrics"
  };

  const csvRows = [
    ["id", "role", "usabilityScore", "transparencyScore", "controllabilityScore", "evidenceTrustScore", "workloadScore", "wouldUseAgain", "comment"],
    ...normalizedRows.map((row) => [
      row.id,
      row.role,
      row.usabilityScore ?? "",
      row.transparencyScore ?? "",
      row.controllabilityScore ?? "",
      row.evidenceTrustScore ?? "",
      row.workloadScore ?? "",
      row.wouldUseAgain === null ? "" : row.wouldUseAgain,
      row.comment
    ])
  ];
  const csv = csvRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n";

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-participant-feedback-metrics.json"), JSON.stringify(metrics, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-participant-feedback-decision.json"), JSON.stringify(decision, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-participant-feedback-rows.csv"), csv, "utf-8");

  console.log(JSON.stringify(decision, null, 2));
  if (decision.decision === "pilot-participant-feedback-needs-action") process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
