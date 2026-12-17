import { createHash, randomUUID } from "node:crypto";
import { lstat, readFile } from "node:fs/promises";
import path from "node:path";
import { writeDurableJson } from "./durableJson.js";

export type ExecutionControlAction = "pause" | "cancel";
export type ExecutionControlRequest = {
  id: string; sequence: number; action: ExecutionControlAction; epoch: string;
  requestedAt: string; actor: string; rationale: string;
};
type ControlFile = { schemaVersion: "sodpub-execution-control-1"; jobId: string; sequence: number; requests: ExecutionControlRequest[] };
export type ControlSnapshot = { revision: string; document: ControlFile; latest?: ExecutionControlRequest };
export const controlDigest = (value: string) => createHash("sha256").update(value).digest("hex");
const hash = (value: unknown): value is string => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
const uuid = (value: unknown): value is string => typeof value === "string" && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value);
const text = (value: unknown, limit: number): value is string => typeof value === "string" && value.trim().length > 0 && value.length <= limit;
export const newControlEpoch = () => controlDigest(randomUUID());
export const parseExecutionControlInput = (body: unknown) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) return;
  const input = body as Record<string, unknown>;
  if (input.confirmed !== true || !hash(input.epoch) || !hash(input.controlRevision) ||
    !text(input.actor, 256) || !text(input.rationale, 2000)) return;
  return { epoch: input.epoch, controlRevision: input.controlRevision, actor: input.actor.trim(), rationale: input.rationale.trim() };
};

/** Caller serializes writes on a separate control lock; never wait on the run lock inside it. */
export const readExecutionControls = async (jobRoot: string, jobId: string): Promise<ControlSnapshot> => {
  let raw: string;
  try {
    const file = path.join(jobRoot, "execution-control.json");
    const info = await lstat(file);
    if (!info.isFile() || info.isSymbolicLink() || info.size > 512 * 1024) throw new Error("Execution control storage is invalid.");
    raw = await readFile(file, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    const document: ControlFile = { schemaVersion: "sodpub-execution-control-1", jobId, sequence: 0, requests: [] };
    return { document, revision: controlDigest(JSON.stringify(document, null, 2)) };
  }
  const document = JSON.parse(raw) as ControlFile;
  if (!document || document.schemaVersion !== "sodpub-execution-control-1" || document.jobId !== jobId ||
    !Number.isSafeInteger(document.sequence) || document.sequence < 0 || !Array.isArray(document.requests) || document.requests.length > 100 || document.sequence < document.requests.length ||
    (document.sequence === 0) !== (document.requests.length === 0)) throw new Error("Execution control history is damaged.");
  if (new Set(document.requests.map(request => request?.id)).size !== document.requests.length) throw new Error("Duplicate execution control identifier.");
  let previous = document.sequence - document.requests.length;
  for (const request of document.requests) {
    if (!request || !uuid(request.id) || !["pause", "cancel"].includes(request.action) || !hash(request.epoch) ||
      !Number.isSafeInteger(request.sequence) || request.sequence !== previous + 1 ||
      !text(request.actor, 256) || !text(request.rationale, 2000) || typeof request.requestedAt !== "string" ||
      !Number.isFinite(Date.parse(request.requestedAt))) throw new Error("Execution control request is damaged.");
    previous = request.sequence;
  }
  return { document, revision: controlDigest(raw), latest: document.requests.at(-1) };
};
export const appendExecutionControl = async (jobRoot: string, snapshot: ControlSnapshot,
  input: { action: ExecutionControlAction; epoch: string; actor: string; rationale: string }) => {
  if (snapshot.document.sequence >= Number.MAX_SAFE_INTEGER) throw new Error("Execution control sequence is exhausted.");
  const request: ExecutionControlRequest = { ...input, id: randomUUID(), sequence: snapshot.document.sequence + 1, requestedAt: new Date().toISOString() };
  const document: ControlFile = { ...snapshot.document, sequence: request.sequence, requests: [...snapshot.document.requests, request].slice(-100) };
  const raw = JSON.stringify(document, null, 2);
  if (Buffer.byteLength(raw) > 512 * 1024) throw new Error("Execution control history is too large.");
  await writeDurableJson(path.join(jobRoot, "execution-control.json"), document);
  return request;
};
export class ExecutionInterrupted extends Error {}
