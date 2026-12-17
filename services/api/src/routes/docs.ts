import { RouteDescriptor } from "./types.js";

export const docsRouteDescriptors: RouteDescriptor[] = [
  { method: "GET", path: "/api/docs/openapi.json", auth: "public-or-viewer", audit: "none", risk: "low", purpose: "Read generated OpenAPI document." },
  { method: "GET", path: "/api/docs/swagger", auth: "public-or-viewer", audit: "none", risk: "low", purpose: "Open Swagger UI for the generated OpenAPI document." },
  { method: "GET", path: "/api/docs/postman.json", auth: "public-or-viewer", audit: "none", risk: "low", purpose: "Read generated Postman collection." },
  { method: "GET", path: "/api/docs/guides", auth: "public-or-viewer", audit: "none", risk: "low", purpose: "Read developer guides." },
  { method: "GET", path: "/api/cli/commands", auth: "public-or-viewer", audit: "none", risk: "low", purpose: "Read CLI command catalog." },
  { method: "GET", path: "/api/user-statistics/schema", auth: "viewer", audit: "none", risk: "low", purpose: "Read frontend user statistics schema." },
  { method: "POST", path: "/api/user-statistics/events", auth: "viewer", audit: "frontend.user_statistics.recorded", risk: "medium", purpose: "Record an anonymous frontend interaction event." },
];
