import { RouteDescriptor } from "./types.js";

export const releaseRouteDescriptors: RouteDescriptor[] = [
  { method: "GET", path: "/api/jobs/:jobId/release-candidate", auth: "publisher", audit: "none", risk: "medium", purpose: "Read release candidate artifacts." },
  { method: "GET", path: "/api/jobs/:jobId/public-release", auth: "publisher", audit: "none", risk: "medium", purpose: "Read public release bundle artifacts." },
  { method: "GET", path: "/api/jobs/:jobId/deposit", auth: "publisher", audit: "none", risk: "medium", purpose: "Read repository deposit artifacts." },
  { method: "POST", path: "/api/jobs/:jobId/release-freeze/run", auth: "publisher", audit: "release.frozen", risk: "high", purpose: "Freeze release state." },
];
