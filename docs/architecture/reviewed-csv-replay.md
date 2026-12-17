# Review-bound offline CSV replay

Later Unreleased [dataset/full evidence selection](evidence-profiles.md) is retained as an optional replay input and passed into the new run. Absent choices preserve legacy full scope; profile selection does not change reviewed decisions or scoring. Original/result file access now uses the central artifact registry, including the actual `improved/dataset_improved.csv` path, correcting an earlier `improved/dataset.csv` mismatch. Replay and profile-specific compatibility remain unexecuted pending final-window verification.

Unreleased after finalized **1.145.0**. New evidence packages retain a checked replay binding for the initial CSV workflow. The generated shell helper now delegates to the dedicated offline tool; it no longer installs/builds software and starts an unrelated automatic CLI run. Compilation/static inspection are separate from **deferred package-generation, replay, browser, platform and interruption verification**. See the [implementation record](../research/reviewed-replay-implementation-2026-10-24.md).

## Preserve the actual review

New packages contain:

| File under `sodpub-output/` | Meaning |
|---|---|
| `reproducibility/reviewed-replay.json` | Original job/title/description, actual delimiter and automatic/explicit selection, submitted decision array or original automatic-policy mode, source/proposal/result hashes and a software binding. |
| `reproducibility/software-snapshot.json` | Exact observed compiled core `.js` bytes, root/core package manifests, root lockfile, LICENSE and NOTICE, each with path/size/hash. Bytes are base64 data, not an executable bundle used by the tool. |
| `reproducibility/reviewed-replay.sha256` | Convenience checksum of exact manifest bytes; not a separate signature or trusted origin. |
| `reproducibility/replay-command.sh` | Optional Bash wrapper around an explicitly selected trusted `reviewedReplayCli.js`; defaults to inspection. |

The existing original/improved CSV and original `provenance/suggestions.json` remain the data sources. The manifest preserves explicit accept/reject choices, edited proposed values, rationales and review mode. A null decision array means the original unattended policy, rather than fabricated human decisions. Missing explicit choices retain the existing rejection behavior.

The writer checks those inputs against the actual reviewed-suggestion outcome before binding. Its original source and expected result are fixed hash/byte observations. The replay source uses the same guarded writer and first-package/checksum mechanisms as other generated evidence; no prior artifact or finalized release ZIP is rewritten. Older packages without the new binding are refused instead of silently reconstructing decisions or replaying a different workflow.

## Inspect an extracted package

Use a trusted matching source/build and an extracted package directory, not the ZIP itself. No root npm alias or dependency is added. Commands work directly from PowerShell or another shell:

```powershell
npm.cmd run build -w @sodpub/core
node packages/core/dist/reviewedReplayCli.js inspect --package .\data\extracted\sodpub-output
```

Inspection verifies the manifest shape, fixed-path regular files, complete source/proposal/improved CSV hashes, internally reproduced review outcome and the preserved software inventory/bytes. It compares current compiled core/package/lock/LICENSE/NOTICE files and reports current versus original Node version, platform, architecture, timezone and locale. It returns counts and hashes, not raw cells, decisions or rationales.

`softwareFilesMatch` means the observed files match the preserved inventory. `runtimeMatches` separately describes the recorded runtime fields; `softwareMatches` includes both. Current runtime differences are allowed for an explicit run and remain visible in the receipt. Matching result bytes under a different observed context establish only that bounded outcome. Code/lock-file differences refuse replay; the tool never installs dependencies, restores old code or executes the embedded snapshot.

The software identity observes files on disk, not every module byte already loaded in memory. Its `dependencies: lockfile-only-not-installed-bytes` declaration is deliberate. Installed dependency bytes, interpreter binaries/flags, operating-system libraries, containers, external profiles, services and a complete executable environment are not archived or independently verified. Use a trusted matching build/environment where required; complete environment conservation remains separate work.

## Run into a new directory

Copy the `manifestSha256` returned by inspection. Select a new output directory whose parent already exists:

```powershell
node packages/core/dist/reviewedReplayCli.js run --package .\data\extracted\sodpub-output --output .\data\replay-2026-10-24 --manifest-sha256 INSPECTED_MANIFEST_SHA256
```

The source and output must be disjoint. Input/output ancestors must be regular directories without a live/retained API ownership claim. Use a separate extracted copy instead of a live installation job. Output cannot enter this checkout's application, dependency or tool-state trees. It is created exclusively; an existing destination is never merged, overwritten or deleted. Directory/file modes request private access where the platform supports it; Windows ACL behavior is separate.

The tool copies bounded source bytes into a fresh UUID's ordinary core output layout, runs initial preparation and compares the exact regenerated proposal bytes with the retained proposal hash **before** applying any original decisions. Stable proposal IDs, order and all saved proposal fields must agree. It then performs completion using those actual decisions, original inputs and dialect-selection mode. Only the current trusted installed pipeline is invoked; no API job is registered, original case resumed or portal action submitted.

The normal local pipeline emits a new evidence package and new times/job identity. Replay separately compares the exact improved CSV bytes and complete reviewed-suggestion digest. It rechecks source bindings and observed current software/runtime after completion. Changes during the attempt refuse a matched result.

The new output root retains:

- `replay-attempt.json`: pinned original manifest, original/new job IDs, original/current software/runtime observations and declared comparison scope.
- `replay-result.json`: `matched`, `different` or `failed`, exact expected/actual CSV proofs, review-outcome hashes and explicit exclusions when completion succeeds. A failed attempt retains its partial outputs for inspection; a missing/invalid final receipt remains unfinished.
- The fresh UUID's ordinary output tree/ZIP, independent of the original package.

CLI exit 0 means the bounded CSV/review comparison matched, exit 2 means a completed comparison differed, and exit 1 means invalid input or failure. These behaviors are implemented but have not been exercised for this increment. There is no cleanup, automatic retry, mutation of source evidence or upload. A failed attempt needs inspection and a different new output path for an explicit later attempt.

## Boundaries and limits

The manifest and proposal file each permit 128 MiB, with at most 250,000 proposals, aligned with the subsequent [paged review workflow](paged-csv-review.md). Each original/improved CSV permits 64 MiB. Software permits 2,048 compiled modules, 4 MiB per captured file, 16 MiB of file bytes and 24 MiB of serialized software JSON, with bounded directory inventory. Other writer/package budgets remain independent; not every maximum-size combination is guaranteed to complete. Unsupported complete inputs fail rather than producing a partial replay binding. Original code snapshots include compiled test modules when present; preserving those bytes does not run tests. The expanded replay bounds remain unexecuted as verification.

The helper's Bash usage is optional: set `SODPUB_REPLAY_TOOL` to the trusted compiled CLI path and pass `inspect` or explicit `run` arguments. Native Node commands above do not need Bash. The generated helper defaults to inspection and performs no automatic dependency installation/build.

`matched` covers **improved CSV and reviewed suggestions only**. It does not assert identity of every generated report/metadata/provenance file, a bit-for-bit ZIP, post-processing semantic models, later metadata edits, approval/signoff state, portal publication, external validations/services or empirical effectiveness. Runtime differences, local hash trust and incomplete environment preservation remain explicit. The packages contain source data and review text, and the software snapshot contains exact local compiled files/manifests; treat the complete package according to its actual contents.

This complements [sealed preparation/completion](staged-preparation.md), [writer checkpoints](writer-checkpoints.md), the checked original first package and [offline installation snapshots](api-data-snapshots.md). It does not replace their ownership, recovery or installation-preservation procedures.
