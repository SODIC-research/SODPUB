import { QualityReport, ValidationResult } from "./types.js";

const round = (value: number, digits = 3) => Number(value.toFixed(digits));

export const createStandardsCoverageMatrix = (input: {
  qualityAfter: QualityReport;
  validationAfter: ValidationResult;
}) => {
  const standards = [
    {
      standard: "W3C CSV on the Web",
      shortName: "CSVW",
      artifactKeys: ["csvwMetadata", "frictionlessDataPackage", "schemaProfile"],
      coverage: input.qualityAfter.technical >= 0.75 ? 0.85 : 0.6,
      role: "Tabular structure, column datatypes, and machine-readable CSV metadata."
    },
    {
      standard: "W3C DCAT",
      shortName: "DCAT",
      artifactKeys: ["dcatTurtle", "dcatProfileCompliance"],
      coverage: input.qualityAfter.metadata >= 0.75 ? 0.8 : 0.55,
      role: "Dataset and distribution metadata for catalog interoperability."
    },
    {
      standard: "DCAT-AP.de oriented profile",
      shortName: "DCAT-AP.de",
      artifactKeys: ["dcatApDeTurtle", "dcatApDeFieldCoverage"],
      coverage: input.qualityAfter.metadata >= 0.85 ? 0.75 : 0.5,
      role: "German open-data profile-oriented metadata evidence."
    },
    {
      standard: "W3C PROV-O",
      shortName: "PROV-O",
      artifactKeys: ["provOTurtle", "workflowTrace", "bpmnRunLog"],
      coverage: 0.85,
      role: "Workflow provenance and transformation traceability."
    },
    {
      standard: "SHACL",
      shortName: "SHACL",
      artifactKeys: ["shaclReport", "rdfContractValidation"],
      coverage: input.validationAfter.issues.some((issue) => issue.severity === "violation") ? 0.6 : 0.8,
      role: "Validation reporting and constraint-checking evidence."
    },
    {
      standard: "Data Quality Vocabulary",
      shortName: "DQV",
      artifactKeys: ["qualityRdf", "qualityBefore", "qualityAfter", "qualityDelta"],
      coverage: 0.75,
      role: "Machine-readable quality measurement representation."
    },
    {
      standard: "RO-Crate inspired packaging",
      shortName: "RO-Crate",
      artifactKeys: ["roCrateMetadata", "citation", "checksums"],
      coverage: 0.7,
      role: "Research object style packaging and citation support."
    }
  ];

  return {
    schemaVersion: "sodpub-standards-coverage-matrix-1.15.0",
    generatedAt: new Date().toISOString(),
    overallCoverage: round(standards.reduce((sum, standard) => sum + standard.coverage, 0) / standards.length),
    standards
  };
};

export const createProfileConformanceRoadmap = () => ({
  schemaVersion: "sodpub-profile-conformance-roadmap-1.15.0",
  generatedAt: new Date().toISOString(),
  roadmap: [
    {
      phase: "current",
      target: "Evidence-level DCAT, CSVW, PROV-O, SHACL, and quality artifacts",
      status: "implemented-as-artifact-generation",
      limitation: "Some validations are lightweight and do not replace official validators."
    },
    {
      phase: "next",
      target: "Strict DCAT-AP.de validation",
      status: "planned",
      requiredWork: [
        "Add official profile-specific required-field validation.",
        "Add controlled vocabulary validation for themes, licenses, publishers, and spatial coverage.",
        "Add validator result import into the evidence package."
      ]
    },
    {
      phase: "next",
      target: "Full SHACL engine integration",
      status: "planned",
      requiredWork: [
        "Integrate pySHACL, Apache Jena SHACL, RDF4J SHACL, or equivalent.",
        "Preserve raw validator output.",
        "Map validator messages into SODPUB validation evidence."
      ]
    },
    {
      phase: "future",
      target: "Portal-specific connector conformance profiles",
      status: "planned",
      requiredWork: [
        "Add CKAN instance profiles.",
        "Add GovData-oriented harvesting preview.",
        "Add portal-specific mandatory metadata checks."
      ]
    }
  ]
});

