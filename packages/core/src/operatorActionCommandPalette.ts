export type OperatorActionContext = {
  jobId: string;
  status: string;
  packageStale?: boolean | null;
  metadataReady?: boolean | null;
  dictionaryReady?: boolean | null;
  releaseFrozen?: boolean | null;
  neo4jConfigured?: boolean | null;
  rdfStoreConfigured?: boolean | null;
  ckanConfigured?: boolean | null;
};

export const createOperatorActionExecutionPolicy = () => ({
  schemaVersion: "sodpub-operator-action-execution-policy-1.42.0",
  generatedAt: new Date().toISOString(),
  purpose: "Define safe operator-triggered actions for the SODPUB frontend command palette.",
  rules: [
    "Mutating actions must be explicit user actions.",
    "Actions that modify evidence must mark the package stale unless the action itself is a package refresh.",
    "Dry-run connector actions must never publish externally.",
    "Release freeze requires all freeze gates to pass.",
    "Dangerous actions must expose required role, endpoint, and expected evidence effects before execution."
  ],
  defaultMode: "safe-dry-run-first"
});

export const createQuickActionRegistry = (context: OperatorActionContext) => {
  const completed = context.status === "completed";
  const actions = [
    {
      id: "refresh-package",
      label: "Refresh evidence package",
      endpoint: `/api/jobs/${context.jobId}/package-refresh/run`,
      method: "POST",
      category: "integrity",
      enabled: completed,
      recommended: completed && context.packageStale === true,
      requiredRole: "data-steward|admin",
      evidenceEffect: "regenerates checksums and sodpub-output.zip"
    },
    {
      id: "runtime-equivalence-compare",
      label: "Recompute runtime equivalence",
      endpoint: `/api/jobs/${context.jobId}/runtime-equivalence/compare`,
      method: "POST",
      category: "testing",
      enabled: completed,
      recommended: completed,
      requiredRole: "data-steward|admin",
      evidenceEffect: "updates testing/runtime-equivalence-comparison-result.json"
    },
    {
      id: "validators-dry-run",
      label: "Run validator dry-run",
      endpoint: `/api/jobs/${context.jobId}/validators/run?dryRun=true`,
      method: "POST",
      category: "validation",
      enabled: completed,
      recommended: completed,
      requiredRole: "data-steward",
      evidenceEffect: "updates external validator planning and summary artifacts without executing real validators"
    },
    {
      id: "metadata-materialization",
      label: "Materialize metadata",
      endpoint: `/api/jobs/${context.jobId}/metadata-materialization/run`,
      method: "POST",
      category: "metadata",
      enabled: completed,
      recommended: completed && context.metadataReady === true,
      requiredRole: "data-steward|admin",
      evidenceEffect: "updates metadata/dcat.ttl and metadata/dcat-ap-de.ttl"
    },
    {
      id: "rdf-store-dry-run",
      label: "RDF store dry-run",
      endpoint: `/api/jobs/${context.jobId}/rdf-store/export?dryRun=true`,
      method: "POST",
      category: "connector",
      enabled: completed,
      recommended: completed && context.rdfStoreConfigured === true,
      requiredRole: "data-steward",
      evidenceEffect: "validates RDF store export request without external publication"
    },
    {
      id: "ckan-dry-run",
      label: "CKAN dry-run",
      endpoint: `/api/jobs/${context.jobId}/ckan/publish?dryRun=true`,
      method: "POST",
      category: "connector",
      enabled: completed,
      recommended: completed && context.ckanConfigured === true,
      requiredRole: "data-steward",
      evidenceEffect: "validates CKAN action payload without portal publication"
    },
    {
      id: "neo4j-smoke",
      label: "Neo4j smoke test",
      endpoint: `/api/jobs/${context.jobId}/neo4j/smoke`,
      method: "POST",
      category: "graph",
      enabled: completed && context.neo4jConfigured === true,
      recommended: completed && context.neo4jConfigured === true,
      requiredRole: "data-steward",
      evidenceEffect: "updates graph/neo4j-import-result.json with smoke-test results"
    },
    {
      id: "release-freeze",
      label: "Freeze archival release",
      endpoint: `/api/jobs/${context.jobId}/release-freeze/run`,
      method: "POST",
      category: "release",
      enabled: completed && context.packageStale === false,
      recommended: completed && context.packageStale === false && context.metadataReady === true && context.dictionaryReady === true && context.releaseFrozen !== true,
      requiredRole: "data-steward|admin",
      evidenceEffect: "updates release-freeze/immutable-release-snapshot.json if all gates pass"
    }
  ];

  return {
    schemaVersion: "sodpub-quick-action-registry-1.42.0",
    generatedAt: new Date().toISOString(),
    jobId: context.jobId,
    actions,
    recommendedActions: actions.filter((action) => action.recommended).map((action) => action.id),
    enabledActions: actions.filter((action) => action.enabled).map((action) => action.id)
  };
};

