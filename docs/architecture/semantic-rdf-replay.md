# Offline semantic RDF replay

Unreleased after finalized **1.145.0**. A native Node tool connects the existing [instance RDF generator](instance-rdf-export.md) to a complete checked [API-data restoration](api-data-snapshots.md). It recomputes one exact retained single-job RDF revision using saved improved CSV/CSVW, accepted models, ontology evidence and retained relationships/targets. It does not repeat initial CSV transformations, approve decisions, replay background jobs, publish or start an API. New reader/writer/CLI/guard behavior remains unexecuted; see the [implementation record](../research/semantic-replay-implementation-2026-10-27.md).

## Software evidence on new exports

The separate [observed Node-runtime capsule](node-runtime-preservation.md) can additionally preserve installed dependency/interpreter bytes and internal links for explicit later preparation. It is not automatically captured by an RDF export or executed by replay, and does not change the narrower software sidecar described below. An independently preserved capsule must be bound to the intended candidate separately; missing original software evidence stays unknown.

Newly created RDF revisions retain `software.json` alongside `instances.ttl` and `evidence.json`. The original evidence references the software file's exact byte hash and a content identity. Existing retained revisions are reused unchanged; missing software evidence is not backfilled or presented as a recorded original environment. A malformed referenced sidecar makes the export damaged rather than silently unrecorded.

The inventory observes current non-`.test.` API code files (`src/*.ts` in source mode, `dist/*.js` in compiled mode, recursively), compiled core `.js`, root/API/core manifests, root lockfile, LICENSE and NOTICE. Entries bind relative paths, sizes and SHA-256. Node version, platform, architecture, timezone and locale are separate explicit runtime-summary fields. Identity excludes observation time. Limits: 4,096 files, 4 MiB per file, 64 MiB total, 1 MiB serialized inventory, bounded directory traversal. The export records it before writing and rechecks its identity before committing the new directory. A failed observation refuses the new export; there is no successful partial inventory or fallback to invented original software.

This is **observed file/runtime-summary evidence**, not attestation of all bytes already loaded by the original process. It does not preserve executable source bytes, installed dependency bytes, Node binaries/flags, OS libraries, container images or external configuration/services. Keep the trusted matching code/environment separately through [installation preservation](installation-preservation.md) and [deployment observations](deployment-observations.md). A lockfile hash alone does not verify installed dependencies. Original RDF actor/timestamps are never rewritten by replay.

## Prepare an isolated restored namespace

Use the ordinary snapshot create/inspect/restore workflow, selecting a **new complete data copy**. Keep its original snapshot and copy separate. Do not start the restored API, execute maintenance mutations, change source files or edit its payloads before replay; exact restoration verification refuses changes. Original jobs/targets, private drafts, histories and the restoration receipt are all checked. Current snapshot bounds remain 10,000 files / 2 GiB, not a selected-job subset. External state is not collected automatically.

Stop all API/maintenance processes for that copy, including watchers/restart policies. The CLI requires `--all-processes-stopped true`, refuses source/ancestor claims and incomplete-restore barriers, and acquires the normal data ownership claim. It never repairs or automatically recovers ownership. The immutable snapshot itself receives no claim or payload mutation. The only temporary source writes are ordinary ownership/maintenance files, excluded by the existing snapshot protocol.

Use the current trusted matching build; no npm alias or dependency is added:

```powershell
node services/api/dist/manageSemanticReplay.js --help
node services/api/dist/manageSemanticReplay.js inspect --snapshot .\data\snapshots\original --data-dir .\data\restored-copy --manifest-sha256 SNAPSHOT_MANIFEST_SHA --job-id JOB_UUID --rdf-revision RDF_REVISION_SHA --software-policy recorded --all-processes-stopped true
```

Replace placeholders with actual observed IDs/hashes. Inspection fully checks snapshot payload and restored inventory/receipt under ownership, verifies the original RDF evidence/Turtle/optional software sidecar, and observes current software. It does **not** invoke the RDF generator. Its stable plan revision binds all input identities, original/current software summaries and the chosen policy. Exit 0 means inspection completed, not that replay will match or recorded software is available; inspect `softwareMatches`.

## Choose the software policy explicitly

| Policy | Requirement and interpretation |
|---|---|
| `recorded` | Original software inventory must exist and match current observed files, mode and runtime-summary identity exactly. It remains a file/summary comparison, not full environment attestation. |
| `current` | Explicitly allow recomputation under current trusted software when the original inventory is absent or different. Preserve that difference/unknown; never relabel this as the original executable environment. |

