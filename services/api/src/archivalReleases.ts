import { lstat, mkdir, open, readdir, rename } from "node:fs/promises";
import path from "node:path";
import { ARCHIVAL_RELEASE_LIMITS as limits, isVerifiedActor, principalActor, validateEvidencePackage, zipDirectory, type VerifiedActor, type ArchivalRelease, type ArchivalReleaseHistory, type ArchivalReleasePreview, type ArchivalReleaseSummary } from "@sodpub/core";
import { authMode } from './auth.js';
import { ArchiveError, archiveDigest, archiveJobPaths, archivalInventory, copyArchivalFiles, hashArchiveFile, hashOpenArchiveFile, readArchiveJson, requireArchiveDirectory, validArchiveDigest, validArchiveId, validArchivePath } from "./archivalFiles.js";
import { withMetadataLock } from "./metadataMutation.js";
import { writeDurableJson } from "./durableJson.js";
import { ARCHIVAL_CASE_LIMITS,verifyArchivalCase,type ArchivalCase } from '@sodpub/core';
import {runtimeFile} from './nodeRuntimeFiles.js';
import { readPublicationMetadataState } from "./officialMetadataValidation.js";
import { readSignoffState } from "./signoff.js";
import { readDataDictionaryState } from "./dataDictionary.js";

const publishedName = /^([a-f0-9-]{36})-([a-f0-9]{64})$/;
const pendingName = /^\.pending-([a-f0-9-]{36})$/;
const isObject = (v: unknown): v is Record<string, unknown> => Boolean(v && typeof v === "object" && !Array.isArray(v));
const count = (v: unknown, maximum: number) => Number.isSafeInteger(v) && Number(v) >= 0 && Number(v) <= maximum;
type JobPaths = Awaited<ReturnType<typeof archiveJobPaths>>;
type StoredRelease = { directory: string; record: ArchivalRelease; receiptSha256: string; receiptBytes: number };

function validateRelease(value: unknown, jobId: string, releaseId: string): asserts value is ArchivalRelease {
  if (!isObject(value) || value.schemaVersion !== "sodpub-archival-release-1" || value.jobId !== jobId || value.releaseId !== releaseId || !validArchiveId(releaseId)
    || typeof value.createdAt !== "string" || !Number.isFinite(Date.parse(value.createdAt)) || typeof value.actor !== "string" || !value.actor.trim() || value.actor.length > 200
    || typeof value.rationale !== "string" || !value.rationale.trim() || value.rationale.length > 2000 || !validArchiveDigest(value.sourceRevision) || !validArchiveDigest(value.inventorySha256)
    || !count(value.sourceBytes, limits.sourceBytes) || !Array.isArray(value.inventory) || value.inventory.length === 0 || value.inventory.length > limits.files
    || !isObject(value.source) || ![value.source.draftRevision, value.source.reviewRevision, value.source.profileLockSha256, value.source.dictionarySha256].every(validArchiveDigest)
    || !isObject(value.archive) || value.archive.path !== "sodpub-output.zip" || value.archive.construction !== "rebuilt-from-retained-files" || !count(value.archive.bytes, limits.archiveBytes) || value.archive.bytes === 0 || !validArchiveDigest(value.archive.sha256)
    || !isObject(value.validation) || value.validation.path !== "validation.json" || !count(value.validation.bytes, limits.receiptBytes) || !validArchiveDigest(value.validation.sha256)
    || !count(value.validation.checkedArtifacts, limits.files) || !count(value.validation.verifiedChecksums, limits.files)
    || !isObject(value.semantics) || value.semantics.retention !== "application-append-only" || !["asserted-actor", "authenticated-principal"].includes(String(value.semantics.identity)) || value.semantics.ownership !== "single-api-process" || value.semantics.remotePublication !== "not-asserted") throw new ArchiveError("archive-receipt-invalid");
  if (value.semantics.identity === "authenticated-principal" && (!isVerifiedActor(value.verifiedActor) || principalActor(value.verifiedActor) !== value.actor)) throw new ArchiveError("archive-principal-invalid");
  let total = 0, previous = "";
  for (const file of value.inventory) {
    if (!isObject(file) || !validArchivePath(file.path) || !count(file.bytes, limits.sourceBytes) || !validArchiveDigest(file.sha256) || file.path <= previous) throw new ArchiveError("archive-inventory-invalid");
    previous = file.path; total += Number(file.bytes);
  }
  if (total !== value.sourceBytes || archiveDigest(JSON.stringify(value.inventory)) !== value.inventorySha256) throw new ArchiveError("archive-inventory-mismatch");
}

