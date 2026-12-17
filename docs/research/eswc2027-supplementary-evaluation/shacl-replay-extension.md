# Replaying controlled DCAT-AP.de 3.0 assessments

Four frozen inputs exercised a conforming record, a missing title, a warning alone and a mixed set of findings. All four replay pairs agreed on conformance and severity counts. A separate comparison matched every returned finding field in the original order in all three non-empty pairs.

## Protocol and outcomes

H0 reuses the already materialized metadata input from K4 E5 in `data/eswc2027-resource-evaluation/2026-12-15-run-03`. It is technical evaluation metadata with an example contact. DWD supplied the observations only. H1–H3 are separate derivatives. The marker `controlled-test-marker` is an experimental probe. All cases retain the same job identifier and focus node `https://example.org/sodpub/dataset/cdafd83d-035a-4115-be33-34a2985bd2e6`. Each minimal input package contains its own job manifest and metadata. No official shapes were edited.

The notation V/W/I counts violations, warnings and informational findings. Each outcome pairs the Boolean conformance flag with V/W/I. The two exit codes belong to assessment and replay. A passing case means the expected result was observed and replayed.

| Case | Dataset edit | Expected | Original | Replay | Exit codes | Case time (s) | Outcome |
| --- | --- | --- | --- | --- | --- | --- | --- |
| H0 | None | true · 0/0/0 | true · 0/0/0 | true · 0/0/0 | 0 / 0 | 3.163 | passed |
| H1 | Remove title | false · 1/0/0 | false · 1/0/0 | false · 1/0/0 | 1 / 1 | 3.283 | passed |
| H2 | Add versionInfo | false · 0/1/0 | false · 0/1/0 | false · 0/1/0 | 1 / 1 | 3.158 | passed |
| H3 | Remove title and description, add versionInfo | false · 2/1/0 | false · 2/1/0 | false · 2/1/0 | 1 / 1 | 3.120 | passed |

**The warning-only case returned false.** The locked engine treats a warning as a non-conforming report. Each call for H1–H3 completed with exit code 1, the native CLI signal for non-conformance. There were four passed pairs and zero failed, skipped, blocked or incomplete pairs. No case targeted informational findings. Durations include the two CLI calls and the case checks. They do not measure throughput.

## What was compared

The compiled CLI `packages/core/dist/validateDcatProfile.js` ran once per input and again with `--replay` on the corresponding retained assessment directory. The native replay implementation in `packages/core/src/dcatProfile.ts` checks the input, engine, lock, profile and stored report and shapes hashes. It validates again and compares the conformance flag and the three severity totals. Each replay returned `inputHashesVerified=true`.

The [supplementary driver](protocol/supplement.mjs) also compared the complete returned `results` arrays, ignoring JSON object-key order. It checked the raw sequence, an order-independent multiset retaining duplicates, and a normalized multiset. The latter sorts messages and resolves the anonymous warning shape using its locked parent, path, maximum, severity, component and message. Raw equality already held. Equal counts alone would not demonstrate this.

| Case | Flag | Counts | Raw ordered fields | Raw multiset | Normalized multiset |
| --- | --- | --- | --- | --- | --- |
| H0 | true | true | true | true | true |
| H1 | true | true | true | true | true |
| H2 | true | true | true | true | true |
| H3 | true | true | true | true | true |

Each finding includes severity, focus node, property path, value, source shape, constraint component and messages with term type, language and datatype. In both sets the focus and path are named nodes. Every returned finding has `value: null`, including the deprecated property case. The marker occurs in the input. The API returns a structured replay summary and no second report serialization. Full report graph isomorphism, byte equality of two reports and equality of timestamps remain untested.

## Locked dependencies and constraints

The [profile lock](evidence/profile.lock.json) records `govdata-dcat-ap-de-3.0` / `v30_de_spec`, captured `2026-09-17T17:48:34.868Z`. SODPUB 1.145.0 used `rdf-validate-shacl 0.6.5`, N3 2.7.12 and rdfxml-streaming-parser 3.3.0.

- GovData revision `cb9b73a6ff9e4bdf8605ba84d5336da7086ea844` and DCAT-AP revision `7600adb91abd4d724625de3325f856806065da73`.
- Lock `infra/shacl/dcat-ap-de-3.0.lock.json` with SHA-256 `850a1a2dd2245ccc6ee402163c69169c8bae16100b11d7aebfdb66dce79f982b`.
- All four serialized effective shape graphs have SHA-256 `22db2452000d2bbcb852d3504886bcd5d43d4d313c7197414ba2dcc4b58ee486`.
- Each assessment uses 3089 shape quads including the four triples of the existing SODPUB target guard `https://example.org/sodpub/shapes/ExpectedDcatDataset` and 31552 vocabulary context quads.
- The five locked shape files, imports file, 16 directly imported vocabularies and four accompanying files were checked against their individual hashes in the lock. The data graph includes the local vocabulary context. No OWL entailment or recursive import fetching was requested.

