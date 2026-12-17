import { ChangeSuggestion } from "./types.js";

export const createEnvironmentSnapshot = (jobId: string) => ({
  schemaVersion: "sodpub-environment-0.4.0",
  generatedAt: new Date().toISOString(),
  jobId,
  runtime: {
    node: process.version,
    platform: process.platform,
    arch: process.arch,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
  },
  packageManager: "npm workspaces",
  reproducibilityNote: "This file records the local runtime context used for the evidence package generation. Container image digests should be added by deployment pipelines."
});

export const createReplayScript = (_jobId: string) => `#!/usr/bin/env bash
set -euo pipefail
: "\${SODPUB_REPLAY_TOOL:?Set SODPUB_REPLAY_TOOL to reviewedReplayCli.js in a trusted matching build}"
package_root="$(cd -- "$(dirname -- "$0")/.." && pwd)"
mode="\${1:-inspect}"
if [[ $# -gt 0 ]]; then shift; fi
exec node "$SODPUB_REPLAY_TOOL" "$mode" --package "$package_root" "$@"
`;

export const createDecisionMatrix = (suggestions: ChangeSuggestion[]) => ({
  schemaVersion: "sodpub-human-review-matrix-0.4.0",
  generatedAt: new Date().toISOString(),
  summary: {
    suggestionsTotal: suggestions.length,
    accepted: suggestions.filter((suggestion) => suggestion.accepted).length,
    rejected: suggestions.filter((suggestion) => !suggestion.accepted).length
  },
  decisions: suggestions.map((suggestion) => ({
    suggestionId: suggestion.id,
    rule: suggestion.rule,
    column: suggestion.column,
    rowIndex: suggestion.rowIndex,
    accepted: suggestion.accepted,
    confidence: suggestion.confidence,
    rationale: suggestion.rationale ?? null,
    requiresHumanAccountability: suggestion.confidence < 0.98 || suggestion.rule.includes("boolean")
  }))
});
