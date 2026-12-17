export type ResearchRepositoryDepositInput = {
  jobId: string;
  title: string;
  description?: string;
  version: string;
  license?: string | null;
  publisher?: string | null;
  releaseReady?: boolean | null;
  publicReleaseZip?: string;
};

const normalizeKeyword = (value: string) => value.trim().toLowerCase().replace(/\s+/g, "-");

export const createResearchRepositoryDepositPlan = (input: ResearchRepositoryDepositInput) => ({
  schemaVersion: "sodpub-research-repository-deposit-plan-1.56.0",
  generatedAt: new Date().toISOString(),
  jobId: input.jobId,
  targetRepositories: [
    {
      repository: "Zenodo",
      role: "DOI-backed software and data deposit",
      requiredFiles: ["release/public-release.zip", "sodpub-output.zip", "CITATION.cff", "README.md"],
      metadataArtifact: "deposit/zenodo-metadata.json"
    },
    {
      repository: "GitHub Releases",
      role: "versioned source-code and release-note distribution",
      requiredFiles: ["source archive", "CHANGELOG.md"],
      metadataArtifact: "deposit/github-release-draft.md"
    },
    {
      repository: "institutional repository",
      role: "long-term dissertation and institutional reproducibility archive",
      requiredFiles: ["full evidence package", "public release bundle", "software availability statement"],
      metadataArtifact: "deposit/software-availability-statement.md"
    }
  ],
  recommendedOrder: [
    "validate full evidence package",
    "check public release readiness gate",
    "create GitHub release tag",
    "mint DOI through Zenodo or institutional repository",
    "update citation metadata with DOI after minting"
  ],
  limitation: "DOI minting cannot be completed offline. This plan prepares metadata and checks required for a later repository deposit."
});

export const createZenodoMetadata = (input: ResearchRepositoryDepositInput) => ({
  schemaVersion: "sodpub-zenodo-metadata-1.56.0",
  metadata: {
    title: input.title,
    upload_type: "dataset",
    description: input.description || "SODPUB-generated public release bundle and reproducibility evidence package.",
    creators: [
      {
        name: input.publisher || "SODPUB contributors"
      }
    ],
    version: input.version,
    license: input.license || "license-needed-before-publication",
    keywords: ["open-data", "csv", "metadata", "dcat", "provenance", "reproducibility"].map(normalizeKeyword),
    related_identifiers: [
      {
        relation: "isSupplementTo",
        identifier: "full SODPUB evidence package",
        scheme: "other"
      }
    ],
    notes: "Generated metadata draft. Review authors, affiliation, license, funding, and DOI relation before deposit."
  }
});

export const createCodeMetaMetadata = (input: ResearchRepositoryDepositInput) => ({
  "@context": "https://doi.org/10.5063/schema/codemeta-2.0",
  "@type": "SoftwareSourceCode",
  name: "SODPUB",
  version: input.version,
  description: "Semantic Open Data Publishing framework for CSV improvement, metadata generation, BPMN-oriented evidence, provenance, validation, and public release packaging.",
  codeRepository: "https://github.com/SODIC-research/SODPUB",
  programmingLanguage: ["TypeScript", "JavaScript"],
  runtimePlatform: "Node.js 22.x",
  license: input.license || "NOASSERTION",
  applicationCategory: "Research Software",
  keywords: ["open data", "CSV", "DCAT", "provenance", "BPMN", "reproducibility"],
  generatedAt: new Date().toISOString()
});

export const createGithubReleaseDraft = (input: ResearchRepositoryDepositInput) => `# SODPUB ${input.version}

## Release focus

This release prepares SODPUB-generated evidence and public release artifacts for scientific reuse.

## Included release artifacts

- Full source code archive
- Public release bundle: \`${input.publicReleaseZip || "release/public-release.zip"}\`
- Evidence package with manifest and checksums
- OpenAPI documentation
- CLI and developer documentation
- Evaluation export and dashboard artifacts

## Validation checklist

- [ ] \`npm run build\`
- [ ] \`npm test\`
- [ ] \`npm run doctor\`
- [ ] \`npm run validate:demo\`
- [ ] Public release readiness gate checked
- [ ] Privacy review state checked
- [ ] License verified
- [ ] DOI metadata reviewed

## Known limitations

Repository deposit metadata must be reviewed before DOI minting. Automatic SODPUB metadata is a draft and does not replace institutional publication approval.
`;

