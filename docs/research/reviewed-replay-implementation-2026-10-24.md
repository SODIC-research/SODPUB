# Review-bound initial CSV replay — 2026-10-24

## Problem and scope

The existing generated `replay-command.sh` installed/built the current checkout and invoked the general CLI with `decisions: null`. It did not preserve the package's actual reviewed inputs and decisions. This **Unreleased increment after finalized 1.145.0** replaces that substitution with a bound offline path for newly generated packages. The user's active instruction defers tests; no package, software snapshot, inspection, replay or fixture was generated/executed for this increment.

The [operation guide](../architecture/reviewed-csv-replay.md) defines source/code binding, exclusive output, runtime observations, outcome scope and remaining limits. This is implementation progress toward repeatability, not a claim that complete installation/software/environment preservation or runtime correctness has been established.

## Connected source

The integration/distribution writer now retains the actual original CSV/proposal/result proofs, title/description, selected delimiter and original automatic/explicit dialect mode, explicit decision array or automatic-policy mode, review mode and full reviewed-suggestion digest. It rederives the review outcome from the retained proposal source before binding. New files are written through existing artifact-capture helpers, with cooperative checkpoints, so new writer receipts/first-package/checksum mechanisms observe their actual successful writes.

The software observation preserves exact compiled core `.js` files, root/core package manifests, root lockfile, LICENSE and NOTICE as bounded base64 data with a checked inventory. The files and inventory are rechecked during capture. Node version/platform/architecture/timezone/locale are recorded separately from installed dependency byte verification, which is explicitly not performed. Snapshot data is never selected as code to execute.

The offline inspector validates fixed regular paths, file proofs, manifest/review/software consistency and current trusted file/runtime observations. Explicit replay requires the inspected manifest hash, matching observed core/lock/notices and a disjoint new output. Runtime differences remain visible; changes to the observed current context during replay refuse completion. The runner invokes the current pipeline, checks exact regenerated proposal bytes before applying the original decisions and compares actual improved CSV/review outcomes. Separate exclusive attempt/result receipts distinguish matched, different and failed attempts, preserving partial output.

No source-package write, automatic dependency install, code restoration, cleanup, retry, API job registration, broker control or portal submission is requested. The generated optional Bash wrapper delegates to an explicitly selected trusted compiled CLI and defaults to inspection. Direct Node commands support the same workflow without Bash. Older packages are not backfilled.

Decision validation replaces repeated full-array lookups with an index that retains the first proposal per ID. This preserves the former first-match interpretation. Static syntax-tree comparison finds one changed statement in the 11-statement decision callback: the lookup. Its other validation/normalization statements remain unchanged. This is source reasoning, not an executed compatibility/performance test.

## Observations

Private/generated evidence is under `data/implementation-reviewed-replay-2026-10-24/`, excluded from release packaging.

| Command/inspection | Observed result | Limit |
|---|---|---|
| Full `npm run build` | Exit 0, five workspaces compiled | Existing Vite large-chunk warning remains. No pipeline/package/replay executed. |
| Final core compilation after binding/inventory edits | Exit 0 | Includes the final replay source and declarations. Other workspace interfaces remain covered by compilation/type checks. |
| `npm run check` | Exit 0, five workspaces | Types/syntax only; the subsequent core compilation includes the final private inventory-closure guard. |
| OpenAPI generation | Exit 0 | No new HTTP route; the offline CLI remains separate. |
| Review callback source comparison | 10 of 11 statements unchanged; one indexed lookup replaces `find` | No validator execution, fixture or timing measurement. |

No npm alias, dependency, version, license, container configuration or immutable release archive was changed. Root and five workspace versions remain 1.145.0. Source-size inventory recognizes the three new modules. Core/API/worker/frontend/monitor builds retain their existing entry points.

## Deferred verification and broader work

No replay/pipeline domain function was invoked by the agent: package generation, software capture/inspection, replay, result comparison, shell helper and fixtures remain unexecuted. No functional, unit, browser, container, filesystem interruption, corruption or platform tests were run or added. Static file/schema/hash observations cannot prove those behaviors.

Actual generation/replay needs to cover accepted/rejected/edited and automatic decisions, missing decisions, dialect selection, unchanged regenerated proposals, source/code/context changes, size refusal, exclusive destinations and interrupted/failed output. The new bound files must also be verified through actual writer receipt/finalization paths. The current default API data remains subject to its own ownership and recovery procedures.

The result compares **improved CSV and reviewed suggestions**, not every generated file/ZIP, complete executable environment, external profile/service state, later semantic models/metadata/approvals, portal publication or empirical effectiveness. Source/API/frontend trees and installed dependencies are not comprehensively archived. Broader installation preservation, historical-package migration and controlled semantic/post-processing replay remain separate work. The finalized source ZIP stays pinned to `0466a908979e0674611da371b9c20da3a0bc57e3bfa1d4dfc16b9960d7cfa1c8`.

On **25 October**, the interrupted terminal handle was unavailable. System inspection found no API/development/maintenance candidate, no process using the retained owner PID and no standard-port listener. The exact retained claim was inspected and explicitly recovered with the existing offline tool under recovery ID `2f834074-13bf-4de8-9131-e7e9668cbfd6`; the recovery receipt SHA-256 is `28ad56f41bee01e60e2705d1f78fe81364341a6e760b0f555e6e7f438245302f`. Subsequent inspection confirmed absent ownership/maintenance files before starting one coordinated development session. No manual claim deletion, job cleanup or automatic startup takeover was used.

The restored API/frontend were confirmed as direct children of the coordinator; read-only health/access-configuration/frontend GETs each returned HTTP 200. Private control-session/PID/owner observations are retained in `development-running.json` and `data/local-development/current.json`. These startup observations do not validate replay or execute a CSV/package workflow. The initially failed automatic approval review was a usage-limit review failure; the same read-only process check and later explicit recovery were successfully reviewed after resumption.

Static relative-link inspection covered 616 links across six documentation files without a missing file. Fourteen source/specification/documentation files have retained fingerprints, and eight package/lock/Compose/environment/Docker boundaries remained byte-identical to the preceding increment. All seven executable source files were rehashed unchanged on resumption. The finalized source archive remains separately pinned as above. The maintainer subsequently set the [30 November delivery target](../technical-delivery-2026-11-30.md), with tests and survey-tool ranking implementation resuming in the final week.