### Dataset title

- Node shape `https://semiceu.github.io/DCAT-AP/releases/3.0.0/shacl/dcat-ap-SHACL.ttl#dcat:DatasetShape`.
- Property shape `https://semiceu.github.io/DCAT-AP/releases/3.0.0/shacl/dcat-ap-SHACL.ttl#dcat:DatasetShape/f8b02efd063b8089b72ce9677a1e4a3488eeb9a9`.
- Path `http://purl.org/dc/terms/title` and `sh:minCount 1`.
- Component `http://www.w3.org/ns/shacl#MinCountConstraintComponent` with severity `http://www.w3.org/ns/shacl#Violation`.
- Locked source locations `dcat-ap-SHACL.ttl:1453-1457` and `dcat-ap-SHACL-DE.ttl:661-663` (one-based).

### Dataset description

- Node shape `https://semiceu.github.io/DCAT-AP/releases/3.0.0/shacl/dcat-ap-SHACL.ttl#dcat:DatasetShape`.
- Property shape `https://semiceu.github.io/DCAT-AP/releases/3.0.0/shacl/dcat-ap-SHACL.ttl#dcat:DatasetShape/8f61614144aa7bca188b24f5976593dc08aad0e6`.
- Path `http://purl.org/dc/terms/description` and `sh:minCount 1`.
- Component `http://www.w3.org/ns/shacl#MinCountConstraintComponent` with severity `http://www.w3.org/ns/shacl#Violation`.
- Locked source locations `dcat-ap-SHACL.ttl:1315-1319` and `dcat-ap-SHACL-DE.ttl:585-587` (one-based).

### Deprecated version information

- Node shape `http://dcat-ap.de/def/dcatde/3.0/shacl/Deprecated_owl_versionInfo`.
- The single anonymous property shape under this node has no persistent IRI. The returned blank label `n3-2` is serialization-local.
- Path `http://www.w3.org/2002/07/owl#versionInfo` and `sh:maxCount 0`.
- Component `http://www.w3.org/ns/shacl#MaxCountConstraintComponent` with severity `http://www.w3.org/ns/shacl#Warning`.
- Locked source locations `dcat-ap-de-deprecated.ttl:50-58` (one-based).

## Findings by case

### H0 · Unchanged K4 E5 assessment input

The complete K4 E5 assessment input was used byte for byte.

Original `2026-12-15T21:07:09.753Z` and replay `2026-12-15T21:07:11.470Z`. Input `ae376ceea4ae1a959ff66b0405c4241e2c278bea8bd5032079df76620780388c` (4271 bytes, 27 quads). The original report SHA-256 is `1c6913dfc2286bb15831cde6629bd699be54ba7421eeaeb58644680b1cf2df45`.

Both returned finding arrays are empty. This pair checks conformance and absence of findings only.

[Input](evidence/H0/input.ttl) · [Assessment and all original findings](evidence/H0/assessment.json) · [Original report](evidence/H0/report.ttl) · [Replay and all replayed findings](evidence/H0/replayed.json) · [Comparison](evidence/H0/comparison.json) · [Commands and status](evidence/cases/H0.json).

### H1 · Remove only the dataset title

The prefix at the start of each line marks the operation. Only the dataset subject changes.

```diff
-<https://example.org/sodpub/dataset/cdafd83d-035a-4115-be33-34a2985bd2e6> dcterms:title "Technical resource evaluation sample K4" .
```

Original `2026-12-15T21:07:13.148Z` and replay `2026-12-15T21:07:14.773Z`. Input `e83c1788c036b2d05efdca9d45baf0d6c73facf241b5209b37c5c37a79f807e9` (4139 bytes, 26 quads). The original report SHA-256 is `b4e4ddb80c234e70ba306e33a32267c008a2e57eed09216b72746e46cc278ee7`.

Both returned arrays have the following entries in the same order. Named shape suffixes resolve to the full IRIs above.

| Position | Constraint key | Severity | Source shape | Exact message |
| --- | --- | --- | --- | --- |
| 1 | title | Violation | `f8b02efd063b8089b72ce9677a1e4a3488eeb9a9` | `"dcat:Dataset: dcterms:title MUSS MINDESTEN einmal vorkommen."@de` |

[Input](evidence/H1/input.ttl) · [Assessment and all original findings](evidence/H1/assessment.json) · [Original report](evidence/H1/report.ttl) · [Replay and all replayed findings](evidence/H1/replayed.json) · [Comparison](evidence/H1/comparison.json) · [Commands and status](evidence/cases/H1.json).

### H2 · Add a controlled deprecated owl:versionInfo literal to the dataset

The prefix at the start of each line marks the operation. Only the dataset subject changes.

