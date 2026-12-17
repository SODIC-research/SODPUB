export type DeploymentLayerInput = {
  jobId: string;
  title: string;
};

export const createProductionDeploymentReadiness = () => ({
  schemaVersion: "sodpub-production-deployment-readiness-1.17.0",
  generatedAt: new Date().toISOString(),
  checks: [
    {
      check: "api-authentication-configured",
      required: true,
      defaultStatus: "manual-verification-required",
      rationale: "The API exposes upload, review, export, and publication actions."
    },
    {
      check: "connector-dry-run-defaults-enabled",
      required: true,
      defaultStatus: "implemented",
      rationale: "Publication connectors should not modify remote systems unless explicitly requested."
    },
    {
      check: "persistent-volume-configured",
      required: true,
      defaultStatus: "manual-verification-required",
      rationale: "Evidence packages must survive container restarts."
    },
    {
      check: "database-backup-configured",
      required: false,
      defaultStatus: "manual-verification-required",
      rationale: "PostgreSQL is optional, but durable audit installations should be backed up."
    },
    {
      check: "object-storage-versioning-enabled",
      required: false,
      defaultStatus: "manual-verification-required",
      rationale: "Versioning helps preserve exported evidence artifacts."
    },
    {
      check: "https-termination-configured",
      required: true,
      defaultStatus: "manual-verification-required",
      rationale: "Uploads and evidence packages may contain sensitive or non-public material before release."
    },
    {
      check: "package-validation-before-publication",
      required: true,
      defaultStatus: "implemented",
      rationale: "Publication should not happen when required artifacts or checksums are invalid."
    }
  ],
  readyByDefault: false,
  recommendation: "Use this checklist before running SODPUB as a shared institutional service."
});

export const createEnvironmentVariableMatrix = () => ({
  schemaVersion: "sodpub-environment-variable-matrix-1.17.0",
  generatedAt: new Date().toISOString(),
  groups: [
    {
      group: "core",
      variables: [
        { name: "SODPUB_DATA_DIR", required: false, purpose: "Override evidence package storage directory." },
        { name: "SODPUB_PUBLIC_BASE_URL", required: false, purpose: "Base URL used in generated links." }
      ]
    },
    {
      group: "neo4j",
      variables: [
        { name: "NEO4J_URI", required: false, purpose: "Optional Neo4j Bolt URI." },
        { name: "NEO4J_USER", required: false, purpose: "Optional Neo4j user." },
        { name: "NEO4J_PASSWORD", required: false, secret: true, purpose: "Optional Neo4j password." }
      ]
    },
    {
      group: "postgres",
      variables: [
        { name: "DATABASE_URL", required: false, secret: true, purpose: "Optional PostgreSQL connection string." },
        { name: "POSTGRES_HOST", required: false, purpose: "Optional PostgreSQL host." },
        { name: "POSTGRES_PASSWORD", required: false, secret: true, purpose: "Optional PostgreSQL password." }
      ]
    },
    {
      group: "object-storage",
      variables: [
        { name: "S3_ENDPOINT", required: false, purpose: "Optional S3-compatible endpoint." },
        { name: "S3_BUCKET", required: false, purpose: "Optional S3-compatible bucket." },
        { name: "S3_ACCESS_KEY_ID", required: false, secret: true, purpose: "Optional object storage access key." },
        { name: "S3_SECRET_ACCESS_KEY", required: false, secret: true, purpose: "Optional object storage secret key." }
      ]
    },
    {
      group: "ckan",
      variables: [
        { name: "CKAN_BASE_URL", required: false, purpose: "Optional CKAN instance base URL." },
        { name: "CKAN_API_KEY", required: false, secret: true, purpose: "Optional CKAN API key for real publication." }
      ]
    },
    {
      group: "rdf-store",
      variables: [
        { name: "RDF_STORE_GRAPH_STORE_ENDPOINT", required: false, purpose: "Optional SPARQL Graph Store endpoint." },
        { name: "RDF_STORE_SPARQL_ENDPOINT", required: false, purpose: "Optional SPARQL query endpoint." }
      ]
    }
  ]
});

