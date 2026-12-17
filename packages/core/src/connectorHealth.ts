export type ConnectorKind = "ckan" | "neo4j" | "postgres" | "object-storage" | "rdf-store" | "camunda";

export const connectorDefinitions = [
  {
    connector: "ckan" as ConnectorKind,
    label: "CKAN Action API",
    purpose: "Publish improved datasets and evidence resources into CKAN-based open-data portals.",
    requiredConfiguration: ["CKAN_BASE_URL", "CKAN_API_KEY"],
    defaultMode: "dry-run",
    destructiveActions: false
  },
  {
    connector: "neo4j" as ConnectorKind,
    label: "Neo4j",
    purpose: "Import generated process-quality graph data for graph exploration.",
    requiredConfiguration: ["NEO4J_URI", "NEO4J_USER", "NEO4J_PASSWORD"],
    defaultMode: "explicit-import",
    destructiveActions: false
  },
  {
    connector: "postgres" as ConnectorKind,
    label: "PostgreSQL",
    purpose: "Persist operational audit events and job metadata.",
    requiredConfiguration: ["DATABASE_URL or POSTGRES_HOST/POSTGRES_DB/POSTGRES_USER/POSTGRES_PASSWORD"],
    defaultMode: "optional-audit",
    destructiveActions: false
  },
  {
    connector: "object-storage" as ConnectorKind,
    label: "S3-compatible object storage",
    purpose: "Mirror evidence package artifacts to object storage such as MinIO.",
    requiredConfiguration: ["S3_ENDPOINT", "S3_BUCKET", "S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY"],
    defaultMode: "explicit-export",
    destructiveActions: false
  },
  {
    connector: "rdf-store" as ConnectorKind,
    label: "SPARQL Graph Store",
    purpose: "Export generated RDF artifacts into named graphs for SPARQL exploration.",
    requiredConfiguration: ["RDF_STORE_GRAPH_STORE_ENDPOINT"],
    defaultMode: "dry-run",
    destructiveActions: false
  },
  {
    connector: "camunda" as ConnectorKind,
    label: "Camunda/Zeebe",
    purpose: "Coordinate BPMN-based task execution and worker contracts.",
    requiredConfiguration: ["ZEEBE_ADDRESS"],
    defaultMode: "contract-mode",
    destructiveActions: false
  }
];

export const createConnectorCapabilityMatrix = () => ({
  schemaVersion: "sodpub-connector-capability-matrix-1.18.0",
  generatedAt: new Date().toISOString(),
  connectors: connectorDefinitions.map((definition) => ({
    ...definition,
    capabilities: {
      dryRun: ["ckan", "rdf-store"].includes(definition.connector),
      healthCheck: true,
      auditEventRecommended: true,
      evidenceArtifactGenerated: true,
      retrySafe: true
    }
  }))
});

export const createConnectorHealthChecklist = () => ({
  schemaVersion: "sodpub-connector-health-checklist-1.18.0",
  generatedAt: new Date().toISOString(),
  checklist: connectorDefinitions.map((definition) => ({
    connector: definition.connector,
    label: definition.label,
    checks: [
      {
        check: "configuration-present",
        description: `Required configuration exists: ${definition.requiredConfiguration.join(", ")}`,
        failureMode: "connector-disabled"
      },
      {
        check: "network-reachable",
        description: "Endpoint is reachable from the API or worker container.",
        failureMode: "retry-or-disable-connector"
      },
      {
        check: "credentials-valid",
        description: "Credentials are accepted by the remote service.",
        failureMode: "rotate-or-correct-secret"
      },
      {
        check: "non-destructive-mode",
        description: "Connector does not delete or silently overwrite remote resources.",
        failureMode: "block-publication"
      },
      {
        check: "audit-event-recorded",
        description: "Connector outcome is recorded in the audit layer when available.",
        failureMode: "warn-and-continue"
      }
    ]
  }))
});

