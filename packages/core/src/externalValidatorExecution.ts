export type ExternalValidatorPlanEntry = {
  id: string;
  label: string;
  commandTemplate: string;
  rawOutputPath: string;
  normalizedOutputKey?: string;
};

export type ExternalValidatorRunResultEntry = {
  id: string;
  label: string;
  command: string;
  executed: boolean;
  exitCode: number | null;
  rawOutputPath: string;
  stdoutBytes?: number;
  stderrBytes?: number;
  error?: string;
};

export type ExternalValidatorResults = {
  dryRun?: boolean;
  enabled?: boolean;
  executionState?: string;
  results?: ExternalValidatorRunResultEntry[];
};

const splitCommand = (command: string) => command.match(/(?:[^\s"]+|"[^"]*")+/g)?.map((part) => part.replace(/^"|"$/g, "")) ?? [];

const severityFromOutput = (output: string, exitCode: number | null) => {
  const lower = output.toLowerCase();
  if (exitCode !== null && exitCode !== 0) return "violation";
  if (lower.includes("violation") || lower.includes("error") || lower.includes("fatal")) return "violation";
  if (lower.includes("warning") || lower.includes("warn")) return "warning";
  return "info";
};

export const createExternalValidatorExecutionProfile = (validators: ExternalValidatorPlanEntry[]) => ({
  schemaVersion: "sodpub-external-validator-execution-profile-1.37.0",
  generatedAt: new Date().toISOString(),
  executionModes: [
    {
      mode: "dry-run",
      description: "Records planned validators without executing commands."
    },
    {
      mode: "controlled-execution",
      description: "Executes validators only when SODPUB_ENABLE_EXTERNAL_VALIDATORS=true and dryRun=false."
    },
    {
      mode: "ci",
      description: "Runs validators in a controlled CI container with explicit tool installation."
    }
  ],
  validators: validators.map((validator) => {
    const commandParts = splitCommand(validator.commandTemplate);
    return {
      id: validator.id,
      label: validator.label,
      command: commandParts[0] ?? null,
      args: commandParts.slice(1),
      rawOutputPath: validator.rawOutputPath
    };
  }),
  safetyRules: [
    "External validators are never executed during deterministic package generation.",
    "Raw validator outputs are preserved before normalization.",
    "Non-zero validator exit codes are normalized as blocking violations unless mapped otherwise.",
    "Validator execution results mark the package stale because evidence artifacts changed."
  ]
});

export const createExternalValidatorCommandAvailability = (validators: ExternalValidatorPlanEntry[], availability?: Record<string, { available: boolean; resolvedCommand?: string | null; error?: string | null }>) => ({
  schemaVersion: "sodpub-external-validator-command-availability-1.37.0",
  generatedAt: new Date().toISOString(),
  validators: validators.map((validator) => {
    const command = splitCommand(validator.commandTemplate)[0] ?? null;
    const status = validator.id ? availability?.[validator.id] : undefined;
    return {
      id: validator.id,
      label: validator.label,
      command,
      available: status?.available ?? null,
      resolvedCommand: status?.resolvedCommand ?? null,
      error: status?.error ?? null
    };
  }),
  allAvailable: validators.length > 0 && validators.every((validator) => availability?.[validator.id]?.available === true)
});

export const normalizeExternalValidatorIssues = (results: ExternalValidatorResults, rawOutputs?: Record<string, string>) => {
  const entries = results.results ?? [];
  return entries
    .filter((result) => result.executed)
    .filter((result) => result.exitCode !== 0 || result.error)
    .map((result) => {
      const raw = rawOutputs?.[result.id] ?? result.error ?? "";
      return {
        validator: result.label,
        validatorId: result.id,
        validatorVersion: null,
        severity: severityFromOutput(raw, result.exitCode),
        message: result.error ?? `Validator ${result.label} exited with code ${result.exitCode}.`,
        path: null,
        source: result.rawOutputPath,
        ruleId: null,
        rawOutputPath: result.rawOutputPath
      };
    });
};

export const createExternalValidatorNormalizedIssues = (results?: ExternalValidatorResults, rawOutputs?: Record<string, string>) => {
  const normalizedIssues = results ? normalizeExternalValidatorIssues(results, rawOutputs) : [];
  return {
    schemaVersion: "sodpub-external-validator-normalized-issues-1.37.0",
    generatedAt: new Date().toISOString(),
    issueCount: normalizedIssues.length,
    issues: normalizedIssues
  };
};

export const createExternalValidatorExecutionSummary = (results?: ExternalValidatorResults) => {
  const entries = results?.results ?? [];
  const executed = entries.filter((entry) => entry.executed).length;
  const failed = entries.filter((entry) => entry.executed && entry.exitCode !== 0).length;
  const skipped = entries.filter((entry) => !entry.executed).length;
  return {
    schemaVersion: "sodpub-external-validator-execution-summary-1.37.0",
    generatedAt: new Date().toISOString(),
    executionState: results?.executionState ?? (results?.dryRun ? "dry-run" : "not-executed"),
    enabled: results?.enabled ?? false,
    validatorCount: entries.length,
    executed,
    skipped,
    failed,
    conforms: entries.length === 0 ? null : failed === 0,
    productionGate: entries.length > 0 && executed === entries.length && failed === 0 ? "passed" : "not-passed"
  };
};

export const createExternalValidatorCiRecipe = () => ({
  schemaVersion: "sodpub-external-validator-ci-recipe-1.37.0",
  generatedAt: new Date().toISOString(),
  dockerfileSketch: [
    "FROM node:22-bookworm",
    "RUN apt-get update && apt-get install -y python3 python3-pip default-jre curl && rm -rf /var/lib/apt/lists/*",
    "RUN pip3 install --break-system-packages pyshacl",
    "RUN npm ci",
    "ENV SODPUB_ENABLE_EXTERNAL_VALIDATORS=true"
  ],
  commands: [
    "npm run build",
    "npm run validate:demo",
    "curl -X POST 'http://localhost:8080/api/jobs/<jobId>/validators/run?dryRun=false'"
  ],
  note: "Exact DCAT-AP.de validator tooling should be pinned to the study profile version."
});

export const createExternalValidatorExecutionApiContract = () => ({
  schemaVersion: "sodpub-external-validator-execution-api-contract-1.37.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/validators",
      purpose: "Read validator execution profile, command availability, normalized issues, execution summary, CI recipe, and API contract."
    },
    {
      method: "POST",
      path: "/api/jobs/:jobId/validators/run?dryRun=false",
      purpose: "Run external validators when enabled and write raw and normalized validator evidence."
    }
  ],
  security: "Validator execution requires data-steward or admin role when role enforcement is enabled."
});
