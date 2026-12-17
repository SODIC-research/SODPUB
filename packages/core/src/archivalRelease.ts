import type { VerifiedActor } from './identity.js';
/** Versioned local evidence archives. These types do not assert remote publication or external signatures. */
export const ARCHIVAL_RELEASE_LIMITS = {
  files: 10_000, entries: 20_000, sourceBytes: 512 * 1024 * 1024, archiveBytes: 512 * 1024 * 1024,
  receiptBytes: 8 * 1024 * 1024, versions: 50, retainedBytes: 4 * 1024 * 1024 * 1024,
  browserDownloadBytes: 128 * 1024 * 1024
} as const;

export type ArchivalFile = { path: string; bytes: number; sha256: string };
export type ArchivalRelease = {
  schemaVersion: "sodpub-archival-release-1";
  jobId: string; releaseId: string; createdAt: string; actor: string; rationale: string;
  verifiedActor?: VerifiedActor;
  sourceRevision: string; inventorySha256: string;
  source: { draftRevision: string; reviewRevision: string; profileLockSha256: string; dictionarySha256: string };
  inventory: ArchivalFile[]; sourceBytes: number;
  archive: { path: "sodpub-output.zip"; bytes: number; sha256: string; construction: "rebuilt-from-retained-files" };
  validation: { path: "validation.json"; bytes: number; sha256: string; checkedArtifacts: number; verifiedChecksums: number };
  semantics: { retention: "application-append-only"; identity: "asserted-actor" | "authenticated-principal"; ownership: "single-api-process"; remotePublication: "not-asserted" };
};
export type ArchivalReleaseSummary = Pick<ArchivalRelease, "jobId" | "releaseId" | "createdAt" | "actor" | "rationale" | "sourceRevision" | "inventorySha256" | "sourceBytes" | "archive" | "verifiedActor"> & {
  receiptSha256: string; fileCount: number; observation: "receipt-checked";
};
export type ArchivalReleaseHistory = {
  schemaVersion: "sodpub-archival-history-1"; jobId: string;
  releases: ArchivalReleaseSummary[];
  unfinished: Array<{ releaseId: string; state: "incomplete" | "commit-pending" }>;
  issues: Array<{ releaseId: string | null; code: string }>;
  retainedBytes: number; limits: typeof ARCHIVAL_RELEASE_LIMITS;
};
export type ArchivalReleasePreview = {
  schemaVersion: "sodpub-archival-preview-1"; jobId: string; observedAt: string;
  revision: string | null; ready: boolean; blockingReasons: string[];
  fileCount: number; sourceBytes: number; inventorySha256: string | null;
  validation: { valid: boolean; checkedArtifacts: number; verifiedChecksums: number; issueCount: number } | null;
  limits: typeof ARCHIVAL_RELEASE_LIMITS;
};
