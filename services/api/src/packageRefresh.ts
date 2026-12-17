import { rm, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  createChecksumFile,
  createPackageIntegrityValidationState,
  createPackageRefreshReport,
  createPackageRefreshStatus,
  safeJsonWrite,
  validateEvidencePackage,
  zipDirectory
} from "@sodpub/core";

export const markPackageStale = async (jobDir: string, reason: string) => {
  const now = new Date().toISOString();
  const status = createPackageRefreshStatus({ stale: true, reason, lastMutationAt: now });
  await safeJsonWrite(path.join(jobDir, "package-refresh", "package-refresh-status.json"), status);
  return status;
};

export const refreshEvidencePackageArchive = async (input: {
  jobDir: string;
  packagePath: string;
  actor?: string | null;
  rationale?: string | null;
  /** Caller holds the job mutation lock. Include action evidence before the final checksum/ZIP. */
  beforeFinalArchive?: (validation: Awaited<ReturnType<typeof validateEvidencePackage>>) => Promise<void>;
  /** Optional cooperative coordinator checkpoint; direct callers keep their old behavior. */
  step?: (event: string) => Promise<void>;
}) => {
  const startedAt = new Date().toISOString();
  await input.step?.('package-preparing-assessment');

  await safeJsonWrite(path.join(input.jobDir, "package-refresh", "package-refresh-status.json"), createPackageRefreshStatus({
    stale: true,
    reason: "refresh-running",
    lastMutationAt: startedAt
  }));

  await rm(path.join(input.jobDir, "checksums-sha256.txt"), { force: true });
  await writeFile(path.join(input.jobDir, "checksums-sha256.txt"), await createChecksumFile(input.jobDir), "utf-8");

  // Validation inspects the directory, not the ZIP. Preserve the previous ZIP until finalization.
  await input.step?.('package-assessing-files');
  const validation = await validateEvidencePackage(input.jobDir);
  const finishedAt = new Date().toISOString();
  const report = createPackageRefreshReport({
    startedAt,
    finishedAt,
    actor: input.actor ?? null,
    rationale: input.rationale ?? null,
    packagePath: input.packagePath,
    validation
  });
  const status = createPackageRefreshStatus({
    stale: !validation.valid,
    reason: validation.valid ? "package-refreshed" : "refresh-validation-failed",
    refreshedAt: validation.valid ? finishedAt : null,
    lastMutationAt: startedAt
  });
  const validationState = createPackageIntegrityValidationState({
    valid: validation.valid,
    checkedArtifacts: validation.checkedArtifacts,
    verifiedChecksums: validation.verifiedChecksums,
    issueCount: validation.issues.length
  });

  await input.step?.('package-recording-assessment');
  await safeJsonWrite(path.join(input.jobDir, "package-refresh", "package-refresh-report.json"), report);
  await safeJsonWrite(path.join(input.jobDir, "package-refresh", "package-refresh-status.json"), status);
  await safeJsonWrite(path.join(input.jobDir, "package-refresh", "package-integrity-validation-state.json"), validationState);

  try {
    await input.step?.('package-preparing-finalization');
    await input.beforeFinalArchive?.(validation);
    await input.step?.('package-committing-archive');
    await rm(path.join(input.jobDir, "checksums-sha256.txt"), { force: true });
    await writeFile(path.join(input.jobDir, "checksums-sha256.txt"), await createChecksumFile(input.jobDir), "utf-8");
    await zipDirectory(input.jobDir, input.packagePath);
  } catch (error) {
    await markPackageStale(input.jobDir, "refresh-finalization-failed");
    throw error;
  }

  return { report, status, validationState, validation };
};
