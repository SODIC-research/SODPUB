# Process-event export implementation, 2026-10-18

This Unreleased increment adds a technical observation/export boundary across the existing workflow. Source version remains **1.144.2**. It does not run the planned study, a process-mining tool or a live integration.

Implemented checked single-case JSON/CSV export from locally retained event records through a selected immutable audit head. Verify the anchor and selected source records, preserve original event IDs/types/sequences/checksum references and project bounded operation/control/review/attempt/intent/coordinator/source-time context. Raw payloads, actors, rationales and CSV values are not copied into the export. Empty/oversized/corrupted case behavior is explicit; no silent partial-case export or reconstruction from old SQL history is performed.

The API executor additionally retains actual prospective step callbacks as `execution.step.<step>.<status>` observations. Start observations follow the stop check; completed-step observations precede application of a later stop. Audit failure remains separate from computational success and is visible through the existing ledger/service state. Old runs and CLI/evaluation executions without this coordinator are not backfilled.

Bilingual audit-dashboard controls pin the displayed source store/head and verify returned UTF-8 file bytes against SHA-256 before download. API/OpenAPI, root README, implementation status and architectural scope were updated. [Case/event/timestamp semantics](../architecture/process-event-log.md) distinguish point observations and ingestion/source clocks from measured task durations, complete business execution or independently authenticated human work. No XES/OCEL adapter or automatic empirical/conformance/duration analysis was introduced.

| Static check | Result |
| --- | --- |
| `npm.cmd run api:openapi` | Core/API builds and OpenAPI generation passed |
| `npm.cmd run typecheck -w @sodpub/frontend` | Passed |
| `npm.cmd run build -w @sodpub/frontend` | TypeScript and production Vite build passed, 162 modules |

No functional fixtures, browser downloads, snapshot/corruption/limit tests, downstream imports, database, broker, Docker or study tasks were executed. No new tests were added, following the maintainer's instruction to defer them. Compilation establishes static integration only; runtime/export behavior remains unverified.

The export refers to the checked local store rather than being a portable full ledger replica. Source record checksums cannot be recomputed from the omitted payloads alone. `completeBusinessHistory` remains false, time regressions remain visible, and no digital signature or independent timestamp attestation is claimed. One API process still owns each data directory, with the existing separate domain/audit transaction boundaries and retention limits.
