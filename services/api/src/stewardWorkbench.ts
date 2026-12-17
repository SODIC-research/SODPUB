import path from "node:path";
import {
  createStewardEditImpactPreview,
  createStewardInteractiveEditPlan,
  createStewardInteractiveUiState,
  createStewardWorkbenchReadiness,
  createStewardWorkbenchState,
  safeJsonWrite
} from "@sodpub/core";
import { readFile } from "node:fs/promises";

const readJsonLocal = async <T>(filePath: string) => JSON.parse(await readFile(filePath, "utf-8")) as T;

export const refreshStewardWorkbenchState = async (jobDir: string, jobId: string) => {
  const dictionaryCompleteness = await readJsonLocal<{ completeness: number }>(path.join(jobDir, "dictionary", "data-dictionary-completeness-report.json"));
  const dictionaryApproval = await readJsonLocal<{ state: string; blockingColumns?: string[] }>(path.join(jobDir, "dictionary", "data-dictionary-approval-state.json"));
  const metadataCompleteness = await readJsonLocal<{ completeness: number; readyForHarvesting?: boolean }>(path.join(jobDir, "metadata-stewardship", "metadata-completeness-report.json"));
  const metadataApproval = await readJsonLocal<{ readyForHarvesting?: boolean; blockingFields?: string[] }>(path.join(jobDir, "metadata-stewardship", "metadata-approval-state.json"));

  const input = {
    jobId,
    dictionaryCompleteness: dictionaryCompleteness.completeness,
    metadataCompleteness: metadataCompleteness.completeness,
    dictionaryReady: dictionaryApproval.state === "approved-for-publication-metadata",
    metadataReady: metadataApproval.readyForHarvesting === true,
    dictionaryBlockingColumns: dictionaryApproval.blockingColumns ?? [],
    metadataBlockingFields: metadataApproval.blockingFields ?? []
  };
  const interactiveInput = {
    jobId,
    dictionaryColumns: input.dictionaryBlockingColumns,
    metadataFields: input.metadataBlockingFields,
    dictionaryReady: input.dictionaryReady,
    metadataReady: input.metadataReady
  };

  await safeJsonWrite(path.join(jobDir, "stewardship", "steward-workbench-state.json"), createStewardWorkbenchState(input));
  await safeJsonWrite(path.join(jobDir, "stewardship", "steward-workbench-readiness.json"), createStewardWorkbenchReadiness(input));
  await safeJsonWrite(path.join(jobDir, "stewardship", "steward-interactive-edit-plan.json"), createStewardInteractiveEditPlan(interactiveInput));
  await safeJsonWrite(path.join(jobDir, "stewardship", "steward-edit-impact-preview.json"), createStewardEditImpactPreview(interactiveInput));
  await safeJsonWrite(path.join(jobDir, "stewardship", "steward-interactive-ui-state.json"), createStewardInteractiveUiState(interactiveInput));

  return { state: createStewardWorkbenchState(input), interactiveInput };
};
