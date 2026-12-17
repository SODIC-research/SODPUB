export type CatalogFederationInput = {
  jobId: string;
  title: string;
  description: string;
};

export const createCatalogFederationPlan = (input: CatalogFederationInput) => ({
  schemaVersion: "sodpub-catalog-federation-plan-1.19.0",
  generatedAt: new Date().toISOString(),
  jobId: input.jobId,
  title: input.title,
  goal: "Prepare the improved dataset and generated metadata for reuse across catalog, portal, and federation workflows.",
  federationTargets: [
    {
      target: "local-evidence-package",
      role: "canonical source of truth",
      exportArtifacts: ["manifest.json", "metadata/dcat.ttl", "metadata/dcat-ap-de.ttl", "improved/dataset_improved.csv"]
    },
    {
      target: "CKAN portal",
      role: "portal publication",
      exportArtifacts: ["connectors/ckan-action-payload.json", "connectors/ckan-publication-dry-run.json"]
    },
    {
      target: "DCAT harvesting endpoint",
      role: "catalog federation",
      exportArtifacts: ["metadata/dcat.ttl", "metadata/dcat-ap-de.ttl", "release/landing-page-metadata.json"]
    },
    {
      target: "RDF store",
      role: "SPARQL-based metadata and provenance access",
      exportArtifacts: ["rdf-store/export-plan.json", "rdf-store/named-graph-index.json"]
    },
    {
      target: "object storage",
      role: "artifact distribution and backup",
      exportArtifacts: ["object-storage/export-plan.json", "object-storage/object-index.json"]
    }
  ],
  constraints: [
    "Federation exports must not replace the canonical evidence package.",
    "Portal publication should happen only after release, security, privacy, and validation gates are inspected.",
    "Harvestable DCAT metadata should be regenerated when title, description, license, publisher, or distribution URLs change."
  ]
});

export const createHarvestingEndpointDescriptor = (input: CatalogFederationInput) => ({
  schemaVersion: "sodpub-harvesting-endpoint-descriptor-1.19.0",
  generatedAt: new Date().toISOString(),
  jobId: input.jobId,
  descriptor: {
    datasetTitle: input.title,
    datasetDescription: input.description,
    recommendedHarvestingMode: "static-dcat-file-or-catalog-endpoint",
    candidateFiles: [
      {
        path: "metadata/dcat.ttl",
        mediaType: "text/turtle",
        role: "W3C DCAT metadata"
      },
      {
        path: "metadata/dcat-ap-de.ttl",
        mediaType: "text/turtle",
        role: "DCAT-AP.de-oriented metadata"
      },
      {
        path: "metadata/csvw-metadata.json",
        mediaType: "application/json",
        role: "CSVW-oriented tabular metadata"
      }
    ],
    recommendedHttpHeaders: [
      { header: "Content-Type", value: "text/turtle; charset=utf-8", appliesTo: "metadata/*.ttl" },
      { header: "Content-Type", value: "application/json; charset=utf-8", appliesTo: "metadata/*.json" },
      { header: "Cache-Control", value: "public, max-age=3600", appliesTo: "harvestable metadata files" }
    ]
  },
  note: "This descriptor is a publication planning artifact. It does not assert that a public harvesting endpoint already exists."
});

export const createPortalFederationChecklist = () => ({
  schemaVersion: "sodpub-portal-federation-checklist-1.19.0",
  generatedAt: new Date().toISOString(),
  checklist: [
    {
      item: "Stable dataset identifier",
      required: true,
      evidence: "release/version-manifest.json and metadata/dcat.ttl",
      reason: "Federated catalogs require stable identifiers to avoid duplicate records."
    },
    {
      item: "Machine-readable distribution URL",
      required: true,
      evidence: "metadata/dcat.ttl and release/landing-page-metadata.json",
      reason: "Harvesters need resolvable distribution references."
    },
    {
      item: "License metadata",
      required: true,
      evidence: "metadata/dcat.ttl, metadata/dcat-ap-de.ttl, or CKAN payload",
      reason: "Open-data reuse depends on explicit licensing."
    },
    {
      item: "Publisher metadata",
      required: true,
      evidence: "metadata/dcat-ap-de.ttl and landing-page metadata",
      reason: "Catalog federation needs accountable publisher information."
    },
    {
      item: "Theme/category alignment",
      required: false,
      evidence: "compliance/vocabulary-usage-index.json and metadata/dcat-ap-de.ttl",
      reason: "Controlled themes improve cross-portal discoverability."
    },
    {
      item: "Provenance link",
      required: false,
      evidence: "provenance/prov-o.ttl",
      reason: "Provenance improves auditability for harvested records."
    }
  ],
  publicationGate: "Run validation, privacy, security, release, and connector gates before making a catalog endpoint harvestable."
});

export const createCatalogRecordPreview = (input: CatalogFederationInput) => ({
  schemaVersion: "sodpub-catalog-record-preview-1.19.0",
  generatedAt: new Date().toISOString(),
  record: {
    title: input.title,
    description: input.description,
    keywords: ["open data", "csv", "sodpub", "metadata quality", "provenance"],
    distributions: [
      {
        title: "Improved CSV",
        mediaType: "text/csv",
        artifact: "improved/dataset_improved.csv"
      },
      {
        title: "DCAT metadata",
        mediaType: "text/turtle",
        artifact: "metadata/dcat.ttl"
      },
      {
        title: "SODPUB evidence package",
        mediaType: "application/zip",
        artifact: "sodpub-output.zip"
      }
    ],
    evidenceLinks: [
      "manifest.json",
      "checksums-sha256.txt",
      "report/report.html",
      "provenance/prov-o.ttl",
      "validation/shacl-report.ttl"
    ]
  },
  limitations: [
    "Public URLs are not assigned inside this preview.",
    "Publisher, license, temporal coverage, and spatial coverage should be verified before external catalog publication.",
    "This preview is not a substitute for portal-specific metadata validation."
  ]
});

export const createFederationQualityGate = (input: {
  validationIssuesAfter: number;
  privacyRisk?: string;
  securityGatePassed?: boolean;
  publicationReady?: boolean;
  connectorSafetyDocumented?: boolean;
}) => {
  const gates = [
    {
      gate: "no-validation-issues-after-processing",
      passed: input.validationIssuesAfter === 0,
      observed: input.validationIssuesAfter
    },
    {
      gate: "privacy-risk-not-high",
      passed: input.privacyRisk !== "high",
      observed: input.privacyRisk ?? "unknown"
    },
    {
      gate: "security-gate-passed",
      passed: input.securityGatePassed === true,
      observed: input.securityGatePassed ?? null
    },
    {
      gate: "publication-readiness-passed",
      passed: input.publicationReady === true,
      observed: input.publicationReady ?? null
    },
    {
      gate: "connector-safety-documented",
      passed: input.connectorSafetyDocumented === true,
      observed: input.connectorSafetyDocumented ?? null
    }
  ];

  return {
    schemaVersion: "sodpub-federation-quality-gate-1.19.0",
    generatedAt: new Date().toISOString(),
    readyForFederation: gates.every((gate) => gate.passed),
    gates,
    recommendation: gates.every((gate) => gate.passed)
      ? "Dataset metadata is ready for controlled catalog federation planning."
      : "Resolve failed federation gates before exposing metadata to harvesters."
  };
};