async function readStored(directory: string, jobId: string, releaseId: string, expectedHash?: string): Promise<StoredRelease> {
  await requireArchiveDirectory(directory);
  const receipt = await readArchiveJson(path.join(directory, "release.json"));
  if (expectedHash && receipt.sha256 !== expectedHash) throw new ArchiveError("archive-receipt-hash-mismatch");
  validateRelease(receipt.value, jobId, releaseId);
  return { directory, record: receipt.value, receiptSha256: receipt.sha256, receiptBytes: receipt.bytes };
}

const summary = (stored: StoredRelease): ArchivalReleaseSummary => {
  const r = stored.record;
  return { jobId: r.jobId, releaseId: r.releaseId, createdAt: r.createdAt, actor: r.actor, rationale: r.rationale,
    sourceRevision: r.sourceRevision, inventorySha256: r.inventorySha256, sourceBytes: r.sourceBytes, archive: r.archive,
    receiptSha256: stored.receiptSha256, fileCount: r.inventory.length, observation: "receipt-checked", ...(r.verifiedActor ? { verifiedActor: r.verifiedActor } : {}) };
};

async function scanStore(paths: JobPaths, jobId: string): Promise<ArchivalReleaseHistory> {
  const result: ArchivalReleaseHistory = { schemaVersion: "sodpub-archival-history-1", jobId, releases: [], unfinished: [], issues: [], retainedBytes: 0, limits };
  let names: string[];
  try { await requireArchiveDirectory(paths.store); names = (await readdir(paths.store)).sort(); }
  catch (error) { if ((error as NodeJS.ErrnoException).code === "ENOENT") return result; throw error; }
  if (names.length > limits.versions) throw new ArchiveError("archive-store-entry-limit", 413);
  const seen = new Set<string>();
  for (const name of names) {
    const published = name.match(publishedName), pending = name.match(pendingName), id = published?.[1] ?? pending?.[1];
    if (!id || !validArchiveId(id) || seen.has(id)) { result.issues.push({ releaseId: id ?? null, code: "archive-store-entry-invalid" }); continue; }
    seen.add(id);
    const directory = path.join(paths.store, name);
    try {
      if (published) {
        const stored = await readStored(directory, jobId, id, published[2]);
        result.releases.push(summary(stored));
        result.retainedBytes += stored.record.sourceBytes + stored.record.archive.bytes + stored.record.validation.bytes + stored.receiptBytes;
      } else {
        // Count retained partial copies; unpublished data still consumes the per-job budget.
        const retained = await archivalInventory(directory, false, true);
        result.retainedBytes += retained.bytes;
        let state: "incomplete" | "commit-pending" = "incomplete";
        try { await readStored(directory, jobId, id); state = "commit-pending"; } catch { /* no commit receipt */ }
        result.unfinished.push({ releaseId: id, state });
      }
    } catch { result.issues.push({ releaseId: id, code: "archive-entry-unreadable" }); }
  }
  result.releases.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.releaseId.localeCompare(b.releaseId));
  return result;
}

export async function readArchivalHistory(dataDir: string, jobId: string) {
  const paths = await archiveJobPaths(dataDir, jobId);
  return withMetadataLock(paths.lockDir, () => scanStore(paths, jobId));
}

