export type OperatorActionHistoryEntry = {
  actionId: string;
  label?: string;
  endpoint: string;
  method: string;
  result: "completed" | "failed" | "skipped";
  actor?: string | null;
  requestedAt: string;
  completedAt?: string | null;
  evidenceEffect?: string | null;
  requiresRefreshAfterwards?: boolean;
  error?: string | null;
};

export type OperatorActionHistoryArtifact = {
  schemaVersion: string;
  generatedAt: string;
  actions: OperatorActionHistoryEntry[];
};

export const createOperatorActionHistorySchema = () => ({
  schemaVersion: "sodpub-operator-action-history-schema-1.43.0",
  generatedAt: new Date().toISOString(),
  fields: {
    actionId: "string",
    label: "string optional",
    endpoint: "string",
    method: "GET|POST|PUT|PATCH|DELETE",
    result: "completed|failed|skipped",
    actor: "string|null optional",
    requestedAt: "ISO-8601 timestamp",
    completedAt: "ISO-8601 timestamp|null optional",
    evidenceEffect: "string|null optional",
    requiresRefreshAfterwards: "boolean optional",
    error: "string|null optional"
  },
  rule: "Every frontend-triggered operator action should append one immutable history entry."
});

export const appendOperatorActionHistoryEntry = (history: OperatorActionHistoryArtifact, entry: OperatorActionHistoryEntry): OperatorActionHistoryArtifact => ({
  schemaVersion: "sodpub-operator-action-history-1.43.0",
  generatedAt: new Date().toISOString(),
  actions: [...(history.actions ?? []), entry]
});

export const createOperatorActionOutcomeSummary = (history?: OperatorActionHistoryArtifact) => {
  const actions = history?.actions ?? [];
  const completed = actions.filter((action) => action.result === "completed").length;
  const failed = actions.filter((action) => action.result === "failed").length;
  const skipped = actions.filter((action) => action.result === "skipped").length;
  const refreshRequired = actions.filter((action) => action.requiresRefreshAfterwards === true && action.result === "completed").length;
  return {
    schemaVersion: "sodpub-operator-action-outcome-summary-1.43.0",
    generatedAt: new Date().toISOString(),
    totalActions: actions.length,
    completed,
    failed,
    skipped,
    refreshRequiredAfterCompletedActions: refreshRequired,
    lastAction: actions.at(-1) ?? null,
    state: failed > 0 ? "attention-required" : refreshRequired > 0 ? "refresh-recommended" : "ok"
  };
};

export const createOperatorActionResultIndex = (history?: OperatorActionHistoryArtifact) => {
  const actions = history?.actions ?? [];
  const byActionId = new Map<string, OperatorActionHistoryEntry[]>();
  for (const action of actions) {
    byActionId.set(action.actionId, [...(byActionId.get(action.actionId) ?? []), action]);
  }

  return {
    schemaVersion: "sodpub-operator-action-result-index-1.43.0",
    generatedAt: new Date().toISOString(),
    actionIds: Array.from(byActionId.keys()).sort(),
    results: Array.from(byActionId.entries()).sort(([a], [b]) => a.localeCompare(b)).map(([actionId, entries]) => ({
      actionId,
      count: entries.length,
      completed: entries.filter((entry) => entry.result === "completed").length,
      failed: entries.filter((entry) => entry.result === "failed").length,
      lastResult: entries.at(-1)?.result ?? null,
      lastCompletedAt: entries.at(-1)?.completedAt ?? null
    }))
  };
};

export const createOperatorActionLifecyclePolicy = () => ({
  schemaVersion: "sodpub-operator-action-lifecycle-policy-1.43.0",
  generatedAt: new Date().toISOString(),
  lifecycle: [
    {
      state: "available",
      description: "Action appears in the quick action registry and command palette."
    },
    {
      state: "requested",
      description: "User explicitly triggers the action through a specialized API endpoint."
    },
    {
      state: "completed",
      description: "Endpoint returns successfully and writes action history."
    },
    {
      state: "failed",
      description: "Endpoint returns an error and should write an action failure entry when possible."
    },
    {
      state: "refresh-required",
      description: "Action mutated evidence and package refresh should run before release or archival download."
    }
  ],
  rule: "Action history is evidence and should be included in package refresh after mutations."
});

export const createOperatorActionReplayPlan = () => ({
  schemaVersion: "sodpub-operator-action-replay-plan-1.43.0",
  generatedAt: new Date().toISOString(),
  replayInputs: [
    "operator-console/operator-action-history.json",
    "operator-console/quick-action-registry.json",
    "audit/audit-event-export.json"
  ],
  replayLimitations: [
    "External side effects such as Neo4j smoke queries or connector dry-runs may depend on environment configuration.",
    "Release freeze cannot be replayed as a mutation against a frozen release without creating a new release candidate.",
    "Replay should be performed on a copied evidence package."
  ],
  output: "operator-console/operator-action-replay-report.json"
});

export const createOperatorActionHistoryApiContract = () => ({
  schemaVersion: "sodpub-operator-action-history-api-contract-1.43.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/operator-actions",
      purpose: "Includes action history, outcome summary, result index, lifecycle policy, replay plan, and history API contract."
    }
  ],
  writeBehavior: "Specialized mutating endpoints append action history entries when they are triggered through the operator action layer."
});

export const createOperatorActionReplayReportPlaceholder = () => ({
  schemaVersion: "sodpub-operator-action-replay-report-1.43.0",
  generatedAt: new Date().toISOString(),
  replayState: "not-executed",
  replayedActions: 0,
  warnings: []
});
