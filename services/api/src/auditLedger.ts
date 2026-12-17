import { createHash, randomUUID } from "node:crypto";
import { lstat, mkdir, readFile, readdir, realpath, unlink } from "node:fs/promises";
import path from "node:path";
import type { ReviewDecision, SodpubJobManifest } from "@sodpub/core";
import { writeDurableJson } from "./durableJson.js";

export type AuditPayload =
  | { kind: "job"; manifest: SodpubJobManifest }
  | { kind: "event"; event: { jobId?: string; eventType: string; payload?: Record<string, unknown> } }
  | { kind: "review"; jobId: string; decisions: ReviewDecision[]; decisionOrigin?: "automatic" | "submitted" | "unspecified" };
export type AuditRecord = { schemaVersion: "sodpub-audit-record-1"; storeId: string; id: string; sequence: number;
  recordedAt: string; previousSha256: string | null; body: AuditPayload };
export type AuditTarget = { fingerprint: string; label: string };
type Binding = { target: AuditTarget; boundAt: string; mode: "pending" | "all"; startSequence: number; actor?: string; rationale?: string };
type Metadata = { schemaVersion: "sodpub-audit-ledger-1"; storeId: string; createdAt: string;
  head: { sequence: number; sha256: string | null }; cursor: { sequence: number; sha256: string | null; deliveredAt?: string };
  binding?: Binding; bindingHistory: Binding[] };
export type AuditHeader = { id: string; sequence: number; sha256: string; recordedAt: string; kind: AuditPayload["kind"]; jobId?: string; eventType?: string; bytes: number };
type IndexEntry = AuditHeader & { file: string };
export class AuditLedgerError extends Error {
  constructor(public readonly code: "journal_invalid" | "storage_error" | "capacity_reached" | "revision_conflict" | "invalid_input", message: string, public readonly status = 503) { super(message); }
}
export const auditUuid = (value: unknown): value is string => typeof value === "string" && /^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value);
const hash = (value: string | Buffer) => createHash("sha256").update(value).digest("hex");
const validHash = (value: unknown) => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
const validDate = (value: unknown) => typeof value === "string" && Number.isFinite(Date.parse(value));
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const recordLimit = 32 * 1024 * 1024;
const metadataLimit = 256 * 1024;
const entryName = /^(\d{12})-([a-f0-9-]{36})-([a-f0-9]{64})\.json$/;
const entryTemporary = /^(\d{12}-[a-f0-9-]{36}-[a-f0-9]{64}\.json)\.[a-f0-9-]{36}\.tmp$/;
const missing = (error: unknown) => (error as NodeJS.ErrnoException).code === "ENOENT";
const validateBody = (value: unknown): value is AuditPayload => {
  if (!object(value)) return false;
  if (value.kind === "event") return object(value.event) && typeof value.event.eventType === "string" && value.event.eventType.length > 0 && value.event.eventType.length <= 200 &&
    (value.event.jobId === undefined || (typeof value.event.jobId === "string" && value.event.jobId.length <= 2000)) &&
    (value.event.payload === undefined || object(value.event.payload));
  if (value.kind === "job") {
    const m = value.manifest;
    return object(m) && auditUuid(m.jobId) && ["created", "preparing", "awaiting_review", "running", "completed", "failed", "paused", "cancelled"].includes(String(m.status)) &&
      ["title", "description", "originalFileName", "outputDir"].every(key => typeof m[key] === "string") && validDate(m.createdAt) && validDate(m.updatedAt);
  }
  if (value.kind !== "review" || !auditUuid(value.jobId) || !Array.isArray(value.decisions)) return false;
  if (value.decisionOrigin !== undefined && !["automatic", "submitted", "unspecified"].includes(String(value.decisionOrigin))) return false;
  const ids = new Set<string>();
  return value.decisions.every(d => {
    if (!object(d) || typeof d.suggestionId !== "string" || ids.has(d.suggestionId) || typeof d.accepted !== "boolean" ||
      (d.rationale !== undefined && typeof d.rationale !== "string") || (d.newValue !== undefined && typeof d.newValue !== "string")) return false;
    ids.add(d.suggestionId); return true;
  });
};
const validateMetadata = (m: unknown): m is Metadata => {
  if (!object(m) || m.schemaVersion !== "sodpub-audit-ledger-1" || !auditUuid(m.storeId) || !validDate(m.createdAt) || !Array.isArray(m.bindingHistory) || m.bindingHistory.length > 20) return false;
  for (const key of ["head", "cursor"]) {
    const item = m[key];
    if (!object(item) || !Number.isSafeInteger(item.sequence) || Number(item.sequence) < 0 || (item.sequence === 0 ? item.sha256 !== null : !validHash(item.sha256))) return false;
  }
  const binding = (b: unknown) => object(b) && object(b.target) && validHash(b.target.fingerprint) && typeof b.target.label === "string" && b.target.label.length <= 2000 &&
    validDate(b.boundAt) && ["pending", "all"].includes(String(b.mode)) && Number.isSafeInteger(b.startSequence) && Number(b.startSequence) >= 1 &&
    (b.actor === undefined || (typeof b.actor === "string" && b.actor.length <= 200)) && (b.rationale === undefined || (typeof b.rationale === "string" && b.rationale.length <= 2000));
  return (m.binding === undefined || binding(m.binding)) && m.bindingHistory.every(binding);
};

