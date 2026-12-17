export type RouteRisk = "low" | "medium" | "high" | "critical";

export type RouteDescriptor = {
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  path: string;
  auth: string;
  audit: string;
  risk: RouteRisk;
  purpose: string;
};