export const createConnectorFallbackPlan = () => ({
  schemaVersion: "sodpub-connector-fallback-plan-1.18.0",
  generatedAt: new Date().toISOString(),
  fallbackPrinciple: "The local evidence package remains canonical. Connector failures must not invalidate a completed evidence package.",
  fallbacks: [
    {
      connector: "ckan",
      failure: "Portal publication fails.",
      fallback: "Keep ckan-publication-dry-run.json and publish manually after resolving credentials or portal errors."
    },
    {
      connector: "neo4j",
      failure: "Graph import fails.",
      fallback: "Keep graph/process-quality-graph.cypher and retry import separately."
    },
    {
      connector: "postgres",
      failure: "Audit database unavailable.",
      fallback: "Continue file-based evidence generation and preserve persistence/audit-event-export.json."
    },
    {
      connector: "object-storage",
      failure: "Object storage export fails.",
      fallback: "Keep sodpub-output.zip and retry object-storage export later."
    },
    {
      connector: "rdf-store",
      failure: "Named graph upload fails.",
      fallback: "Keep RDF artifacts and rdf-store/export-plan.json for later graph-store import."
    },
    {
      connector: "camunda",
      failure: "Zeebe runtime unavailable.",
      fallback: "Use local API execution mode and preserve orchestration contract artifacts."
    }
  ]
});

export const createConnectorPublicationSafetyMatrix = () => ({
  schemaVersion: "sodpub-connector-publication-safety-matrix-1.18.0",
  generatedAt: new Date().toISOString(),
  matrix: connectorDefinitions.map((definition) => ({
    connector: definition.connector,
    destructiveActions: definition.destructiveActions,
    defaultMode: definition.defaultMode,
    externalSideEffects: ["ckan", "neo4j", "object-storage", "rdf-store", "postgres"].includes(definition.connector),
    requiresCompletedJob: !["postgres", "camunda"].includes(definition.connector),
    requiresExplicitAction: ["ckan", "neo4j", "object-storage", "rdf-store"].includes(definition.connector),
    requiresReviewGate: ["ckan", "object-storage", "rdf-store"].includes(definition.connector),
    safetyDecision: definition.destructiveActions
      ? "not-allowed"
      : ["ckan", "rdf-store"].includes(definition.connector)
        ? "dry-run-by-default"
        : "explicit-action-required"
  }))
});

export const createConnectorIntegrationTestPlan = () => ({
  schemaVersion: "sodpub-connector-integration-test-plan-1.18.0",
  generatedAt: new Date().toISOString(),
  tests: [
    {
      connector: "ckan",
      test: "dry-run-publication",
      command: "POST /api/jobs/:jobId/ckan/publish?dryRun=true",
      expectedResult: "Returns planned package name and does not modify CKAN."
    },
    {
      connector: "neo4j",
      test: "cypher-import",
      command: "POST /api/jobs/:jobId/neo4j/import",
      expectedResult: "Imports generated Cypher when Neo4j is configured."
    },
    {
      connector: "postgres",
      test: "audit-event-lookup",
      command: "GET /api/jobs/:jobId/audit-events",
      expectedResult: "Returns enabled=false without PostgreSQL or recorded events when configured."
    },
    {
      connector: "object-storage",
      test: "evidence-mirror-export",
      command: "POST /api/jobs/:jobId/object-storage/export",
      expectedResult: "Uploads job artifacts when S3-compatible storage is configured."
    },
    {
      connector: "rdf-store",
      test: "graph-store-dry-run",
      command: "POST /api/jobs/:jobId/rdf-store/export?dryRun=true",
      expectedResult: "Returns configured endpoint without uploading graphs."
    },
    {
      connector: "camunda",
      test: "worker-contract-mode",
      command: "npm run start -w @sodpub/worker",
      expectedResult: "Prints task contract and does not require Zeebe in contract mode."
    }
  ],
  note: "Integration tests require configured external services. Unit tests validate contracts without remote systems."
});
