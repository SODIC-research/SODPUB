import { readFileSync } from "node:fs";

// src/ and dist/ are both one level below the workspace package manifest.
export const SODPUB_VERSION: string = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).version;
