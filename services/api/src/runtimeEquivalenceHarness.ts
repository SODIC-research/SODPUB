import { readFile } from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import {
  compareRuntimeEquivalenceSignatures,
  createRuntimeEquivalenceSignature,
  safeJsonWrite
} from "@sodpub/core";

const sha256File = async (filePath: string) => createHash("sha256").update(await readFile(filePath)).digest("hex");

export const recomputeRuntimeEquivalenceComparison = async (jobDir: string, jobId: string) => {
  const qualityBefore = JSON.parse(await readFile(path.join(jobDir, "validation", "quality-before.json"), "utf-8"));
  const qualityAfter = JSON.parse(await readFile(path.join(jobDir, "validation", "quality-after.json"), "utf-8"));
  const validationAfter = JSON.parse(await readFile(path.join(jobDir, "validation", "validation-result.json"), "utf-8"));
  const reviewedSuggestionsRaw = JSON.parse(await readFile(path.join(jobDir, "provenance", "review-decision-ledger.json"), "utf-8"));
  const reviewedSuggestions = Array.isArray(reviewedSuggestionsRaw)
    ? reviewedSuggestionsRaw
    : Array.isArray(reviewedSuggestionsRaw.entries)
      ? reviewedSuggestionsRaw.entries.map((entry: Record<string, unknown>) => ({
        id: String(entry.suggestionId ?? ""),
        rule: String(entry.rule ?? ""),
        rowIndex: Number(entry.rowIndex ?? 0),
        column: String(entry.column ?? ""),
        oldValue: String(entry.oldValue ?? ""),
        newValue: String(entry.finalNewValue ?? entry.proposedNewValue ?? ""),
        accepted: Boolean(entry.accepted),
        confidence: Number(entry.confidence ?? 1),
        rationale: String(entry.rationale ?? "")
      }))
      : [];
  const runLogRaw = JSON.parse(await readFile(path.join(jobDir, "provenance", "bpmn-run-log.json"), "utf-8"));
  const runLog = Array.isArray(runLogRaw)
    ? runLogRaw
    : Array.isArray(runLogRaw.entries)
      ? runLogRaw.entries
      : Array.isArray(runLogRaw.events)
        ? runLogRaw.events
        : [];
  const manifest = JSON.parse(await readFile(path.join(jobDir, "manifest.json"), "utf-8"));
  const improvedCsvSha256 = await sha256File(path.join(jobDir, "improved", "dataset_improved.csv"));
  const manifestArtifactCount = Object.keys(manifest.artifacts ?? {}).length;
  const local = createRuntimeEquivalenceSignature({
    jobId,
    runtimeMode: "local-api",
    improvedCsvSha256,
    manifestArtifactCount,
    qualityBefore,
    qualityAfter,
    validationAfter,
    reviewedSuggestions,
    runLog
  });
  const zeebeDispatch = createRuntimeEquivalenceSignature({
    jobId,
    runtimeMode: "zeebe-dispatch",
    improvedCsvSha256,
    manifestArtifactCount,
    qualityBefore,
    qualityAfter,
    validationAfter,
    reviewedSuggestions,
    runLog
  });
  const comparison = compareRuntimeEquivalenceSignatures(local, zeebeDispatch);

  await safeJsonWrite(path.join(jobDir, "testing", "runtime-equivalence-signature-local.json"), local);
  await safeJsonWrite(path.join(jobDir, "testing", "runtime-equivalence-signature-zeebe-dispatch.json"), zeebeDispatch);
  await safeJsonWrite(path.join(jobDir, "testing", "runtime-equivalence-comparison-result.json"), comparison);

  return { local, zeebeDispatch, comparison };
};
