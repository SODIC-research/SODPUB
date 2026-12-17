export const createArtifactAccessPolicy = () => ({
  schemaVersion: "sodpub-artifact-access-policy-1.29.0",
  generatedAt: new Date().toISOString(),
  accessModel: {
    defaultVisibility: "operator-only",
    publicReleaseRequires: ["final-publication-decision-ready", "license-reviewed", "privacy-risk-not-high", "checksum-verification"],
    authentication: "Required when SODPUB_AUTH_TOKEN is configured.",
    authorization: "Mutating or publication-related endpoints require role checks. Read-only artifact access should be restricted in shared deployments."
  },
  artifactClasses: [
    {
      class: "public-after-release",
      examples: ["improved/dataset_improved.csv", "metadata/dcat.ttl", "metadata/dcat-ap-de.ttl", "report/report.html"],
      requirement: "Can be published after approval and privacy checks."
    },
    {
      class: "audit-only",
      examples: ["provenance/review-decision-ledger.json", "approval/signoff-ledger.json", "provenance/bpmn-run-log.json"],
      requirement: "Should remain available to operators and auditors, but not necessarily to public catalog users."
    },
    {
      class: "security-sensitive",
      examples: ["security/api-security-policy.json", "deployment/environment-variable-matrix.json", "connectors/connector-health-checklist.json"],
      requirement: "Review before public release because deployment details may reveal operational assumptions."
    },
    {
      class: "integrity",
      examples: ["manifest.json", "checksums-sha256.txt", "validation/evidence-validation-report.json"],
      requirement: "Use for reproducibility and package verification."
    }
  ]
});

export const createArtifactDownloadIndex = () => ({
  schemaVersion: "sodpub-artifact-download-index-1.29.0",
  generatedAt: new Date().toISOString(),
  downloads: [
    {
      id: "original-csv",
      label: "Original CSV",
      path: "original/dataset.csv",
      mediaType: "text/csv",
      visibility: "audit-only"
    },
    {
      id: "improved-csv",
      label: "Improved CSV",
      path: "improved/dataset_improved.csv",
      mediaType: "text/csv",
      visibility: "public-after-release"
    },
    {
      id: "dcat",
      label: "DCAT metadata",
      path: "metadata/dcat.ttl",
      mediaType: "text/turtle",
      visibility: "public-after-release"
    },
    {
      id: "dcat-ap-de",
      label: "DCAT-AP.de-oriented metadata",
      path: "metadata/dcat-ap-de.ttl",
      mediaType: "text/turtle",
      visibility: "public-after-release"
    },
    {
      id: "prov-o",
      label: "PROV-O provenance",
      path: "provenance/prov-o.ttl",
      mediaType: "text/turtle",
      visibility: "public-after-release"
    },
    {
      id: "html-report",
      label: "HTML report",
      path: "report/report.html",
      mediaType: "text/html",
      visibility: "public-after-release"
    },
    {
      id: "pdf-report",
      label: "PDF report",
      path: "report/report.pdf",
      mediaType: "application/pdf",
      visibility: "public-after-release"
    },
    {
      id: "manifest",
      label: "Evidence manifest",
      path: "manifest.json",
      mediaType: "application/json",
      visibility: "integrity"
    },
    {
      id: "checksums",
      label: "SHA-256 checksums",
      path: "checksums-sha256.txt",
      mediaType: "text/plain",
      visibility: "integrity"
    },
    {
      id: "full-package",
      label: "Full evidence package",
      path: "../sodpub-output.zip",
      mediaType: "application/zip",
      visibility: "operator-only"
    }
  ],
  queryRule: "Download endpoints should resolve downloads by id or by safe relative path."
});

export const createSafeArtifactPathPolicy = () => ({
  schemaVersion: "sodpub-safe-artifact-path-policy-1.29.0",
  generatedAt: new Date().toISOString(),
  rules: [
    {
      rule: "relative-path-only",
      requirement: "Artifact paths must be relative references, never absolute paths."
    },
    {
      rule: "no-traversal",
      requirement: "Artifact paths must not contain path traversal segments such as ../ except the explicitly controlled full-package path."
    },
    {
      rule: "job-boundary",
      requirement: "Resolved artifact paths must remain inside the job evidence directory or point to the single package archive."
    },
    {
      rule: "manifest-backed",
      requirement: "Public artifact access should be backed by manifest artifacts or the explicit download index."
    },
    {
      rule: "audit-event",
      requirement: "Artifact downloads in shared deployments should be logged as audit events."
    }
  ],
  allowedPackageArchiveReference: "../sodpub-output.zip"
});

export const createArtifactBundleCatalog = () => ({
  schemaVersion: "sodpub-artifact-bundle-catalog-1.29.0",
  generatedAt: new Date().toISOString(),
  bundles: [
    {
      id: "data-and-metadata",
      label: "Data and metadata",
      artifacts: ["improved/dataset_improved.csv", "metadata/csvw-metadata.json", "metadata/dcat.ttl", "metadata/dcat-ap-de.ttl"]
    },
    {
      id: "provenance-and-validation",
      label: "Provenance and validation",
      artifacts: ["provenance/prov-o.ttl", "provenance/changeset.json", "validation/quality-before.json", "validation/quality-after.json", "validation/shacl-report.ttl"]
    },
    {
      id: "approval-and-publication",
      label: "Approval and publication",
      artifacts: ["approval/final-publication-decision.json", "approval/signoff-ledger.json", "publication/open-science-readiness.json", "release/publication-decision-record.json"]
    },
    {
      id: "runtime-and-worker",
      label: "Runtime and worker evidence",
      artifacts: ["orchestration/runtime-execution-mode.json", "orchestration/worker-dispatcher-contract.json", "testing/runtime-equivalence-test-suite.json"]
    },
    {
      id: "complete-package",
      label: "Complete package archive",
      artifacts: ["../sodpub-output.zip"]
    }
  ]
});

export const createArtifactCitationIndex = () => ({
  schemaVersion: "sodpub-artifact-citation-index-1.29.0",
  generatedAt: new Date().toISOString(),
  citationTargets: [
    {
      artifact: "CITATION.cff",
      use: "Cite the software and evidence package."
    },
    {
      artifact: "publication/artifact-citation-bundle.json",
      use: "Identify citation targets for manuscripts."
    },
    {
      artifact: "testing/runtime-equivalence-test-suite.json",
      use: "Support runtime-equivalence claims."
    },
    {
      artifact: "validation/quality-delta.json",
      use: "Report quality improvement claims."
    },
    {
      artifact: "provenance/prov-o.ttl",
      use: "Support provenance and auditability claims."
    }
  ]
});

export const createArtifactAccessApiContract = () => ({
  schemaVersion: "sodpub-artifact-access-api-contract-1.29.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/artifacts/access",
      purpose: "Read artifact access policy, download index, bundle catalog, citation index, and safe path policy."
    },
    {
      method: "GET",
      path: "/api/jobs/:jobId/artifacts/file?path=<relativePath>",
      purpose: "Download a single safe artifact path from the evidence package."
    },
    {
      method: "GET",
      path: "/api/jobs/:jobId/artifacts/download/:downloadId",
      purpose: "Download a known artifact from the artifact download index."
    }
  ],
  security: "Artifact downloads require normal API authentication when SODPUB_AUTH_TOKEN is configured."
});