async function candidate(paths: JobPaths, jobId: string) {
  const preview: ArchivalReleasePreview = { schemaVersion: "sodpub-archival-preview-1", jobId, observedAt: new Date().toISOString(),
    revision: null, ready: false, blockingReasons: [], fileCount: 0, sourceBytes: 0, inventorySha256: null, validation: null, limits };
  const manifest = (await readArchiveJson(path.join(paths.root, "manifest.json"), 1024 * 1024)).value;
  if (!isObject(manifest) || manifest.jobId !== jobId || manifest.status !== "completed") { preview.blockingReasons.push("csv-review-required"); return { preview }; }
  await requireArchiveDirectory(paths.jobDir);
  const metadata = await readPublicationMetadataState(paths.jobDir);
  const signoffs = await readSignoffState(paths.jobDir, metadata);
  const dictionary = await readDataDictionaryState(paths.jobDir);
  const status = (await readArchiveJson(path.join(paths.jobDir, "package-refresh/package-refresh-status.json"))).value;
  if (!metadata.approvalState.readyForHarvesting || metadata.draft.jobId !== jobId) preview.blockingReasons.push("metadata-official-validation-required");
  if (!signoffs.validation.valid || signoffs.jobId !== jobId) preview.blockingReasons.push("current-role-approvals-required");
  if (dictionary.approvalState.state !== "approved-for-publication-metadata") preview.blockingReasons.push("dictionary-review-required");
  if (!isObject(status) || status.stale !== false) preview.blockingReasons.push("package-refresh-required");
  const inventory = await archivalInventory(paths.jobDir);
  preview.fileCount = inventory.files.length; preview.sourceBytes = inventory.bytes; preview.inventorySha256 = inventory.sha256;
  if (Buffer.byteLength(JSON.stringify(inventory.files, null, 2)) + 16_384 > limits.receiptBytes) preview.blockingReasons.push("archive-receipt-limit");
  const validation = await validateEvidencePackage(paths.jobDir);
  preview.validation = { valid: validation.valid, checkedArtifacts: validation.checkedArtifacts, verifiedChecksums: validation.verifiedChecksums, issueCount: validation.issues.length };
  if (!validation.valid) preview.blockingReasons.push("fresh-package-validation-failed");
  const store = await scanStore(paths, jobId);
  if (store.issues.length) preview.blockingReasons.push("archive-history-damaged");
  if (store.releases.length + store.unfinished.length >= limits.versions || store.retainedBytes + 2 * inventory.bytes + limits.receiptBytes * 2 > limits.retainedBytes) preview.blockingReasons.push("archive-retention-limit");
  const profileLockSha256 = metadata.officialValidation.assessment?.profileLockSha256;
  if (!profileLockSha256) preview.blockingReasons.push("metadata-official-validation-required");
  const source = { draftRevision: metadata.draftRevision, reviewRevision: signoffs.reviewRevision,
    profileLockSha256: profileLockSha256 ?? "", dictionarySha256: dictionary.draftRevision };
  preview.revision = archiveDigest(JSON.stringify({ protocol: "sodpub-archival-candidate-1", jobId, inventorySha256: inventory.sha256, source }));
  preview.blockingReasons = [...new Set(preview.blockingReasons)];
  preview.ready = preview.blockingReasons.length === 0;
  return { preview, inventory, source };
}

export async function readArchivalPreview(dataDir: string, jobId: string) {
  const paths = await archiveJobPaths(dataDir, jobId);
  return withMetadataLock(paths.lockDir, async () => (await candidate(paths, jobId)).preview);
}

/** Internal observation for a retained operation already holding the cooperating job lock. */
export async function readArchivalPreviewFromLockedJob(dataDir: string, jobId: string) {
  return (await candidate(await archiveJobPaths(dataDir, jobId), jobId)).preview;
}

async function findStored(paths: JobPaths, jobId: string, releaseId: string) {
  if (!validArchiveId(releaseId)) throw new ArchiveError("invalid-release-id", 400);
  await requireArchiveDirectory(paths.store);
  const names = (await readdir(paths.store)).filter(name => name.startsWith(releaseId + "-"));
  if (names.length !== 1) throw new ArchiveError(names.length ? "archive-id-ambiguous" : "archive-not-found", names.length ? 409 : 404);
  const matched = names[0].match(publishedName);
  if (!matched || matched[1] !== releaseId) throw new ArchiveError("archive-store-entry-invalid");
  return readStored(path.join(paths.store, names[0]), jobId, releaseId, matched[2]);
}

