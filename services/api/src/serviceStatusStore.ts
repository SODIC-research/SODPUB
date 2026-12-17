import { lstat, mkdir, open, readFile, rename, stat, unlink } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { ServiceAlert, StatusEvent } from "./serviceStatus.js";
import { readArchiveJson, requireArchiveDirectory } from './archivalFiles.js';

type History = { schemaVersion: 1; events: StatusEvent[]; alerts: ServiceAlert[] };
const messages = new Set(["computation_ready", "computation_working", "computation_saturated", "profile_sources_verified", "ownership_held", "ownership_closing", "ownership_lost", "operations_publication_inspection", "operations_ready", "operations_interrupted", "operations_storage_error", "operations_stopping", "identity_local", "identity_shared", "identity_store_ready", "identity_store_unavailable", "audit_local_only", "audit_ready", "audit_destination_required", "audit_delivery_failed", "audit_backlog", "audit_storage_error", "execution_worker_unavailable", "execution_ready", "execution_recovery_required", "execution_stopping", "api_responded", "http_responded", "data_accessible", "data_inaccessible", "profile_verified", "profile_unavailable", "sql_responded", "bucket_accessible", "neo4j_responded", "ckan_responded", "piveau_catalogue_responded", "not_configured", "no_probe", "incomplete_configuration", "invalid_configuration", "connection_failed", "timeout", "access_denied", "resource_missing", "http_error", "invalid_response", "api_request_failed"]);
const states = new Set(["up", "down", "degraded", "disabled", "unknown"]);
const uuid = (value: unknown): value is string => typeof value === "string" && /^[a-f0-9-]{36}$/.test(value);
const date = (value: unknown): value is string => typeof value === "string" && value.length <= 30 && Number.isFinite(Date.parse(value));
const object = (value: unknown): Record<string, unknown> => {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid monitoring history");
  return value as Record<string, unknown>;
};

// Project only known fields and message codes; disk content is not a source of UI prose.
const validate = (value: unknown, serviceIds: Set<string>, options: { preserveInvalid?: boolean; messageCodes?: readonly string[] } = {}): History => {
  const input = object(value);
  const strictKeys = (v: Record<string, unknown>, required: string[], optional: string[] = []) => required.every(k => Object.hasOwn(v, k)) && Object.keys(v).every(k => [...required, ...optional].includes(k));
  const strictUuid = (v: unknown) => typeof v === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(v);
  if (options.preserveInvalid && !strictKeys(input, ['schemaVersion', 'events', 'alerts'])) throw new Error('Invalid monitoring history');
  if (input.schemaVersion !== 1 || !Array.isArray(input.events) || input.events.length > 100 || !Array.isArray(input.alerts) || input.alerts.length > serviceIds.size) throw new Error("Invalid monitoring history");
  const common = (entry: Record<string, unknown>) => {
    if (!uuid(entry.id) || typeof entry.serviceId !== "string" || !serviceIds.has(entry.serviceId) || typeof entry.message !== "string" || !messages.has(entry.message)) throw new Error("Invalid monitoring history");
    if (options.preserveInvalid && !strictUuid(entry.id) || options.messageCodes && !options.messageCodes.includes(String(entry.message))) throw new Error('Invalid monitoring history');
    if (entry.httpStatus !== undefined && (!Number.isInteger(entry.httpStatus) || Number(entry.httpStatus) < 100 || Number(entry.httpStatus) > 599)) throw new Error("Invalid HTTP status");
  };
  const events = input.events.map((value): StatusEvent => {
    const entry = object(value); common(entry);
    if (options.preserveInvalid && (!strictKeys(entry, ['id', 'instanceId', 'at', 'serviceId', 'level', 'message', 'status'], ['httpStatus']) || !strictUuid(entry.instanceId) || !states.has(String(entry.status)))) throw new Error('Invalid monitoring event');
    if (!date(entry.at) || !uuid(entry.instanceId) || !["info", "warning", "error"].includes(String(entry.level)) || (entry.status !== undefined && !states.has(String(entry.status)))) throw new Error("Invalid event");
    return { id: entry.id as string, instanceId: entry.instanceId, at: entry.at, serviceId: entry.serviceId as string, level: entry.level as StatusEvent["level"], message: entry.message as string, status: entry.status as StatusEvent["status"], httpStatus: entry.httpStatus as number | undefined };
  });
  const alerts = input.alerts.map((value): ServiceAlert => {
    const entry = object(value); common(entry);
    if (options.preserveInvalid && !strictKeys(entry, ['id', 'serviceId', 'status', 'message', 'openedAt', 'lastSeenAt'], ['httpStatus'])) throw new Error('Invalid monitoring alert');
    if (!date(entry.openedAt) || !date(entry.lastSeenAt) || Date.parse(entry.openedAt) > Date.parse(entry.lastSeenAt) || !["down", "degraded"].includes(String(entry.status))) throw new Error("Invalid alert");
    return { id: entry.id as string, serviceId: entry.serviceId as string, openedAt: entry.openedAt, lastSeenAt: entry.lastSeenAt, status: entry.status as ServiceAlert["status"], message: entry.message as string, httpStatus: entry.httpStatus as number | undefined };
  });
  if (new Set(events.map((entry) => entry.id)).size !== events.length || new Set(alerts.map((entry) => entry.serviceId)).size !== alerts.length) throw new Error("Duplicate monitoring entry");
  return { schemaVersion: 1, events, alerts };
};

