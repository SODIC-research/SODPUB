import { mkdir, open, unlink } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { SODPUB_ROLES, type IdentityRole } from "@sodpub/core";
import { newPrincipalCredential, readPrincipalStore, validatePrincipalStore, type PrincipalStore } from "./principalStore.js";
import { writeDurableJson } from "./durableJson.js";

// Offline administration only. The HTTP API has no account/role management endpoint.
async function main() {
  const [command, ...args] = process.argv.slice(2), options = new Map<string, string>();
  for (let i = 0; i < args.length; i += 2) {
    if (!args[i].startsWith("--") || !args[i + 1] || options.has(args[i])) throw new Error("Invalid arguments");
    options.set(args[i], args[i + 1]);
  }
  if (!["init", "add", "list", "disable", "enable", "roles", "rotate"].includes(command) || !options.get("--store")) throw new Error("Usage: managePrincipals.js init|add|list|disable|enable|roles|rotate --store PATH [--name NAME] [--id UUID] [--roles ROLE,ROLE]");
  if ([...options.keys()].some(key => !["--store", "--name", "--id", "--roles"].includes(key))) throw new Error("Unknown option");
  const file = path.resolve(options.get("--store")!);
  const name = () => { const value = options.get("--name")?.trim(); if (!value || value.length > 200) throw new Error("--name is required, at most 200 characters"); return value; };
  const roles = (): IdentityRole[] => {
    const value = (options.get("--roles") ?? "").split(",").map(v => v.trim());
    if (!value.length || value.some(role => !SODPUB_ROLES.includes(role as IdentityRole)) || new Set(value).size !== value.length) throw new Error("Supply valid unique --roles");
    return value as IdentityRole[];
  };
  await mkdir(path.dirname(file), { recursive: true, mode: 0o700 });
  const lock = await open(file + ".lock", "wx", 0o600);
  let issued: { principalId: string; displayName: string; accessKey: string } | undefined;
  try {
    let store: PrincipalStore;
    if (command === "init") {
      const displayName = name(), key = newPrincipalCredential(), id = randomUUID();
      store = { schemaVersion: "sodpub-principals-1", revision: randomUUID(), principals: [{ id, displayName, roles: ["admin"], disabled: false, credentials: [key.credential] }] };
      const handle = await open(file, "wx", 0o600);
      try { await handle.writeFile(JSON.stringify(store, null, 2)); await handle.sync(); } finally { await handle.close(); }
      issued = { principalId: id, displayName, accessKey: key.token };
    } else {
      store = await readPrincipalStore(file);
      if (command === "list") {
        process.stdout.write(JSON.stringify({ principals: store.principals.map(row => ({ id: row.id, displayName: row.displayName, roles: row.roles, disabled: row.disabled,
          credentials: row.credentials.map(key => ({ id: key.id, createdAt: key.createdAt, expiresAt: key.expiresAt })) })) }, null, 2) + "\n"); return;
      }
      if (command === "add") {
        const displayName = name(), selectedRoles = roles(), key = newPrincipalCredential(), id = randomUUID();
        store.principals.push({ id, displayName, roles: selectedRoles, disabled: false, credentials: [key.credential] });
        issued = { principalId: id, displayName, accessKey: key.token };
      } else {
        const row = store.principals.find(principal => principal.id === options.get("--id"));
        if (!row) throw new Error("Unknown --id");
        if (command === "disable") row.disabled = true;
        if (command === "enable") row.disabled = false;
        if (command === "roles") row.roles = roles();
        if (command === "rotate") { const key = newPrincipalCredential(); row.credentials = [key.credential]; issued = { principalId: row.id, displayName: row.displayName, accessKey: key.token }; }
      }
      if (!store.principals.some(row => !row.disabled && row.roles.includes("admin") && row.credentials.some(key => key.expiresAt === null || Date.parse(key.expiresAt) > Date.now()))) throw new Error("At least one enabled administrator with a current credential must remain");
      store.revision = randomUUID(); validatePrincipalStore(store); await writeDurableJson(file, store);
    }
  } finally { await lock.close(); await unlink(file + ".lock"); }
  // Only credential-issuing commands print a raw key, once, after successful persistence.
  process.stdout.write(JSON.stringify(issued ?? { updated: true }, null, 2) + "\n");
}
main().catch(error => { process.stderr.write((error instanceof Error ? error.message : "Principal administration failed") + "\n"); process.exitCode = 1; });
