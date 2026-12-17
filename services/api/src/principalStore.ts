import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { lstat, open } from "node:fs/promises";
import { SODPUB_ROLES, type IdentityRole, type VerifiedActor } from "@sodpub/core";

export type PrincipalStore = { schemaVersion: "sodpub-principals-1"; revision: string; principals: Array<{
  id: string; displayName: string; roles: IdentityRole[]; disabled: boolean;
  credentials: Array<{ id: string; sha256: string; createdAt: string; expiresAt: string | null }>;
}> };
const uuid = (s: unknown): s is string => typeof s === "string" && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(s);
const object = (v: unknown): v is Record<string, unknown> => Boolean(v && typeof v === "object" && !Array.isArray(v));
const timestamp = (v: unknown) => typeof v === "string" && Number.isFinite(Date.parse(v));
export const tokenDigest = (token: string) => createHash("sha256").update(token).digest("hex");
export const newPrincipalCredential = () => {
  const token = "sodpub_user_" + randomBytes(32).toString("base64url");
  return { token, credential: { id: randomUUID(), sha256: tokenDigest(token), createdAt: new Date().toISOString(), expiresAt: null as string | null } };
};
export function validatePrincipalStore(value: unknown): asserts value is PrincipalStore {
  if (!object(value) || value.schemaVersion !== "sodpub-principals-1" || !uuid(value.revision) || !Array.isArray(value.principals) || value.principals.length > 100) throw new Error("Invalid principal store");
  const ids = new Set<string>(), credentials = new Set<string>(), digests = new Set<string>();
  for (const row of value.principals) {
    if (!object(row) || !uuid(row.id) || ids.has(row.id) || typeof row.displayName !== "string" || !row.displayName.trim() || row.displayName.length > 200 || typeof row.disabled !== "boolean"
      || !Array.isArray(row.roles) || !row.roles.length || row.roles.length > 5 || new Set(row.roles).size !== row.roles.length || !row.roles.every(role => SODPUB_ROLES.includes(role as IdentityRole))
      || !Array.isArray(row.credentials) || !row.credentials.length || row.credentials.length > 3) throw new Error("Invalid principal definition");
    ids.add(row.id);
    for (const c of row.credentials) {
      if (!object(c) || !uuid(c.id) || credentials.has(c.id) || typeof c.sha256 !== "string" || !/^[a-f0-9]{64}$/.test(c.sha256) || digests.has(c.sha256)
        || !timestamp(c.createdAt) || !(c.expiresAt === null || timestamp(c.expiresAt))) throw new Error("Invalid principal credential");
      credentials.add(c.id); digests.add(c.sha256);
    }
  }
}
export async function readPrincipalStore(file: string) {
  const stat = await lstat(file);
  if (!stat.isFile() || stat.isSymbolicLink() || stat.size > 1024 * 1024) throw new Error("Principal store is unavailable");
  const handle = await open(file, "r");
  try {
    const current = await handle.stat();
    if (!current.isFile() || current.size > 1024 * 1024) throw new Error("Principal store is unavailable");
    const bytes = Buffer.alloc(current.size + 1); let offset = 0;
    while (offset < bytes.length) { const read = await handle.read(bytes, offset, bytes.length - offset, offset); if (!read.bytesRead) break; offset += read.bytesRead; }
    if (offset !== current.size || (await handle.stat()).mtimeMs !== current.mtimeMs) throw new Error("Principal store changed while reading");
    const value: unknown = JSON.parse(bytes.subarray(0, offset).toString("utf8")); validatePrincipalStore(value); return value;
  } finally { await handle.close(); }
}
export function authenticatePrincipal(store: PrincipalStore, token: string): VerifiedActor | null {
  if (!/^sodpub_user_[a-zA-Z0-9_-]{43}$/.test(token)) return null;
  const candidate = Buffer.from(tokenDigest(token), "hex"); let found: VerifiedActor | null = null;
  for (const principal of store.principals) for (const credential of principal.credentials) {
    const matches = timingSafeEqual(candidate, Buffer.from(credential.sha256, "hex"));
    if (matches && !principal.disabled && (credential.expiresAt === null || Date.parse(credential.expiresAt) > Date.now())) found = {
      schemaVersion: "sodpub-verified-actor-1", principalId: principal.id, displayName: principal.displayName, roles: [...principal.roles], credentialId: credential.id, authenticatedAt: new Date().toISOString()
    };
  }
  return found;
}
