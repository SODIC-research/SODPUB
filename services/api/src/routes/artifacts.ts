import { RouteDescriptor } from "./types.js";

export const artifactsRouteDescriptors: RouteDescriptor[] = [
  { method: "GET", path: "/api/jobs/:jobId/artifacts", auth: "viewer", audit: "none", risk: "low", purpose: "List artifact downloads." },
  { method: "GET", path: "/api/jobs/:jobId/download/:downloadId", auth: "viewer", audit: "artifact.downloaded", risk: "medium", purpose: "Download an allowlisted artifact." },
  { method: "GET", path: "/api/jobs/:jobId/validation", auth: "viewer", audit: "none", risk: "low", purpose: "Read evidence package validation summary." },
];
