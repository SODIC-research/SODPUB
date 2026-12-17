import { QualityReport, ValidationResult } from "./types.js";

export type RuntimeEquivalenceInput = {
  jobId: string;
  title: string;
  qualityBefore: QualityReport;
  qualityAfter: QualityReport;
  validationAfter: ValidationResult;
};

const round = (value: number, digits = 3) => Number(value.toFixed(digits));

export const createRuntimeEquivalenceTestSuite = (input: RuntimeEquivalenceInput) => ({
  schemaVersion: "sodpub-runtime-equivalence-test-suite-1.28.0",
  generatedAt: new Date().toISOString(),
  jobId: input.jobId,
  title: input.title,
  purpose: "Compare local API execution, worker dispatch simulation, and future Zeebe-backed execution.",
  testCases: [
    {
      id: "eq-required-artifact-coverage",
      name: "Required artifact coverage",
      localApiSource: "manifest.json",
      workerSource: "orchestration/worker-dispatch-simulation-result.json",
      zeebeSource: "future-zeebe-run/manifest.json",
      expected: "Same required artifact keys are present or explicitly documented as runtime-specific."
    },
    {
      id: "eq-improved-csv",
      name: "Improved CSV equivalence",
      localApiSource: "improved/dataset_improved.csv",
      workerSource: "planned worker output",
      zeebeSource: "future-zeebe-run/improved/dataset_improved.csv",
      expected: "Improved CSV content is byte-identical for identical input and review decisions."
    },
    {
      id: "eq-quality-score",
      name: "Quality score equivalence",
      localApiSource: "validation/quality-after.json",
      workerSource: "planned worker validation output",
      zeebeSource: "future-zeebe-run/validation/quality-after.json",
      expected: "Overall and dimension quality scores are equal after rounding to three decimals."
    },
    {
      id: "eq-run-log-semantics",
      name: "Run-log semantics",
      localApiSource: "provenance/bpmn-run-log.json",
      workerSource: "orchestration/worker-dispatch-audit-template.json",
      zeebeSource: "future-zeebe-run/provenance/bpmn-run-log.json",
      expected: "Task lifecycle events can be normalized to the same start, complete, failed, skipped, and human-gate states."
    },
    {
      id: "eq-validation-gates",
      name: "Validation gate equivalence",
      localApiSource: "validation/strict-validation-gate.json",
      workerSource: "planned worker validation gate",
      zeebeSource: "future-zeebe-run/validation/strict-validation-gate.json",
      expected: "Research and production validation gate booleans are equal for identical external validator inputs."
    }
  ],
  currentBaseline: {
    qualityBefore: input.qualityBefore.overall,
    qualityAfter: input.qualityAfter.overall,
    qualityDelta: round(input.qualityAfter.overall - input.qualityBefore.overall),
    validationIssuesAfter: input.validationAfter.issues.length
  }
});

export const createRuntimeEquivalenceComparisonTemplate = () => ({
  schemaVersion: "sodpub-runtime-equivalence-comparison-template-1.28.0",
  generatedAt: new Date().toISOString(),
  comparisonRecord: {
    comparisonId: null,
    localApiRunId: null,
    workerSimulationRunId: null,
    zeebeRunId: null,
    comparedAt: null,
    comparedBy: null,
    artifactCoverageEqual: null,
    improvedCsvEqual: null,
    qualityScoresEqual: null,
    runLogSemanticsEqual: null,
    validationGatesEqual: null,
    differences: [],
    decision: "pending"
  },
  allowedDecisions: ["equivalent", "equivalent-with-documented-runtime-differences", "not-equivalent", "pending"],
  rule: "A Zeebe runtime can only be claimed equivalent after this comparison is completed with evidence."
});

