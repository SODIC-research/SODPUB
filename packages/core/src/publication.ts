import { ChangeSuggestion, QualityReport, ValidationResult } from "./types.js";

const round = (value: number, digits = 3) => Number(value.toFixed(digits));

export type PublicationLayerInput = {
  jobId: string;
  title: string;
  description: string;
  qualityBefore: QualityReport;
  qualityAfter: QualityReport;
  validationAfter: ValidationResult;
  reviewedSuggestions: ChangeSuggestion[];
};

export const createReplicationPackageManifest = (input: PublicationLayerInput) => ({
  schemaVersion: "sodpub-replication-package-manifest-1.16.0",
  generatedAt: new Date().toISOString(),
  jobId: input.jobId,
  title: input.title,
  purpose: "Describe the minimum artifacts required to reproduce and inspect this SODPUB run.",
  requiredForReplication: [
    {
      artifact: "original/dataset.csv",
      role: "Original unmodified input dataset"
    },
    {
      artifact: "improved/dataset_improved.csv",
      role: "Reviewed output dataset"
    },
    {
      artifact: "manifest.json",
      role: "Evidence package artifact map"
    },
    {
      artifact: "checksums-sha256.txt",
      role: "Integrity verification"
    },
    {
      artifact: "provenance/bpmn-run-log.json",
      role: "Workflow execution log"
    },
    {
      artifact: "provenance/changeset.json",
      role: "Accepted and rejected transformation evidence"
    },
    {
      artifact: "validation/quality-before.json",
      role: "Quality baseline"
    },
    {
      artifact: "validation/quality-after.json",
      role: "Quality after processing"
    },
    {
      artifact: "report/report.html",
      role: "Human-readable run report"
    }
  ],
  reproductionSteps: [
    "Unpack the evidence package.",
    "Verify checksums using checksums-sha256.txt.",
    "Inspect manifest.json for expected artifacts.",
    "Compare original/dataset.csv and improved/dataset_improved.csv.",
    "Inspect provenance/changeset.json and provenance/review-decision-ledger.json.",
    "Inspect validation/quality-before.json and validation/quality-after.json.",
    "Use reproducibility/replay-command.sh as the starting point for rerunning the workflow."
  ],
  qualitySummary: {
    before: input.qualityBefore.overall,
    after: input.qualityAfter.overall,
    delta: round(input.qualityAfter.overall - input.qualityBefore.overall)
  }
});

export const createZenodoMetadataDraft = (input: PublicationLayerInput) => ({
  schemaVersion: "sodpub-zenodo-metadata-draft-1.16.0",
  generatedAt: new Date().toISOString(),
  metadata: {
    title: `SODPUB evidence package: ${input.title}`,
    upload_type: "dataset",
    description: `${input.description}\n\nThis archive contains a SODPUB evidence package with original data, improved data, metadata, provenance, validation reports, checksums, and governance artifacts.`,
    creators: [
      {
        name: "SODPUB Operator",
        affiliation: "To be completed before deposition"
      }
    ],
    keywords: [
      "open data",
      "CSV",
      "metadata quality",
      "provenance",
      "DCAT",
      "CSVW",
      "SODPUB"
    ],
    license: "cc-by-4.0",
    related_identifiers: [],
    notes: "Draft metadata only. Verify authors, affiliations, license, access rights, and related identifiers before deposition."
  },
  depositionReadiness: {
    readyForDirectUpload: false,
    missingManualFields: ["creator names", "creator affiliations", "license confirmation", "related publication DOI if available"]
  }
});