async function verifyRetainedFiles(stored: StoredRelease, includeZip = true) {
  const names = (await readdir(stored.directory)).sort();
  if (JSON.stringify(names) !== JSON.stringify(["release.json", "sodpub-output", "sodpub-output.zip", "validation.json"])) throw new ArchiveError("archive-layout-changed");
  const inventory = await archivalInventory(path.join(stored.directory, "sodpub-output"));
  if (inventory.sha256 !== stored.record.inventorySha256 || inventory.bytes !== stored.record.sourceBytes) throw new ArchiveError("archive-snapshot-changed");
  const report = await readArchiveJson(path.join(stored.directory, "validation.json"));
  if (report.sha256 !== stored.record.validation.sha256 || report.bytes !== stored.record.validation.bytes || !isObject(report.value)
    || report.value.valid !== true || report.value.jobId !== stored.record.jobId || report.value.releaseId !== stored.record.releaseId) throw new ArchiveError("archive-validation-changed");
  if (includeZip) {
    const zip = await hashArchiveFile(path.join(stored.directory, "sodpub-output.zip"), limits.archiveBytes);
    if (zip.bytes !== stored.record.archive.bytes || zip.sha256 !== stored.record.archive.sha256) throw new ArchiveError("archive-zip-changed");
  }
}

export async function readArchivalRelease(dataDir: string, jobId: string, releaseId: string) {
  const paths = await archiveJobPaths(dataDir, jobId);
  const stored = await findStored(paths, jobId, releaseId);
  await verifyRetainedFiles(stored);
  return { schemaVersion: "sodpub-archival-observation-1" as const, record: stored.record, receiptSha256: stored.receiptSha256,
    verification: { checkedAt: new Date().toISOString(), files: "checked" as const, archiveBytes: "checked" as const, zipEntryDecoding: "not-repeated" as const } };
}

/** Original receipt/report bytes for independent preservation; no current validation or ZIP decoding. */
export async function readArchivalCase(dataDir:string,jobId:string,releaseId:string,signal:AbortSignal){
  signal.throwIfAborted();const paths=await archiveJobPaths(dataDir,jobId);
  return withMetadataLock(paths.lockDir,async()=>{
    signal.throwIfAborted();const stored=await findStored(paths,jobId,releaseId);await verifyRetainedFiles(stored);signal.throwIfAborted();
    const receipt=await runtimeFile(path.join(stored.directory,'release.json'),signal,{maximum:limits.receiptBytes,retain:true}),validation=await runtimeFile(path.join(stored.directory,'validation.json'),signal,{maximum:limits.receiptBytes,retain:true});
    if(receipt.sha256!==stored.receiptSha256||receipt.bytes!==stored.receiptBytes||validation.sha256!==stored.record.validation.sha256||validation.bytes!==stored.record.validation.bytes)throw new ArchiveError('archive-case-original-changed');
    const original=(f:typeof receipt)=>({bytes:f.bytes,sha256:f.sha256,base64:f.data!.toString('base64')});
    const value:ArchivalCase={schemaVersion:'sodpub-archival-case-1',observedAt:new Date().toISOString(),jobId,releaseId,receipt:original(receipt),validation:original(validation),
      archive:{path:'sodpub-output.zip',bytes:stored.record.archive.bytes,sha256:stored.record.archive.sha256},scope:'retained-output-files-only-not-installation-restore-or-workflow-replay'};
    await verifyArchivalCase(value,async bytes=>archiveDigest(bytes),()=>signal.throwIfAborted());const bytes=Buffer.from(JSON.stringify(value,null,2)+'\n');
    if(bytes.length>ARCHIVAL_CASE_LIMITS.companionBytes)throw new ArchiveError('archive-case-companion-limit',413);
    return {bytes,sha256:archiveDigest(bytes),receiptSha256:receipt.sha256,archiveSha256:stored.record.archive.sha256};
  });
}

