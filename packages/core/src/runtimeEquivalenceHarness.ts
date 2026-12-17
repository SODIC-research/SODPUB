import { ChangeSuggestion, QualityReport, RunLogEntry, ValidationResult } from "./types.js";

export type RuntimeMode = "local-api" | "zeebe-dispatch" | "zeebe-runtime";

export type RuntimeEquivalenceSignatureInput = {
  jobId: string;
  runtimeMode: RuntimeMode;
  improvedCsvSha256?: string | null;
  manifestArtifactCount: number;
  qualityBefore: QualityReport;
  qualityAfter: QualityReport;
  validationAfter: ValidationResult;
  reviewedSuggestions: ChangeSuggestion[];
  runLog?: RunLogEntry[];
};

export type RuntimeEquivalenceSignature = {
  schemaVersion: string;
  generatedAt: string;
  jobId: string;
  runtimeMode: RuntimeMode;
  signature: {
    improvedCsvSha256: string | null;
    manifestArtifactCount: number;
    qualityBeforeOverall: number;
    qualityAfterOverall: number;
    qualityDelta: number;
    validationIssueCount: number;
    validationViolationCount: number;
    suggestionCount: number;
    acceptedSuggestionCount: number;
    rejectedSuggestionCount: number;
    normalizedRunLogStates: string[];
  };
};

const round = (value: number, digits = 3) => Number(value.toFixed(digits));

const normalizeRunLogStates = (runLog?: RunLogEntry[]) => {
  if (!runLog || runLog.length === 0) return ["not-captured"];
  return Array.from(new Set(runLog.map((entry) => entry.status ?? "unknown"))).sort();
};

export const createRuntimeEquivalenceHarness = () => ({
  schemaVersion: "sodpub-runtime-equivalence-harness-1.39.0",
  generatedAt: new Date().toISOString(),
  purpose: "Execute deterministic comparison between local API execution, Zeebe dispatch simulation, and future Zeebe runtime execution.",
  comparedDimensions: [
    "improved CSV checksum",
    "required evidence artifact coverage",
    "before/after quality scores",
    "validation issue counts",
    "accepted and rejected suggestions",
    "normalized run-log states"
  ],
  passRule: "A runtime is equivalent when all strict dimensions match and documented warnings are acceptable.",
  strictDimensions: [
    "improvedCsvSha256",
    "manifestArtifactCount",
    "qualityAfterOverall",
    "validationViolationCount",
    "acceptedSuggestionCount"
  ],
  warningDimensions: [
    "normalizedRunLogStates",
    "validationIssueCount"
  ]
});

export const createRuntimeEquivalenceSignature = (input: RuntimeEquivalenceSignatureInput): RuntimeEquivalenceSignature => {
  const acceptedSuggestionCount = input.reviewedSuggestions.filter((suggestion) => suggestion.accepted).length;
  const rejectedSuggestionCount = input.reviewedSuggestions.length - acceptedSuggestionCount;
  const validationViolationCount = input.validationAfter.issues.filter((issue) => issue.severity === "violation").length;

  return {
    schemaVersion: "sodpub-runtime-equivalence-signature-1.39.0",
    generatedAt: new Date().toISOString(),
    jobId: input.jobId,
    runtimeMode: input.runtimeMode,
    signature: {
      improvedCsvSha256: input.improvedCsvSha256 ?? null,
      manifestArtifactCount: input.manifestArtifactCount,
      qualityBeforeOverall: round(input.qualityBefore.overall),
      qualityAfterOverall: round(input.qualityAfter.overall),
      qualityDelta: round(input.qualityAfter.overall - input.qualityBefore.overall),
      validationIssueCount: input.validationAfter.issues.length,
      validationViolationCount,
      suggestionCount: input.reviewedSuggestions.length,
      acceptedSuggestionCount,
      rejectedSuggestionCount,
      normalizedRunLogStates: normalizeRunLogStates(input.runLog)
    }
  };
};

