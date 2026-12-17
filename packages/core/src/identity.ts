export const SODPUB_ROLES = ["operator", "data-steward", "privacy-reviewer", "auditor", "admin"] as const;
export type IdentityRole = typeof SODPUB_ROLES[number];
export type VerifiedActor = {
  schemaVersion: "sodpub-verified-actor-1"; principalId: string; displayName: string;
  roles: IdentityRole[]; credentialId: string; authenticatedAt: string;
};
export const principalActor = (actor: VerifiedActor) => `principal:${actor.principalId}`;
export function isVerifiedActor(value: unknown): value is VerifiedActor {
  if (!value || typeof value !== "object") return false;
  const actor = value as VerifiedActor;
  const uuid = (s: unknown) => typeof s === "string" && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(s);
  return actor.schemaVersion === "sodpub-verified-actor-1" && uuid(actor.principalId) && uuid(actor.credentialId)
    && typeof actor.displayName === "string" && actor.displayName.trim().length > 0 && actor.displayName.length <= 200
    && Array.isArray(actor.roles) && actor.roles.length > 0 && actor.roles.length <= SODPUB_ROLES.length
    && actor.roles.every(role => SODPUB_ROLES.includes(role)) && typeof actor.authenticatedAt === "string" && Number.isFinite(Date.parse(actor.authenticatedAt));
}
