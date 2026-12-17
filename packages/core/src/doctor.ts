import { access, readFile } from "node:fs/promises";
import { constants } from "node:fs";
import { createEnvironmentDiagnosticsPlan } from "./researcherCli.js";

const exists = async (path: string) => {
  try {
    await access(path, constants.F_OK);
    return true;
  } catch {
    return false;
  }
};

const readPackageVersion = async () => {
  try {
    const raw = await readFile("package.json", "utf-8");
    return JSON.parse(raw).version ?? null;
  } catch {
    return null;
  }
};

const plan = createEnvironmentDiagnosticsPlan();
const checks = [
  {
    id: "node-version",
    passed: Number(process.versions.node.split(".")[0]) >= 22,
    observed: process.versions.node,
    required: true
  },
  {
    id: "package-json",
    passed: await exists("package.json"),
    observed: await readPackageVersion(),
    required: true
  },
  {
    id: "package-lock",
    passed: await exists("package-lock.json"),
    observed: await exists("package-lock.json") ? "present" : "missing",
    required: true
  },
  {
    id: "examples-datasets",
    passed: await exists("examples/datasets"),
    observed: await exists("examples/datasets") ? "present" : "missing",
    required: true
  },
  {
    id: "core-dist",
    passed: await exists("packages/core/dist"),
    observed: await exists("packages/core/dist") ? "present" : "missing; run npm run build",
    required: false
  },
  {
    id: "api-package",
    passed: await exists("services/api/package.json"),
    observed: await exists("services/api/package.json") ? "present" : "missing",
    required: true
  },
  {
    id: "frontend-package",
    passed: await exists("apps/frontend/package.json"),
    observed: await exists("apps/frontend/package.json") ? "present" : "missing",
    required: true
  }
];

const requiredPassed = checks.filter((check) => check.required).every((check) => check.passed);
const result = {
  schemaVersion: "sodpub-doctor-result-1.51.0",
  generatedAt: new Date().toISOString(),
  passed: requiredPassed,
  recommendedNextCommand: requiredPassed ? "npm run validate:demo" : "npm ci",
  diagnosticsPlan: plan,
  checks
};

console.log(JSON.stringify(result, null, 2));
process.exit(requiredPassed ? 0 : 1);
