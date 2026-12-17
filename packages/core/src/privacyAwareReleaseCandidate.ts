export type PrivacyGateLike = {
  state?: string;
  mayPublishAutomatically?: boolean;
  blockingReasons?: string[];
  warningReasons?: string[];
};

export type RedactionWorkflowStateLike = {
  state?: string;
  redactionPrepared?: boolean;
  nextAction?: string;
};

export type RedactionImpactLike = {
  affectedColumns?: number;
  affectedCells?: number;
  target?: string;
};

const datasetForGate = (privacyGate: PrivacyGateLike, redactionWorkflowState: RedactionWorkflowStateLike) => {
  if (privacyGate.state === "passed") return "improved/dataset_improved.csv";
  if (redactionWorkflowState.redactionPrepared === true) return "redacted/dataset_redacted.csv";
  return "improved/dataset_improved.csv";
};

const modeForGate = (privacyGate: PrivacyGateLike, redactionWorkflowState: RedactionWorkflowStateLike) => {
  if (privacyGate.state === "passed") return "improved";
  if (redactionWorkflowState.redactionPrepared === true) return "redacted-review-candidate";
  return "manual-privacy-review-required";
};

export const createReleaseCandidateDatasetSelector = (
  privacyGate: PrivacyGateLike,
  redactionWorkflowState: RedactionWorkflowStateLike
) => {
  const selectedDataset = datasetForGate(privacyGate, redactionWorkflowState);
  const releaseMode = modeForGate(privacyGate, redactionWorkflowState);
  return {
    schemaVersion: "sodpub-release-candidate-dataset-selector-1.54.0",
    generatedAt: new Date().toISOString(),
    selectedDataset,
    releaseMode,
    privacyGateState: privacyGate.state ?? "unknown",
    redactionWorkflowState: redactionWorkflowState.state ?? "unknown",
    requiresHumanPrivacyDecision: privacyGate.state === "blocked" || privacyGate.state === "review-required",
    reason: privacyGate.state === "passed"
      ? "Privacy gate passed. Improved dataset can be used as release candidate."
      : redactionWorkflowState.redactionPrepared
        ? "Privacy gate did not pass automatically. Redacted dataset is selected as technical release candidate for human review."
        : "Privacy gate did not pass and no executable redaction plan is available. Manual privacy review is required."
  };
};

export const createReleaseCandidateManifest = (
  jobId: string,
  title: string,
  selector: ReturnType<typeof createReleaseCandidateDatasetSelector>,
  impact: RedactionImpactLike
) => ({
  schemaVersion: "sodpub-release-candidate-manifest-1.54.0",
  generatedAt: new Date().toISOString(),
  jobId,
  title,
  dataset: {
    selectedDataset: selector.selectedDataset,
    releaseMode: selector.releaseMode,
    privacyGateState: selector.privacyGateState,
    requiresHumanPrivacyDecision: selector.requiresHumanPrivacyDecision
  },
  linkedArtifacts: [
    "release-candidate/dataset_for_publication.csv",
    "release/release-candidate-dataset-selector.json",
    "release/release-artifact-routing-plan.json",
    "privacy/publication-privacy-gate.json",
    "redaction/redaction-workflow-state.json",
    "redaction/redaction-impact-summary.json"
  ],
  redactionImpact: {
    affectedColumns: impact.affectedColumns ?? 0,
    affectedCells: impact.affectedCells ?? 0,
    sourceTarget: impact.target ?? null
  },
  limitation: "The release candidate is a technical artifact. It does not replace human publication approval or privacy review."
});

export const createReleaseArtifactRoutingPlan = (selector: ReturnType<typeof createReleaseCandidateDatasetSelector>) => ({
  schemaVersion: "sodpub-release-artifact-routing-plan-1.54.0",
  generatedAt: new Date().toISOString(),
  routes: [
    {
      consumer: "download",
      artifact: "release-candidate/dataset_for_publication.csv",
      source: selector.selectedDataset,
      mode: selector.releaseMode
    },
    {
      consumer: "ckan-connector",
      artifact: "release-candidate/dataset_for_publication.csv",
      source: selector.selectedDataset,
      mode: selector.releaseMode
    },
    {
      consumer: "rdf-store",
      artifact: "metadata/dcat.ttl",
      source: "metadata/dcat.ttl",
      mode: "metadata-only"
    },
    {
      consumer: "neo4j",
      artifact: "graph/neo4j-import.cypher",
      source: "graph/neo4j-import.cypher",
      mode: "graph-projection"
    }
  ],
  gateRule: selector.requiresHumanPrivacyDecision
    ? "Connector publication must remain disabled until a privacy decision and final publication approval are recorded."
    : "Connector publication may continue through standard approval gates."
});