export const createServiceStatusStore = (file: string, serviceIds: string[] | (() => string[]), options: { preserveInvalid?: boolean; messageCodes?: readonly string[] } = {}) => {
  const ids = () => new Set(typeof serviceIds === 'function' ? serviceIds() : serviceIds);
  let blocked = false;
  const state: { status: "ok" | "error"; recovered: boolean; lastSavedAt?: string } = { status: "ok", recovered: false };
  return {
    state,
    async load(): Promise<History> {
      const empty: History = { schemaVersion: 1, events: [], alerts: [] };
      let bytes: Buffer;
      try {
        if (options.preserveInvalid) {
          await requireArchiveDirectory(path.dirname(file));
          if ((await lstat(file)).nlink !== 1) throw new Error('Unsafe monitoring history');
          return validate((await readArchiveJson(file, 512 * 1024)).value, ids(), options);
        }
        if ((await stat(file)).size > 512 * 1024) throw new Error("Oversized monitoring history");
        bytes = await readFile(file);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return empty;
        // Never overwrite a history that could not be read safely.
        blocked = true; state.status = "error"; return empty;
      }
      try {
        if (bytes.length > 512 * 1024) throw new Error("Oversized monitoring history");
        return validate(JSON.parse(bytes.toString("utf8")), ids());
      } catch {
        try { await rename(file, file + ".invalid-" + randomUUID()); state.recovered = true; }
        catch { blocked = true; state.status = "error"; }
        return empty;
      }
    },
    async save(history: History) {
      if (blocked) { state.status = "error"; return false; }
      const temporary = file + ".tmp-" + randomUUID();
      try {
        await mkdir(path.dirname(file), { recursive: true });
        if (options.preserveInvalid) {
          await requireArchiveDirectory(path.dirname(file));
          try { const info = await lstat(file); if (!info.isFile() || info.isSymbolicLink() || info.nlink !== 1) throw new Error('Unsafe monitoring history'); }
          catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
          validate(history, ids(), options);
        }
        const handle = await open(temporary, "wx", 0o600);
        try { await handle.writeFile(JSON.stringify(history)); await handle.sync(); }
        finally { await handle.close(); }
        await rename(temporary, file);
        state.status = "ok"; state.lastSavedAt = new Date().toISOString();
        return true;
      } catch { if (options.preserveInvalid) blocked = true; state.status = "error"; return false; }
      finally { await unlink(temporary).catch(() => undefined); }
    }
  };
};