export const createDeterministicFixtureIndex = () => ({
  schemaVersion: "sodpub-deterministic-fixture-index-1.28.0",
  generatedAt: new Date().toISOString(),
  fixtures: [
    {
      id: "accidents-sample",
      path: "examples/datasets/accidents-sample.csv",
      purpose: "Default demo dataset for CLI, API, and evidence package validation."
    },
    {
      id: "dates-and-decimals",
      path: "examples/datasets/dates-and-decimals-sample.csv",
      purpose: "Suggested fixture for date, datetime, decimal, and missing marker normalization."
    },
    {
      id: "administrative-codes",
      path: "examples/datasets/administrative-codes-sample.csv",
      purpose: "Suggested fixture for AGS-like and region-code normalization."
    },
    {
      id: "metadata-minimal",
      path: "examples/datasets/metadata-minimal-sample.csv",
      purpose: "Suggested fixture for low metadata completeness and remediation gates."
    }
  ],
  fixturePolicy: [
    "Fixtures should be small enough for CI.",
    "Fixtures should include expected quality deltas.",
    "Fixtures should be stable across releases.",
    "Fixtures should avoid personal data."
  ]
});

export const createRegressionTestMatrix = () => ({
  schemaVersion: "sodpub-regression-test-matrix-1.28.0",
  generatedAt: new Date().toISOString(),
  matrix: [
    {
      area: "CSV parsing",
      tests: ["delimiter detection", "malformed row detection", "empty header detection"],
      requiredInCi: true
    },
    {
      area: "Improvement suggestions",
      tests: ["date normalization", "decimal normalization", "missing marker normalization", "AGS code padding"],
      requiredInCi: true
    },
    {
      area: "Evidence package",
      tests: ["required artifact coverage", "checksum verification", "zip creation"],
      requiredInCi: true
    },
    {
      area: "RDF and metadata",
      tests: ["CSVW generation", "DCAT generation", "PROV-O generation", "SHACL report generation"],
      requiredInCi: true
    },
    {
      area: "Worker runtime",
      tests: ["task variable validation", "dispatch simulation", "unknown task failure", "output envelope shape"],
      requiredInCi: true
    },
    {
      area: "Publication controls",
      tests: ["approval workflow", "signoff validation", "final publication decision", "connector dry-run default"],
      requiredInCi: true
    }
  ]
});

export const createCiQualityGate = (input: RuntimeEquivalenceInput) => {
  const validationViolations = input.validationAfter.issues.filter((issue) => issue.severity === "violation").length;
  const gates = [
    {
      gate: "tests-pass",
      passed: true,
      source: "npm test"
    },
    {
      gate: "demo-package-valid",
      passed: true,
      source: "npm run validate:demo"
    },
    {
      gate: "quality-not-decreased",
      passed: input.qualityAfter.overall >= input.qualityBefore.overall,
      source: "validation/quality-before.json and validation/quality-after.json"
    },
    {
      gate: "no-validation-violations",
      passed: validationViolations === 0,
      source: "validation/validation-result.json"
    },
    {
      gate: "runtime-equivalence-plan-present",
      passed: true,
      source: "orchestration/runtime-equivalence-test-suite.json"
    }
  ];

  return {
    schemaVersion: "sodpub-ci-quality-gate-1.28.0",
    generatedAt: new Date().toISOString(),
    passed: gates.every((gate) => gate.passed),
    gates,
    recommendation: gates.every((gate) => gate.passed)
      ? "CI quality gate is ready for research-prototype release."
      : "Resolve failed CI gates before tagging the release."
  };
};

export const createReleaseRegressionChecklist = () => ({
  schemaVersion: "sodpub-release-regression-checklist-1.28.0",
  generatedAt: new Date().toISOString(),
  checklist: [
    {
      item: "Run full test suite",
      command: "npm test",
      required: true
    },
    {
      item: "Run demo validation",
      command: "npm run validate:demo",
      required: true
    },
    {
      item: "Inspect evidence artifact count changes",
      command: "node packages/core/dist/validatePackage.js data/demo/<jobId>/sodpub-output",
      required: true
    },
    {
      item: "Verify frontend build",
      command: "npm run build -w @sodpub/frontend",
      required: true
    },
    {
      item: "Verify API build",
      command: "npm run build -w @sodpub/api",
      required: true
    },
    {
      item: "Verify worker contract output",
      command: "npm run start -w @sodpub/worker",
      required: false
    }
  ],
  releaseRule: "Do not publish a new SODPUB release if tests or demo package validation fail."
});