export const compareRuntimeEquivalenceSignatures = (local: RuntimeEquivalenceSignature, candidate: RuntimeEquivalenceSignature) => {
  const strictComparisons = [
    {
      dimension: "improvedCsvSha256",
      local: local.signature.improvedCsvSha256,
      candidate: candidate.signature.improvedCsvSha256,
      passed: local.signature.improvedCsvSha256 === candidate.signature.improvedCsvSha256
    },
    {
      dimension: "manifestArtifactCount",
      local: local.signature.manifestArtifactCount,
      candidate: candidate.signature.manifestArtifactCount,
      passed: local.signature.manifestArtifactCount === candidate.signature.manifestArtifactCount
    },
    {
      dimension: "qualityAfterOverall",
      local: local.signature.qualityAfterOverall,
      candidate: candidate.signature.qualityAfterOverall,
      passed: local.signature.qualityAfterOverall === candidate.signature.qualityAfterOverall
    },
    {
      dimension: "validationViolationCount",
      local: local.signature.validationViolationCount,
      candidate: candidate.signature.validationViolationCount,
      passed: local.signature.validationViolationCount === candidate.signature.validationViolationCount
    },
    {
      dimension: "acceptedSuggestionCount",
      local: local.signature.acceptedSuggestionCount,
      candidate: candidate.signature.acceptedSuggestionCount,
      passed: local.signature.acceptedSuggestionCount === candidate.signature.acceptedSuggestionCount
    }
  ];

  const warningComparisons = [
    {
      dimension: "validationIssueCount",
      local: local.signature.validationIssueCount,
      candidate: candidate.signature.validationIssueCount,
      passed: local.signature.validationIssueCount === candidate.signature.validationIssueCount
    },
    {
      dimension: "normalizedRunLogStates",
      local: local.signature.normalizedRunLogStates,
      candidate: candidate.signature.normalizedRunLogStates,
      passed: JSON.stringify(local.signature.normalizedRunLogStates) === JSON.stringify(candidate.signature.normalizedRunLogStates)
    }
  ];

  const passed = strictComparisons.every((comparison) => comparison.passed);
  const warnings = warningComparisons.filter((comparison) => !comparison.passed).map((comparison) => comparison.dimension);

  return {
    schemaVersion: "sodpub-runtime-equivalence-comparison-result-1.39.0",
    generatedAt: new Date().toISOString(),
    localRuntimeMode: local.runtimeMode,
    candidateRuntimeMode: candidate.runtimeMode,
    passed,
    strictComparisons,
    warningComparisons,
    warnings,
    decision: passed ? "equivalent" : "not-equivalent"
  };
};

export const createRuntimeEquivalenceDifferencePolicy = () => ({
  schemaVersion: "sodpub-runtime-equivalence-difference-policy-1.39.0",
  generatedAt: new Date().toISOString(),
  allowedRuntimeSpecificDifferences: [
    {
      dimension: "timestamps",
      rule: "Timestamps may differ across runtimes and are excluded from strict equivalence signatures."
    },
    {
      dimension: "workerEnvelopeMetadata",
      rule: "Zeebe task IDs, partition IDs, and retry counters may differ and should be represented as runtime-specific metadata."
    },
    {
      dimension: "normalizedRunLogStates",
      rule: "Run-log states may differ if they can be normalized to equivalent lifecycle semantics."
    }
  ],
  nonNegotiableDifferences: [
    "improved CSV checksum mismatch",
    "missing required evidence artifacts",
    "different accepted suggestion count",
    "different validation violation count",
    "lower quality score without documented reason"
  ]
});

export const createRuntimeEquivalenceExecutionPlan = () => ({
  schemaVersion: "sodpub-runtime-equivalence-execution-plan-1.39.0",
  generatedAt: new Date().toISOString(),
  steps: [
    {
      step: "create-local-signature",
      artifact: "testing/runtime-equivalence-signature-local.json"
    },
    {
      step: "create-zeebe-dispatch-signature",
      artifact: "testing/runtime-equivalence-signature-zeebe-dispatch.json"
    },
    {
      step: "compare-signatures",
      artifact: "testing/runtime-equivalence-comparison-result.json"
    },
    {
      step: "document-differences",
      artifact: "testing/runtime-equivalence-difference-policy.json"
    },
    {
      step: "only-then-enable-production-mutation-handlers",
      artifact: "orchestration/zeebe-runtime-equivalence-checkpoint.json"
    }
  ],
  requirement: "Zeebe production mutation handlers should remain guarded until this comparison passes on deterministic fixtures."
});

export const createRuntimeEquivalenceHarnessApiContract = () => ({
  schemaVersion: "sodpub-runtime-equivalence-harness-api-contract-1.39.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/runtime-equivalence/harness",
      purpose: "Read runtime equivalence harness artifacts, signatures, comparison result, difference policy, and execution plan."
    },
    {
      method: "POST",
      path: "/api/jobs/:jobId/runtime-equivalence/compare",
      purpose: "Recompute local and Zeebe-dispatch signatures from current evidence artifacts and write the comparison result."
    }
  ],
  security: "Runtime equivalence comparison requires data-steward or admin role when role enforcement is enabled."
});
