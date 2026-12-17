# Supplementary execution record

The [primary evaluation](../../eswc2027-resource-evaluation.md) remains unchanged. One retrospective illustration and five supplementary technical cases using K4 in the same installation. No pooling with the 45 primary cases or across attempts. All times are UTC. The protocol is a local pre-execution freeze. It has no external trusted timestamp or preregistration.

## Provenance and isolation

| Record | Value |
| --- | --- |
| Primary run | `data/eswc2027-resource-evaluation/2026-12-15-run-03` |
| Primary freeze | `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b` |
| Primary evidence manifest | `d5f2b0e0b5138bb442ed53ccdb5f4ce20f8184629f86ca33c32cf2a38cf87440` |
| Declared software | 1.145.0 · unreleased working tree |
| Selected source (1272 files) | `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4` |
| Source archive retained in run 03 | `data/eswc2027-resource-evaluation/2026-12-15-run-03/software/sodpub-1.145.0-source.zip` |
| Source archive SHA-256 | `4479713af2e89750ed03b82d843a906e96ba0c8f8361a25778bee2d14b965ad9` |
| Compiled API/core (2559 files) | `e17a46df434102b4c925439323fd7f9ac12050e92fd7b17687b7021fca74d19c` |
| API build identity | `847fdfe8fdc60967261b916f9d03487684cd9255001f337d9faf55f1b2df8a09` |
| Dependency lock | `04c71b7cbf7951261b07d8c33964a5b8e634ebe54208b6983cd7c1f7e4518f41` |
| Installed inventory (18290 entries, array hash) | `6341ca98e0f6fa575729f7c16c337e72b87bbad3a8e71a3bb2f316a1621244d6` |
| Node | v24.14.0 · win32/x64 · de-DE · UTC |
| Node executable | `63c259c81e5d472b5f11c8d506070130cb04a1ecf84b80377a34ed6ec9048088` |
| Host | Windows 11 Pro N 10.0.26300, AMD Ryzen 7 2700X Eight-Core Processor, 16 logical CPUs, 34281271296 bytes RAM |
| Supplementary execution | `data/eswc2027-supplementary-evaluation/attempt-01` |
| Frozen | `2026-12-15T21:06:54.209Z` |
| Freeze SHA-256 | `aa470eb774edb0ce9911a5ca67390772ae17e9e191eb072bf5caf1f75514e71c` |
| Protocol SHA-256 | `3f68e01bcd847bae0d94e642c195e11d416649d49c00e7c629690efdf540d1cf` |
| Execution start | `2026-12-15T21:07:08.439Z` |
| Execution end | `2026-12-15T21:09:53.597Z` |
| Post-run identity check | true |

The [freeze](../evidence/freeze.json) binds 45 frozen files. They include the protocol, K4 input, all four metadata packages, the profile lock and assets, model, mapping, proposal expectations, decisions and driver. The selected production source, compiled inventory, installed file inventory and Node binary matched the primary references. The preflight used the pinned primary manifest. The end-of-run checks covered software identity, the frozen tree and 68 selected raw primary files. This is a local inventory check. It does not show that the entire environment can be rebuilt.

## Recorded commands

From the repository root, the two commands below generated and consumed the freeze. They are historical commands. Existing attempt directories and started attempts are protected against reuse.

```text
node docs/research/eswc2027-supplementary-evaluation/protocol/supplement.mjs freeze attempt-01
node docs/research/eswc2027-supplementary-evaluation/protocol/supplement.mjs execute attempt-01 aa470eb774edb0ce9911a5ca67390772ae17e9e191eb072bf5caf1f75514e71c
```