export const createDockerComposeProductionProfile = () => ({
  schemaVersion: "sodpub-docker-compose-production-profile-1.17.0",
  generatedAt: new Date().toISOString(),
  services: [
    {
      service: "api",
      productionRole: "HTTP API for uploads, review decisions, evidence validation, and connector actions.",
      requiredHardening: ["authentication", "rate-limiting", "upload-size-limit", "persistent-data-volume"]
    },
    {
      service: "frontend",
      productionRole: "Operator UI for SODPUB runs.",
      requiredHardening: ["https", "same-origin-api-or-cors-policy", "static-asset-caching"]
    },
    {
      service: "worker",
      productionRole: "Camunda task contract service and future workflow worker runtime.",
      requiredHardening: ["private-network-only", "task-type-contract-validation"]
    },
    {
      service: "postgres",
      productionRole: "Optional operational audit store.",
      requiredHardening: ["backup", "restricted-network", "secret-based-authentication"]
    },
    {
      service: "neo4j",
      productionRole: "Optional graph persistence for generated evidence graph exports.",
      requiredHardening: ["restricted-network", "secret-based-authentication", "backup-if-canonical-for-operations"]
    },
    {
      service: "minio",
      productionRole: "Optional S3-compatible evidence mirror.",
      requiredHardening: ["versioning", "encryption", "restricted-public-access"]
    },
    {
      service: "fuseki",
      productionRole: "Optional RDF graph store for SPARQL exploration.",
      requiredHardening: ["restricted-network", "graph-isolation", "backup"]
    }
  ],
  recommendation: "Use Docker Compose for development or small controlled demos. Use Kubernetes or managed services for institutional production deployments."
});

export const createKubernetesDeploymentSketch = () => ({
  schemaVersion: "sodpub-kubernetes-deployment-sketch-1.17.0",
  generatedAt: new Date().toISOString(),
  namespace: "sodpub",
  resources: [
    {
      kind: "Deployment",
      name: "sodpub-api",
      purpose: "Run the SODPUB API service.",
      requiredVolumes: ["sodpub-data"],
      requiredSecrets: ["sodpub-api-secrets"]
    },
    {
      kind: "Deployment",
      name: "sodpub-frontend",
      purpose: "Run the SODPUB frontend service.",
      requiredVolumes: [],
      requiredSecrets: []
    },
    {
      kind: "Deployment",
      name: "sodpub-worker",
      purpose: "Run Camunda worker contract/runtime service.",
      requiredVolumes: [],
      requiredSecrets: ["sodpub-worker-secrets"]
    },
    {
      kind: "PersistentVolumeClaim",
      name: "sodpub-data",
      purpose: "Persist evidence packages and generated artifacts.",
      sizeRecommendation: "Start with 20Gi and scale according to dataset size and retention policy."
    },
    {
      kind: "Secret",
      name: "sodpub-api-secrets",
      purpose: "Store connector credentials and database credentials."
    },
    {
      kind: "Ingress",
      name: "sodpub-ingress",
      purpose: "Expose frontend and protected API over HTTPS."
    }
  ],
  policies: [
    "Run API and worker with non-root containers.",
    "Mount evidence package storage as persistent volume.",
    "Keep database, graph, object-storage, and RDF-store services private unless explicitly required.",
    "Use separate namespaces or environments for development, staging, and production.",
    "Use deployment secrets rather than committed environment files."
  ]
});

export const createOperationalRunbook = (input: DeploymentLayerInput) => ({
  schemaVersion: "sodpub-operational-runbook-1.17.0",
  generatedAt: new Date().toISOString(),
  jobId: input.jobId,
  title: input.title,
  procedures: [
    {
      name: "Validate a completed evidence package",
      steps: [
        "Open the job in the frontend or API.",
        "Run the evidence package validator.",
        "Confirm that all required artifacts and checksums pass.",
        "Inspect validation, privacy, security, and publication gates before external publication."
      ]
    },
    {
      name: "Recover from connector failure",
      steps: [
        "Keep the local evidence package as the canonical artifact.",
        "Inspect the connector response and audit events.",
        "Fix remote credentials or endpoint configuration.",
        "Retry only the connector action, not the whole data transformation, unless the evidence package itself is invalid."
      ]
    },
    {
      name: "Restore a package from backup",
      steps: [
        "Restore sodpub-output.zip or the object-storage mirror.",
        "Recompute and verify checksums.",
        "Restore optional PostgreSQL audit entries from persistence/audit-event-export.json where needed.",
        "Re-index graph or RDF stores from generated graph artifacts if needed."
      ]
    },
    {
      name: "Prepare an open-science archive",
      steps: [
        "Verify publication/open-science-readiness.json.",
        "Complete missing Zenodo metadata fields manually.",
        "Attach the complete evidence package archive.",
        "Record DOI or release URL back into repository documentation."
      ]
    }
  ]
});
