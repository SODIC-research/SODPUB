# Empirical evaluation tooling verification — 2026-09-30

Scope: Unreleased local preparation and descriptive-analysis tooling after prepared source version 1.143.0. These checks use synthetic sources, reference judgments, condition names and observations in isolated temporary directories. No human study, recruitment, independent real-world assessment, portal publication or empirical effectiveness result is claimed.

## Implemented and checked

- `freeze`: validates six distinct source snapshots and their complete reference judgments, retains protocol/analysis/instrument/instruction/provenance/software evidence hashes, records the seeded allocation and analysis runtime, and exclusively creates a lock.
- `verify`: rebuilds the evidence snapshot from retained bytes and detects changed inputs, manifest, allocation or runtime. Checksums and local timestamps do not authenticate human judgments, installed dependency contents or an external preregistration.
- `init-runs`: writes 36 bound, unobserved templates. A fresh template collection yields `no-observations`, zero observed runs and null outcome summaries.
- `analyze`: validates allocation/hash/tool/timing bindings, recomputes repair outcomes, preserves all planned slots and checks supplemental files. Outputs descriptive condition/participant/dataset/order/status views with explicit defined/missing counts. Independent manual ratings are retained, not automatically interpreted.

## Executed verification

| Check | Result |
|---|---|
| Targeted study scoring/CLI/analysis tests during implementation | 18 passed before the final additional complete-failure regression. |
| `npm test` on final implementation | 1,132 passed, zero failures, including all ten new collection/freeze/analysis cases and the existing nine study-scoring/CLI cases. |
| `npm run check` | All four workspace type checks passed. |
| Core compilation | Passed as part of `npm test`. |

The new cases cover unchanged and mixed-quality output, correct repair precision/recall, introduced errors, ambiguous changes, natural/seeded and header/cell separation, malformed output, broken row IDs, missing output, absent planned runs, complete collections containing only failures, zero/unknown/invalid timing, pre-freeze observations, missing failure reasons, changed tool versions, duplicate/unplanned runs, altered references/manifests/runtime, duplicate source snapshots, path traversal, supplemental-file integrity, deterministic reanalysis and refusal to overwrite existing evidence. CLI writes are UTF-8 and distinguish execution errors from retained unfavorable observations.

Logs are retained locally as `data/study-evaluation-build.log`, `data/study-evaluation-tests.log`, `data/study-evaluation-full-tests.log` and `data/study-evaluation-typecheck.log`. The full-suite log contains the final core build and all 19 study-related tests. Test fixture cleanup checks its temporary-directory boundary; it does not change user jobs or production services. Browser/API/container suites were not repeated because the application routes, UI and Docker configuration were unchanged.

## Remaining scientific work

The actual corpus, baseline tools, independent reference assessments, primary endpoint, final task instructions and manual outcome rubrics must be agreed before real collection. Participant recruitment, observation and independent metadata/audit/control ratings remain human work. The proposed six-person pilot is descriptive and is not a justified confirmatory sample size. The CLI does not detect fabricated observations or establish representative sampling, assess scale validity, model clustered effects, calculate significance or prove a dissertation contribution. Historical generated technical reports remain separate from the new observation collection.

See the [workflow](empirical-evaluation.md), [proposed protocol v0.3](evaluation-protocol.md), [analysis-plan template](study-analysis-plan.template.md) and [instrument template](study-instruments.template.md).