The [driver](supplement.mjs) sets UTC and uses the existing local engine, profile cache, local executor, an isolated loopback API data directory and scripted technical credentials. No browser, live publisher or external service is needed for these comparisons. The [case records](../results.json) give full child arguments and timings. Raw per-process stdout, stderr and command records are under `data/eswc2027-supplementary-evaluation/attempt-01/commands/<label>/`. The API request and response records are under `data/eswc2027-supplementary-evaluation/attempt-01/http/`. The full semantic snapshot and restored directory remain under `data/eswc2027-supplementary-evaluation/attempt-01/semantic/` in local storage.

| Command label | Exit | Elapsed ms | Start UTC |
| --- | --- | --- | --- |
| H0-assess | 0 | 1470.223 | 2026-12-15T21:07:08.445Z |
| H0-replay | 0 | 1654.984 | 2026-12-15T21:07:09.922Z |
| H1-assess | 1 | 1671.837 | 2026-12-15T21:07:11.609Z |
| H1-replay | 1 | 1582.910 | 2026-12-15T21:07:13.284Z |
| H2-assess | 1 | 1545.045 | 2026-12-15T21:07:14.896Z |
| H2-replay | 1 | 1585.939 | 2026-12-15T21:07:16.443Z |
| H3-assess | 1 | 1567.622 | 2026-12-15T21:07:18.055Z |
| H3-replay | 1 | 1528.371 | 2026-12-15T21:07:19.624Z |
| M1-preview | 0 | 6089.033 | 2026-12-15T21:08:14.166Z |
| M1-create | 0 | 24466.983 | 2026-12-15T21:08:20.258Z |
| M1-restore | 0 | 28821.867 | 2026-12-15T21:08:44.732Z |
| M1-inspect | 0 | 10038.641 | 2026-12-15T21:09:13.556Z |
| M1-run | 0 | 20284.479 | 2026-12-15T21:09:23.603Z |
| M1-inspect-result | 0 | 1567.285 | 2026-12-15T21:09:43.890Z |

The SHACL CLI uses 0 for conformance and 1 for a completed non-conforming report. The K4 semantic job used a different review from the primary one. All supplementary cases were executed in attempt 01. There were no incomplete or unsuccessful supplementary attempts. H1–H3 intentionally yielded findings. The negative preview in M1 was expected. The earlier primary attempts remain separate. Run 01 recorded 18 passed, 3 failed and 24 blocked cases. Run 02 recorded 33 passed, 3 failed and 9 blocked cases. The evidence manifest links the original attempt analyses.

## How to inspect the evidence

The [JSON](../results.json) retains the W1 reference separately from the five measured cases. The [CSV](../results.csv) has one row per new case. Empty fields denote inapplicable measures. The elapsed times describe these runs only. The [LaTeX tables](../manuscript-tables.tex) use basic table environments. No TeX engine was available for typesetting.

From the repository root, run the following read-only checks with the existing Node dependencies. The first verifies the documentation bundle, including the native assessment archive. The second additionally needs the local raw evidence trees and the original source files.

```text
node docs/research/eswc2027-supplementary-evaluation/protocol/verify.mjs
node docs/research/eswc2027-supplementary-evaluation/protocol/verify.mjs --local
```

The [renderer](render.mjs) reads the recorded outcomes without executing product workflows. Its `--check` option evaluates data assertions and builds documents in memory. Rendering and evidence verification are post-processing. An early in-memory report check stopped because the verification script was still being written. It created no report files and ran no product case. The first checks of the assembled bundle stopped at two misdirected links in the K4 attribution note. After correcting the paths, a second check exposed a verifier error. It treated the JSON datatype string as an RDF term. The verifier now compares the IRI strings and checks the original Turtle report against the assessment fields. The corrections affected no product execution, measurement or raw record.

The documentation bundle contains the selected evidence needed for the reported comparisons. The complete raw records remain under the repository’s ignored `data/` directory. The inventory gives paths and SHA-256 digests for every raw supplementary file. The archived SHACL directories include the locked upstream notices and original files. The semantic snapshot payload, full API tree and raw command logs stay local. Keep raw storage alongside the report for native semantic replay. No publication or archival deposit is implied.
