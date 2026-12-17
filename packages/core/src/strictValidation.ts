import { DatasetProfile, PreCheckResult, QualityReport, ValidationResult } from "./types.js";

const severityRank: Record<string, number> = { violation: 3, warning: 2, info: 1 };

export const createStrictValidationPolicy = () => ({
  schemaVersion: "sodpub-strict-validation-policy-1.20.0",
  generatedAt: new Date().toISOString(),
  mode: "strict-adapter-ready",
  validators: [
    {
      validator: "CSVW",
      status: "internal-check-plus-external-adapter",
      expectedExternalTooling: ["csvw-check", "csvlint", "custom CSVW validator"],
      blockingSeverities: ["violation"],
      evidenceArtifacts: ["metadata/csvw-metadata.json", "validation/validation-result.json"]
    },
    {
      validator: "SHACL",
      status: "external-adapter-ready",
      expectedExternalTooling: ["pySHACL", "Apache Jena SHACL", "RDF4J SHACL"],
      blockingSeverities: ["violation"],
      evidenceArtifacts: ["validation/shacl-report.ttl", "validation/rdf-contract-validation.json"]
    },
    {
      validator: "DCAT",
      status: "profile-check-plus-external-adapter",
      expectedExternalTooling: ["SHACL shapes", "portal-specific profile validator"],
      blockingSeverities: ["violation"],
      evidenceArtifacts: ["metadata/dcat.ttl", "metadata/dcat-profile-compliance.json"]
    },
    {
      validator: "DCAT-AP.de",
      status: "profile-check-plus-external-adapter",
      expectedExternalTooling: ["DCAT-AP.de validator", "GovData-oriented profile checks"],
      blockingSeverities: ["violation"],
      evidenceArtifacts: ["metadata/dcat-ap-de.ttl", "metadata/dcat-ap-de-field-coverage.json"]
    }
  ],
  productionRule: "External validator outputs should be imported and preserved before a dataset is released through a public portal.",
  limitation: "SODPUB 1.20.0 defines strict validator adapter contracts and gates. Official external validators still need to be wired in the deployment environment."
});

export const createExternalValidatorContract = () => ({
  schemaVersion: "sodpub-external-validator-contract-1.20.0",
  generatedAt: new Date().toISOString(),
  inputContract: {
    files: [
      { key: "csv", path: "improved/dataset_improved.csv", mediaType: "text/csv" },
      { key: "csvw", path: "metadata/csvw-metadata.json", mediaType: "application/json" },
      { key: "dcat", path: "metadata/dcat.ttl", mediaType: "text/turtle" },
      { key: "dcatApDe", path: "metadata/dcat-ap-de.ttl", mediaType: "text/turtle" },
      { key: "prov", path: "provenance/prov-o.ttl", mediaType: "text/turtle" }
    ]
  },
  outputContract: {
    requiredFields: [
      "validator",
      "validatorVersion",
      "startedAt",
      "finishedAt",
      "conforms",
      "issues[]",
      "rawOutputPath"
    ],
    issueShape: {
      severity: "violation|warning|info",
      message: "string",
      path: "string|null",
      source: "string",
      ruleId: "string|null"
    }
  },
  importLocation: "validation/external-validator-results.json",
  rawOutputDirectory: "validation/external-validator-raw/",
  reproducibilityRule: "Raw validator output must be preserved together with the normalized SODPUB import."
});

export const createProfileValidationSummary = (input: {
  preCheck: PreCheckResult;
  profile: DatasetProfile;
  qualityAfter: QualityReport;
  validationAfter: ValidationResult;
}) => {
  const csvViolations = input.validationAfter.issues.filter((issue) => issue.severity === "violation").length;
  const warningCount = input.validationAfter.issues.filter((issue) => issue.severity === "warning").length;
  const metadataReady = input.qualityAfter.metadata >= 0.75;
  const structuralReady = input.preCheck.malformedRowCount === 0 && input.preCheck.emptyColumnNames.length === 0;

  const profiles = [
    {
      profile: "CSVW",
      ready: structuralReady,
      issues: structuralReady ? [] : ["CSV structure contains malformed rows or empty headers."]
    },
    {
      profile: "DCAT",
      ready: metadataReady,
      issues: metadataReady ? [] : ["Metadata quality is below the default DCAT readiness threshold."]
    },
    {
      profile: "DCAT-AP.de",
      ready: metadataReady && input.profile.columns.length > 0,
      issues: metadataReady ? [] : ["Profile-specific metadata should be completed before GovData-oriented publication."]
    },
    {
      profile: "SHACL",
      ready: csvViolations === 0,
      issues: csvViolations === 0 ? [] : [`${csvViolations} validation violations remain.`]
    }
  ];

  return {
    schemaVersion: "sodpub-profile-validation-summary-1.20.0",
    generatedAt: new Date().toISOString(),
    ready: profiles.every((profile) => profile.ready),
    profiles,
    issueSummary: {
      violations: csvViolations,
      warnings: warningCount,
      infos: input.validationAfter.issues.filter((issue) => issue.severity === "info").length
    }
  };
};

export const createStrictValidationGate = (input: {
  validationAfter: ValidationResult;
  profileValidationReady: boolean;
  externalValidatorResultsAvailable?: boolean;
}) => {
  const highestIssueRank = input.validationAfter.issues.reduce((max, issue) => Math.max(max, severityRank[issue.severity] ?? 0), 0);
  const gates = [
    {
      gate: "no-internal-validation-violations",
      passed: highestIssueRank < severityRank.violation,
      observedHighestSeverity: highestIssueRank === 3 ? "violation" : highestIssueRank === 2 ? "warning" : highestIssueRank === 1 ? "info" : "none"
    },
    {
      gate: "profile-validation-ready",
      passed: input.profileValidationReady,
      observed: input.profileValidationReady
    },
    {
      gate: "external-validator-results-available",
      passed: input.externalValidatorResultsAvailable === true,
      observed: input.externalValidatorResultsAvailable === true,
      mode: "warning-until-production"
    }
  ];

  return {
    schemaVersion: "sodpub-strict-validation-gate-1.20.0",
    generatedAt: new Date().toISOString(),
    passedForResearchPrototype: gates[0].passed && gates[1].passed,
    passedForProductionPublication: gates.every((gate) => gate.passed),
    gates,
    recommendation: gates.every((gate) => gate.passed)
      ? "Strict validation gate passed for production publication."
      : "Research-prototype gate may pass, but production publication should wait for external validator results."
  };
};

export const createValidatorCommandTemplates = () => ({
  schemaVersion: "sodpub-validator-command-templates-1.20.0",
  generatedAt: new Date().toISOString(),
  commands: [
    {
      validator: "pySHACL",
      template: "pyshacl -s shapes/dcat-ap-de-shapes.ttl -f turtle metadata/dcat-ap-de.ttl > validation/external-validator-raw/pyshacl-dcat-ap-de.ttl",
      note: "Requires a concrete SHACL shapes file supplied by the deployment."
    },
    {
      validator: "Apache Jena SHACL",
      template: "shacl validate --shapes shapes/sodpub-shapes.ttl --data metadata/dcat.ttl > validation/external-validator-raw/jena-shacl.txt",
      note: "Command depends on local Jena installation."
    },
    {
      validator: "CSVW",
      template: "csvw-check metadata/csvw-metadata.json improved/dataset_improved.csv > validation/external-validator-raw/csvw.txt",
      note: "Replace with the CSVW validator used in the evaluation setup."
    }
  ]
});
