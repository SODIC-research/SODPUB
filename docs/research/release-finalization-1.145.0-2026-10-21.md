# Finalizing SODPUB 1.145.0 — 2026-10-21

The final local source package includes the accumulated 1.145.0 implementation, all nine controlled-recovery tests and their fixture, CI/release result retention and the current documentation. These additions are incorporated into the dated changelog; they are no longer a separate Unreleased increment. Apache-2.0 and the existing branding exclusions remain unchanged. GitHub publication is a separate action.

## Candidate and final artifact identity

The earlier unpublished candidate had 1,257 source files and archive SHA-256 `739eaeb01613fa8ba0b320bea77f6c862ac51e7ca353080084b807af3daff6e0`. Before final packaging, preserve its complete version directory at:

```text
data/releases/candidates/1.145.0-2026-10-21-739eaeb01613/
```

Check every preserved file against its previous size/hash and retain the relocation record. Original candidate/recovery JSON reports are historical observations; paths inside them refer to the locations used during those runs. Their hashes are not rewritten. The final archive uses the usual path:

```text
data/releases/1.145.0/sodpub-1.145.0-source.zip
data/releases/1.145.0/sodpub-1.145.0-source.zip.sha256
data/releases/1.145.0/source-manifest.json
data/releases/1.145.0/verification-summary.json
```

The existing source collector still refuses an occupied version directory; no overwrite flag or relaxed protection is introduced. Final packaging reserves the path only after preserving the candidate. The final archive has a new checksum because it includes additional tests, workflow changes and documentation. It does not replace already published GitHub assets; no such publication was performed in this workspace.

## Verification phases

- The [initial verification](release-verification-1.145.0-2026-10-21.md) passed 1,291 core/research tests, 117 metadata/model/connector/API tests, 16 profile/replay tests, 17 monitoring tests, 37 API checks, 12 unconfigured and 11 configured local connector checks, 29 static frontend checks and all 58 Chromium scenarios. Demo verification checked 1,172 artifacts and 1,180 checksums. Some broad functional suites preceded the manifest version bump; that record describes the exact sequence and corrections.
- Initial working-source and extracted-candidate Docker runs each passed all 17 checks with their own projects/volumes and verified cleanup. They cover the actual built frontend/API, official validation/replay, signoff renewal, downloads, retained state after API recreation, PostgreSQL destination confirmation, CSV work during database failure, eventual audit delivery and persistent background incident recovery.
- The [recovery phase](execution-recovery-verification-2026-10-21.md) added nine real-API scenarios, passing on Windows and Linux with Node.js 24.14.0. Production build inputs remained identical to the candidate. Two terminal-manifest-gap cases deliberately construct the gap offline; orderly runtime close is distinct from production entrypoint signal/deadline testing.
- Finalization rebuilds all four workspaces, type checks them and checks manifest/lock/OpenAPI/CITATION/Compose/README/license consistency. All nine recovery scenarios also passed with the official Node.js 22.23.4 Linux runtime using the existing Linux application dependencies and compiled API/core. Its own application-copy volume and test containers were removed and cleanup was verified. This runtime check does not claim a fresh npm installation or a remote GitHub Actions execution.
- After creating the final ZIP, inspect every member with an independent .NET ZIP reader, verify every size/hash against its file manifest and current source, and compare inner/outer manifests. Check that runtime data, dependencies, build outputs and private environment files are excluded and that the recovery script/fixture are present. Extract into a fresh directory and run all 17 Docker checks from that final source.

The final source comparison binds the previous functional/browser coverage to unchanged production inputs. The final extracted-source Docker run verifies packaging/build/start behavior again. Tests are repeated for new runtimes or the final artifact; the unchanged 58-scenario Chromium suite is retained as its original complete run.

Of the initial candidate's 1,257 source entries, 1,243 remain byte-identical. The fourteen changed existing entries are confined to documentation, citation metadata and the two workflow definitions. Four new entries add the recovery test, its child fixture and the recovery/finalization records. Production code, dependency inputs, frontend sources and earlier browser tests are unchanged.

## Finalization evidence

Evidence is retained under `data/release-finalization-1.145.0-2026-10-21/`, outside the public source ZIP. It includes final build/typecheck logs, Node.js 22 recovery results and runtime/cleanup metadata, candidate preservation metadata, production-source comparisons, workflow/link checks and independent archive verification. The extracted final source retains its own Docker report under its `data/docker-verification/` directory.

The adjacent final `verification-summary.json` records the final archive SHA-256, file count, per-file manifest hash, earlier candidate identity, completed checks, evidence hashes and extraction/container cleanup. Post-packaging results are adjacent assets because an immutable ZIP cannot contain evidence generated after its creation. This workspace has no usable Git repository; its archive origin is a local source snapshot, without an asserted commit or tag.

## Scope

This finalizes version 1.145.0 of the local research prototype. Live CKAN/piveau, Neo4j/object-storage and Zeebe interoperability, arbitrary interruption/device-failure timing, exhaustive control/recovery behavior, distributed execution and the empirical study remain separate work. The Node.js 22 runtime check and locally parsed workflow definitions do not establish successful remote CI. Public release creation, tagging or upload has not been performed.
