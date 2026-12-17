import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

type ObservationRow = {
  id?: string;
  phase?: string;
  role?: string;
  prompt?: string;
  frictionLevel?: number | null;
  note?: string;
  followUpOwner?: string;
  resolved?: boolean;
};

type ObservationWorkbook = {
  rows?: ObservationRow[];
  frictionScale?: Array<{ value: number; label: string }>;
};

const readJson = async <T>(filePath: string): Promise<T | null> => {
  try {
    return JSON.parse(await readFile(filePath, "utf-8")) as T;
  } catch {
    return null;
  }
};

const toNumber = (value: unknown) => typeof value === "number" && Number.isFinite(value) ? value : null;

const main = async () => {
  const dataDir = path.resolve(process.argv[2] ?? "data");
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-observation-analysis"));
  const workbookPath = path.join(dataDir, "pilot-rehearsal-execution", "pilot-rehearsal-observation-workbook.json");
  const workbook = await readJson<ObservationWorkbook>(workbookPath);

  const rows = Array.isArray(workbook?.rows) ? workbook.rows : [];
  const observedRows = rows
    .map((row) => ({ ...row, frictionLevel: toNumber(row.frictionLevel) }))
    .filter((row) => row.frictionLevel !== null) as Array<ObservationRow & { frictionLevel: number }>;

  const severityCounts = [0, 1, 2, 3, 4].map((level) => ({
    frictionLevel: level,
    count: observedRows.filter((row) => row.frictionLevel === level).length
  }));

  const severity3PlusRows = observedRows.filter((row) => row.frictionLevel >= 3);
  const severity4Rows = observedRows.filter((row) => row.frictionLevel >= 4);
  const unresolvedSeverity4Rows = severity4Rows.filter((row) => row.resolved !== true);
  const frictionSum = observedRows.reduce((sum, row) => sum + row.frictionLevel, 0);
  const averageFriction = observedRows.length ? frictionSum / observedRows.length : null;
  const maxFriction = observedRows.length ? Math.max(...observedRows.map((row) => row.frictionLevel)) : null;
  const pendingObservation = observedRows.length === 0;

  const metrics = {
    schemaVersion: "sodpub-pilot-observation-metrics-1.95.0",
    generatedAt: new Date().toISOString(),
    workbookPath,
    rowsTotal: rows.length,
    rowsObserved: observedRows.length,
    pendingObservation,
    averageFriction,
    maxFriction,
    severityCounts,
    severity3PlusCount: severity3PlusRows.length,
    severity4Count: severity4Rows.length,
    unresolvedSeverity4Count: unresolvedSeverity4Rows.length,
    affectedRoles: Array.from(new Set(observedRows.map((row) => row.role).filter(Boolean))).sort(),
    affectedPhases: Array.from(new Set(observedRows.map((row) => row.phase).filter(Boolean))).sort()
  };

  const decision = {
    schemaVersion: "sodpub-pilot-observation-decision-1.95.0",
    generatedAt: new Date().toISOString(),
    decision: pendingObservation
      ? "pilot-observation-analysis-pending"
      : unresolvedSeverity4Rows.length === 0
        ? "pilot-observation-analysis-accepted"
        : "pilot-observation-analysis-blocked",
    readyForEmpiricalInterpretation: !pendingObservation && unresolvedSeverity4Rows.length === 0,
    pendingObservation,
    blockingRows: unresolvedSeverity4Rows.map((row) => ({
      id: row.id ?? "",
      phase: row.phase ?? "",
      role: row.role ?? "",
      frictionLevel: row.frictionLevel,
      note: row.note ?? "",
      followUpOwner: row.followUpOwner ?? ""
    })),
    recommendedNextStep: pendingObservation
      ? "fill the pilot observation workbook during the observed rehearsal"
      : unresolvedSeverity4Rows.length === 0
        ? "merge observation metrics with participant feedback and execution metrics"
        : "resolve severity-4 blockers before accepting the pilot rehearsal"
  };

  const rowsCsv = [
    ["id", "phase", "role", "frictionLevel", "resolved", "followUpOwner", "note"],
    ...observedRows.map((row) => [
      row.id ?? "",
      row.phase ?? "",
      row.role ?? "",
      row.frictionLevel,
      row.resolved === true ? "true" : row.resolved === false ? "false" : "",
      row.followUpOwner ?? "",
      row.note ?? ""
    ])
  ].map((row) => row.map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(",")).join("\n") + "\n";

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-observation-metrics.json"), JSON.stringify(metrics, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-observation-decision.json"), JSON.stringify(decision, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-observation-rows.csv"), rowsCsv, "utf-8");

  console.log(JSON.stringify(decision, null, 2));
  if (decision.decision === "pilot-observation-analysis-blocked") process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
