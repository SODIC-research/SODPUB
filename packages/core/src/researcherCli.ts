export const createCliCommandCatalog = () => ({
  schemaVersion: "sodpub-cli-command-catalog-1.51.0",
  generatedAt: new Date().toISOString(),
  commands: [
    {id:'process-dataset-evidence-profile',command:'node packages/core/dist/cli.js <dataset.csv> <data-directory> --evidence-profile dataset|full',purpose:'Select evidence breadth for a new standalone run. Dataset omits registered application/development references through lazy writers; full and absent retain the legacy full package. CSV rules/review/scoring/approval remain separate; actual runtime/output equivalence is unverified.'},
    {id:'archive-case-handoff',command:'node packages/core/dist/archivalCaseCli.js inspect|prepare --companion <case.json> --sha256 <external-companion-sha256> --zip <archive.zip> [--output <new-private-directory>]',purpose:'Check original archive receipts, every stored/deflated ZIP entry, exact inventory/CRC/hash and current software without API or preserved-code execution. Optional new private copy with original bytes and later inspect-prepared; not installation restore, workflow replay, semantic revalidation or proof of portal publication.'},
    {id:'inspect-modeling-template-adoption',command:'node packages/core/dist/modelingTemplateCli.js inspect --note <private-adoption.json> --sha256 <external-file-sha256>',purpose:'Read-only current-code reconstruction of a private modeling-input transition with exact embedded template bytes, explicit column/identity/ontology selection and retained target context. Original CSV/ontology, live eligibility, authenticity, model saving, assessment and approval remain separate.'},
    { id: 'inspect-portal-record-history', command: 'node packages/core/dist/portalRecordCli.js inspect --history <private-record-history.json> --sha256 <external-file-sha256>',
      purpose: 'Read-only complete portal-record selection-prefix inspection with external bytes/current software proofs. Original receipts/CSV, live target/remote state, RDF-isomorphism execution, authenticity, approval and actual publication remain separate. No API, mutation or preserved-code execution.' },
    {
      id: 'inspect-dataset-version-history',
      command: 'node packages/core/dist/datasetVersionCli.js inspect --history <private-version-history.json> --sha256 <external-file-sha256>',
      purpose: 'Read-only complete declared predecessor-history inspection with an external byte pin and current trusted software proofs. Check every fixed intent, prefix, snapshot and record hash. Does not inspect original CSV/complete ancestor histories, authenticate authors, contact API/portals, infer a latest release or grant approval.'
    },
    {
      id: 'inspect-authoring-adoption',
      command: 'node packages/core/dist/authoringTemplateCli.js inspect --note <private-adoption.json> --sha256 <external-note-sha256>',
      purpose: 'Read-only current-tool reconstruction of selected metadata/curated-mapping editor input from complete private template/adoption evidence. Verify exact embedded source bytes, externally pinned note, retained target context and unchanged inputs/software. No API, saving, semantic validation, approval, lineage or preserved-code execution.'
    },
    {
      id: 'replay-csv-change-comparison',
      command: 'node packages/core/dist/csvChangeCli.js replay --report <private-comparison.json> --revision <original-report-revision> --baseline-csv <original-baseline.csv> --candidate-csv <original-incoming.csv>',
      purpose: 'Read-only current-tool reproduction of a bounded original CSV change report. Verify source bytes, original exact-label/key selection and report identity, recheck inputs/software and report matched/different. No API, lineage, upload, approval or preserved-code execution.'
    },
    {
      id: 'inspect-csv-review-journal',
      command: 'node packages/core/dist/csvReviewJournalCli.js inspect --snapshot <private-journal.json> --snapshot-sha256 <external-pin> --csv <original-dataset.csv> --proposals <original-suggestions.json> [--submission <original-sealed-review-submission.json>]',
      purpose: 'Read-only complete private CSV review journal inspection outside the API. Check original UTF-8 file hashes, exact CSV/proposals, every page/request/hash-chain record, final nullable choices and compilation/dispatch bindings. Optional sealed receipt equality remains separate from current execution admission/completion. No restore, import, mutation, CSV application or preserved-code execution.'
    },
    {
      id: "inspect-rdf-bundle",
      command: "node packages/core/dist/composedRdfBundleCli.js <bundle.zip> [--receipt-sha256 <hash>] [--bundle-sha256 <hash>]",
      purpose: "Inspect a bounded historical RDF composition ZIP locally, without server access or extracting files. Check the fixed layout, CRC32, payload/receipt SHA-256 and optional external pins; report historical integrity, not current sources, authenticity or approval."
    },
    {
      id: "run-single",
      command: "node packages/core/dist/cli.js <dataset.csv> [dataDir]",
      npmShortcut: "npm run demo",
      purpose: "Run the full SODPUB pipeline for a single CSV dataset."
    },
    {
      id: "validate-package",
      command: "node packages/core/dist/validatePackage.js <sodpub-output-dir>",
      npmShortcut: "npm run validate:demo",
      purpose: "Validate required evidence artifacts and SHA-256 checksums."
    },
    {
      id: "batch-evaluate",
      command: "node packages/core/dist/batchEvaluate.js <dataset-directory> [output-directory]",
      npmShortcut: "npm run batch:evaluate",
      purpose: "Run SODPUB over multiple CSV datasets and create an evaluation summary."
    },
    {
      id: "doctor",
      command: "node packages/core/dist/doctor.js",
      npmShortcut: "npm run doctor",
      purpose: "Inspect local development readiness and print environment diagnostics."
    },
    {
      id: "build",
      command: "npm run build",
      npmShortcut: "npm run build",
      purpose: "Compile all workspaces."
    },
    {
      id: "test",
      command: "npm test",
      npmShortcut: "npm test",
      purpose: "Run all core unit tests."
    }
  ]
});

