# Archival release implementation, 2026-10-19

Source scope: actual separate dataset evidence versions, current-state gates, retained inventories and ZIP byte receipts, checked history/download, explicit interruption reconciliation, and the missing individual data-dictionary review editor. Software version remains **1.144.2 / Unreleased**. No actual job was archived, no portal was contacted, and no software release/commit/push was performed during implementation.

Implemented:

- Shared archive contracts/limits and a per-job append-only store outside the mutable working output. Hash all regular source files, bind current metadata/signoff/dictionary evidence, freshly validate the directory, copy/compare files, validate the retained copy and generate an independent ZIP.
- Complete receipt before a directory rename, exact receipt hash in committed directory names, repeated source/approval checks, bounded files/bytes/JSON/store capacity and explicit unpublished attempts. No automatic deletion or overwrite.
- Exact UUID request reconciliation: reuse a committed version for the same intent, reject changed request bodies, verify/commit a complete interrupted stage and preserve incomplete attempts. A pending browser request retains ID/intent without credentials and is not retried automatically.
- Five archive API endpoints, optional authentication/role enforcement, receipt-only list semantics, full detail validation, pinned-handle verified ZIP downloads and browser checksum matching with a 128 MiB limit.
- Individual dictionary editor with description, documented datatype, unit/vocabulary/note, review flag, actor and rationale. Current draft-derived readiness, positional column selection and optional API draft-revision conflict handling; the editor always sends the revision. Descriptive edits without explicit new review clear prior review. This does not alter CSV bytes or mapper literal datatypes.
- Main workbench busy/dirty integration, explicit archive preview time, comparison to the checked working candidate and preserved historical versions. Legacy freeze APIs explicitly describe their descriptor-only scope.
- README, changelog, architecture and OpenAPI documentation updated. No new dependencies, root npm scripts or version bump.

Completed verification:

| Command | Result |
| --- | --- |
| `npm.cmd run api:openapi` | Passed; core/API compilation and regenerated OpenAPI with all five archive operations, 200/201 creation/reconciliation responses and the dictionary revision contract. |
| `npm.cmd run build -w @sodpub/api` | Passed, including shared configured-path locking for volume aliases and archive file-handle verification. |
| `npm.cmd run build -w @sodpub/worker` | Passed. |
| `npm.cmd run typecheck -w @sodpub/frontend` | Passed. |
| `npm.cmd run build -w @sodpub/frontend` | Passed; 171 modules. Vite retains its standard warning for the approximately 511 kB entry chunk. |

Verification consists of compilation, production builds, OpenAPI generation and source/schema inspection. All five workspace package versions remain 1.144.2. Functional, browser, concurrency, recovery, ZIP extraction, filesystem, Docker, database and broker tests were not added or run, as requested. No empirical effectiveness or participant observations are claimed. These command results do not establish runtime or power-loss recovery behavior.

Remaining limits: one API owner and cooperating mutation locks; separate archive/audit commits; asserted actor names; application-level append-only storage rather than signatures/WORM or whole-store deletion detection; incomplete attempts preserved for inspection; no independent repeated ZIP-entry extraction; no established power-loss durability, real portal state or external publication. See [operation, recovery and limits](../architecture/archival-releases.md).
