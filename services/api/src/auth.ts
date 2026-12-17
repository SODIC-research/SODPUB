import type { NextFunction, Request, Response } from "express";
import { timingSafeEqual } from "node:crypto";
import path from "node:path";
import { principalActor, type VerifiedActor } from "@sodpub/core";
import { authenticatePrincipal, readPrincipalStore, type PrincipalStore } from "./principalStore.js";

export type SodpubRole = "operator" | "data-steward" | "privacy-reviewer" | "auditor" | "admin";

const roleHierarchy: Record<SodpubRole, number> = {
  "auditor": 1,
  "operator": 2,
  "privacy-reviewer": 3,
  "data-steward": 4,
  "admin": 5
};

const parseRoles = (value: string | undefined): SodpubRole[] => {
  if (!value) return [];
  return value
    .split(",")
    .map((item) => item.trim())
    .filter((item): item is SodpubRole => Object.hasOwn(roleHierarchy, item));
};

export const authMode = (): "local" | "shared-token" | "principals" => {
  const mode = process.env.SODPUB_AUTH_MODE || (process.env.SODPUB_AUTH_TOKEN ? "shared-token" : "local");
  if (!["local", "shared-token", "principals"].includes(mode)) throw new Error("Invalid SODPUB_AUTH_MODE");
  return mode as "local" | "shared-token" | "principals";
};
export const authEnabled = () => authMode() !== "local";
const identities = new WeakMap<Request, VerifiedActor>();
export const getAuthenticatedActor = (req: Request) => identities.get(req);
export const reviewerIdentityPolicy = () => {
  const distinct = process.env.SODPUB_REQUIRE_DISTINCT_REVIEWERS || "false";
  if (distinct !== "true" && distinct !== "false") throw new Error("SODPUB_REQUIRE_DISTINCT_REVIEWERS must be true or false");
  return { requireVerified: authMode() === "principals", distinctReviewers: distinct === "true" };
};

export const getRequestRoles = (req: Request): SodpubRole[] =>
  identities.get(req)?.roles ?? (authMode() === "principals" ? [] : parseRoles(Array.isArray(req.headers["x-sodpub-role"]) ? req.headers["x-sodpub-role"][0] : req.headers["x-sodpub-role"]));

export const getAuthStatus = () => ({
  enabled: authEnabled(),
  mode: authMode(),
  roleHeader: authMode() === "principals" ? null : "x-sodpub-role",
  reviewerPolicy: reviewerIdentityPolicy(),
  supportedRoles: Object.keys(roleHierarchy)
});

const requireLegacyAuth = (req: Request, res: Response, next: NextFunction) => {
  if (authMode() === "principals") { res.status(503).json({ error: "Personal authentication unavailable" }); return; }
  if (authMode() === "local") { next(); return; }
  const expected = process.env.SODPUB_AUTH_TOKEN;
  if (!expected) {
    res.status(503).json({ error: "Shared authentication unavailable" });
    return;
  }

  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length) : "";
  const suppliedBytes = Buffer.from(token), expectedBytes = Buffer.from(expected);
  if (suppliedBytes.length !== expectedBytes.length || !timingSafeEqual(suppliedBytes, expectedBytes)) {
    res.status(401).json({ error: "SODPUB authentication required" });
    return;
  }

  next();
};

export const requireAuth = (req: Request, res: Response, next: NextFunction) => {
  const configured = req.app.locals.sodpubAuthentication as { middleware?: (req: Request, res: Response, next: NextFunction) => void } | undefined;
  if (configured?.middleware) configured.middleware(req, res, next);
  else requireLegacyAuth(req, res, next);
};

/** One configured service per app. A failed store refresh denies personal credentials instead of using an old copy. */
export async function createAuthentication(dataDir: string) {
  const mode = authMode();
  if (mode === "shared-token" && !process.env.SODPUB_AUTH_TOKEN) throw new Error("Shared-token authentication requires SODPUB_AUTH_TOKEN");
  if (reviewerIdentityPolicy().distinctReviewers && mode !== "principals") throw new Error("Distinct reviewers require principals authentication");
  const file = path.resolve(process.env.SODPUB_PRINCIPALS_FILE || path.join(dataDir, ".auth", "principals.json"));
  let cached: PrincipalStore | null = null, until = 0, loading: Promise<void> | null = null;
  const refresh = async () => {
    if (mode !== "principals" || Date.now() < until) return;
    if (!loading) loading = (async () => {
      try { cached = await readPrincipalStore(file); until = Date.now() + 2000; }
      catch { cached = null; until = Date.now() + 2000; throw new Error("Personal authentication unavailable"); }
    })().finally(() => { loading = null; });
    await loading;
  };
  if (mode === "principals") await refresh();
  const middleware = (req: Request, res: Response, next: NextFunction) => {
    if (mode !== "principals") {
      requireLegacyAuth(req, res, next);
      return;
    }
    void (async () => {
      try { await refresh(); } catch { res.status(503).json({ error: "Personal authentication unavailable" }); return; }
      if (!cached) { res.status(503).json({ error: "Personal authentication unavailable" }); return; }
      const header = req.headers.authorization ?? "";
      const principal = authenticatePrincipal(cached, header.startsWith("Bearer ") ? header.slice(7) : "");
      if (!principal) { res.set("WWW-Authenticate", "Bearer").status(401).json({ error: "Personal access key required" }); return; }
      identities.set(req, principal);
      // Every root actor field is server-bound. Nested imported historical evidence is left intact.
      if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
        if (req.body === undefined || req.body === null) req.body = {};
        if (typeof req.body === "object" && !Array.isArray(req.body)) req.body.actor = principalActor(principal);
      }
      next();
    })().catch(() => { if (!res.headersSent) res.status(503).json({ error: "Personal authentication unavailable" }); });
  };
  const probe = async () => {
    if (mode === "local") return { status: "disabled" as const, message: "identity_local" };
    if (mode === "shared-token") return { status: "up" as const, message: "identity_shared" };
    try { await refresh(); return cached ? { status: "up" as const, message: "identity_store_ready" } : { status: "down" as const, message: "identity_store_unavailable" }; }
    catch { return { status: "down" as const, message: "identity_store_unavailable" }; }
  };
  return { mode, middleware, probe };
}

export const requireAnyRole = (allowed: SodpubRole[]) => (req: Request, res: Response, next: NextFunction) => {
  if (!authEnabled()) {
    next();
    return;
  }

  const roles = getRequestRoles(req);
  const hasAllowedRole = roles.some((role) => allowed.includes(role));
  const isAdmin = roles.includes("admin");

  if (!hasAllowedRole && !isAdmin) {
    res.status(403).json({
      error: "Insufficient SODPUB role",
      requiredRoles: allowed,
      providedRoles: roles
    });
    return;
  }

  next();
};

export const requireMinimumRole = (minimumRole: SodpubRole) => (req: Request, res: Response, next: NextFunction) => {
  if (!authEnabled()) {
    next();
    return;
  }

  const roles = getRequestRoles(req);
  const requiredLevel = roleHierarchy[minimumRole];
  const highestProvided = roles.reduce((max, role) => Math.max(max, roleHierarchy[role]), 0);

  if (highestProvided < requiredLevel) {
    res.status(403).json({
      error: "Insufficient SODPUB role level",
      requiredMinimumRole: minimumRole,
      providedRoles: roles
    });
    return;
  }

  next();
};
