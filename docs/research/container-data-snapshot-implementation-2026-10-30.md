# Stopped-container API-data preservation implementation

Date: **2026-10-30**. Version: **Unreleased**; root and workspace versions remain **1.145.0**. The finalized local 1.145.0 archive remains immutable and does not include this increment.

The [operator workflow and bounds](../architecture/container-data-snapshots.md) connect Docker stop history to actual container-origin API data, independent content passes, existing API snapshot normalization and later restoration inputs. This is an implementation dependency for complete Docker replacement, not a claim that replacement, backup or recovery was executed.

## Source implementation

- Strict pure request/attempt/pass/result contracts with explicit content/source comparison and nullable unperformed controller-software comparison.
- A fixed private single-value API-data environment projection; other Docker environment values are transiently parsed and never returned/persisted by it.
- Bounded streaming TAR/PAX content handling, portable path/tree/collision rules, link/special/sparse refusal, complete framing and payload size/hash accounting. No general archive extraction command or new dependency.
- Complete bounded copying and rechecking of original stop history, three fresh lifecycle/API/build/mount observations and two independently completed fixed container archive clients.
- Private payload staging and the existing actually owned API snapshot producer. Preserve version-1 snapshot semantics rather than asserting ownership inside an unclaimed container filesystem. Retain up to two 2-GiB data copies; this is an explicit storage cost.
- Local-only pinned prefix/history/payload inspection and a private CLI/request template. Incomplete/different/unassessed outcomes remain distinct; partial staging and claims are not cleaned up or retried.

## Allowed evidence and limits

Only compilation/type/syntax checks, the existing OpenAPI export and private builtin filesystem/crypto/raw-source/schema observations are used. Original files, command logs and source/output observations are retained in `data/implementation-container-data-snapshot-2026-10-30/`. An initial API typecheck found an unannotated evolving observation array; explicit return-derived types corrected it without bypassing the input guards. The failed initial log is preserved.

The previous normal development control handle was missing after the usage-limit interruption. Native inspection on **30 October** observed no Node processes/listeners but retained API ownership. No manual claim removal, new API start, recovery command or new feature execution was performed merely to enable source edits. Operational recovery/start, if separately authorized, is distinct from testing the new Docker capture workflow.

No new Docker query, archive fixture, TAR parser, reader, comparator, capture/normalization/inspector constructor/function, CLI/help/example, snapshot/restore or recovery path was invoked as verification. No functional/API/browser/Docker/recovery/empirical test was run.

The full build completed with exit **0** at **12:19:57 UTC**, all workspace type/syntax checks with exit **0** at **12:21:36 UTC**, and the existing OpenAPI export with exit **0** at **12:21:01 UTC**. Vite retains its existing nonfatal bundle-size warning; browser performance was not measured.

The private filesystem/crypto/schema observation at **12:22:22 UTC** checked **38 fingerprints**, **nine emitted modules** and **3,420 actual source/output files**, with no manifest byte/hash mismatch. All four build identities share the **1,100-file / 13,827,802-byte** source snapshot, SHA-256 `4006f8bdaf287de956f5887c509eac7a5e4d2df5e1ef0de42454c58255677428`. Seven source modules were added, two changed and none removed relative to the native-replacement increment. The public OpenAPI is byte-identical, with no route or queue-kind changes or missing local schema references; edited local document links resolve.

All six package/workspace versions remain **1.145.0**. Package/lock, license/notices and observed Compose/Docker/environment/Nginx files match the preceding increment. The finalized local source ZIP still has SHA-256 `0466a908979e0674611da371b9c20da3a0bc57e3bfa1d4dfc16b9960d7cfa1c8`.

## Separate actual development recovery

After implementation and compilation, the existing official ownership inspector confirmed the retained prior local owner and absent maintenance gate. Fresh native evidence confirmed the original PID, all Node processes and service listeners absent. The actual Node hostname matched the recorded owner; the truncated Windows NetBIOS environment name was not substituted for it.

Using the previously authorized operational recovery procedure, the existing offline tool recorded recovery `c204598a-e42c-4528-a5e2-2dfe1255ea89`, phase `recovered`, receipt SHA-256 `9f15f9318e0e634c850ab2894a86bba8295ca77c42ae0a7c2b9ffb572f25a7c7`. Subsequent official inspection at **12:23:39 UTC** confirmed both owner and maintenance absent. There was no manual claim deletion, startup takeover, forced process kill or new recovery implementation. This was real local development restoration, not a recovery test or evidence of the new Docker capture feature. Original observations, exact revision/intent and receipts are retained privately alongside the implementation evidence.

Ordinary `npm run dev` restoration was observed at **12:25:16 UTC**. Exactly three legacy GETs returned HTTP **200**: `/health`, `/api/auth/config` and frontend `/`. Native coordinator/API/frontend identities, listeners and the new owner were retained privately, and `data/local-development/current.json` now describes the actual live control session. A final raw source/output observation follows the starter's ordinary core rebuild. No new Docker command, archive/parser/normalization/inspection example or browser interaction was exercised.

## Remaining evidence

For **23–30 November**, verify actual Docker bind/volume/system-resource variants, source and API environment/build drift, exact complete stop/history/pin binding, complete TAR/PAX/path/link/sparse/trailer/size/metadata limits, changed second streams, interrupted/missing/erroring clients, storage exhaustion and private normalization/claim settlement. Exercise resulting snapshot restoration and candidate data continuity, not just metadata checks. Original container bytes, private normalization, external services and later activation must remain separate scopes.

The scientific comparison still concerns SODPUB versus the survey's other tools; no ranking or effectiveness result is produced here. Cross-version migration, full Docker replacement and external storage/database/broker/portal restoration remain open technical and acceptance work.
