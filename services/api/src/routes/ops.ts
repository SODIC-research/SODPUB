import { RouteDescriptor } from "./types.js";

export const opsRouteDescriptors: RouteDescriptor[] = [
  { method: "GET", path: "/api/ops/services", auth: "auditor", audit: "none", risk: "low", purpose: "Read current service probes and bounded runtime events." },
  { method: "GET", path: "/api/jobs/:jobId/frontend-readiness", auth: "viewer", audit: "none", risk: "low", purpose: "Read frontend readiness artifacts." },
  { method: "GET", path: "/api/jobs/:jobId/security-hardening", auth: "admin", audit: "none", risk: "medium", purpose: "Read security hardening artifacts." },
  { method: "GET", path: "/api/jobs/:jobId/integration-health", auth: "admin", audit: "none", risk: "medium", purpose: "Read integration health artifacts." },
  { method: "GET", path: "/api/jobs/:jobId/maintainability", auth: "admin", audit: "none", risk: "medium", purpose: "Read maintainability artifacts." },
  { method: "GET", path: "/api/jobs/:jobId/refactoring", auth: "admin", audit: "none", risk: "medium", purpose: "Read refactoring execution artifacts." },
];
