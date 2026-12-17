import path from "node:path";
import { revalidateSemanticPackage } from "./shacl.js";

const packageDir = process.argv[2];
if (!packageDir) {
  console.error("Usage: node packages/core/dist/validateRdf.js <sodpub-output-directory>");
  process.exit(2);
}
try {
  const result = await revalidateSemanticPackage(path.resolve(packageDir));
  console.log(JSON.stringify(result, null, 2));
  process.exitCode = result.conforms ? 0 : 1;
} catch (error) {
  console.error(JSON.stringify({ status: "error", error: error instanceof Error ? error.message : String(error) }));
  process.exitCode = 2;
}