export const createConnectorDatasetRoutingPolicy = (selector: ReturnType<typeof createReleaseCandidateDatasetSelector>) => ({
  schemaVersion: "sodpub-connector-dataset-routing-policy-1.54.0",
  generatedAt: new Date().toISOString(),
  defaultDatasetForConnectors: "release-candidate/dataset_for_publication.csv",
  connectorPublicationAllowed: selector.requiresHumanPrivacyDecision === false,
  dryRunAllowed: true,
  policy: selector.requiresHumanPrivacyDecision
    ? "Only dry-run connector execution is allowed until privacy and publication decisions are complete."
    : "Connector routing can use the selected release candidate through the normal connector readiness gates.",
  connectorNotes: [
    "CKAN uploads should point to the release-candidate dataset, not directly to improved or redacted internal files.",
    "The selected dataset source must be visible in release/release-candidate-manifest.json.",
    "Privacy-blocked datasets must not be published by connector automation without human approval."
  ]
});

export const createReleaseDownloadIndex = (selector: ReturnType<typeof createReleaseCandidateDatasetSelector>) => ({
  schemaVersion: "sodpub-release-download-index-1.54.0",
  generatedAt: new Date().toISOString(),
  downloads: [
    {
      id: "release-candidate-dataset",
      path: "release-candidate/dataset_for_publication.csv",
      label: "Dataset for publication",
      source: selector.selectedDataset,
      releaseMode: selector.releaseMode,
      recommendedForExternalUse: selector.requiresHumanPrivacyDecision === false
    },
    {
      id: "full-evidence-package",
      path: "sodpub-output.zip",
      label: "Full evidence package",
      source: "package-refresh/sodpub-output.zip or job archive",
      releaseMode: "evidence-package",
      recommendedForExternalUse: true
    },
    {
      id: "privacy-review-bundle",
      path: "privacy/publication-privacy-gate.json",
      label: "Privacy review artifacts",
      source: "privacy and redaction directories",
      releaseMode: "review-evidence",
      recommendedForExternalUse: false
    }
  ]
});

export const createPublicationPackageReadinessGate = (
  selector: ReturnType<typeof createReleaseCandidateDatasetSelector>,
  options?: { packageValid?: boolean | null; metadataReady?: boolean | null; dictionaryReady?: boolean | null }
) => {
  const checks = [
    { check: "release-candidate-selected", passed: Boolean(selector.selectedDataset), observed: selector.selectedDataset },
    { check: "privacy-publication-gate-compatible", passed: selector.requiresHumanPrivacyDecision === false, observed: selector.privacyGateState },
    { check: "package-valid", passed: options?.packageValid === true, observed: options?.packageValid ?? null },
    { check: "metadata-ready", passed: options?.metadataReady === true, observed: options?.metadataReady ?? null },
    { check: "dictionary-ready", passed: options?.dictionaryReady === true, observed: options?.dictionaryReady ?? null }
  ];

  return {
    schemaVersion: "sodpub-publication-package-readiness-gate-1.54.0",
    generatedAt: new Date().toISOString(),
    ready: checks.every((check) => check.passed),
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed)
      ? "ready-for-publication-package"
      : "not-ready-for-publication-package"
  };
};

export const createReleaseCandidateProvenance = (
  selector: ReturnType<typeof createReleaseCandidateDatasetSelector>,
  manifest: ReturnType<typeof createReleaseCandidateManifest>
) => ({
  schemaVersion: "sodpub-release-candidate-provenance-1.54.0",
  generatedAt: new Date().toISOString(),
  activity: "release-candidate-selection",
  used: [
    "improved/dataset_improved.csv",
    "redacted/dataset_redacted.csv",
    "privacy/publication-privacy-gate.json",
    "redaction/redaction-workflow-state.json"
  ],
  generated: [
    "release-candidate/dataset_for_publication.csv",
    "release/release-candidate-manifest.json"
  ],
  selectedDataset: selector.selectedDataset,
  releaseMode: selector.releaseMode,
  manifestVersion: manifest.schemaVersion
});

export const createReleaseCandidateApiContract = () => ({
  schemaVersion: "sodpub-release-candidate-api-contract-1.54.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/release-candidate",
      purpose: "Read release candidate selector, manifest, routing plan, download index, connector routing policy, readiness gate, provenance, and API contract."
    }
  ]
});
