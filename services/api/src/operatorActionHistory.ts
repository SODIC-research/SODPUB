import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  appendOperatorActionHistoryEntry,
  createOperatorActionOutcomeSummary,
  createOperatorActionResultIndex,
  safeJsonWrite,
  type OperatorActionHistoryArtifact,
  type OperatorActionHistoryEntry
} from "@sodpub/core";

const readHistory = async (jobDir: string): Promise<OperatorActionHistoryArtifact> => {
  try {
    return JSON.parse(await readFile(path.join(jobDir, "operator-console", "operator-action-history.json"), "utf-8")) as OperatorActionHistoryArtifact;
  } catch {
    return {
      schemaVersion: "sodpub-operator-action-history-1.43.0",
      generatedAt: new Date().toISOString(),
      actions: []
    };
  }
};

export const recordOperatorAction = async (jobDir: string, entry: Omit<OperatorActionHistoryEntry, "requestedAt" | "completedAt"> & { requestedAt?: string; completedAt?: string | null }) => {
  const history = await readHistory(jobDir);
  const next = appendOperatorActionHistoryEntry(history, {
    ...entry,
    requestedAt: entry.requestedAt ?? new Date().toISOString(),
    completedAt: entry.completedAt ?? new Date().toISOString()
  });

  await safeJsonWrite(path.join(jobDir, "operator-console", "operator-action-history.json"), next);
  await safeJsonWrite(path.join(jobDir, "operator-console", "operator-action-outcome-summary.json"), createOperatorActionOutcomeSummary(next));
  await safeJsonWrite(path.join(jobDir, "operator-console", "operator-action-result-index.json"), createOperatorActionResultIndex(next));
  return next;
};