export const createOperatorActionSafetyMatrix = () => ({
  schemaVersion: "sodpub-operator-action-safety-matrix-1.42.0",
  generatedAt: new Date().toISOString(),
  matrix: [
    { actionId: "refresh-package", externalSideEffect: false, mutatesEvidence: true, requiresRefreshAfterwards: false, risk: "low" },
    { actionId: "runtime-equivalence-compare", externalSideEffect: false, mutatesEvidence: true, requiresRefreshAfterwards: true, risk: "low" },
    { actionId: "validators-dry-run", externalSideEffect: false, mutatesEvidence: true, requiresRefreshAfterwards: true, risk: "low" },
    { actionId: "metadata-materialization", externalSideEffect: false, mutatesEvidence: true, requiresRefreshAfterwards: true, risk: "medium" },
    { actionId: "rdf-store-dry-run", externalSideEffect: false, mutatesEvidence: false, requiresRefreshAfterwards: false, risk: "low" },
    { actionId: "ckan-dry-run", externalSideEffect: false, mutatesEvidence: false, requiresRefreshAfterwards: false, risk: "low" },
    { actionId: "neo4j-smoke", externalSideEffect: true, mutatesEvidence: true, requiresRefreshAfterwards: true, risk: "medium" },
    { actionId: "release-freeze", externalSideEffect: false, mutatesEvidence: true, requiresRefreshAfterwards: true, risk: "high" }
  ]
});

export const createOperatorCommandPalette = (context: OperatorActionContext) => {
  const registry = createQuickActionRegistry(context);
  return {
    schemaVersion: "sodpub-operator-command-palette-1.42.0",
    generatedAt: new Date().toISOString(),
    jobId: context.jobId,
    groups: [
      {
        group: "Required next steps",
        actions: registry.actions.filter((action) => action.recommended).map((action) => action.id)
      },
      {
        group: "Validation and testing",
        actions: registry.actions.filter((action) => ["testing", "validation"].includes(action.category)).map((action) => action.id)
      },
      {
        group: "Connectors",
        actions: registry.actions.filter((action) => action.category === "connector" || action.category === "graph").map((action) => action.id)
      },
      {
        group: "Release",
        actions: registry.actions.filter((action) => action.category === "integrity" || action.category === "release").map((action) => action.id)
      }
    ],
    emptyState: registry.recommendedActions.length === 0 ? "No recommended action is currently required." : null
  };
};

export const createOperatorActionHistoryPlaceholder = () => ({
  schemaVersion: "sodpub-operator-action-history-1.42.0",
  generatedAt: new Date().toISOString(),
  actions: []
});

export const createOperatorActionAuditTemplate = () => ({
  schemaVersion: "sodpub-operator-action-audit-template-1.42.0",
  generatedAt: new Date().toISOString(),
  eventFields: {
    jobId: "string",
    actionId: "string",
    actor: "string|null",
    requestedAt: "ISO-8601 timestamp",
    result: "completed|failed|skipped",
    endpoint: "string",
    evidenceEffect: "string",
    error: "string|null"
  }
});

export const createOperatorActionApiContract = () => ({
  schemaVersion: "sodpub-operator-action-api-contract-1.42.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/operator-actions",
      purpose: "Read quick action registry, safety matrix, command palette, action history, audit template, and API contract."
    }
  ],
  note: "The command palette points to existing specialized endpoints rather than hiding their semantics behind a generic action endpoint."
});
