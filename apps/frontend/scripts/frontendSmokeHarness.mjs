import { readFile, readdir, writeFile, mkdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from 'node:url';

const rootDir = fileURLToPath(new URL("../../../", import.meta.url));
const frontendDir = path.join(rootDir, "apps", "frontend");
const distDir = path.join(frontendDir, "dist");
const srcDir = path.join(frontendDir, "src");
const outputDir = path.resolve(process.argv[2] ?? path.join(rootDir, "data", "frontend-smoke"));

const checks = [];

const add = (id, check, passed, detail, severity = "critical") => {
  checks.push({ id, check, passed, detail, severity });
};

const fileExists = async (filePath) => {
  try {
    const s = await stat(filePath);
    return s.isFile();
  } catch {
    return false;
  }
};

const dirExists = async (dirPath) => {
  try {
    const s = await stat(dirPath);
    return s.isDirectory();
  } catch {
    return false;
  }
};

const main = async () => {
  const indexPath = path.join(distDir, "index.html");
  const mainSourcePath = path.join(srcDir, "main.tsx");
  const stylePath = path.join(srcDir, "style.css");
  const assetsDir = path.join(distDir, "assets");

  const distPresent = await dirExists(distDir);
  add("FRONTEND-SMOKE-001", "dist directory exists", distPresent, distDir);

  const indexPresent = await fileExists(indexPath);
  add("FRONTEND-SMOKE-002", "dist/index.html exists", indexPresent, indexPath);

  const indexHtml = indexPresent ? await readFile(indexPath, "utf-8") : "";
  add("FRONTEND-SMOKE-003", "index references JavaScript bundle", /<script[^>]+src="\/assets\/[^"]+\.js"/.test(indexHtml), "built index.html contains a module script");
  add("FRONTEND-SMOKE-004", "index references CSS bundle", /<link[^>]+href="\/assets\/[^"]+\.css"/.test(indexHtml), "built index.html contains a stylesheet link");

  const assetsPresent = await dirExists(assetsDir);
  const assets = assetsPresent ? await readdir(assetsDir) : [];
  add("FRONTEND-SMOKE-005", "assets contain JavaScript bundle", assets.some((name) => name.endsWith(".js")), assets.join(", "));
  add("FRONTEND-SMOKE-006", "assets contain CSS bundle", assets.some((name) => name.endsWith(".css")), assets.join(", "));

  const mainPresent = await fileExists(mainSourcePath);
  add("FRONTEND-SMOKE-007", "src/main.tsx exists", mainPresent, mainSourcePath);
  const mainSource = mainPresent ? await readFile(mainSourcePath, "utf-8") : "";

  const requiredEndpointFragments = [
    "/api/jobs",
    "/suggestions",
    "/review",
    "/artifacts",
    "/data-dictionary",
    "/publication-metadata",
    "/approval",
    "/observability",
    "/frontend-readiness"
  ];

  for (const [index, endpoint] of requiredEndpointFragments.entries()) {
    add(
      `FRONTEND-SMOKE-${String(8 + index).padStart(3, "0")}`,
      `frontend source references API surface ${endpoint}`,
      mainSource.includes(endpoint),
      endpoint,
      "high"
    );
  }

  const requiredUiTerms = [
    "SODPUB",
    "Upload",
    "Review",
    "Quality",
    "Artifact",
    "Preview",
    "Steward",
    "Approval",
    "Runtime",
    "Connector"
  ];

  for (const [index, term] of requiredUiTerms.entries()) {
    add(
      `FRONTEND-SMOKE-${String(17 + index).padStart(3, "0")}`,
      `frontend source contains UI term ${term}`,
      mainSource.includes(term),
      term,
      "medium"
    );
  }

  const stylePresent = await fileExists(stylePath);
  add("FRONTEND-SMOKE-027", "src/style.css exists", stylePresent, stylePath);
  const styleSource = stylePresent ? await readFile(stylePath, "utf-8") : "";
  add("FRONTEND-SMOKE-028", "CSS includes responsive media query", /@media\s*\(/.test(styleSource), "responsive CSS media query present", "high");
  add("FRONTEND-SMOKE-029", "CSS includes focus styling", /:focus|focus-visible/.test(styleSource), "keyboard focus styling present", "high");

  const passed = checks.every((check) => check.passed);
  const coverage = {
    schemaVersion: "sodpub-frontend-smoke-coverage-result-1.85.0",
    generatedAt: new Date().toISOString(),
    coveredSurfaces: [
      "build-output",
      "asset-bundles",
      "job-lifecycle-ui-source",
      "review-ui-source",
      "preview-ui-source",
      "stewardship-ui-source",
      "approval-ui-source",
      "runtime-ui-source",
      "artifact-access-ui-source",
      "responsive-css",
      "focus-styling"
    ],
    uncoveredSurfaces: [
      "real browser rendering",
      "visual regression",
      "screen reader automation",
      "multi-browser compatibility"
    ]
  };

  const report = {
    schemaVersion: "sodpub-frontend-smoke-test-report-1.85.0",
    generatedAt: new Date().toISOString(),
    passed,
    summary: {
      total: checks.length,
      passed: checks.filter((check) => check.passed).length,
      failed: checks.filter((check) => !check.passed).length
    },
    checks
  };

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "frontend-smoke-test-report.json"), JSON.stringify(report, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "frontend-smoke-coverage.json"), JSON.stringify(coverage, null, 2), "utf-8");

  console.log(JSON.stringify(report, null, 2));
  if (!passed) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