export const createResearcherCommandCookbook = () => ({
  schemaVersion: "sodpub-researcher-command-cookbook-1.51.0",
  generatedAt: new Date().toISOString(),
  recipes: [
    {
      id: "first-local-demo",
      title: "First local reproducibility run",
      commands: ["npm ci", "npm run build", "npm test", "npm run validate:demo"],
      expectedEvidence: ["data/demo/<jobId>/sodpub-output/manifest.json", "data/demo/<jobId>/sodpub-output/checksums-sha256.txt"]
    },
    {
      id: "validate-existing-package",
      title: "Validate an existing SODPUB output package",
      commands: ["npm run build -w @sodpub/core", "node packages/core/dist/validatePackage.js <sodpub-output-dir>"],
      expectedEvidence: ["valid=true", "checkedArtifacts>0", "verifiedChecksums>0"]
    },
    {
      id: "batch-dataset-comparison",
      title: "Run batch evaluation on a folder of CSV files",
      commands: ["npm run batch:evaluate"],
      expectedEvidence: ["data/batch-evaluation/batch-evaluation-summary.json", "data/batch-evaluation/batch-evaluation-summary.csv"]
    },
    {
      id: "api-documentation-check",
      title: "Check generated API documentation",
      commands: ["npm run start -w @sodpub/api", "curl http://localhost:8080/api/docs/openapi.json"],
      expectedEvidence: ["OpenAPI 3.1 JSON response"]
    }
  ]
});

export const createAutomationScriptIndex = () => ({
  schemaVersion: "sodpub-automation-script-index-1.51.0",
  generatedAt: new Date().toISOString(),
  scripts: [
    { script: "npm run dev", scope: "repository", purpose: "Start API and frontend after building core." },
    { script: "npm run build", scope: "repository", purpose: "Build core, API, worker, and frontend." },
    { script: "npm run check", scope: "repository", purpose: "Run TypeScript no-emit checks." },
    { script: "npm test", scope: "repository", purpose: "Build core and run all core tests." },
    { script: "npm run validate:demo", scope: "repository", purpose: "Create and validate deterministic demo evidence package." },
    { script: "npm run batch:evaluate", scope: "repository", purpose: "Run batch evaluation over example datasets." },
    { script: "npm run doctor", scope: "repository", purpose: "Print local readiness diagnostics." }
  ],
  maintenanceRule: "Every new npm script intended for external users should be represented in this index."
});

