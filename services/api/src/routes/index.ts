export * from "./types.js";
export * from "./jobs.js";
export * from "./artifacts.js";
export * from "./stewardship.js";
export * from "./release.js";
export * from "./connectors.js";
export * from "./ops.js";
export * from "./docs.js";

import { jobsRouteDescriptors } from "./jobs.js";
import { artifactsRouteDescriptors } from "./artifacts.js";
import { stewardshipRouteDescriptors } from "./stewardship.js";
import { releaseRouteDescriptors } from "./release.js";
import { connectorsRouteDescriptors } from "./connectors.js";
import { opsRouteDescriptors } from "./ops.js";
import { docsRouteDescriptors } from "./docs.js";

export const apiRouteDescriptorGroups = {
  jobs: jobsRouteDescriptors,
  artifacts: artifactsRouteDescriptors,
  stewardship: stewardshipRouteDescriptors,
  release: releaseRouteDescriptors,
  connectors: connectorsRouteDescriptors,
  ops: opsRouteDescriptors,
  docs: docsRouteDescriptors
};

export const allApiRouteDescriptors = Object.values(apiRouteDescriptorGroups).flat();