export const createSoftwareAvailabilityStatement = (input: ResearchRepositoryDepositInput) => `# Software Availability Statement

SODPUB version ${input.version} is intended to be archived as research software together with the evidence package and public release bundle.

The source code should be deposited in a versioned repository release. The release should include the exact commit, package lock file, build instructions, test instructions, and citation metadata.

Recommended verification commands:

\`\`\`bash
npm ci
npm run build
npm test
npm run doctor
npm run validate:demo
\`\`\`

The generated OpenAPI documentation and CLI command catalog should be included in the evidence package.
`;

export const createDataAvailabilityStatement = (input: ResearchRepositoryDepositInput) => `# Data Availability Statement

The publication dataset for this SODPUB run is prepared as:

\`${input.publicReleaseZip || "release/public-release.zip"}\`

The full evidence package contains the original CSV, improved CSV, redaction evidence, metadata, validation results, provenance, checksums, and public release bundle.

Publication status: ${input.releaseReady ? "ready according to the public release readiness gate" : "not yet ready according to at least one readiness gate"}.

The public release bundle should be published only after license, privacy, and organizational approval have been confirmed.
`;

export const createOpenScienceComplianceChecklist = (input: ResearchRepositoryDepositInput) => ({
  schemaVersion: "sodpub-open-science-compliance-checklist-1.56.0",
  generatedAt: new Date().toISOString(),
  checks: [
    { check: "source-code-versioned", required: true, passed: true, evidence: "Git repository and release tag" },
    { check: "license-present", required: true, passed: Boolean(input.license), evidence: input.license || null },
    { check: "reproducibility-package-present", required: true, passed: true, evidence: "manifest.json and checksums-sha256.txt" },
    { check: "public-release-bundle-present", required: true, passed: true, evidence: input.publicReleaseZip || "release/public-release.zip" },
    { check: "metadata-present", required: true, passed: true, evidence: "DCAT, DCAT-AP.de, Data Package, Zenodo metadata draft" },
    { check: "privacy-state-reviewed", required: true, passed: input.releaseReady === true, evidence: "public release readiness gate" },
    { check: "doi-ready-metadata-present", required: false, passed: true, evidence: "deposit/zenodo-metadata.json" }
  ]
});

export const createReleaseArtifactInventory = (input: ResearchRepositoryDepositInput) => ({
  schemaVersion: "sodpub-release-artifact-inventory-1.56.0",
  generatedAt: new Date().toISOString(),
  artifacts: [
    { path: "release/public-release.zip", type: "public-release-bundle", includeInDeposit: true },
    { path: "sodpub-output.zip", type: "full-evidence-package", includeInDeposit: true },
    { path: "CITATION.cff", type: "citation-metadata", includeInDeposit: true },
    { path: "api/openapi.json", type: "api-documentation", includeInDeposit: true },
    { path: "deposit/zenodo-metadata.json", type: "repository-metadata", includeInDeposit: true },
    { path: "deposit/codemeta.json", type: "software-metadata", includeInDeposit: true },
    { path: "deposit/software-availability-statement.md", type: "availability-statement", includeInDeposit: true },
    { path: "deposit/data-availability-statement.md", type: "availability-statement", includeInDeposit: true }
  ],
  version: input.version
});

export const createDepositReadinessGate = (input: ResearchRepositoryDepositInput) => {
  const checks = [
    { check: "public-release-ready", passed: input.releaseReady === true, observed: input.releaseReady ?? null },
    { check: "license-present", passed: Boolean(input.license), observed: input.license ?? null },
    { check: "version-present", passed: Boolean(input.version), observed: input.version },
    { check: "title-present", passed: Boolean(input.title), observed: input.title },
    { check: "repository-metadata-prepared", passed: true, observed: "zenodo-metadata and codemeta" },
    { check: "availability-statements-prepared", passed: true, observed: "software and data availability statements" }
  ];

  return {
    schemaVersion: "sodpub-deposit-readiness-gate-1.56.0",
    generatedAt: new Date().toISOString(),
    ready: checks.every((check) => check.passed),
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "ready-for-repository-deposit" : "not-ready-for-repository-deposit"
  };
};

export const createDepositApiContract = () => ({
  schemaVersion: "sodpub-deposit-api-contract-1.56.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/deposit",
      purpose: "Read repository deposit plan, Zenodo metadata, CodeMeta metadata, release draft, availability statements, open science checklist, artifact inventory, readiness gate, and API contract."
    }
  ]
});
