import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { createOpenApiSpec } from "@sodpub/core";

const output = path.resolve(process.argv[2] ?? "docs/api/openapi.json");
await mkdir(path.dirname(output), { recursive: true });
await writeFile(output, JSON.stringify(createOpenApiSpec(), null, 2) + "\n", "utf-8");
console.log(output);