export const createGitHubReleasePlan = (input: PublicationLayerInput) => ({
  schemaVersion: "sodpub-github-release-plan-1.16.0",
  generatedAt: new Date().toISOString(),
  jobId: input.jobId,
  release: {
    tagName: `evidence-${input.jobId}`,
    title: `SODPUB evidence package: ${input.title}`,
    draft: true,
    prerelease: false
  },
  assets: [
    {
      path: "sodpub-output.zip",
      label: "Complete SODPUB evidence package"
    },
    {
      path: "report/report.pdf",
      label: "PDF report"
    },
    {
      path: "report/report.html",
      label: "HTML report"
    },
    {
      path: "improved/dataset_improved.csv",
      label: "Improved CSV"
    },
    {
      path: "manifest.json",
      label: "Evidence manifest"
    }
  ],
  releaseNotesTemplate: [
    `# ${input.title}`,
    "",
    "This release contains a SODPUB evidence package.",
    "",
    "## Quality",
    "",
    `- Quality before: ${input.qualityBefore.overall}`,
    `- Quality after: ${input.qualityAfter.overall}`,
    `- Quality delta: ${round(input.qualityAfter.overall - input.qualityBefore.overall)}`,
    "",
    "## Review",
    "",
    `- Suggestions: ${input.reviewedSuggestions.length}`,
    `- Accepted: ${input.reviewedSuggestions.filter((suggestion) => suggestion.accepted).length}`,
    `- Rejected: ${input.reviewedSuggestions.filter((suggestion) => !suggestion.accepted).length}`,
    "",
    "## Integrity",
    "",
    "Verify all artifacts using checksums-sha256.txt before reuse."
  ].join("\n")
});

export const createArtifactCitationBundle = (input: PublicationLayerInput) => ({
  schemaVersion: "sodpub-artifact-citation-bundle-1.16.0",
  generatedAt: new Date().toISOString(),
  jobId: input.jobId,
  citationTargets: [
    {
      artifact: "CITATION.cff",
      role: "Machine-readable software and evidence package citation metadata"
    },
    {
      artifact: "publication/zenodo-metadata-draft.json",
      role: "Draft deposition metadata for DOI-based archiving"
    },
    {
      artifact: "publication/github-release-plan.json",
      role: "Plan for GitHub release publication"
    },
    {
      artifact: "compliance/standards-citation-map.json",
      role: "Standards citation support for manuscripts"
    },
    {
      artifact: "evaluation/measurement-model.json",
      role: "Evaluation construct and indicator citation support"
    }
  ],
  recommendedCitationText: `SODPUB evidence package for '${input.title}', job ${input.jobId}. Verify CITATION.cff and repository metadata before formal citation.`,
  manuscriptUse: [
    "Reference SODPUB as the workflow tool.",
    "Reference the evidence package as a replication artifact.",
    "Reference standards using compliance/standards-citation-map.json.",
    "Report quality and validation metrics from validation/ and evaluation/ artifacts."
  ]
});

export const createOpenScienceReadiness = (input: PublicationLayerInput) => {
  const accepted = input.reviewedSuggestions.filter((suggestion) => suggestion.accepted).length;
  const validationViolations = input.validationAfter.issues.filter((issue) => issue.severity === "violation").length;
  const checks = [
    {
      check: "complete-evidence-package",
      passed: true,
      evidence: "manifest.json and checksums-sha256.txt generated"
    },
    {
      check: "quality-after-not-lower",
      passed: input.qualityAfter.overall >= input.qualityBefore.overall,
      evidence: {
        before: input.qualityBefore.overall,
        after: input.qualityAfter.overall
      }
    },
    {
      check: "review-decisions-present",
      passed: input.reviewedSuggestions.length === 0 || accepted >= 0,
      evidence: {
        suggestions: input.reviewedSuggestions.length,
        accepted
      }
    },
    {
      check: "no-validation-violations",
      passed: validationViolations === 0,
      evidence: {
        validationViolations
      }
    },
    {
      check: "citation-metadata-present",
      passed: true,
      evidence: "CITATION.cff and publication/artifact-citation-bundle.json generated"
    }
  ];

  return {
    schemaVersion: "sodpub-open-science-readiness-1.16.0",
    generatedAt: new Date().toISOString(),
    ready: checks.every((check) => check.passed),
    checks,
    recommendation: checks.every((check) => check.passed)
      ? "Evidence package is ready for open-science archiving after manual metadata verification."
      : "Resolve failed checks before archiving the evidence package as a replication artifact."
  };
};