```diff
+<https://example.org/sodpub/dataset/cdafd83d-035a-4115-be33-34a2985bd2e6> <http://www.w3.org/2002/07/owl#versionInfo> "controlled-test-marker" .
```

Original `2026-12-15T21:07:16.295Z` and replay `2026-12-15T21:07:17.937Z`. Input `208e95b8f0392ba6e36fca465312a22f7dfa4e754ca5051964c31d1b61996339` (4416 bytes, 28 quads). The original report SHA-256 is `8d2da18d0fc9e9cc6b53dc72d60eb40aff0c388e1c526d8d5e331c0d34877a96`.

Both returned arrays have the following entries in the same order. Named shape suffixes resolve to the full IRIs above.

| Position | Constraint key | Severity | Source shape | Exact message |
| --- | --- | --- | --- | --- |
| 1 | versionInfo | Warning | `_:n3-2` | `"Deprecated: owl:versionInfo soll nicht mehr verwendet werden."^^xsd:string` |

[Input](evidence/H2/input.ttl) · [Assessment and all original findings](evidence/H2/assessment.json) · [Original report](evidence/H2/report.ttl) · [Replay and all replayed findings](evidence/H2/replayed.json) · [Comparison](evidence/H2/comparison.json) · [Commands and status](evidence/cases/H2.json).

### H3 · Remove the dataset title and description and add the same deprecated literal

The prefix at the start of each line marks the operation. Only the dataset subject changes.

```diff
-<https://example.org/sodpub/dataset/cdafd83d-035a-4115-be33-34a2985bd2e6> dcterms:title "Technical resource evaluation sample K4" .
-<https://example.org/sodpub/dataset/cdafd83d-035a-4115-be33-34a2985bd2e6> dcterms:description "Prespecified technical evaluation; automated asserted actor, no independent domain judgment." .
+<https://example.org/sodpub/dataset/cdafd83d-035a-4115-be33-34a2985bd2e6> <http://www.w3.org/2002/07/owl#versionInfo> "controlled-test-marker" .
```

Original `2026-12-15T21:07:19.483Z` and replay `2026-12-15T21:07:21.062Z`. Input `6aea280919a5ac4be7844708adcaf2aef68b14660500f76db58373552c2fdcf7` (4093 bytes, 26 quads). The original report SHA-256 is `9f2a31ed7327e0589356981f9c04db7202cf4fb5e89f1564e25a3ce254d765d9`.

Both returned arrays have the following entries in the same order. Named shape suffixes resolve to the full IRIs above.

| Position | Constraint key | Severity | Source shape | Exact message |
| --- | --- | --- | --- | --- |
| 1 | description | Violation | `8f61614144aa7bca188b24f5976593dc08aad0e6` | `"dcat:Dataset: dcterms:description MUSS MINDESTEN einmal vorkommen."@de` |
| 2 | title | Violation | `f8b02efd063b8089b72ce9677a1e4a3488eeb9a9` | `"dcat:Dataset: dcterms:title MUSS MINDESTEN einmal vorkommen."@de` |
| 3 | versionInfo | Warning | `_:n3-2` | `"Deprecated: owl:versionInfo soll nicht mehr verwendet werden."^^xsd:string` |

[Input](evidence/H3/input.ttl) · [Assessment and all original findings](evidence/H3/assessment.json) · [Original report](evidence/H3/report.ttl) · [Replay and all replayed findings](evidence/H3/replayed.json) · [Comparison](evidence/H3/comparison.json) · [Commands and status](evidence/cases/H3.json).

## Evidence and limits

The [archived assessment directories](evidence/assessments.tar.gz) contain the native input, report, effective shapes, lock and all local dependencies for each case. Each member under `Hn/assessment/` is copied from `data/eswc2027-supplementary-evaluation/attempt-01/shacl/`. Original timestamps and digests are retained in the records. The archive uses fixed container timestamps. The [manifest](evidence-manifest.json) binds individual members and the archive.

The base input is `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K4/namespace/api-data/cdafd83d-035a-4115-be33-34a2985bd2e6/sodpub-output/validation/official-dcat/0aea2f6c-8488-47d8-ab60-f8f4dc960e8a/input.ttl`. Frozen patches and expected outcomes are in `data/eswc2027-supplementary-evaluation/attempt-01/frozen/protocol.json`. The standalone case JSON files give exact command arguments, times, exit codes and log paths. The original and replayed findings are also embedded in [results.json](results.json).

This evaluates selected cardinality constraints under one locked engine. The locked upstream profile was under development. The evidence does not establish hosted validator equivalence, portal ingestion, coverage of every DCAT rule or correctness of the underlying observations.

See the [manifest](evidence-manifest.json) for repository paths, sizes and SHA-256 digests. The [frozen protocol](evidence/protocol.json) and [software identity](evidence/software.json) precede execution.
