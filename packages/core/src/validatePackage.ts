import { validateEvidencePackage } from "./evidenceValidator.js";

const packageDir = process.argv[2];

if (!packageDir) {
  console.error("Usage: node dist/validatePackage.js <sodpub-output-dir>");
  process.exit(2);
}

const summary = await validateEvidencePackage(packageDir);
console.log(JSON.stringify(summary, null, 2));
process.exit(summary.valid ? 0 : 1);