There is no implicit policy or automatic fallback. Switching policy requires inspecting that policy and using its new plan pin. Source-mode exports need the matching trusted source-mode tool/runtime, for example `node --import tsx services/api/src/manageSemanticReplay.ts ...` where the existing workspace loader is installed. Compiled/source modes intentionally have different inventories. Preserve a matching trusted checkout/build; do not install or execute code named by a retained inventory. Older exports without complete source bindings cannot be reconstructed by guessing them.

## Recompute into a new output

Copy the actual inspected plan `revision`. Select a new output whose parent already exists:

```powershell
New-Item -ItemType Directory -Path .\data\semantic-replays -Force
node services/api/dist/manageSemanticReplay.js run --snapshot .\data\snapshots\original --data-dir .\data\restored-copy --manifest-sha256 SNAPSHOT_MANIFEST_SHA --job-id JOB_UUID --rdf-revision RDF_REVISION_SHA --software-policy recorded --all-processes-stopped true --plan-sha256 INSPECTED_PLAN_SHA --output .\data\semantic-replays\attempt-01 --actor "Operator name" --rationale "Recompute the preserved semantic export"
```

The run recaptures the complete plan under ownership and refuses changed pins/ineligible recorded software before reserving output. Output must be disjoint from restored data and snapshot, outside protected application/dependency/tool trees, and absent. No overwrite, merge, deletion or cleanup occurs. Files/directories request private modes; original ACLs/filesystem metadata are not reproduced or verified on Windows.

The existing already-locked generator runs under its source/direct-target locks with the **original retained graph policy**. It uses the preserved improved CSV and accepted semantic inputs; [review-bound initial CSV replay](reviewed-csv-replay.md) remains separate. Reference evidence/Turtle/software remain data. The replay neither creates a retained export in the source nor changes its ZIP, review history or original case identity.

After computation, the tool verifies the whole original snapshot/restored inventory again and re-observes software. `matched` requires exact Turtle hash/length, retained generator revision/method, source CSV/CSVW bindings and triple count, applicable graph-policy success, unchanged software and complete post-read restoration verification. This is not RDF graph canonicalization or a claim about all metadata/ZIP/provenance files. Different serialization can produce `different` even for equivalent RDF graphs. No source/target rows or classes are silently merged or repaired.

## Retained result and interruption

The new output records `attempt.json` (plan, asserted operator/rationale, original/current identities), `current-software.json`, original `reference-evidence.json` / `reference.ttl`, optional `reference-software.json`, regenerated `replayed.ttl` / `replayed-preview.json`, and final `result.json` with exact artifact proofs. These files contain actual data/IRIs, reviewer evidence and potentially personal metadata; preserve them according to their contents. Console summaries avoid RDF samples. No embedded inventory is executable code.

The final result is written only after the actual ownership-release outcome is known. A missing/invalid result is unfinished. Partial output is preserved. If the generator rejects, nested read lifetime cannot be independently established by this wrapper: retain the ordinary source claim, record failed/retained ownership where possible, and finish the CLI without force-killing. After the process actually ends, use the existing [ownership inspection/recovery procedure](api-data-ownership.md), keep recovery receipts outside the restored payload, inspect the failure and use a **different new output** for any later explicitly chosen run. No automatic replay, takeover or result rewrite occurs. An ownership loss/release failure is explicitly unconfirmed and cannot yield matched/different completion.

SIGINT/SIGTERM requests cooperative cancellation. Existing generator work is awaited; it is not preemptively terminated, and there is no fixed wall-time guarantee. Full snapshot verification can dominate I/O and uses its existing streaming/cancellation bounds. Output limits: Turtle 16 MiB, evidence/preview 2 MiB, software 1 MiB, attempt/final receipt 256 KiB. Failure may leave an empty reservation or partial files, all requiring inspection.

Use the actual returned `resultSha256` for portable byte inspection:

```powershell
node services/api/dist/manageSemanticReplay.js inspect-result --output .\data\semantic-replays\attempt-01 --result-sha256 RESULT_SHA
```

This checks exact layout, all listed artifact bytes, plan/result consistency, original/current software inventories, reference evidence and regenerated preview bindings. It does not inspect current installation data, execute RDF again, attest historical truth or include the full original data/executable environment. Keep the original snapshot and preserved tool separately. Local hashes require a trusted independently retained pin; they are not signatures.

`run` exits 0 for matched, 2 for a completed different result and 1 for failure/refusal. Inspect commands exit 0 for their stated inspection scope. All new native/API/helper/guard, export/legacy/reuse, cancellation/ownership/interruption and platform/provider behaviors remain unexecuted by the agent. Direct verification belongs to **23–30 November 2026**, separately from the survey-tool ranking and empirical study.
