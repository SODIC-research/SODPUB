import { ValidationResult } from "./types.js";

export const createSecurityThreatModel = () => ({
  schemaVersion: "sodpub-security-threat-model-1.14.0",
  generatedAt: new Date().toISOString(),
  scope: "SODPUB local and deployed CSV improvement workflow",
  assumptions: [
    "The evidence package is the canonical scientific artifact.",
    "External connectors are optional and must fail safely.",
    "Human review is required for semantic or privacy-sensitive decisions.",
    "Uploaded CSV files are untrusted input."
  ],
  threats: [
    {
      id: "T1",
      category: "untrusted-input",
      threat: "Malformed or malicious CSV input causes parser confusion or downstream artifact corruption.",
      impact: "incorrect evidence package, failed publication, or misleading metadata",
      mitigation: ["strict parsing", "original-file preservation", "validation reports", "safe artifact paths"]
    },
    {
      id: "T2",
      category: "path-traversal",
      threat: "Artifact lookup or manifest paths reference files outside the job directory.",
      impact: "unauthorized file exposure",
      mitigation: ["safe relative path checks", "job-directory boundary checks", "manifest validation"]
    },
    {
      id: "T3",
      category: "connector-secrets",
      threat: "CKAN, S3, Neo4j, PostgreSQL, or RDF store credentials are exposed.",
      impact: "remote system compromise or unauthorized publication",
      mitigation: ["environment-only secrets", "no credentials in evidence package", "dry-run defaults", "least-privilege service accounts"]
    },
    {
      id: "T4",
      category: "publication-error",
      threat: "A connector publishes an unreviewed or privacy-sensitive dataset.",
      impact: "incorrect or unlawful open-data publication",
      mitigation: ["publication gates", "privacy review artifacts", "dry-run defaults", "explicit publish flags"]
    },
    {
      id: "T5",
      category: "evidence-tampering",
      threat: "Generated evidence artifacts are modified after package generation.",
      impact: "loss of reproducibility and audit trust",
      mitigation: ["SHA-256 checksums", "package validation", "immutable release archive"]
    }
  ]
});

export const createApiSecurityPolicy = () => ({
  schemaVersion: "sodpub-api-security-policy-1.14.0",
  generatedAt: new Date().toISOString(),
  recommendations: [
    {
      control: "authentication",
      status: "required-for-production",
      recommendation: "Protect API routes with institutional SSO, reverse proxy authentication, or token-based service access."
    },
    {
      control: "authorization",
      status: "required-for-production",
      recommendation: "Restrict upload, review, export, and connector publish actions by role."
    },
    {
      control: "rate-limiting",
      status: "recommended",
      recommendation: "Limit upload and connector endpoints to prevent accidental overload."
    },
    {
      control: "file-size-limits",
      status: "required",
      recommendation: "Set deployment-specific CSV upload size limits and reject unexpectedly large files."
    },
    {
      control: "content-type-checks",
      status: "required",
      recommendation: "Accept only CSV-like uploads for dataset processing endpoints."
    },
    {
      control: "connector-dry-run-default",
      status: "implemented",
      recommendation: "Keep CKAN and RDF store connector calls in dry-run mode unless explicitly requested."
    }
  ],
  productionDefault: {
    publicFrontend: true,
    publicApi: false,
    connectorPublishWithoutReview: false,
    exposeEvidencePackagesPublicly: "operator-decision"
  }
});

export const createSecretsConfigurationChecklist = () => ({
  schemaVersion: "sodpub-secrets-configuration-checklist-1.14.0",
  generatedAt: new Date().toISOString(),
  secrets: [
    {
      name: "CKAN_API_KEY",
      purpose: "Optional CKAN Action API publication",
      requiredFor: "real CKAN publication",
      storage: "environment variable or deployment secret",
      mustNotAppearInEvidencePackage: true
    },
    {
      name: "S3_SECRET_ACCESS_KEY",
      purpose: "Optional object storage export",
      requiredFor: "real S3-compatible object storage export",
      storage: "environment variable or deployment secret",
      mustNotAppearInEvidencePackage: true
    },
    {
      name: "NEO4J_PASSWORD",
      purpose: "Optional Neo4j import",
      requiredFor: "real Neo4j graph import",
      storage: "environment variable or deployment secret",
      mustNotAppearInEvidencePackage: true
    },
    {
      name: "POSTGRES_PASSWORD",
      purpose: "Optional PostgreSQL audit layer",
      requiredFor: "durable operational audit database",
      storage: "environment variable or deployment secret",
      mustNotAppearInEvidencePackage: true
    },
    {
      name: "RDF_STORE_GRAPH_STORE_ENDPOINT",
      purpose: "Optional RDF graph export endpoint",
      requiredFor: "real RDF store export",
      storage: "environment variable",
      mustNotAppearInEvidencePackage: false
    }
  ],
  rotationRecommendation: "Rotate connector credentials after demonstrations, shared deployments, or accidental exposure.",
  evidencePackageRule: "Evidence packages may describe required secret names, but must not include secret values."
});

export const createDeploymentHardeningChecklist = () => ({
  schemaVersion: "sodpub-deployment-hardening-checklist-1.14.0",
  generatedAt: new Date().toISOString(),
  checklist: [
    {
      item: "Run behind HTTPS",
      required: true,
      rationale: "Uploads, review decisions, and evidence package downloads may contain sensitive data."
    },
    {
      item: "Disable public API access unless protected by authentication",
      required: true,
      rationale: "Connector endpoints can interact with remote systems."
    },
    {
      item: "Use per-environment secrets",
      required: true,
      rationale: "Development connector secrets must not be reused in production."
    },
    {
      item: "Enable object storage versioning when object export is used",
      required: false,
      rationale: "Versioning reduces accidental overwrite risk."
    },
    {
      item: "Keep evidence packages immutable after release",
      required: true,
      rationale: "Scientific reproducibility depends on stable artifacts and valid checksums."
    },
    {
      item: "Run package validation before external publication",
      required: true,
      rationale: "Publication should not proceed if required artifacts or checksums fail."
    },
    {
      item: "Keep connector publish actions non-destructive",
      required: true,
      rationale: "SODPUB should not delete or silently overwrite remote portal resources."
    }
  ]
});

export const createSecurityReviewGate = (input: {
  validationAfter: ValidationResult;
  privacyOverallRisk?: string;
  packageValidationAvailable?: boolean;
}) => {
  const validationViolations = input.validationAfter.issues.filter((issue) => issue.severity === "violation").length;
  const gates = [
    {
      gate: "no-validation-violations",
      passed: validationViolations === 0,
      observed: validationViolations
    },
    {
      gate: "privacy-risk-not-high-without-review",
      passed: input.privacyOverallRisk !== "high",
      observed: input.privacyOverallRisk ?? "unknown"
    },
    {
      gate: "package-validation-available",
      passed: input.packageValidationAvailable !== false,
      observed: input.packageValidationAvailable !== false
    }
  ];

  return {
    schemaVersion: "sodpub-security-review-gate-1.14.0",
    generatedAt: new Date().toISOString(),
    passed: gates.every((gate) => gate.passed),
    gates,
    recommendation: gates.every((gate) => gate.passed)
      ? "Security review gate passed for controlled release-candidate handling."
      : "Security review gate did not pass. Resolve failed gates before external publication."
  };
};
