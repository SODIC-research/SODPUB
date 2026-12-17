import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateEvidencePackage } from "../packages/core/dist/evidenceValidator.js";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = process.argv[2] ?? "data/demo";
const run = spawnSync(process.execPath, ["packages/core/dist/cli.js", "examples/datasets/accidents-sample.csv", output], { cwd: root, encoding: "utf8" });
if (run.error) throw run.error;
if (run.status !== 0) {
  process.stderr.write(run.stderr || run.stdout);
  process.exit(run.status ?? 1);
}
// Validate the run just created, not an arbitrary older directory.
const { packagePath } = JSON.parse(run.stdout);
const summary = await validateEvidencePackage(path.join(path.dirname(packagePath), "sodpub-output"));
console.log(JSON.stringify({ packagePath, ...summary }, null, 2));
process.exitCode = summary.valid ? 0 : 1;
