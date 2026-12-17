import { QualityReport, ValidationResult } from "./types.js";

export type ExternalValidatorArtifactInput = {
  jobId: string;
  validationAfter: ValidationResult;
  qualityAfter: QualityReport;
};

export const createExternalValidatorRunPlan = (input: ExternalValidatorArtifactInput) => ({
  schemaVersion: "sodpub-external-validator-run-plan-1.21.0",
  generatedAt: new Date().toISOString(),
  jobId: input.jobId,
  defaultMode: "dry-run",
  executionGuard: {
    realExecutionRequires: [
      "SODPUB_ENABLE_EXTERNAL_VALIDATORS=true",
      "validator binary available in PATH",
      "explicit API request with dryRun=false"
    ],
    reason: "External validators are environment-dependent and should not silently run in research package generation."
  },
  validators: [
    {
      id: "csvw",
      label: "CSVW validator",
      enabledByDefault: false,
      commandTemplate: "csvw-check metadata/csvw-metadata.json improved/dataset_improved.csv",
      inputs: ["metadata/csvw-metadata.json", "improved/dataset_improved.csv"],
      rawOutputPath: "validation/external-validator-raw/csvw.txt",
      normalizedOutputKey: "csvw"
    },
    {
      id: "shacl-dcat",
      label: "SHACL validator for DCAT",
      enabledByDefault: false,
      commandTemplate: "pyshacl -s shapes/dcat-shapes.ttl -f json metadata/dcat.ttl",
      inputs: ["metadata/dcat.ttl"],
      rawOutputPath: "validation/external-validator-raw/shacl-dcat.json",
      normalizedOutputKey: "shaclDcat"
    },
    {
      id: "shacl-dcat-ap-de",
      label: "SHACL validator for DCAT-AP.de",
      enabledByDefault: false,
      commandTemplate: "pyshacl -s shapes/dcat-ap-de-shapes.ttl -f json metadata/dcat-ap-de.ttl",
      inputs: ["metadata/dcat-ap-de.ttl"],
      rawOutputPath: "validation/external-validator-raw/shacl-dcat-ap-de.json",
      normalizedOutputKey: "shaclDcatApDe"
    }
  ],
  internalBaseline: {
    internalValidationIssues: input.validationAfter.issues.length,
    qualityAfter: input.qualityAfter.overall
  }
});

export const createExternalValidatorReadiness = (input: ExternalValidatorArtifactInput) => {
  const validationViolations = input.validationAfter.issues.filter((issue) => issue.severity === "violation").length;
  const checks = [
    {
      check: "internal-validation-has-no-violations",
      passed: validationViolations === 0,
      observed: validationViolations
    },
    {
      check: "quality-after-above-validator-threshold",
      passed: input.qualityAfter.overall >= 0.75,
      observed: input.qualityAfter.overall
    },
    {
      check: "external-validator-run-plan-generated",
      passed: true,
      observed: "validation/external-validator-run-plan.json"
    },
    {
      check: "raw-output-directory-declared",
      passed: true,
      observed: "validation/external-validator-raw/"
    }
  ];

  return {
    schemaVersion: "sodpub-external-validator-readiness-1.21.0",
    generatedAt: new Date().toISOString(),
    readyForExternalValidators: checks.every((check) => check.passed),
    checks,
    limitation: "Readiness means SODPUB can hand artifacts to external validators. It does not mean those validators have already been executed."
  };
};

export const createExternalValidatorResultsPlaceholder = () => ({
  schemaVersion: "sodpub-external-validator-results-1.21.0",
  generatedAt: new Date().toISOString(),
  executionState: "not-executed",
  results: [],
  conforms: null,
  note: "External validators were not executed during deterministic evidence package generation. Use the API validator runner or import deployment-specific raw validator outputs."
});

export const createExternalValidatorNormalizationMap = () => ({
  schemaVersion: "sodpub-external-validator-normalization-map-1.21.0",
  generatedAt: new Date().toISOString(),
  normalizedIssueShape: {
    validator: "string",
    validatorVersion: "string|null",
    severity: "violation|warning|info",
    message: "string",
    path: "string|null",
    source: "string|null",
    ruleId: "string|null",
    rawOutputPath: "string"
  },
  mappings: [
    {
      validator: "pySHACL",
      severityMapping: {
        "sh:Violation": "violation",
        "sh:Warning": "warning",
        "sh:Info": "info"
      },
      messageFields: ["resultMessage", "message"],
      pathFields: ["focusNode", "resultPath"]
    },
    {
      validator: "CSVW",
      severityMapping: {
        "error": "violation",
        "warning": "warning",
        "info": "info"
      },
      messageFields: ["message", "description"],
      pathFields: ["row", "column", "path"]
    },
    {
      validator: "DCAT-AP.de",
      severityMapping: {
        "fatal": "violation",
        "error": "violation",
        "warning": "warning",
        "info": "info"
      },
      messageFields: ["message", "resultMessage"],
      pathFields: ["path", "focusNode"]
    }
  ]
});

export const createExternalValidatorAdapterStatus = () => ({
  schemaVersion: "sodpub-external-validator-adapter-status-1.21.0",
  generatedAt: new Date().toISOString(),
  adapters: [
    {
      validator: "CSVW",
      status: "planned-external-command",
      bundled: false,
      reason: "Validator implementations differ by environment and are not bundled in the research prototype."
    },
    {
      validator: "pySHACL",
      status: "planned-external-command",
      bundled: false,
      reason: "Python-based validator should be installed in the deployment environment."
    },
    {
      validator: "Apache Jena SHACL",
      status: "planned-external-command",
      bundled: false,
      reason: "Jena should be installed in production or CI validator environments."
    },
    {
      validator: "DCAT-AP.de",
      status: "profile-specific-adapter-required",
      bundled: false,
      reason: "The exact validator and profile version must be selected for the study or portal environment."
    }
  ],
  productionRecommendation: "Install validators in CI or deployment containers and call the SODPUB validator runner after evidence package completion."
});

export const createExternalValidatorRawReadme = () => `# External Validator Raw Outputs

This directory is reserved for raw outputs from deployment-specific validators.

SODPUB 1.21.0 generates the adapter contract, run plan, normalization map, and placeholder result file during deterministic evidence package generation.

Expected examples:

- csvw.txt
- shacl-dcat.json
- shacl-dcat-ap-de.json
- dcat-ap-de-validator.json

Raw outputs should be preserved because normalized validator results may lose tool-specific details.
`;