export type ArchivalCreationInput = { releaseId: unknown; revision: unknown; actor: unknown; rationale: unknown; confirmed: unknown; reconcileOnly?: unknown; verifiedActor?: VerifiedActor };

function checkedCreation(input: ArchivalCreationInput) {
  if (!validArchiveId(input.releaseId) || !validArchiveDigest(input.revision) || input.confirmed !== true || typeof input.actor !== "string" || !input.actor.trim() || input.actor.length > 200
    || typeof input.rationale !== "string" || !input.rationale.trim() || input.rationale.length > 2000
    || (input.reconcileOnly !== undefined && typeof input.reconcileOnly !== 'boolean')) throw new ArchiveError("archive-confirmation-invalid", 400);
  const actor = input.actor.trim();
  if (authMode() === 'principals' && (!isVerifiedActor(input.verifiedActor) || principalActor(input.verifiedActor) !== actor)) throw new ArchiveError('archive-authenticated-actor-required', 403);
  return { releaseId: input.releaseId, revision: input.revision, actor, rationale: input.rationale.trim() };
}

export async function createArchivalRelease(dataDir: string, jobId: string, input: ArchivalCreationInput) {
  checkedCreation(input);
  const paths = await archiveJobPaths(dataDir, jobId);
  return withMetadataLock(paths.lockDir, () => createArchivalReleaseUnlocked(dataDir, jobId, input));
}

