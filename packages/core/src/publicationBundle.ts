import { ChangeSuggestion, DatasetProfile, PreCheckResult, QualityReport, RunLogEntry, ValidationResult } from "./types.js";

const round = (value: number) => Math.round(value * 1000) / 1000;
const inferFrictionlessType = (datatype: string) => {
  if (datatype === "integer") return "integer";
  if (datatype === "number") return "number";
  if (datatype === "boolean") return "boolean";
  if (datatype === "date") return "date";
  return "string";
};

export const createFrictionlessDataPackage = (input: {
  jobId: string;
  title: string;
  description: string;
  profile: DatasetProfile;
  preCheck: PreCheckResult;
}) => ({
  profile: "data-package",
  name: input.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || `sodpub-${input.jobId}`,
  title: input.title,
  description: input.description,
  created: new Date().toISOString(),
  resources: [
    {
      name: "improved-dataset",
      path: "../improved/dataset_improved.csv",
      profile: "tabular-data-resource",
      format: "csv",
      mediatype: "text/csv",
      dialect: {
        delimiter: input.preCheck.delimiter,
        header: true
      },
      schema: {
        fields: input.profile.columns.map((column) => ({
          name: column.normalizedName,
          title: column.name,
          type: inferFrictionlessType(column.datatype),
          constraints: {
            required: column.missingCount === 0
          }
        }))
      }
    }
  ]
});

export const createWorkflowTrace = (input: {
  jobId: string;
  runLog: RunLogEntry[];
  reviewedSuggestions: ChangeSuggestion[];
}) => ({
  schemaVersion: "sodpub-workflow-trace-0.7.0",
  generatedAt: new Date().toISOString(),
  jobId: input.jobId,
  eventCount: input.runLog.length,
  acceptedChangeCount: input.reviewedSuggestions.filter((suggestion) => suggestion.accepted).length,
  rejectedChangeCount: input.reviewedSuggestions.filter((suggestion) => !suggestion.accepted).length,
  events: input.runLog.map((entry, index) => ({
    index,
    step: entry.step,
    status: entry.status,
    timestamp: entry.timestamp,
    details: entry.details ?? {}
  }))
});

export const createRoCrateMetadata = (input: {
  jobId: string;
  title: string;
  description: string;
}) => ({
  "@context": "https://w3id.org/ro/crate/1.1/context",
  "@graph": [
    {
      "@id": "ro-crate-metadata.json",
      "@type": "CreativeWork",
      about: { "@id": "./" },
      conformsTo: { "@id": "https://w3id.org/ro/crate/1.1" }
    },
    {
      "@id": "./",
      "@type": "Dataset",
      identifier: input.jobId,
      name: input.title,
      description: input.description,
      hasPart: [
        { "@id": "original/dataset.csv" },
        { "@id": "improved/dataset_improved.csv" },
        { "@id": "metadata/csvw-metadata.json" },
        { "@id": "metadata/dcat.ttl" },
        { "@id": "provenance/prov-o.ttl" },
        { "@id": "validation/quality-after.json" },
        { "@id": "report/report.html" }
      ]
    }
  ]
});

export const createSpdxLite = (input: { jobId: string }) => ({
  spdxVersion: "SPDX-2.3",
  dataLicense: "CC0-1.0",
  SPDXID: "SPDXRef-DOCUMENT",
  name: `SODPUB evidence package ${input.jobId}`,
  documentNamespace: `https://example.org/sodpub/spdx/${input.jobId}`,
  creationInfo: {
    created: new Date().toISOString(),
    creators: ["Tool: SODPUB"]
  },
  packages: [
    {
      name: "sodpub-evidence-package",
      SPDXID: "SPDXRef-Package-SODPUB-Evidence",
      downloadLocation: "NOASSERTION",
      filesAnalyzed: false,
      licenseConcluded: "NOASSERTION",
      licenseDeclared: "NOASSERTION",
      copyrightText: "NOASSERTION"
    }
  ]
});

export const createPortalConnectorContract = () => ({
  schemaVersion: "sodpub-portal-connector-contract-0.7.0",
  purpose: "Defines the minimal interface for connecting SODPUB output packages to external open data portals without making publication side effects mandatory.",
  requiredOperations: [
    {
      name: "previewPublication",
      sideEffects: false,
      input: ["metadata/dcat.ttl", "improved/dataset_improved.csv"],
      output: "portal-specific preview payload"
    },
    {
      name: "publishDataset",
      sideEffects: true,
      input: ["approved connector payload", "operator credentials"],
      output: "remote dataset identifier and publication log"
    }
  ],
  implementationNotes: [
    "Publication operations must be separated from evidence generation.",
    "Destructive or remote publication actions require explicit operator approval.",
    "Connector output must be written back into the evidence package as provenance."
  ]
});

export const createEvaluationSnapshot = (input: {
  qualityBefore: QualityReport;
  qualityAfter: QualityReport;
  validationAfter: ValidationResult;
  reviewedSuggestions: ChangeSuggestion[];
}) => {
  const accepted = input.reviewedSuggestions.filter((suggestion) => suggestion.accepted).length;
  const rejected = input.reviewedSuggestions.filter((suggestion) => !suggestion.accepted).length;
  const violations = input.validationAfter.issues.filter((issue) => issue.severity === "violation").length;
  const warnings = input.validationAfter.issues.filter((issue) => issue.severity === "warning").length;
  return {
    schemaVersion: "sodpub-evaluation-snapshot-0.7.0",
    generatedAt: new Date().toISOString(),
    measures: {
      qualityBefore: input.qualityBefore.overall,
      qualityAfter: input.qualityAfter.overall,
      qualityDelta: round(input.qualityAfter.overall - input.qualityBefore.overall),
      acceptedSuggestions: accepted,
      rejectedSuggestions: rejected,
      remainingViolations: violations,
      remainingWarnings: warnings
    },
    interpretation: "This snapshot is intended for empirical comparisons across SODPUB runs. It is descriptive unless used in a controlled evaluation design."
  };
};