export const createVocabularyUsageIndex = () => ({
  schemaVersion: "sodpub-vocabulary-usage-index-1.15.0",
  generatedAt: new Date().toISOString(),
  vocabularies: [
    {
      prefix: "dcat",
      namespace: "http://www.w3.org/ns/dcat#",
      usedIn: ["metadata/dcat.ttl", "metadata/dcat-ap-de.ttl"],
      purpose: "Datasets, distributions, catalog metadata."
    },
    {
      prefix: "dcterms",
      namespace: "http://purl.org/dc/terms/",
      usedIn: ["metadata/dcat.ttl", "metadata/dcat-ap-de.ttl", "provenance/prov-o.ttl"],
      purpose: "Titles, descriptions, dates, publishers, licenses."
    },
    {
      prefix: "prov",
      namespace: "http://www.w3.org/ns/prov#",
      usedIn: ["provenance/prov-o.ttl"],
      purpose: "Activities, entities, generation, and usage relations."
    },
    {
      prefix: "sh",
      namespace: "http://www.w3.org/ns/shacl#",
      usedIn: ["validation/shacl-report.ttl"],
      purpose: "Validation report representation."
    },
    {
      prefix: "dqv",
      namespace: "http://www.w3.org/ns/dqv#",
      usedIn: ["validation/quality.ttl"],
      purpose: "Quality measurements."
    },
    {
      prefix: "xsd",
      namespace: "http://www.w3.org/2001/XMLSchema#",
      usedIn: ["metadata/csvw-metadata.json", "validation/quality.ttl"],
      purpose: "Datatype representation."
    }
  ]
});

export const createInteroperabilityRiskAssessment = (input: {
  qualityAfter: QualityReport;
  validationAfter: ValidationResult;
}) => {
  const risks = [];
  if (input.qualityAfter.metadata < 0.75) {
    risks.push({
      id: "interop-metadata-low",
      severity: "medium",
      risk: "Metadata quality after processing is below the default interoperability threshold.",
      mitigation: "Complete missing DCAT, CSVW, and profile-specific fields before publication."
    });
  }
  if (input.validationAfter.issues.some((issue) => issue.severity === "violation")) {
    risks.push({
      id: "interop-validation-violations",
      severity: "high",
      risk: "Validation violations remain after processing.",
      mitigation: "Resolve validation violations before external portal publication."
    });
  }
  if (!input.validationAfter.shaclConformant) {
    risks.push({
      id: "interop-shacl-nonconformant",
      severity: "medium",
      risk: "SHACL conformance is false or not established.",
      mitigation: "Inspect SHACL report and rerun validation after metadata repair."
    });
  }
  if (risks.length === 0) {
    risks.push({
      id: "interop-no-critical-risk-detected",
      severity: "low",
      risk: "No critical interoperability risk was detected by the lightweight SODPUB checks.",
      mitigation: "Still run official portal and profile validators before formal publication."
    });
  }

  return {
    schemaVersion: "sodpub-interoperability-risk-assessment-1.15.0",
    generatedAt: new Date().toISOString(),
    riskCount: risks.length,
    highestSeverity: risks.some((risk) => risk.severity === "high") ? "high" : risks.some((risk) => risk.severity === "medium") ? "medium" : "low",
    risks
  };
};

export const createStandardsCitationMap = () => ({
  schemaVersion: "sodpub-standards-citation-map-1.15.0",
  generatedAt: new Date().toISOString(),
  citations: [
    {
      standard: "CSV on the Web",
      organization: "W3C",
      artifactRole: "csvw-metadata.json and inferred table schema metadata",
      citationNote: "Cite the W3C CSVW recommendation when describing tabular metadata generation."
    },
    {
      standard: "DCAT",
      organization: "W3C",
      artifactRole: "dcat.ttl and dataset/distribution metadata",
      citationNote: "Cite DCAT when describing catalog interoperability metadata."
    },
    {
      standard: "DCAT-AP.de",
      organization: "German open data profile ecosystem",
      artifactRole: "dcat-ap-de.ttl and profile-oriented field coverage",
      citationNote: "Cite the relevant DCAT-AP.de specification version used in the study."
    },
    {
      standard: "PROV-O",
      organization: "W3C",
      artifactRole: "prov-o.ttl and workflow provenance",
      citationNote: "Cite PROV-O when describing process provenance and transformation accountability."
    },
    {
      standard: "SHACL",
      organization: "W3C",
      artifactRole: "shacl-report.ttl and constraint validation reporting",
      citationNote: "Cite SHACL when describing RDF validation reports."
    },
    {
      standard: "Data Quality Vocabulary",
      organization: "W3C",
      artifactRole: "quality.ttl and quality measurement representation",
      citationNote: "Cite DQV when describing machine-readable quality measurement."
    }
  ],
  note: "This map supports manuscript preparation. It is not a bibliography file and should be checked against the exact specification versions cited in a paper."
});