export const createEnvironmentDiagnosticsPlan = () => ({
  schemaVersion: "sodpub-environment-diagnostics-plan-1.51.0",
  generatedAt: new Date().toISOString(),
  checks: [
    { id: "node-version", command: "node --version", required: true, expected: ">=22.x recommended" },
    { id: "npm-version", command: "npm --version", required: true, expected: "available" },
    { id: "package-lock", command: "test -f package-lock.json", required: true, expected: "present" },
    { id: "core-dist", command: "test -d packages/core/dist", required: false, expected: "present after build" },
    { id: "example-datasets", command: "test -d examples/datasets", required: true, expected: "present" },
    { id: "docker-compose", command: "docker compose version", required: false, expected: "available for infrastructure scenarios" }
  ]
});

export const createPackageValidationCommandContract = () => ({
  schemaVersion: "sodpub-package-validation-command-contract-1.51.0",
  generatedAt: new Date().toISOString(),
  command: "node packages/core/dist/validatePackage.js <sodpub-output-dir>",
  input: {
    packageDir: "Directory containing manifest.json, checksums-sha256.txt, and all referenced artifacts."
  },
  output: {
    valid: "boolean",
    checkedArtifacts: "number",
    verifiedChecksums: "number",
    issues: "string[]"
  },
  exitCodes: [
    { code: 0, meaning: "package valid" },
    { code: 1, meaning: "package invalid" },
    { code: 2, meaning: "usage error" }
  ]
});

export const createBatchEvaluationCommandContract = () => ({
  schemaVersion: "sodpub-batch-evaluation-command-contract-1.51.0",
  generatedAt: new Date().toISOString(),
  command: "node packages/core/dist/batchEvaluate.js <dataset-directory> [output-directory]",
  input: {
    datasetDirectory: "Folder containing one or more CSV files.",
    outputDirectory: "Target directory for generated batch jobs and summary files."
  },
  outputFiles: [
    "batch-evaluation-summary.json",
    "batch-evaluation-summary.csv",
    "<jobId>/sodpub-output/manifest.json"
  ],
  rule: "Batch evaluation is deterministic for fixed input files and package version."
});

export const createCliOutputSchema = () => ({
  schemaVersion: "sodpub-cli-output-schema-1.51.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    {
      commandId: "inspect-rdf-bundle",
      stdout: { schemaVersion: "sodpub-composed-rdf-bundle-inspection-1", bundleVersion: "sodpub-composed-rdf-bundle-1", bytes: "number", bundleSha256: "string", manifestSha256: "string", jobId: "string", entry: "object", files: "array", verification: "object" }
    },
    {
      commandId: "run-single",
      stdout: { jobId: "string", packagePath: "string" }
    },
    {
      commandId: "validate-package",
      stdout: { valid: "boolean", packageDir: "string", checkedArtifacts: "number", verifiedChecksums: "number", issues: "string[]" }
    },
    {
      commandId: "batch-evaluate",
      stdout: { schemaVersion: "string", runCount: "number", runs: "array" }
    },
    {
      commandId: "doctor",
      stdout: { schemaVersion: "string", passed: "boolean", checks: "array" }
    }
  ]
});

export const createCommandReadinessGate = () => {
  const catalog = createCliCommandCatalog();
  const required = ["run-single", "validate-package", "batch-evaluate", "doctor", "build", "test"];
  const commandIds = catalog.commands.map((command) => command.id);
  const checks = required.map((id) => ({ check: `command-${id}-documented`, passed: commandIds.includes(id) }));
  return {
    schemaVersion: "sodpub-command-readiness-gate-1.51.0",
    generatedAt: new Date().toISOString(),
    passed: checks.every((check) => check.passed),
    checks
  };
};

export const createCliApiContract = () => ({
  schemaVersion: "sodpub-cli-api-contract-1.51.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/cli/commands",
      purpose: "Read CLI command catalog, researcher cookbook, automation script index, diagnostics plan, command contracts, output schemas, and readiness gate."
    }
  ]
});