/** Internal execution for a retained operation already holding the cooperating job lock. */
export async function createArchivalReleaseUnlocked(dataDir: string, jobId: string, input: ArchivalCreationInput, step?: (event: string) => Promise<void>) {
  const { releaseId, revision, actor, rationale } = checkedCreation(input);
  const paths = await archiveJobPaths(dataDir, jobId);
  // A lost response may be retried with the same exact request; never create a second version for that ID.
  let existing: StoredRelease | undefined;
  try { existing = await findStored(paths, jobId, releaseId); }
  catch (error) { if (!(error instanceof ArchiveError && error.status === 404) && (error as NodeJS.ErrnoException).code !== "ENOENT") throw error; }
  const sameRequest = (stored: StoredRelease) => {
    if (stored.record.sourceRevision !== revision || stored.record.actor !== actor || stored.record.rationale !== rationale) throw new ArchiveError("archive-request-id-reused");
  };
  if (existing) { sameRequest(existing); await verifyRetainedFiles(existing); return { release: summary(existing), reused: true }; }

  const pending = path.join(paths.store, ".pending-" + releaseId);
  let pendingExists = false;
  try { await lstat(pending); pendingExists = true; } catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error; }
  if (pendingExists) {
    let retained: StoredRelease;
    try { retained = await readStored(pending, jobId, releaseId); }
    catch { throw new ArchiveError("archive-attempt-incomplete"); }
    sameRequest(retained); await verifyRetainedFiles(retained);
    await step?.('archive-committing');
    await rename(pending, path.join(paths.store, releaseId + "-" + retained.receiptSha256));
    return { release: summary(retained), reused: true };
  }

  // Explicit recovery may verify/finalize an existing attempt, never create/copy a new version.
  if (input.reconcileOnly === true) throw new ArchiveError('archive-attempt-not-found', 404);
  const current = await candidate(paths, jobId);
  if (!current.preview.ready || !current.inventory || !current.source) throw new ArchiveError("archive-prerequisites-required");
  if (current.preview.revision !== revision) throw new ArchiveError("archive-preview-changed");
  await mkdir(paths.store, { recursive: true, mode: 0o700 }); await requireArchiveDirectory(paths.store);
  await mkdir(pending, { mode: 0o700 });
  // Never delete interrupted copies automatically. They remain visible, bounded and unpublished.
  await step?.('archive-copying-files');
  await copyArchivalFiles(paths.jobDir, path.join(pending, "sodpub-output"), current.inventory.files);
  const copied = await archivalInventory(path.join(pending, "sodpub-output"));
  if (copied.sha256 !== current.inventory.sha256) throw new ArchiveError("archive-copy-changed");
  await step?.('archive-validating-copy');
  const assessed = await validateEvidencePackage(path.join(pending, "sodpub-output"));
  if (!assessed.valid) throw new ArchiveError("archive-retained-validation-failed");
  await step?.('archive-building-zip');
  await zipDirectory(path.join(pending, "sodpub-output"), path.join(pending, "sodpub-output.zip"));
  const zip = await hashArchiveFile(path.join(pending, "sodpub-output.zip"), limits.archiveBytes);
  await step?.('archive-checking-source');
  const after = await archivalInventory(paths.jobDir);
  if (after.sha256 !== current.inventory.sha256) throw new ArchiveError("archive-source-changed");
  const finalMetadata = await readPublicationMetadataState(paths.jobDir);
  const finalSignoffs = await readSignoffState(paths.jobDir, finalMetadata);
  if (!finalMetadata.approvalState.readyForHarvesting || !finalSignoffs.validation.valid || finalSignoffs.reviewRevision !== current.source.reviewRevision) throw new ArchiveError("archive-approval-changed");
  const validation = { schemaVersion: "sodpub-archival-validation-1", jobId, releaseId, checkedAt: new Date().toISOString(), valid: assessed.valid,
    checkedArtifacts: assessed.checkedArtifacts, verifiedChecksums: assessed.verifiedChecksums, issues: assessed.issues };
  if (Buffer.byteLength(JSON.stringify(validation, null, 2)) > limits.receiptBytes) throw new ArchiveError("archive-validation-size-limit", 413);
  await step?.('archive-recording-receipt');
  await writeDurableJson(path.join(pending, "validation.json"), validation);
  const validationReceipt = await readArchiveJson(path.join(pending, "validation.json"));
  const record: ArchivalRelease = { schemaVersion: "sodpub-archival-release-1", jobId, releaseId, createdAt: new Date().toISOString(), actor, rationale,
    sourceRevision: revision, source: current.source, inventory: current.inventory.files, sourceBytes: current.inventory.bytes, inventorySha256: current.inventory.sha256!,
    archive: { path: "sodpub-output.zip", ...zip, construction: "rebuilt-from-retained-files" },
    validation: { path: "validation.json", bytes: validationReceipt.bytes, sha256: validationReceipt.sha256, checkedArtifacts: assessed.checkedArtifacts, verifiedChecksums: assessed.verifiedChecksums },
    semantics: { retention: "application-append-only", identity: input.verifiedActor ? "authenticated-principal" : "asserted-actor", ownership: "single-api-process", remotePublication: "not-asserted" },
    ...(input.verifiedActor ? { verifiedActor: input.verifiedActor } : {}) };
  if (Buffer.byteLength(JSON.stringify(record, null, 2)) > limits.receiptBytes) throw new ArchiveError("archive-receipt-limit", 413);
  await writeDurableJson(path.join(pending, "release.json"), record);
  const stored = await readStored(pending, jobId, releaseId);
  await verifyRetainedFiles(stored);
  // Receipt is complete before one directory rename makes the version visible.
  await step?.('archive-committing');
  await rename(pending, path.join(paths.store, releaseId + "-" + stored.receiptSha256));
  await step?.('archive-committed');
  return { release: summary(stored), reused: false };
}

export async function openArchivalDownload(dataDir: string, jobId: string, releaseId: string) {
  const paths = await archiveJobPaths(dataDir, jobId);
  const stored = await findStored(paths, jobId, releaseId);
  await verifyRetainedFiles(stored, false);
  const file = path.join(stored.directory, "sodpub-output.zip");
  const link = await lstat(file);
  if (!link.isFile() || link.isSymbolicLink()) throw new ArchiveError("archive-file-unsafe");
  const handle = await open(file, "r");
  try {
    const observed = await hashOpenArchiveFile(handle, limits.archiveBytes);
    if (observed.bytes !== stored.record.archive.bytes || observed.sha256 !== stored.record.archive.sha256) throw new ArchiveError("archive-zip-changed");
    return { handle, record: stored.record, receiptSha256: stored.receiptSha256 };
  } catch (error) { await handle.close(); throw error; }
}