/** Append-only records and a checked hash chain. One owning API process per directory. */
export const createAuditLedger = (dataDir: string, maxBytes: number) => {
  const directory = path.join(dataDir, ".audit");
  const entriesDir = path.join(directory, "entries");
  const metadataFile = path.join(directory, "ledger.json");
  const entries: IndexEntry[] = [];
  const byId = new Map<string, IndexEntry>();
  let meta: Metadata;
  let bytes = 0;
  let blocked: AuditLedgerError | undefined;
  let lastWriteFailure: "storage_error" | "capacity_reached" | undefined;
  let pending: Promise<unknown> = Promise.resolve();
  const lock = <T>(action: () => Promise<T>) => {
    const next = pending.catch(() => undefined).then(action); pending = next; return next;
  };
  const regularFile = async (file: string, maximum: number) => {
    const info = await lstat(file);
    if (!info.isFile() || info.isSymbolicLink() || info.size > maximum) throw new AuditLedgerError("journal_invalid", "Audit file is unsupported or exceeds its size limit.");
    return info.size;
  };
  const readEntry = async (entry: IndexEntry) => {
    await regularFile(entry.file, recordLimit);
    const raw = await readFile(entry.file);
    if (hash(raw) !== entry.sha256) throw new AuditLedgerError("journal_invalid", "Retained audit record checksum changed.");
    const record = JSON.parse(raw.toString("utf8")) as AuditRecord;
    if (!record || record.schemaVersion !== "sodpub-audit-record-1" || record.id !== entry.id || record.sequence !== entry.sequence || record.storeId !== meta.storeId || !validDate(record.recordedAt) || !validateBody(record.body)) {
      throw new AuditLedgerError("journal_invalid", "Retained audit record is damaged.");
    }
    return record;
  };
  const failClosed = (error: unknown): never => {
    blocked = error instanceof AuditLedgerError ? error : new AuditLedgerError("journal_invalid", "Audit history could not be read. Repair or restore the retained directory before resuming.");
    throw blocked;
  };
  const ensureHealthy = () => { if (blocked) throw blocked; };
  const save = async () => { await writeDurableJson(metadataFile, meta); };
  const addIndex = (record: AuditRecord, sha256: string, file: string, size: number) => {
    const body = record.body;
    const entry: IndexEntry = { id: record.id, sequence: record.sequence, recordedAt: record.recordedAt, sha256, file, bytes: size, kind: body.kind,
      jobId: body.kind === "job" ? body.manifest.jobId : body.kind === "review" ? body.jobId : body.event.jobId,
      ...(body.kind === "event" ? { eventType: body.event.eventType } : {}) };
    entries.push(entry); byId.set(entry.id, entry); bytes += size;
  };
  const init = async () => lock(async () => {
    try {
      const root = await realpath(dataDir);
      await mkdir(directory, { recursive: true });
      if ((await lstat(directory)).isSymbolicLink() || path.dirname(await realpath(directory)) !== root) throw new AuditLedgerError("journal_invalid", "Audit directory must remain inside the data directory.");
      await mkdir(entriesDir, { recursive: true });
      if ((await lstat(entriesDir)).isSymbolicLink() || path.dirname(await realpath(entriesDir)) !== await realpath(directory)) throw new AuditLedgerError("journal_invalid", "Linked audit directories are not supported.");
      const names = (await readdir(entriesDir)).sort();
      const files = names.filter(name => entryName.test(name));
      if (files.length > 100000 || names.some(name => !entryName.test(name) && !entryTemporary.test(name))) throw new AuditLedgerError("journal_invalid", "Unexpected or excessive audit files. No history has been removed.");
      try { await regularFile(metadataFile, metadataLimit); meta = JSON.parse(await readFile(metadataFile, "utf8")); }
      catch (error) {
        if (!missing(error) || files.length) throw error;
        meta = { schemaVersion: "sodpub-audit-ledger-1", storeId: randomUUID(), createdAt: new Date().toISOString(), head: { sequence: 0, sha256: null }, cursor: { sequence: 0, sha256: null }, bindingHistory: [] };
        await save();
      }
      if (!validateMetadata(meta)) throw new AuditLedgerError("journal_invalid", "Invalid audit ledger metadata.");
      let previous: string | null = null;
      for (const name of files) {
        const parts = entryName.exec(name)!;
        const sequence = Number(parts[1]);
        const file = path.join(entriesDir, name);
        const size = await regularFile(file, recordLimit);
        const raw = await readFile(file);
        const record = JSON.parse(raw.toString("utf8")) as AuditRecord;
        if (sequence !== entries.length + 1 || hash(raw) !== parts[3] || !record || record.schemaVersion !== "sodpub-audit-record-1" ||
          record.sequence !== sequence || record.id !== parts[2] || !auditUuid(record.id) || byId.has(record.id) || record.storeId !== meta.storeId ||
          record.previousSha256 !== previous || !validDate(record.recordedAt) || !validateBody(record.body)) throw new AuditLedgerError("journal_invalid", "Audit record order, checksum or schema is invalid.");
        addIndex(record, parts[3], file, size); previous = parts[3];
      }
      for (const checkpoint of [meta.head, meta.cursor]) {
        if (checkpoint.sequence > entries.length || (checkpoint.sequence && entries[checkpoint.sequence - 1].sha256 !== checkpoint.sha256)) throw new AuditLedgerError("journal_invalid", "Acknowledged audit history is missing or changed.");
      }
      if (meta.cursor.sequence > meta.head.sequence) throw new AuditLedgerError("journal_invalid", "Audit delivery cursor exceeds its retained head.");
      // A record published before a process crash is retained even if its head
      // checkpoint was not acknowledged to the HTTP caller yet.
      if (meta.head.sequence < entries.length) { meta.head = { sequence: entries.length, sha256: previous }; await save(); }
      // Only after validating the retained history: remove unpublished leftovers
      // from our own atomic writer, never a published record or unknown file.
      for (const name of names.filter(name => entryTemporary.test(name))) {
        const file = path.join(entriesDir, name); await regularFile(file, recordLimit); await unlink(file);
      }
      for (const name of (await readdir(directory)).filter(name => /^ledger\.json\.[a-f0-9-]{36}\.tmp$/.test(name))) {
        const file = path.join(directory, name); await regularFile(file, metadataLimit); await unlink(file);
      }
      return true;
    } catch (error) { failClosed(error); }
  });
  const append = async (body: AuditPayload) => lock(async () => {
    ensureHealthy();
    if (!validateBody(body)) throw new AuditLedgerError("invalid_input", "Unsupported audit input.", 400);
    const record: AuditRecord = { schemaVersion: "sodpub-audit-record-1", storeId: meta.storeId, id: randomUUID(), sequence: entries.length + 1,
      recordedAt: new Date().toISOString(), previousSha256: entries.at(-1)?.sha256 ?? null, body };
    const raw = JSON.stringify(record, null, 2);
    const persisted = JSON.parse(raw) as AuditRecord;
    if (!validateBody(persisted.body)) throw new AuditLedgerError("invalid_input", "Audit input must retain its schema after JSON serialization.", 400);
    const size = Buffer.byteLength(raw, "utf8");
    if (size > recordLimit || bytes + size > maxBytes || entries.length >= 100000) {
      lastWriteFailure = "capacity_reached";
      throw new AuditLedgerError("capacity_reached", "Audit storage limit reached. Retained records have not been deleted.");
    }
    const sha256 = hash(raw);
    const file = path.join(entriesDir, `${String(record.sequence).padStart(12, "0")}-${record.id}-${sha256}.json`);
    try {
      await writeDurableJson(file, persisted);
      // Index the exact immutable bytes (including JSON normalization), not the
      // caller's mutable object. A later checkpoint failure must not reuse its sequence.
      addIndex(persisted, sha256, file, size);
      meta.head = { sequence: record.sequence, sha256 };
      await save(); lastWriteFailure = undefined;
      return { id: record.id, sequence: record.sequence, sha256, recordedAt: record.recordedAt };
    } catch (error) { lastWriteFailure = "storage_error"; throw new AuditLedgerError("storage_error", "Audit record could not be committed to local storage."); }
  });
  const revision = () => hash(JSON.stringify(meta ?? null));
  const status = () => {
    const current = validateMetadata(meta) ? meta : undefined;
    return { healthy: !blocked, error: blocked?.code ?? lastWriteFailure, retainedCount: entries.length, retainedBytes: bytes, capacityBytes: maxBytes,
    remainingBytes: Math.max(0, maxBytes - bytes), headSequence: current?.head.sequence ?? 0, headSha256: current?.head.sha256 ?? null,
    deliveredThrough: current?.cursor.sequence ?? 0, lastDeliveredAt: current?.cursor.deliveredAt,
    pendingCount: entries.length - (current?.cursor.sequence ?? 0), oldestPendingAt: entries[current?.cursor.sequence ?? 0]?.recordedAt,
    binding: current?.binding, bindingHistory: current?.bindingHistory ?? [], revision: revision(), storeId: current?.storeId };
  };
  const header = (entry: IndexEntry) => { const { file: _file, ...value } = entry; return value; };
  const list = (options: { jobId?: string; before?: number; limit: number; kind?: AuditPayload["kind"] }) => {
    ensureHealthy();
    const selected: AuditHeader[] = [];
    for (let index = entries.length - 1; index >= 0; index--) {
      const entry = entries[index];
      if ((options.before !== undefined && entry.sequence >= options.before) || (options.jobId !== undefined && entry.jobId !== options.jobId) || (options.kind && entry.kind !== options.kind)) continue;
      selected.push(header(entry)); if (selected.length > options.limit) break;
    }
    const hasMore = selected.length > options.limit;
    const items = selected.slice(0, options.limit);
    return { items, hasMore, nextBefore: hasMore ? items.at(-1)!.sequence : null };
  };
  const get = async (id: string) => {
    ensureHealthy(); const entry = byId.get(id);
    if (!entry) throw new AuditLedgerError("invalid_input", "Audit record not found.", 404);
    try { return { record: await readEntry(entry), sha256: entry.sha256 }; } catch (error) { return failClosed(error); }
  };
  const next = async (target: string) => {
    ensureHealthy();
    if (meta.binding?.target.fingerprint !== target) return null;
    const entry = entries[meta.cursor.sequence];
    if (!entry) return null;
    return { ...await get(entry.id), epoch: revision(), sequence: entry.sequence };
  };
  const acknowledge = async (sequence: number, sha256: string, target: string) => lock(async () => {
    ensureHealthy();
    if (meta.binding?.target.fingerprint !== target || sequence !== meta.cursor.sequence + 1 || entries[sequence - 1]?.sha256 !== sha256) throw new AuditLedgerError("revision_conflict", "Audit delivery state changed.", 409);
    const previous = meta.cursor;
    meta.cursor = { sequence, sha256, deliveredAt: new Date().toISOString() };
    try { await save(); } catch (error) { meta.cursor = previous; lastWriteFailure = "storage_error"; throw new AuditLedgerError("storage_error", "Audit delivery checkpoint could not be retained."); }
  });
  const bind = async (target: AuditTarget, expected: string, mode: "pending" | "all", actor?: string, rationale?: string) => lock(async () => {
    ensureHealthy();
    if (revision() !== expected) throw new AuditLedgerError("revision_conflict", "Audit history changed. Reload the destination preview before confirming.", 409);
    const previous = structuredClone(meta);
    if (meta.binding) meta.bindingHistory = [...meta.bindingHistory, meta.binding].slice(-20);
    if (mode === "all") meta.cursor = { sequence: 0, sha256: null };
    meta.binding = { target, boundAt: new Date().toISOString(), mode, startSequence: meta.cursor.sequence + 1, actor, rationale };
    try { await save(); } catch (error) { meta = previous; lastWriteFailure = "storage_error"; throw new AuditLedgerError("storage_error", "Audit destination confirmation could not be retained."); }
  });
  const close = async () => { await pending.catch(() => undefined); };
  return { init, append, status, list, get, next, acknowledge, bind, close };
};
