import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  createArchivePublicationGate,
  createImmutableReleaseSnapshot,
  createReleaseFreezeReadiness,
  safeJsonWrite
} from "@sodpub/core";
import { readPublicationMetadataState } from "./officialMetadataValidation.js";
import { withMetadataLock } from "./metadataMutation.js";
import { readFinalPublicationDecision } from "./signoff.js";

const readOptional = async <T>(filePath: string, fallback: T): Promise<T> => {
  try {
    return JSON.parse(await readFile(filePath, "utf-8")) as T;
  } catch {
    return fallback;
  }
};

export const createReleaseFreezeStateFromDisk = async (jobDir: string, jobId: string, title: string) => {
  const packageRefreshStatus = await readOptional(path.join(jobDir, "package-refresh", "package-refresh-status.json"), {});
  const finalPublicationDecision = await readFinalPublicationDecision(jobDir);
  const metadataSyncStatus = await readOptional(path.join(jobDir, "metadata-stewardship", "metadata-sync-status.json"), {});
  const { approvalState: metadataApprovalState, officialValidation } = await readPublicationMetadataState(jobDir);
  const dataDictionaryApprovalState = await readOptional(path.join(jobDir, "dictionary", "data-dictionary-approval-state.json"), {});
  const validationState = await readOptional(path.join(jobDir, "package-refresh", "package-integrity-validation-state.json"), {});
  return {
    jobId,
    title,
    packageRefreshStatus,
    finalPublicationDecision,
    metadataSyncStatus,
    metadataApprovalState,
    officialValidation,
    dataDictionaryApprovalState,
    validationState
  };
};

export const freezeReleaseSnapshot = async (input: {
  jobDir: string;
  jobId: string;
  title: string;
  actor?: string | null;
  rationale?: string | null;
}) => withMetadataLock(input.jobDir, async () => {
  const state = await createReleaseFreezeStateFromDisk(input.jobDir, input.jobId, input.title);
  const readiness = createReleaseFreezeReadiness(state);
  const gate = createArchivePublicationGate(state);
  if (!readiness.readyToFreeze) {
    await safeJsonWrite(path.join(input.jobDir, "release-freeze", "release-freeze-readiness.json"), readiness);
    await safeJsonWrite(path.join(input.jobDir, "release-freeze", "archive-publication-gate.json"), gate);
    throw new Error(`Release cannot be frozen. Blocking checks: ${readiness.blockingChecks.join(", ")}`);
  }

  const snapshot = createImmutableReleaseSnapshot(state, {
    frozen: true,
    actor: input.actor ?? null,
    rationale: input.rationale ?? null
  });
  await safeJsonWrite(path.join(input.jobDir, "release-freeze", "release-freeze-readiness.json"), readiness);
  await safeJsonWrite(path.join(input.jobDir, "release-freeze", "archive-publication-gate.json"), gate);
  await safeJsonWrite(path.join(input.jobDir, "release-freeze", "immutable-release-snapshot.json"), snapshot);
  return { readiness, gate, snapshot };
});
