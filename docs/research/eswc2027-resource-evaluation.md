# SODPUB resource evaluation for ESWC 2027

Paper: **SODPUB: Evidence-Centric Workflows for Reproducible Semantic Open Data Publishing**. Category: Workflows, Services, and APIs.

Report generated 2026-12-15T14:36:53.416Z. This is a technical, within-implementation resource evaluation; it is not an independent reproduction, domain-quality study, FAIR assessment or tool ranking.

## Frozen identity and configuration

- Selected execution: `data/eswc2027-resource-evaluation/2026-12-15-run-03`. Freeze committed at **2026-12-15T14:24:34.629Z**, before `execution-start.json` and case collection.
- Freeze manifest: `data/eswc2027-resource-evaluation/2026-12-15-run-03/freeze-manifest.json`; SHA-256 `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- Declared software **1.145.0**, Unreleased working tree; selected production source SHA-256 `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`. This is not the unchanged October source archive or a newly published release.
- Runtime **v24.14.0**, win32/x64, timezone UTC, locale de-DE. Node executable SHA-256 `63c259c81e5d472b5f11c8d506070130cb04a1ecf84b80377a34ed6ec9048088`. Complete versions/OS/CPU and installed dependency bytes/link inventory are frozen separately.
- Actual entry point: compiled API app factory in an isolated loopback child; native implemented replay tools and official validation functions. No ordinary installation data directory is used.
- Frozen protocol: `data/eswc2027-resource-evaluation/2026-12-15-run-03/protocol.json`; datasets, decisions, metadata, generic ontology, negative controls and all harness files are pinned. The original source ZIP and compiled API/core files are preserved under `data/eswc2027-resource-evaluation/2026-12-15-run-03/software/`.
- Validation assets: `data/eswc2027-resource-evaluation/2026-12-15-run-03/validation-assets.json` and `validation-profile/`, with the exact official lock, 26 assets and rdf-validate-shacl 0.6.5. No upstream download occurs during collection.
- Post-execution identity: `data/eswc2027-resource-evaluation/2026-12-15-run-03/post-execution-identity.json`: `{"observedAt":"2026-12-15T14:36:13.982Z","productionSourceUnchanged":true,"compiledOutputsUnchanged":true,"installedDependenciesUnchanged":true,"harnessUnchanged":true,"executableUnchanged":true}`.

### Exact retained identities and execution commands

| Component | Build identity SHA-256 | Compiled output SHA-256 |
| --- | --- | --- |
| api | `847fdfe8fdc60967261b916f9d03487684cd9255001f337d9faf55f1b2df8a09` | `e17a46df434102b4c925439323fd7f9ac12050e92fd7b17687b7021fca74d19c` |
| worker | `51876e5996ff80328a7fc8c2c1179696edd8731c903ec18549eed29fc745173c` | `0f5575c444f15538b6e53e44a95ad0c5a1f98f712e9a880b1cdbe8a800596233` |
| frontend | `9a68c0527d9e35042520e4e3f4de081f2dc0388848eb6ac469516b402c29ff17` | `0a66819e7fbd9295ddd97448bb524a076829e2537e7f11ea7ec640cf5bf799e2` |
| monitor | `da42a75ba93613cc44693e98a229eacf10eaf2336d0620bbfed6df10402a45a1` | `bdd43abedce9e2c14cf0587cc5404679cc0b161b0b1b6401c2ffe78634f22a24` |

- Source archive: `sodpub-1.145.0-source.zip`, SHA-256 `4479713af2e89750ed03b82d843a906e96ba0c8f8361a25778bee2d14b965ad9`; source inventory SHA-256 `fccbc66fcc845967dcbbf0041790df5cdf9b1c6bdb705d5783c9b1bda44734ee`.
- Installed-dependency inventory SHA-256: `4395ae5ef966f9883694f3dc08be801938eb39071084af594f66833acd0100e9`.
- Validation-asset inventory SHA-256: `af2241f1205e7ccef9472934b64a4a92da4f6044a79a554b39dd909604c3ecf7`.
- Environment record SHA-256: `ae9b62015ff772063cf1061c8ce818934bd4d54da1abe1d7c76e13d834cf3c0e`.
- Protocol SHA-256: `4d179986c5eb087c9f1d4f2f9e7fbafc598db1976c5e72b96b58e5f7269d64d8`.
- Harness records: `scripts/eswcResourceEvaluation.mjs` `cac413268f1090eedb191205c78c94821967e82a16eb221fdfd533f266ded033`; `scripts/eswcResourceEvaluationServer.mjs` `f795083264e3a204055fdd35a1420d1c8a711f1b3d1a4359fd54d691372381e9`; `scripts/eswcResourceEvaluationReport.mjs` `109f6568efe54f714499b0d849e82c57ed8492adb3177c4b37c6026c5b9444f9`.

Freeze command: `node scripts/eswcResourceEvaluation.mjs prepare data/eswc2027-resource-evaluation/2026-12-15-run-03`. Execute command: `node scripts/eswcResourceEvaluation.mjs run data/eswc2027-resource-evaluation/2026-12-15-run-03 5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`. Render command after completion: `node scripts/eswcResourceEvaluationReport.mjs data/eswc2027-resource-evaluation/2026-12-15-run-03`. Native replay/snapshot argv, UTC timestamps, working directory, exit statuses and stdout/stderr are retained per command below; actual API requests and responses are under `http/`.

Snapshot capacity: `standard`; Prior complete three-job research snapshot restored successfully but native semantic replay plan rejected its 11,224-file namespace. This amended configuration uses one NEW complete API namespace per dataset with the existing standard capacity. Every namespace file is retained; no filtered snapshot or application fix. The larger-namespace limitation remains a failed result in the retained preceding attempt.


## Dataset scope

Original experimental inputs are the three existing **20-row prepared samples**, not the complete provider tables. Their selection/intake records link back to the original provider-source hashes. No defects, observations, or independent labels are invented.

| Dataset | Rows selected / source / eligible | Input bytes | Input SHA-256 | Columns incl. study ID |
|---|---|---|---|---|
| K2 | 20 / 627 / 627 | 2727 | `cffb30ddc16b0a05d591fe6b408309fd23bf1a69e23e3f5bdef739fa83fe587a` | 5 |
| K4 | 20 / 12663 / 366 | 1171 | `8039a37cb6ba5e3adb5d257e1666bdcd1c9f91672507498f2206ddb6b68cd992` | 6 |
| K5 | 20 / 268519 / 12847 | 721 | `9a84944e244cde81f7a2430f7aaa0b66b64d71081752427f7a7af25970480926` | 7 |

The experiment inputs, selection/intake/source notes and generic ontology are retained under `data/eswc2027-resource-evaluation/2026-12-15-run-03/inputs/`. Source-specific data licenses remain in those notes; the software license does not replace them.

## Prespecified method and interpretation

Original proposal order, one first proposal per (rowIndex,columnIndex); later conflicting targets rejected. Ordinal modulo 3: 0 accept proposed value, 1 reject, 2 accept explicit original value (no-op). Remaining cycles repeat. No new or seeded proposals. Zero observed categories are reported as such.

The actor is `eswc2027-evaluation-harness`. Explicit requests are automated evaluation decisions. An internally recorded `human-review` mode does not turn them into human or independent reference judgments. E2 independently checks source positions, final CSV cells, decision-ledger coverage and the PROV-O applied-change identifiers. It does not call the product's transformation function as its expected-output oracle, but shares its CSV parser.

E3 invokes the implemented reviewed CSV replay. Canonical reviewed-suggestion artifacts are additionally serialized through the exported product review projection, separately from original and replay package inputs, and their digests must match each package's retained protocol binding. This is a within-implementation replay check, not an independent review algorithm.

One primary Observation per study_row_id in column 0; each positional column mapped explicitly to an xsd:string property; no inferred domain semantics; original and replay graphPolicy={acyclic:true} This does not evaluate ontology alignment or substantive class/property correctness. The acyclicity policy is bound and compared, but these literal-only graphs do not stress object-relation cycles.

E5 compares the original and replayed conformance flags and severity counts. A negative SHACL assessment can pass the **replay-equality** requirement; it is never reported as conforming.

E6 uses disposable controlled copies. The incompatible-software control appends an inert comment to a private compiled `core/version.js`, retaining the declared release version and sharing the frozen dependency installation. A negative pass requires an actual relevant rejection signal; a timeout, arbitrary import error, or merely existing test definition does not qualify.

Case durations are single-run elapsed observations including the work inside each case. Setup/snapshot and subprocess durations are retained separately. They do not establish throughput, general performance, or statistical significance.

## Setup and execution attempts

| Selected-run setup | Status | Seconds | Failure detail |
|---|---|---|---|
| K2-isolated-api-start | passed | 1.971 |  |
| K2-upload | passed | 1.352 |  |
| K2-reviewed-semantic-model | passed | 5.052 |  |
| K4-isolated-api-start | passed | 1.955 |  |
| K4-upload | passed | 1.610 |  |
| K4-reviewed-semantic-model | passed | 4.933 |  |
| K5-isolated-api-start | passed | 2.103 |  |
| K5-upload | passed | 1.359 |  |
| K5-reviewed-semantic-model | passed | 5.834 |  |
| K2-complete-offline-api-snapshot | passed | 68.019 |  |
| K4-complete-offline-api-snapshot | passed | 62.886 |  |
| K5-complete-offline-api-snapshot | passed | 65.633 |  |

| Retained attempt | Phase | Observed outcome |
|---|---|---|
| `data/eswc2027-resource-evaluation/2026-12-15-run-01` | execution recorded | {"passed":18,"failed":3,"skipped":0,"blocked":24} |
| `data/eswc2027-resource-evaluation/2026-12-15-run-02` | execution recorded | {"passed":33,"failed":3,"skipped":0,"blocked":9} |
| `data/eswc2027-resource-evaluation/2026-12-15-run-03` | execution recorded | {"passed":45,"failed":0,"skipped":0,"blocked":0} |

### Attempt diagnosis: data/eswc2027-resource-evaluation/2026-12-15-run-01

All three native CSV replay commands exited 0 and recorded matched CSV and reviewed-suggestion digests. E3 case status remains failed because the driver incorrectly read packageRelativePath (a ZIP) as a directory during supplementary artifact extraction. E6 CSV cases remain blocked. Standard snapshot preview rejected the complete isolated data tree at its implemented 10,000-file bound; no RDF replay was executed, and corresponding E4/E6 cases remain blocked. A new freeze will correct only the research driver ZIP sibling path and select the already implemented research snapshot capacity; product source, compiled files, dependencies and versions remain unchanged.

Evidence: `data/eswc2027-resource-evaluation/2026-12-15-run-01/attempt-analysis.json`. The original case statuses have not been rewritten.

### Attempt diagnosis: data/eswc2027-resource-evaluation/2026-12-15-run-02

The complete research-capacity snapshot and restoration succeeded (11,224 files; 171,373,986 bytes). All three native RDF inspections then exited 1 with semantic-replay-plan-invalid, so no RDF generator replay executed in this attempt; E4 remains failed and nine dependent RDF negative cases remain blocked. Static inspection finds a 10,000-file/2-GiB bound in packages/core/src/semanticReplay.ts:79, also present in its unchanged compiled validator, whereas the research snapshot supports a larger namespace. This explains a concrete incompatibility in the frozen implementation; it is not reported as successful rejection of an adversarial case. The next explicitly amended configuration will use a separate NEW complete API namespace per dataset and standard-capacity snapshots. It will retain every file in each namespace and will not trim, filter or alter the failed research snapshot, change application code or change release versions. Outcomes across configurations will not be pooled as independent repetitions.

Evidence: `data/eswc2027-resource-evaluation/2026-12-15-run-02/attempt-analysis.json`. The original case statuses have not been rewritten.

### Attempt diagnosis: data/eswc2027-resource-evaluation/2026-12-15-run-03

The selected configuration completed all 45 planned cases; exact per-case statuses remain in the original records. Dataset identities are K2: Muenster municipal electoral districts (2024); K4: DWD wind observations (2024); K5: Accident Atlas Saxony (2024). It uses the unchanged 1.145.0 compiled implementation, with one complete isolated API namespace per dataset. The elapsed collection interval is 2026-12-15T14:24:49.730Z to 2026-12-15T14:36:14.813Z (685083 ms); preparation, case and setup times are separately retained, and this is not a throughput benchmark.

Complete namespace snapshots: K2 3741 files / 56352130 bytes; K4 3742 files / 58651258 bytes; K5 3743 files / 56372224 bytes. None was filtered or pruned. These bounded successful replays do not resolve the preceding combined 11,224-file research-snapshot failure.

Freeze interpretation: the local SHA-256 lock and local UTC timestamps are integrity records, not an external preregistration, trusted timestamp, signed build attestation or Git commit. Execution reused compiled files whose retained local build records match selected source/output digests; no clean reinstall, independent rebuild or independent researcher reproduction was performed. The source archive and compiled API/core copies are retained. The Node executable and installed dependency bytes are hashed in place; a complete operating-system image, Node installer/binary copy and installed-dependency archive are not retained. The environment record captures versions, OS/CPU/memory, observed locale/timezone and the child-environment allowlist; it is not a full machine-state capture.

Corpus/study distinction: these are existing deterministic 20-row prepared samples with an added study identifier, linked to provider-source hashes. They are not the complete source tables. This technical resource evaluation is separate from the prepared six-participant/six-dataset, 36-run human pilot. No participant observations or independent reference ratings were populated. The 95 proposals yielded 33 applied modifications, 31 rejections and 31 accepted no-ops under the frozen automated decision policy.

Validation context: official locked profile govdata-dcat-ap-de-3.0, upstream v30_de_spec, lock captured 2026-09-17T17:48:34.868Z, GovData cb9b73a6ff9e4bdf8605ba84d5336da7086ea844 and DCAT-AP 7600adb91abd4d724625de3325f856806065da73. All 26 locked assets are retained, including the shapes/imports, vocabulary context and notices. Engine/library versions are {"csv-parse":"5.6.0","csv-stringify":"6.8.3","rdf-validate-shacl":"0.6.5","n3":"2.7.12","@rdfjs/dataset":"2.0.3","typescript":"5.9.3"}. No claim about a newer upstream profile or portal acceptance is made. All three original/replayed technical metadata assessments conform with zero violations, warnings and informational findings; nonzero-severity assessment replay was not exercised.

Per-experiment limits:

- E1: Byte preservation of the provided 20-row prepared sample, including the added study ID; not validation of all provider-source records or domain correctness.
- E2: Prespecified automated technical decisions, not human or independent reference judgments; auxiliary oracle shares CSV parser; observed modifications are not quality improvements.
- E3: Within-implementation replay under the same frozen installed environment; only improved CSV and canonical reviewed suggestions compared. UUIDs, timestamps, other artifacts and later publication are outside the equivalence claim.
- E4: Complete small per-dataset standard-capacity namespaces only. The preceding 11,224-file research snapshot still fails native plan validation. Generic xsd:string primary entities, no child/foreign/cross-dataset relations; acyclicity binding on literal-only graphs does not exercise cycle rejection.
- E5: Replay equality under one locked engine/profile, not independent validation-engine correctness, portal acceptance, domain quality or FAIR compliance. Report actual severities; zero findings do not exercise nonzero severity replay.
- E6: Ten prespecified controls per dataset, not exhaustive adversarial/security coverage. Private inert-comment control tests differing observed software bytes at the same declared version, with shared dependencies.

Availability: the retained run directories are local and excluded by the existing /data/ ignore rule. The generated documentation and evidence manifest do not by themselves make those artifacts publicly archived or independently reproducible. No deposit, DOI, public release, portal publication or software version change was performed. The December executions do not establish that the previously scheduled 23-30 November 2026 campaign was completed.

Evidence: `data/eswc2027-resource-evaluation/2026-12-15-run-03/attempt-analysis.json`. The original case statuses have not been rewritten.

Selected prespecified amended configuration uses a separate NEW complete API namespace per dataset and standard snapshot capacity after retaining the failed complete combined research snapshot. No namespace files are trimmed and no product code is changed. The earlier product-capacity incompatibility remains unresolved; overlapping configurations are not independent repeats or evidence that the larger snapshot can replay.

No failed or incomplete attempt in this execution-series directory is silently discarded. The CSV/machine summary includes all retained case rows across completed attempts, identified by run; the matrix below describes the selected frozen execution only. Counts across attempts overlap and are not independent replications. Preparation failures occurred before experimental observations and are retained as setup evidence.

## Machine-readable results and evidence

- Summary, exact expected/observed objects, all statuses and attempts: `docs/research/eswc2027-resource-evaluation/results.json`.
- All retained case rows, including unsuccessful runs: `docs/research/eswc2027-resource-evaluation/results.csv`.
- LNCS tables: `docs/research/eswc2027-resource-evaluation/tables.tex`.
- English manuscript paragraph: `docs/research/eswc2027-resource-evaluation/results-section.tex`.
- Artifact linkage: `docs/research/eswc2027-resource-evaluation/evidence-manifest.json` and its separate SHA-256 pin.
- Raw per-case JSON, actual API transcripts and native command stdout/stderr: `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/`, `http/`, and `commands/`.

The manifest binds the freeze, each reported case, commands and complete retained file inventories. It excludes itself and its checksum to avoid a self-referential hash. Data/run files include real OGD values and local paths and are not automatically uploaded or represented as a public archive.

## Experiment records

## Observed comparisons in the selected execution

### E1: source preservation

| Dataset | E1 status | Frozen input SHA-256 | Retained original SHA-256 | Bytes |
| --- | --- | --- | --- | --- |
| K2 | passed | `cffb30ddc16b0a05d591fe6b408309fd23bf1a69e23e3f5bdef739fa83fe587a` | `cffb30ddc16b0a05d591fe6b408309fd23bf1a69e23e3f5bdef739fa83fe587a` | 2727 |
| K4 | passed | `8039a37cb6ba5e3adb5d257e1666bdcd1c9f91672507498f2206ddb6b68cd992` | `8039a37cb6ba5e3adb5d257e1666bdcd1c9f91672507498f2206ddb6b68cd992` | 1171 |
| K5 | passed | `9a84944e244cde81f7a2430f7aaa0b66b64d71081752427f7a7af25970480926` | `9a84944e244cde81f7a2430f7aaa0b66b64d71081752427f7a7af25970480926` | 721 |

### E2: explicit decision traceability

| Dataset | E2 status | Proposals | Applied modifications | Rejected | Accepted no-op | Cells / PROV match |
| --- | --- | --- | --- | --- | --- | --- |
| K2 | passed | 4 | 2 | 1 | 1 | true / true |
| K4 | passed | 85 | 29 | 28 | 28 | true / true |
| K5 | passed | 6 | 2 | 2 | 2 | true / true |

The observed totals are 95 proposals, 33 applied modifications, 31 rejections and 31 accepted no-ops. These are technical decision categories, not reference judgments about desirable transformations.

### E3: reviewed CSV replay

| Dataset | E3 status | Original / replay improved CSV SHA-256 | Original / replay reviewed-suggestion SHA-256 | CSV bytes original / replay |
| --- | --- | --- | --- | --- |
| K2 | passed | `eb7f82743db06593c0ad012ec030ad9edfc0268405364d189d42fc692f037a36` / `eb7f82743db06593c0ad012ec030ad9edfc0268405364d189d42fc692f037a36` | `8158c860d7e906b25c3553a587ecdaaf7df8202f69579d2fc10ff8f77623f1bd` / `8158c860d7e906b25c3553a587ecdaaf7df8202f69579d2fc10ff8f77623f1bd` | 2727 / 2727 |
| K4 | passed | `0dd360f6b5630d60cac0f86694938013c429c022c393d9998ebd66dece7a619b` / `0dd360f6b5630d60cac0f86694938013c429c022c393d9998ebd66dece7a619b` | `d16d5ccc9afd5a4128ec1531c4e253a08e8a1088c96405a30416739c8830c42c` / `d16d5ccc9afd5a4128ec1531c4e253a08e8a1088c96405a30416739c8830c42c` | 1048 / 1048 |
| K5 | passed | `56cd4a3e708e82976b606fa40305a7fdbccb33d84e8273f14a1f73e849ef197b` / `56cd4a3e708e82976b606fa40305a7fdbccb33d84e8273f14a1f73e849ef197b` | `aa29c6c5b9d4f7c87f22d66d12d3502d28f9b05c284c69773dc4a97bf7e25321` / `aa29c6c5b9d4f7c87f22d66d12d3502d28f9b05c284c69773dc4a97bf7e25321` | 721 / 721 |

Canonical suggestion artifacts are retained as separate `source-reviewed-suggestions.json` and `replay-reviewed-suggestions.json` files under each dataset directory. Their digest is over the product canonical JSON array without an added newline.

### E4: semantic RDF replay

| Dataset | E4 status | Original / replay Turtle SHA-256 | Bytes original / replay | Triples original / replay | Generator original / replay |
| --- | --- | --- | --- | --- | --- |
| K2 | passed | `c18a6bbeb80f6119489fddb8576105a72d199e1d6b0c00cc5a9968d487e3779c` / `c18a6bbeb80f6119489fddb8576105a72d199e1d6b0c00cc5a9968d487e3779c` | 17867 / 17867 | 120 / 120 | `sodpub-instance-rdf-37` / `sodpub-instance-rdf-37` |
| K4 | passed | `451f1cd75908a4bce3d03e1f09d7edd5d819db26d44fdf225a14d2b58ba3ccc1` / `451f1cd75908a4bce3d03e1f09d7edd5d819db26d44fdf225a14d2b58ba3ccc1` | 18559 / 18559 | 140 / 140 | `sodpub-instance-rdf-37` / `sodpub-instance-rdf-37` |
| K5 | passed | `8c77385d5fff37ecd34d2265d8326fb0921928af2fa541fe16c0eef379348d65` / `8c77385d5fff37ecd34d2265d8326fb0921928af2fa541fe16c0eef379348d65` | 21060 / 21060 | 160 / 160 | `sodpub-instance-rdf-37` / `sodpub-instance-rdf-37` |

| Dataset | Improved CSV source SHA-256 | CSVW SHA-256 | Expected graph policy | Observed comparison checks |
| --- | --- | --- | --- | --- |
| K2 | `eb7f82743db06593c0ad012ec030ad9edfc0268405364d189d42fc692f037a36` | `ac3cdeb7990406e79e55e2f538b98cd8add077bbed1ec5292712265aa62b686b` | `{"acyclic":true}` | `{"turtleSha256":true,"byteLength":true,"triples":true,"generator":true,"source":true,"csvw":true,"graphPolicy":true,"graphPolicyPassed":true}` |
| K4 | `0dd360f6b5630d60cac0f86694938013c429c022c393d9998ebd66dece7a619b` | `a1671df1354c1a2f3e23ba28372e6dcc767c338902641e16bff094c86cdfc6e4` | `{"acyclic":true}` | `{"turtleSha256":true,"byteLength":true,"triples":true,"generator":true,"source":true,"csvw":true,"graphPolicy":true,"graphPolicyPassed":true}` |
| K5 | `56cd4a3e708e82976b606fa40305a7fdbccb33d84e8273f14a1f73e849ef197b` | `46b218dcafb27ce59726d0d45397d04a336110378027b426e4f50f82f5384aa2` | `{"acyclic":true}` | `{"turtleSha256":true,"byteLength":true,"triples":true,"generator":true,"source":true,"csvw":true,"graphPolicy":true,"graphPolicyPassed":true}` |

Original hashes and graph policy are bound in each retained native `rdf-replay/result.json`; actual source and CSVW hashes are compared field by field. Turtle byte equality is stricter than RDF graph isomorphism; no claim about semantic correctness follows from it.

### E5: locked official SHACL replay

| Dataset | E5 status | Input Turtle SHA-256 | Conforms original / replay | Violation / warning / info original | Violation / warning / info replay | Engine |
| --- | --- | --- | --- | --- | --- | --- |
| K2 | passed | `407a24e2395799a6061d3d1a6c5e78cd345c041bb9ab1153ef77abd4234b374a` | true / true | `{"violations":0,"warnings":0,"info":0}` | `{"violations":0,"warnings":0,"info":0}` | `{"name":"rdf-validate-shacl","version":"0.6.5"}` |
| K4 | passed | `ae376ceea4ae1a959ff66b0405c4241e2c278bea8bd5032079df76620780388c` | true / true | `{"violations":0,"warnings":0,"info":0}` | `{"violations":0,"warnings":0,"info":0}` | `{"name":"rdf-validate-shacl","version":"0.6.5"}` |
| K5 | passed | `19c1407af16e4ac1c77ea6b9c245f56ff589b1bb1bd7908ef64698e31831e6ea` | true / true | `{"violations":0,"warnings":0,"info":0}` | `{"violations":0,"warnings":0,"info":0}` | `{"name":"rdf-validate-shacl","version":"0.6.5"}` |

Each original assessment directory retains `assessment.json`, `input.ttl`, the shapes/imports, profile lock and copied vocabulary context. The input base IRI and quad count are retained in the assessment. Severity counts refer to the produced technical metadata only; they do not establish dataset quality or FAIR compliance.

### E6: separate controlled integrity cases

| Controlled condition | K2 | K4 | K5 |
| --- | --- | --- | --- |
| csv-source-modified | passed (2.446 s) | passed (2.405 s) | passed (2.272 s) |
| csv-proposals-missing | passed (2.027 s) | passed (2.190 s) | passed (2.180 s) |
| csv-pin-mismatch | passed (1.097 s) | passed (1.097 s) | passed (1.079 s) |
| csv-software-incompatible | passed (1.277 s) | passed (1.287 s) | passed (1.279 s) |
| rdf-pin-mismatch | passed (0.323 s) | passed (0.079 s) | passed (0.087 s) |
| rdf-artifact-missing | passed (45.190 s) | passed (44.634 s) | passed (45.160 s) |
| rdf-software-incompatible | passed (19.369 s) | passed (18.372 s) | passed (18.572 s) |
| shacl-input-modified | passed (0.677 s) | passed (0.476 s) | passed (0.626 s) |
| shacl-shapes-modified | passed (0.079 s) | passed (0.070 s) | passed (0.074 s) |
| shacl-vocabulary-missing | passed (0.084 s) | passed (0.075 s) | passed (0.073 s) |

Each negative case retains the exact mutation, before/after digest where applicable, actual exception/exit signal and positive prerequisite in its `negative/<condition>/observation.json`, or a failed/blocked case record if it could not complete. Missing input pin and artifact cases exercise protocol guards; the inert-comment cases exercise observed file identity at an unchanged declared version. They are not exhaustive adversarial or security tests.


### E1-K2-source-preservation

- **Status:** passed; duration **0.628 ms**; 2026-12-15T14:24:53.594Z to 2026-12-15T14:24:53.594Z.
- **Input:** K2, SHA-256 `cffb30ddc16b0a05d591fe6b408309fd23bf1a69e23e3f5bdef739fa83fe587a`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"inputSha256":"cffb30ddc16b0a05d591fe6b408309fd23bf1a69e23e3f5bdef739fa83fe587a","relation":"Exact frozen 20-row input bytes equal actual retained original artifact"}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E1-K2-source-preservation.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/inputs/K2/source.csv`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K2/namespace/api-data/3a2f7e38-cf93-42e4-ab5c-27ca4a33f142/sodpub-output/original/dataset.csv`.
- **Limitations:** Byte preservation of the provided 20-row prepared sample, including the added study ID; not validation of all provider-source records or domain correctness.
- **Commands:** Product-library/API invocation in the frozen driver; retained case record and HTTP transcripts identify the call; no separate shell command.

### E2-K2-decision-traceability

- **Status:** passed; duration **26098.136 ms**; 2026-12-15T14:24:53.596Z to 2026-12-15T14:25:19.694Z.
- **Input:** K2, SHA-256 `cffb30ddc16b0a05d591fe6b408309fd23bf1a69e23e3f5bdef739fa83fe587a`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"policy":"Original proposal order, one first proposal per (rowIndex,columnIndex); later conflicting targets rejected. Ordinal modulo 3: 0 accept proposed value, 1 reject, 2 accept explicit original value (no-op). Remaining cycles repeat. No new or seeded proposals. Zero observed categories are reported as such.","allUnmodifiedCellsPreserved":true,"provenanceContainsActualModificationsOnly":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E2-K2-decision-traceability.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/http/0003.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K2/traceability-oracle.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K2/namespace/api-data/3a2f7e38-cf93-42e4-ab5c-27ca4a33f142/sodpub-output/provenance/review-decision-ledger.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K2/namespace/api-data/3a2f7e38-cf93-42e4-ab5c-27ca4a33f142/sodpub-output/provenance/prov-o.ttl`.
- **Limitations:** Prespecified automated technical decisions, not human or independent reference judgments; auxiliary oracle shares CSV parser; observed modifications are not quality improvements.
- **Commands:** Product-library/API invocation in the frozen driver; retained case record and HTTP transcripts identify the call; no separate shell command.

### E3-K2-reviewed-csv-replay

- **Status:** passed; duration **9050.318 ms**; 2026-12-15T14:25:19.696Z to 2026-12-15T14:25:28.746Z.
- **Input:** K2, SHA-256 `cffb30ddc16b0a05d591fe6b408309fd23bf1a69e23e3f5bdef739fa83fe587a`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"status":"matched","csvDigestEqual":true,"reviewedSuggestionArtifactDigestEqual":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E3-K2-reviewed-csv-replay.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K2/csv-replay/replay-result.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K2/source-reviewed-suggestions.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K2/replay-reviewed-suggestions.json`.
- **Limitations:** Within-implementation replay under the same frozen installed environment; only improved CSV and canonical reviewed suggestions compared. UUIDs, timestamps, other artifacts and later publication are outside the equivalence claim.
- **Commands:** `"C:\\Program Files\\nodejs\\node.exe" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\packages\\core\\dist\\reviewedReplayCli.js" "inspect" "--package" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K2\\initial-package"` (exit 0, 924.054 ms; stdout `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0001-K2-csv-inspect/stdout.log`, stderr `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0001-K2-csv-inspect/stderr.log`); `"C:\\Program Files\\nodejs\\node.exe" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\packages\\core\\dist\\reviewedReplayCli.js" "run" "--package" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K2\\initial-package" "--output" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K2\\csv-replay" "--manifest-sha256" "51e362ef6e785d77c3556e8fedc08452d12ddc82f13d47a34af7b863d2f58f8f"` (exit 0, 8117.156 ms; stdout `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0002-K2-csv-replay/stdout.log`, stderr `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0002-K2-csv-replay/stderr.log`)

### E5-K2-official-shacl-replay

- **Status:** passed; duration **12265.706 ms**; 2026-12-15T14:25:28.748Z to 2026-12-15T14:25:41.013Z.
- **Input:** K2, SHA-256 `cffb30ddc16b0a05d591fe6b408309fd23bf1a69e23e3f5bdef739fa83fe587a`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"conformanceFlagEqual":true,"severityCountsEqual":true,"inputHashesVerified":true,"allInputsConformIsNotRequired":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E5-K2-official-shacl-replay.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/http/0004.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/http/0005.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/http/0006.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/http/0007.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K2/namespace/api-data/3a2f7e38-cf93-42e4-ab5c-27ca4a33f142/sodpub-output/validation/official-dcat/4ef8e25f-c819-435f-869b-728b8e78608f/assessment.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K2/shacl-replay.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K2/namespace/api-data/3a2f7e38-cf93-42e4-ab5c-27ca4a33f142/sodpub-output/validation/official-dcat/4ef8e25f-c819-435f-869b-728b8e78608f`.
- **Limitations:** Replay equality under one locked engine/profile, not independent validation-engine correctness, portal acceptance, domain quality or FAIR compliance. Report actual severities; zero findings do not exercise nonzero severity replay.
- **Commands:** Product-library/API invocation in the frozen driver; retained case record and HTTP transcripts identify the call; no separate shell command.

### E1-K4-source-preservation

- **Status:** passed; duration **0.511 ms**; 2026-12-15T14:25:49.666Z to 2026-12-15T14:25:49.666Z.
- **Input:** K4, SHA-256 `8039a37cb6ba5e3adb5d257e1666bdcd1c9f91672507498f2206ddb6b68cd992`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"inputSha256":"8039a37cb6ba5e3adb5d257e1666bdcd1c9f91672507498f2206ddb6b68cd992","relation":"Exact frozen 20-row input bytes equal actual retained original artifact"}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E1-K4-source-preservation.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/inputs/K4/source.csv`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K4/namespace/api-data/cdafd83d-035a-4115-be33-34a2985bd2e6/sodpub-output/original/dataset.csv`.
- **Limitations:** Byte preservation of the provided 20-row prepared sample, including the added study ID; not validation of all provider-source records or domain correctness.
- **Commands:** Product-library/API invocation in the frozen driver; retained case record and HTTP transcripts identify the call; no separate shell command.

### E2-K4-decision-traceability

- **Status:** passed; duration **29937.099 ms**; 2026-12-15T14:25:49.668Z to 2026-12-15T14:26:19.605Z.
- **Input:** K4, SHA-256 `8039a37cb6ba5e3adb5d257e1666bdcd1c9f91672507498f2206ddb6b68cd992`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"policy":"Original proposal order, one first proposal per (rowIndex,columnIndex); later conflicting targets rejected. Ordinal modulo 3: 0 accept proposed value, 1 reject, 2 accept explicit original value (no-op). Remaining cycles repeat. No new or seeded proposals. Zero observed categories are reported as such.","allUnmodifiedCellsPreserved":true,"provenanceContainsActualModificationsOnly":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E2-K4-decision-traceability.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/http/0031.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K4/traceability-oracle.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K4/namespace/api-data/cdafd83d-035a-4115-be33-34a2985bd2e6/sodpub-output/provenance/review-decision-ledger.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K4/namespace/api-data/cdafd83d-035a-4115-be33-34a2985bd2e6/sodpub-output/provenance/prov-o.ttl`.
- **Limitations:** Prespecified automated technical decisions, not human or independent reference judgments; auxiliary oracle shares CSV parser; observed modifications are not quality improvements.
- **Commands:** Product-library/API invocation in the frozen driver; retained case record and HTTP transcripts identify the call; no separate shell command.

### E3-K4-reviewed-csv-replay

- **Status:** passed; duration **8544.442 ms**; 2026-12-15T14:26:19.606Z to 2026-12-15T14:26:28.151Z.
- **Input:** K4, SHA-256 `8039a37cb6ba5e3adb5d257e1666bdcd1c9f91672507498f2206ddb6b68cd992`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"status":"matched","csvDigestEqual":true,"reviewedSuggestionArtifactDigestEqual":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E3-K4-reviewed-csv-replay.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K4/csv-replay/replay-result.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K4/source-reviewed-suggestions.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K4/replay-reviewed-suggestions.json`.
- **Limitations:** Within-implementation replay under the same frozen installed environment; only improved CSV and canonical reviewed suggestions compared. UUIDs, timestamps, other artifacts and later publication are outside the equivalence claim.
- **Commands:** `"C:\\Program Files\\nodejs\\node.exe" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\packages\\core\\dist\\reviewedReplayCli.js" "inspect" "--package" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K4\\initial-package"` (exit 0, 876.693 ms; stdout `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0003-K4-csv-inspect/stdout.log`, stderr `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0003-K4-csv-inspect/stderr.log`); `"C:\\Program Files\\nodejs\\node.exe" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\packages\\core\\dist\\reviewedReplayCli.js" "run" "--package" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K4\\initial-package" "--output" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K4\\csv-replay" "--manifest-sha256" "fe76f85169b14fd6fe430af6010fd226a3caa569f47d4224ae6ddda3baff4b0d"` (exit 0, 7649.300 ms; stdout `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0004-K4-csv-replay/stdout.log`, stderr `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0004-K4-csv-replay/stderr.log`)

### E5-K4-official-shacl-replay

- **Status:** passed; duration **11832.613 ms**; 2026-12-15T14:26:28.153Z to 2026-12-15T14:26:39.985Z.
- **Input:** K4, SHA-256 `8039a37cb6ba5e3adb5d257e1666bdcd1c9f91672507498f2206ddb6b68cd992`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"conformanceFlagEqual":true,"severityCountsEqual":true,"inputHashesVerified":true,"allInputsConformIsNotRequired":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E5-K4-official-shacl-replay.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/http/0032.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/http/0033.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/http/0034.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/http/0035.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K4/namespace/api-data/cdafd83d-035a-4115-be33-34a2985bd2e6/sodpub-output/validation/official-dcat/0aea2f6c-8488-47d8-ab60-f8f4dc960e8a/assessment.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K4/shacl-replay.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K4/namespace/api-data/cdafd83d-035a-4115-be33-34a2985bd2e6/sodpub-output/validation/official-dcat/0aea2f6c-8488-47d8-ab60-f8f4dc960e8a`.
- **Limitations:** Replay equality under one locked engine/profile, not independent validation-engine correctness, portal acceptance, domain quality or FAIR compliance. Report actual severities; zero findings do not exercise nonzero severity replay.
- **Commands:** Product-library/API invocation in the frozen driver; retained case record and HTTP transcripts identify the call; no separate shell command.

### E1-K5-source-preservation

- **Status:** passed; duration **0.770 ms**; 2026-12-15T14:26:48.421Z to 2026-12-15T14:26:48.421Z.
- **Input:** K5, SHA-256 `9a84944e244cde81f7a2430f7aaa0b66b64d71081752427f7a7af25970480926`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"inputSha256":"9a84944e244cde81f7a2430f7aaa0b66b64d71081752427f7a7af25970480926","relation":"Exact frozen 20-row input bytes equal actual retained original artifact"}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E1-K5-source-preservation.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/inputs/K5/source.csv`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K5/namespace/api-data/a14519cc-8957-4071-bc25-e70c9271cc8a/sodpub-output/original/dataset.csv`.
- **Limitations:** Byte preservation of the provided 20-row prepared sample, including the added study ID; not validation of all provider-source records or domain correctness.
- **Commands:** Product-library/API invocation in the frozen driver; retained case record and HTTP transcripts identify the call; no separate shell command.

### E2-K5-decision-traceability

- **Status:** passed; duration **25322.798 ms**; 2026-12-15T14:26:48.423Z to 2026-12-15T14:27:13.746Z.
- **Input:** K5, SHA-256 `9a84944e244cde81f7a2430f7aaa0b66b64d71081752427f7a7af25970480926`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"policy":"Original proposal order, one first proposal per (rowIndex,columnIndex); later conflicting targets rejected. Ordinal modulo 3: 0 accept proposed value, 1 reject, 2 accept explicit original value (no-op). Remaining cycles repeat. No new or seeded proposals. Zero observed categories are reported as such.","allUnmodifiedCellsPreserved":true,"provenanceContainsActualModificationsOnly":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E2-K5-decision-traceability.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/http/0062.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K5/traceability-oracle.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K5/namespace/api-data/a14519cc-8957-4071-bc25-e70c9271cc8a/sodpub-output/provenance/review-decision-ledger.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K5/namespace/api-data/a14519cc-8957-4071-bc25-e70c9271cc8a/sodpub-output/provenance/prov-o.ttl`.
- **Limitations:** Prespecified automated technical decisions, not human or independent reference judgments; auxiliary oracle shares CSV parser; observed modifications are not quality improvements.
- **Commands:** Product-library/API invocation in the frozen driver; retained case record and HTTP transcripts identify the call; no separate shell command.

### E3-K5-reviewed-csv-replay

- **Status:** passed; duration **8690.119 ms**; 2026-12-15T14:27:13.747Z to 2026-12-15T14:27:22.438Z.
- **Input:** K5, SHA-256 `9a84944e244cde81f7a2430f7aaa0b66b64d71081752427f7a7af25970480926`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"status":"matched","csvDigestEqual":true,"reviewedSuggestionArtifactDigestEqual":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E3-K5-reviewed-csv-replay.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K5/csv-replay/replay-result.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K5/source-reviewed-suggestions.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K5/replay-reviewed-suggestions.json`.
- **Limitations:** Within-implementation replay under the same frozen installed environment; only improved CSV and canonical reviewed suggestions compared. UUIDs, timestamps, other artifacts and later publication are outside the equivalence claim.
- **Commands:** `"C:\\Program Files\\nodejs\\node.exe" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\packages\\core\\dist\\reviewedReplayCli.js" "inspect" "--package" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K5\\initial-package"` (exit 0, 901.702 ms; stdout `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0005-K5-csv-inspect/stdout.log`, stderr `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0005-K5-csv-inspect/stderr.log`); `"C:\\Program Files\\nodejs\\node.exe" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\packages\\core\\dist\\reviewedReplayCli.js" "run" "--package" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K5\\initial-package" "--output" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K5\\csv-replay" "--manifest-sha256" "49c4ef0e5c3e0cf8991c898cd7469634456804e484677aba6e8b850a5b2ca4f9"` (exit 0, 7779.713 ms; stdout `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0006-K5-csv-replay/stdout.log`, stderr `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0006-K5-csv-replay/stderr.log`)

### E5-K5-official-shacl-replay

- **Status:** passed; duration **11706.018 ms**; 2026-12-15T14:27:22.439Z to 2026-12-15T14:27:34.145Z.
- **Input:** K5, SHA-256 `9a84944e244cde81f7a2430f7aaa0b66b64d71081752427f7a7af25970480926`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"conformanceFlagEqual":true,"severityCountsEqual":true,"inputHashesVerified":true,"allInputsConformIsNotRequired":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E5-K5-official-shacl-replay.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/http/0063.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/http/0064.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/http/0065.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/http/0066.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K5/namespace/api-data/a14519cc-8957-4071-bc25-e70c9271cc8a/sodpub-output/validation/official-dcat/66d25be9-a532-4b33-a7d8-105f9bc53c19/assessment.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K5/shacl-replay.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K5/namespace/api-data/a14519cc-8957-4071-bc25-e70c9271cc8a/sodpub-output/validation/official-dcat/66d25be9-a532-4b33-a7d8-105f9bc53c19`.
- **Limitations:** Replay equality under one locked engine/profile, not independent validation-engine correctness, portal acceptance, domain quality or FAIR compliance. Report actual severities; zero findings do not exercise nonzero severity replay.
- **Commands:** Product-library/API invocation in the frozen driver; retained case record and HTTP transcripts identify the call; no separate shell command.

### E4-K2-semantic-rdf-replay

- **Status:** passed; duration **33201.333 ms**; 2026-12-15T14:28:48.036Z to 2026-12-15T14:29:21.237Z.
- **Input:** K2, SHA-256 `cffb30ddc16b0a05d591fe6b408309fd23bf1a69e23e3f5bdef739fa83fe587a`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"status":"matched","rdfDigestLengthTriplesGeneratorSourcePolicyEqual":true,"softwarePolicy":"recorded"}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E4-K2-semantic-rdf-replay.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K2/rdf-replay-plan.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K2/rdf-replay/result.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K2/rdf-replay`.
- **Limitations:** Complete small per-dataset standard-capacity namespaces only. The preceding 11,224-file research snapshot still fails native plan validation. Generic xsd:string primary entities, no child/foreign/cross-dataset relations; acyclicity binding on literal-only graphs does not exercise cycle rejection.
- **Commands:** `"C:\\Program Files\\nodejs\\node.exe" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\services\\api\\dist\\manageSemanticReplay.js" "inspect" "--snapshot" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K2\\api-snapshot" "--data-dir" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K2\\restored-data" "--manifest-sha256" "fe6dbda8c0df167605bb110e3815048cde648fb12a36fe651d2b485fe8c49669" "--job-id" "3a2f7e38-cf93-42e4-ab5c-27ca4a33f142" "--rdf-revision" "531e7d201e760b550f0c3dedb325bf52d6440e45f4fb2e08ccd2fff8381e9ca9" "--software-policy" "recorded" "--all-processes-stopped" "true"` (exit 0, 11101.889 ms; stdout `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0010-K2-rdf-inspect/stdout.log`, stderr `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0010-K2-rdf-inspect/stderr.log`); `"C:\\Program Files\\nodejs\\node.exe" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\services\\api\\dist\\manageSemanticReplay.js" "run" "--snapshot" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K2\\api-snapshot" "--data-dir" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K2\\restored-data" "--manifest-sha256" "fe6dbda8c0df167605bb110e3815048cde648fb12a36fe651d2b485fe8c49669" "--job-id" "3a2f7e38-cf93-42e4-ab5c-27ca4a33f142" "--rdf-revision" "531e7d201e760b550f0c3dedb325bf52d6440e45f4fb2e08ccd2fff8381e9ca9" "--software-policy" "recorded" "--all-processes-stopped" "true" "--plan-sha256" "8c516b671e462fe8dc3809c3e467f4a62c53109046219f69cf82e7d7a8173446" "--output" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K2\\rdf-replay" "--actor" "eswc2027-evaluation-harness" "--rationale" "Prespecified technical evaluation; automated asserted actor, no independent domain judgment."` (exit 0, 22092.586 ms; stdout `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0011-K2-rdf-replay/stdout.log`, stderr `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0011-K2-rdf-replay/stderr.log`)

### E6-K2-csv-source-modified

- **Status:** passed; duration **2445.778 ms**; 2026-12-15T14:29:21.238Z to 2026-12-15T14:29:23.684Z.
- **Input:** K2, SHA-256 `cffb30ddc16b0a05d591fe6b408309fd23bf1a69e23e3f5bdef739fa83fe587a`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"mismatchDetectedAndRejected":true,"condition":"csv-source-modified","applicationSourceUnchanged":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E6-K2-csv-source-modified.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K2/negative/csv-source-modified/observation.json`.
- **Limitations:** Ten prespecified controls per dataset, not exhaustive adversarial/security coverage. Private inert-comment control tests differing observed software bytes at the same declared version, with shared dependencies.
- **Commands:** Product-library/API invocation in the frozen driver; retained case record and HTTP transcripts identify the call; no separate shell command.

### E6-K2-csv-proposals-missing

- **Status:** passed; duration **2027.267 ms**; 2026-12-15T14:29:23.686Z to 2026-12-15T14:29:25.713Z.
- **Input:** K2, SHA-256 `cffb30ddc16b0a05d591fe6b408309fd23bf1a69e23e3f5bdef739fa83fe587a`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"mismatchDetectedAndRejected":true,"condition":"csv-proposals-missing","applicationSourceUnchanged":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E6-K2-csv-proposals-missing.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K2/negative/csv-proposals-missing/observation.json`.
- **Limitations:** Ten prespecified controls per dataset, not exhaustive adversarial/security coverage. Private inert-comment control tests differing observed software bytes at the same declared version, with shared dependencies.
- **Commands:** Product-library/API invocation in the frozen driver; retained case record and HTTP transcripts identify the call; no separate shell command.

### E6-K2-csv-pin-mismatch

- **Status:** passed; duration **1097.149 ms**; 2026-12-15T14:29:25.714Z to 2026-12-15T14:29:26.811Z.
- **Input:** K2, SHA-256 `cffb30ddc16b0a05d591fe6b408309fd23bf1a69e23e3f5bdef739fa83fe587a`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"mismatchDetectedAndRejected":true,"condition":"csv-pin-mismatch","applicationSourceUnchanged":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E6-K2-csv-pin-mismatch.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K2/negative/csv-pin-mismatch/observation.json`.
- **Limitations:** Ten prespecified controls per dataset, not exhaustive adversarial/security coverage. Private inert-comment control tests differing observed software bytes at the same declared version, with shared dependencies.
- **Commands:** `"C:\\Program Files\\nodejs\\node.exe" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\packages\\core\\dist\\reviewedReplayCli.js" "run" "--package" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K2\\initial-package" "--output" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K2\\negative\\csv-pin-mismatch\\replay-output" "--manifest-sha256" "0000000000000000000000000000000000000000000000000000000000000000"` (exit 1, 1091.713 ms; stdout `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0012-K2-csv-pin-mismatch/stdout.log`, stderr `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0012-K2-csv-pin-mismatch/stderr.log`)

### E6-K2-csv-software-incompatible

- **Status:** passed; duration **1277.430 ms**; 2026-12-15T14:29:26.813Z to 2026-12-15T14:29:28.090Z.
- **Input:** K2, SHA-256 `cffb30ddc16b0a05d591fe6b408309fd23bf1a69e23e3f5bdef739fa83fe587a`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"mismatchDetectedAndRejected":true,"condition":"csv-software-incompatible","applicationSourceUnchanged":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E6-K2-csv-software-incompatible.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K2/negative/csv-software-incompatible/observation.json`.
- **Limitations:** Ten prespecified controls per dataset, not exhaustive adversarial/security coverage. Private inert-comment control tests differing observed software bytes at the same declared version, with shared dependencies.
- **Commands:** `"C:\\Program Files\\nodejs\\node.exe" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\incompatible-software\\packages\\core\\dist\\reviewedReplayCli.js" "run" "--package" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K2\\initial-package" "--output" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K2\\negative\\csv-software-incompatible\\replay-output" "--manifest-sha256" "51e362ef6e785d77c3556e8fedc08452d12ddc82f13d47a34af7b863d2f58f8f"` (exit 1, 1269.952 ms; stdout `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0013-K2-csv-software-incompatible/stdout.log`, stderr `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0013-K2-csv-software-incompatible/stderr.log`)

### E6-K2-rdf-pin-mismatch

- **Status:** passed; duration **323.174 ms**; 2026-12-15T14:29:28.092Z to 2026-12-15T14:29:28.415Z.
- **Input:** K2, SHA-256 `cffb30ddc16b0a05d591fe6b408309fd23bf1a69e23e3f5bdef739fa83fe587a`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"mismatchDetectedAndRejected":true,"condition":"rdf-pin-mismatch","applicationSourceUnchanged":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E6-K2-rdf-pin-mismatch.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K2/negative/rdf-pin-mismatch/observation.json`.
- **Limitations:** Ten prespecified controls per dataset, not exhaustive adversarial/security coverage. Private inert-comment control tests differing observed software bytes at the same declared version, with shared dependencies.
- **Commands:** Product-library/API invocation in the frozen driver; retained case record and HTTP transcripts identify the call; no separate shell command.

### E6-K2-rdf-artifact-missing

- **Status:** passed; duration **45190.310 ms**; 2026-12-15T14:29:28.416Z to 2026-12-15T14:30:13.607Z.
- **Input:** K2, SHA-256 `cffb30ddc16b0a05d591fe6b408309fd23bf1a69e23e3f5bdef739fa83fe587a`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"mismatchDetectedAndRejected":true,"condition":"rdf-artifact-missing","applicationSourceUnchanged":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E6-K2-rdf-artifact-missing.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K2/negative/rdf-artifact-missing/observation.json`.
- **Limitations:** Ten prespecified controls per dataset, not exhaustive adversarial/security coverage. Private inert-comment control tests differing observed software bytes at the same declared version, with shared dependencies.
- **Commands:** `"C:\\Program Files\\nodejs\\node.exe" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\services\\api\\dist\\manageDataSnapshots.js" "restore" "--snapshot" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K2\\api-snapshot" "--output" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K2\\negative\\rdf-artifact-missing\\restored-data" "--manifest-sha256" "fe6dbda8c0df167605bb110e3815048cde648fb12a36fe651d2b485fe8c49669" "--actor" "eswc2027-evaluation-harness" "--rationale" "Prespecified technical evaluation; automated asserted actor, no independent domain judgment." "--all-processes-stopped" "true"` (exit 0, 28478.464 ms; stdout `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0014-K2-negative-restore/stdout.log`, stderr `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0014-K2-negative-restore/stderr.log`)

### E6-K2-rdf-software-incompatible

- **Status:** passed; duration **19369.498 ms**; 2026-12-15T14:30:13.609Z to 2026-12-15T14:30:32.978Z.
- **Input:** K2, SHA-256 `cffb30ddc16b0a05d591fe6b408309fd23bf1a69e23e3f5bdef739fa83fe587a`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"mismatchDetectedAndRejected":true,"condition":"rdf-software-incompatible","applicationSourceUnchanged":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E6-K2-rdf-software-incompatible.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K2/negative/rdf-software-incompatible/observation.json`.
- **Limitations:** Ten prespecified controls per dataset, not exhaustive adversarial/security coverage. Private inert-comment control tests differing observed software bytes at the same declared version, with shared dependencies.
- **Commands:** Product-library/API invocation in the frozen driver; retained case record and HTTP transcripts identify the call; no separate shell command.

### E6-K2-shacl-input-modified

- **Status:** passed; duration **676.665 ms**; 2026-12-15T14:30:32.979Z to 2026-12-15T14:30:33.656Z.
- **Input:** K2, SHA-256 `cffb30ddc16b0a05d591fe6b408309fd23bf1a69e23e3f5bdef739fa83fe587a`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"mismatchDetectedAndRejected":true,"condition":"shacl-input-modified","applicationSourceUnchanged":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E6-K2-shacl-input-modified.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K2/negative/shacl-input-modified/observation.json`.
- **Limitations:** Ten prespecified controls per dataset, not exhaustive adversarial/security coverage. Private inert-comment control tests differing observed software bytes at the same declared version, with shared dependencies.
- **Commands:** Product-library/API invocation in the frozen driver; retained case record and HTTP transcripts identify the call; no separate shell command.

### E6-K2-shacl-shapes-modified

- **Status:** passed; duration **78.735 ms**; 2026-12-15T14:30:33.658Z to 2026-12-15T14:30:33.737Z.
- **Input:** K2, SHA-256 `cffb30ddc16b0a05d591fe6b408309fd23bf1a69e23e3f5bdef739fa83fe587a`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"mismatchDetectedAndRejected":true,"condition":"shacl-shapes-modified","applicationSourceUnchanged":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E6-K2-shacl-shapes-modified.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K2/negative/shacl-shapes-modified/observation.json`.
- **Limitations:** Ten prespecified controls per dataset, not exhaustive adversarial/security coverage. Private inert-comment control tests differing observed software bytes at the same declared version, with shared dependencies.
- **Commands:** Product-library/API invocation in the frozen driver; retained case record and HTTP transcripts identify the call; no separate shell command.

### E6-K2-shacl-vocabulary-missing

- **Status:** passed; duration **83.695 ms**; 2026-12-15T14:30:33.739Z to 2026-12-15T14:30:33.822Z.
- **Input:** K2, SHA-256 `cffb30ddc16b0a05d591fe6b408309fd23bf1a69e23e3f5bdef739fa83fe587a`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"mismatchDetectedAndRejected":true,"condition":"shacl-vocabulary-missing","applicationSourceUnchanged":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E6-K2-shacl-vocabulary-missing.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K2/negative/shacl-vocabulary-missing/observation.json`.
- **Limitations:** Ten prespecified controls per dataset, not exhaustive adversarial/security coverage. Private inert-comment control tests differing observed software bytes at the same declared version, with shared dependencies.
- **Commands:** Product-library/API invocation in the frozen driver; retained case record and HTTP transcripts identify the call; no separate shell command.

### E4-K4-semantic-rdf-replay

- **Status:** passed; duration **29945.524 ms**; 2026-12-15T14:31:36.711Z to 2026-12-15T14:32:06.656Z.
- **Input:** K4, SHA-256 `8039a37cb6ba5e3adb5d257e1666bdcd1c9f91672507498f2206ddb6b68cd992`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"status":"matched","rdfDigestLengthTriplesGeneratorSourcePolicyEqual":true,"softwarePolicy":"recorded"}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E4-K4-semantic-rdf-replay.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K4/rdf-replay-plan.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K4/rdf-replay/result.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K4/rdf-replay`.
- **Limitations:** Complete small per-dataset standard-capacity namespaces only. The preceding 11,224-file research snapshot still fails native plan validation. Generic xsd:string primary entities, no child/foreign/cross-dataset relations; acyclicity binding on literal-only graphs does not exercise cycle rejection.
- **Commands:** `"C:\\Program Files\\nodejs\\node.exe" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\services\\api\\dist\\manageSemanticReplay.js" "inspect" "--snapshot" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K4\\api-snapshot" "--data-dir" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K4\\restored-data" "--manifest-sha256" "568f66c903e7c21bc3149b5126338eb511879a415ed2df3f8c73f52fe066f0e4" "--job-id" "cdafd83d-035a-4115-be33-34a2985bd2e6" "--rdf-revision" "29c5bf66efe0492450e4c6886d06f99715493617beb98825b719e84df93448a2" "--software-policy" "recorded" "--all-processes-stopped" "true"` (exit 0, 10243.344 ms; stdout `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0018-K4-rdf-inspect/stdout.log`, stderr `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0018-K4-rdf-inspect/stderr.log`); `"C:\\Program Files\\nodejs\\node.exe" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\services\\api\\dist\\manageSemanticReplay.js" "run" "--snapshot" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K4\\api-snapshot" "--data-dir" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K4\\restored-data" "--manifest-sha256" "568f66c903e7c21bc3149b5126338eb511879a415ed2df3f8c73f52fe066f0e4" "--job-id" "cdafd83d-035a-4115-be33-34a2985bd2e6" "--rdf-revision" "29c5bf66efe0492450e4c6886d06f99715493617beb98825b719e84df93448a2" "--software-policy" "recorded" "--all-processes-stopped" "true" "--plan-sha256" "03790008084539b0e25166e71e9db3c345dac88b0d022da5f18f2010d09924f1" "--output" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K4\\rdf-replay" "--actor" "eswc2027-evaluation-harness" "--rationale" "Prespecified technical evaluation; automated asserted actor, no independent domain judgment."` (exit 0, 19696.235 ms; stdout `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0019-K4-rdf-replay/stdout.log`, stderr `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0019-K4-rdf-replay/stderr.log`)

### E6-K4-csv-source-modified

- **Status:** passed; duration **2405.286 ms**; 2026-12-15T14:32:06.658Z to 2026-12-15T14:32:09.063Z.
- **Input:** K4, SHA-256 `8039a37cb6ba5e3adb5d257e1666bdcd1c9f91672507498f2206ddb6b68cd992`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"mismatchDetectedAndRejected":true,"condition":"csv-source-modified","applicationSourceUnchanged":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E6-K4-csv-source-modified.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K4/negative/csv-source-modified/observation.json`.
- **Limitations:** Ten prespecified controls per dataset, not exhaustive adversarial/security coverage. Private inert-comment control tests differing observed software bytes at the same declared version, with shared dependencies.
- **Commands:** Product-library/API invocation in the frozen driver; retained case record and HTTP transcripts identify the call; no separate shell command.

### E6-K4-csv-proposals-missing

- **Status:** passed; duration **2190.202 ms**; 2026-12-15T14:32:09.065Z to 2026-12-15T14:32:11.255Z.
- **Input:** K4, SHA-256 `8039a37cb6ba5e3adb5d257e1666bdcd1c9f91672507498f2206ddb6b68cd992`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"mismatchDetectedAndRejected":true,"condition":"csv-proposals-missing","applicationSourceUnchanged":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E6-K4-csv-proposals-missing.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K4/negative/csv-proposals-missing/observation.json`.
- **Limitations:** Ten prespecified controls per dataset, not exhaustive adversarial/security coverage. Private inert-comment control tests differing observed software bytes at the same declared version, with shared dependencies.
- **Commands:** Product-library/API invocation in the frozen driver; retained case record and HTTP transcripts identify the call; no separate shell command.

### E6-K4-csv-pin-mismatch

- **Status:** passed; duration **1096.894 ms**; 2026-12-15T14:32:11.257Z to 2026-12-15T14:32:12.354Z.
- **Input:** K4, SHA-256 `8039a37cb6ba5e3adb5d257e1666bdcd1c9f91672507498f2206ddb6b68cd992`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"mismatchDetectedAndRejected":true,"condition":"csv-pin-mismatch","applicationSourceUnchanged":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E6-K4-csv-pin-mismatch.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K4/negative/csv-pin-mismatch/observation.json`.
- **Limitations:** Ten prespecified controls per dataset, not exhaustive adversarial/security coverage. Private inert-comment control tests differing observed software bytes at the same declared version, with shared dependencies.
- **Commands:** `"C:\\Program Files\\nodejs\\node.exe" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\packages\\core\\dist\\reviewedReplayCli.js" "run" "--package" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K4\\initial-package" "--output" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K4\\negative\\csv-pin-mismatch\\replay-output" "--manifest-sha256" "0000000000000000000000000000000000000000000000000000000000000000"` (exit 1, 1092.406 ms; stdout `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0020-K4-csv-pin-mismatch/stdout.log`, stderr `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0020-K4-csv-pin-mismatch/stderr.log`)

### E6-K4-csv-software-incompatible

- **Status:** passed; duration **1286.683 ms**; 2026-12-15T14:32:12.356Z to 2026-12-15T14:32:13.642Z.
- **Input:** K4, SHA-256 `8039a37cb6ba5e3adb5d257e1666bdcd1c9f91672507498f2206ddb6b68cd992`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"mismatchDetectedAndRejected":true,"condition":"csv-software-incompatible","applicationSourceUnchanged":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E6-K4-csv-software-incompatible.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K4/negative/csv-software-incompatible/observation.json`.
- **Limitations:** Ten prespecified controls per dataset, not exhaustive adversarial/security coverage. Private inert-comment control tests differing observed software bytes at the same declared version, with shared dependencies.
- **Commands:** `"C:\\Program Files\\nodejs\\node.exe" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\incompatible-software\\packages\\core\\dist\\reviewedReplayCli.js" "run" "--package" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K4\\initial-package" "--output" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K4\\negative\\csv-software-incompatible\\replay-output" "--manifest-sha256" "fe76f85169b14fd6fe430af6010fd226a3caa569f47d4224ae6ddda3baff4b0d"` (exit 1, 1282.276 ms; stdout `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0021-K4-csv-software-incompatible/stdout.log`, stderr `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0021-K4-csv-software-incompatible/stderr.log`)

### E6-K4-rdf-pin-mismatch

- **Status:** passed; duration **79.272 ms**; 2026-12-15T14:32:13.644Z to 2026-12-15T14:32:13.723Z.
- **Input:** K4, SHA-256 `8039a37cb6ba5e3adb5d257e1666bdcd1c9f91672507498f2206ddb6b68cd992`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"mismatchDetectedAndRejected":true,"condition":"rdf-pin-mismatch","applicationSourceUnchanged":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E6-K4-rdf-pin-mismatch.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K4/negative/rdf-pin-mismatch/observation.json`.
- **Limitations:** Ten prespecified controls per dataset, not exhaustive adversarial/security coverage. Private inert-comment control tests differing observed software bytes at the same declared version, with shared dependencies.
- **Commands:** Product-library/API invocation in the frozen driver; retained case record and HTTP transcripts identify the call; no separate shell command.

### E6-K4-rdf-artifact-missing

- **Status:** passed; duration **44633.701 ms**; 2026-12-15T14:32:13.725Z to 2026-12-15T14:32:58.359Z.
- **Input:** K4, SHA-256 `8039a37cb6ba5e3adb5d257e1666bdcd1c9f91672507498f2206ddb6b68cd992`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"mismatchDetectedAndRejected":true,"condition":"rdf-artifact-missing","applicationSourceUnchanged":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E6-K4-rdf-artifact-missing.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K4/negative/rdf-artifact-missing/observation.json`.
- **Limitations:** Ten prespecified controls per dataset, not exhaustive adversarial/security coverage. Private inert-comment control tests differing observed software bytes at the same declared version, with shared dependencies.
- **Commands:** `"C:\\Program Files\\nodejs\\node.exe" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\services\\api\\dist\\manageDataSnapshots.js" "restore" "--snapshot" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K4\\api-snapshot" "--output" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K4\\negative\\rdf-artifact-missing\\restored-data" "--manifest-sha256" "568f66c903e7c21bc3149b5126338eb511879a415ed2df3f8c73f52fe066f0e4" "--actor" "eswc2027-evaluation-harness" "--rationale" "Prespecified technical evaluation; automated asserted actor, no independent domain judgment." "--all-processes-stopped" "true"` (exit 0, 28447.118 ms; stdout `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0022-K4-negative-restore/stdout.log`, stderr `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0022-K4-negative-restore/stderr.log`)

### E6-K4-rdf-software-incompatible

- **Status:** passed; duration **18372.349 ms**; 2026-12-15T14:32:58.360Z to 2026-12-15T14:33:16.732Z.
- **Input:** K4, SHA-256 `8039a37cb6ba5e3adb5d257e1666bdcd1c9f91672507498f2206ddb6b68cd992`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"mismatchDetectedAndRejected":true,"condition":"rdf-software-incompatible","applicationSourceUnchanged":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E6-K4-rdf-software-incompatible.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K4/negative/rdf-software-incompatible/observation.json`.
- **Limitations:** Ten prespecified controls per dataset, not exhaustive adversarial/security coverage. Private inert-comment control tests differing observed software bytes at the same declared version, with shared dependencies.
- **Commands:** Product-library/API invocation in the frozen driver; retained case record and HTTP transcripts identify the call; no separate shell command.

### E6-K4-shacl-input-modified

- **Status:** passed; duration **475.796 ms**; 2026-12-15T14:33:16.733Z to 2026-12-15T14:33:17.209Z.
- **Input:** K4, SHA-256 `8039a37cb6ba5e3adb5d257e1666bdcd1c9f91672507498f2206ddb6b68cd992`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"mismatchDetectedAndRejected":true,"condition":"shacl-input-modified","applicationSourceUnchanged":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E6-K4-shacl-input-modified.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K4/negative/shacl-input-modified/observation.json`.
- **Limitations:** Ten prespecified controls per dataset, not exhaustive adversarial/security coverage. Private inert-comment control tests differing observed software bytes at the same declared version, with shared dependencies.
- **Commands:** Product-library/API invocation in the frozen driver; retained case record and HTTP transcripts identify the call; no separate shell command.

### E6-K4-shacl-shapes-modified

- **Status:** passed; duration **70.177 ms**; 2026-12-15T14:33:17.211Z to 2026-12-15T14:33:17.281Z.
- **Input:** K4, SHA-256 `8039a37cb6ba5e3adb5d257e1666bdcd1c9f91672507498f2206ddb6b68cd992`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"mismatchDetectedAndRejected":true,"condition":"shacl-shapes-modified","applicationSourceUnchanged":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E6-K4-shacl-shapes-modified.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K4/negative/shacl-shapes-modified/observation.json`.
- **Limitations:** Ten prespecified controls per dataset, not exhaustive adversarial/security coverage. Private inert-comment control tests differing observed software bytes at the same declared version, with shared dependencies.
- **Commands:** Product-library/API invocation in the frozen driver; retained case record and HTTP transcripts identify the call; no separate shell command.

### E6-K4-shacl-vocabulary-missing

- **Status:** passed; duration **75.390 ms**; 2026-12-15T14:33:17.283Z to 2026-12-15T14:33:17.359Z.
- **Input:** K4, SHA-256 `8039a37cb6ba5e3adb5d257e1666bdcd1c9f91672507498f2206ddb6b68cd992`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"mismatchDetectedAndRejected":true,"condition":"shacl-vocabulary-missing","applicationSourceUnchanged":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E6-K4-shacl-vocabulary-missing.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K4/negative/shacl-vocabulary-missing/observation.json`.
- **Limitations:** Ten prespecified controls per dataset, not exhaustive adversarial/security coverage. Private inert-comment control tests differing observed software bytes at the same declared version, with shared dependencies.
- **Commands:** Product-library/API invocation in the frozen driver; retained case record and HTTP transcripts identify the call; no separate shell command.

### E4-K5-semantic-rdf-replay

- **Status:** passed; duration **31122.998 ms**; 2026-12-15T14:34:22.994Z to 2026-12-15T14:34:54.117Z.
- **Input:** K5, SHA-256 `9a84944e244cde81f7a2430f7aaa0b66b64d71081752427f7a7af25970480926`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"status":"matched","rdfDigestLengthTriplesGeneratorSourcePolicyEqual":true,"softwarePolicy":"recorded"}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E4-K5-semantic-rdf-replay.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K5/rdf-replay-plan.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K5/rdf-replay/result.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K5/rdf-replay`.
- **Limitations:** Complete small per-dataset standard-capacity namespaces only. The preceding 11,224-file research snapshot still fails native plan validation. Generic xsd:string primary entities, no child/foreign/cross-dataset relations; acyclicity binding on literal-only graphs does not exercise cycle rejection.
- **Commands:** `"C:\\Program Files\\nodejs\\node.exe" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\services\\api\\dist\\manageSemanticReplay.js" "inspect" "--snapshot" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K5\\api-snapshot" "--data-dir" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K5\\restored-data" "--manifest-sha256" "69750d926d1000e03c0dd453593c94e7040116c7d4b2b1d42171d3d73a30b703" "--job-id" "a14519cc-8957-4071-bc25-e70c9271cc8a" "--rdf-revision" "fd9ab2bcec8a664f486d07682ac61b70767369c5e2cfdbea34e47e90c2b93da3" "--software-policy" "recorded" "--all-processes-stopped" "true"` (exit 0, 10711.017 ms; stdout `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0026-K5-rdf-inspect/stdout.log`, stderr `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0026-K5-rdf-inspect/stderr.log`); `"C:\\Program Files\\nodejs\\node.exe" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\services\\api\\dist\\manageSemanticReplay.js" "run" "--snapshot" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K5\\api-snapshot" "--data-dir" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K5\\restored-data" "--manifest-sha256" "69750d926d1000e03c0dd453593c94e7040116c7d4b2b1d42171d3d73a30b703" "--job-id" "a14519cc-8957-4071-bc25-e70c9271cc8a" "--rdf-revision" "fd9ab2bcec8a664f486d07682ac61b70767369c5e2cfdbea34e47e90c2b93da3" "--software-policy" "recorded" "--all-processes-stopped" "true" "--plan-sha256" "d294e2985bc1b9f1c62dcea956ee8e9815bdd20c72b5cd2b0113bb0460bf5ab4" "--output" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K5\\rdf-replay" "--actor" "eswc2027-evaluation-harness" "--rationale" "Prespecified technical evaluation; automated asserted actor, no independent domain judgment."` (exit 0, 20401.914 ms; stdout `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0027-K5-rdf-replay/stdout.log`, stderr `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0027-K5-rdf-replay/stderr.log`)

### E6-K5-csv-source-modified

- **Status:** passed; duration **2272.489 ms**; 2026-12-15T14:34:54.118Z to 2026-12-15T14:34:56.391Z.
- **Input:** K5, SHA-256 `9a84944e244cde81f7a2430f7aaa0b66b64d71081752427f7a7af25970480926`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"mismatchDetectedAndRejected":true,"condition":"csv-source-modified","applicationSourceUnchanged":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E6-K5-csv-source-modified.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K5/negative/csv-source-modified/observation.json`.
- **Limitations:** Ten prespecified controls per dataset, not exhaustive adversarial/security coverage. Private inert-comment control tests differing observed software bytes at the same declared version, with shared dependencies.
- **Commands:** Product-library/API invocation in the frozen driver; retained case record and HTTP transcripts identify the call; no separate shell command.

### E6-K5-csv-proposals-missing

- **Status:** passed; duration **2179.518 ms**; 2026-12-15T14:34:56.393Z to 2026-12-15T14:34:58.572Z.
- **Input:** K5, SHA-256 `9a84944e244cde81f7a2430f7aaa0b66b64d71081752427f7a7af25970480926`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"mismatchDetectedAndRejected":true,"condition":"csv-proposals-missing","applicationSourceUnchanged":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E6-K5-csv-proposals-missing.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K5/negative/csv-proposals-missing/observation.json`.
- **Limitations:** Ten prespecified controls per dataset, not exhaustive adversarial/security coverage. Private inert-comment control tests differing observed software bytes at the same declared version, with shared dependencies.
- **Commands:** Product-library/API invocation in the frozen driver; retained case record and HTTP transcripts identify the call; no separate shell command.

### E6-K5-csv-pin-mismatch

- **Status:** passed; duration **1079.298 ms**; 2026-12-15T14:34:58.573Z to 2026-12-15T14:34:59.653Z.
- **Input:** K5, SHA-256 `9a84944e244cde81f7a2430f7aaa0b66b64d71081752427f7a7af25970480926`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"mismatchDetectedAndRejected":true,"condition":"csv-pin-mismatch","applicationSourceUnchanged":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E6-K5-csv-pin-mismatch.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K5/negative/csv-pin-mismatch/observation.json`.
- **Limitations:** Ten prespecified controls per dataset, not exhaustive adversarial/security coverage. Private inert-comment control tests differing observed software bytes at the same declared version, with shared dependencies.
- **Commands:** `"C:\\Program Files\\nodejs\\node.exe" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\packages\\core\\dist\\reviewedReplayCli.js" "run" "--package" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K5\\initial-package" "--output" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K5\\negative\\csv-pin-mismatch\\replay-output" "--manifest-sha256" "0000000000000000000000000000000000000000000000000000000000000000"` (exit 1, 1074.137 ms; stdout `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0028-K5-csv-pin-mismatch/stdout.log`, stderr `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0028-K5-csv-pin-mismatch/stderr.log`)

### E6-K5-csv-software-incompatible

- **Status:** passed; duration **1279.187 ms**; 2026-12-15T14:34:59.655Z to 2026-12-15T14:35:00.934Z.
- **Input:** K5, SHA-256 `9a84944e244cde81f7a2430f7aaa0b66b64d71081752427f7a7af25970480926`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"mismatchDetectedAndRejected":true,"condition":"csv-software-incompatible","applicationSourceUnchanged":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E6-K5-csv-software-incompatible.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K5/negative/csv-software-incompatible/observation.json`.
- **Limitations:** Ten prespecified controls per dataset, not exhaustive adversarial/security coverage. Private inert-comment control tests differing observed software bytes at the same declared version, with shared dependencies.
- **Commands:** `"C:\\Program Files\\nodejs\\node.exe" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\incompatible-software\\packages\\core\\dist\\reviewedReplayCli.js" "run" "--package" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K5\\initial-package" "--output" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K5\\negative\\csv-software-incompatible\\replay-output" "--manifest-sha256" "49c4ef0e5c3e0cf8991c898cd7469634456804e484677aba6e8b850a5b2ca4f9"` (exit 1, 1274.291 ms; stdout `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0029-K5-csv-software-incompatible/stdout.log`, stderr `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0029-K5-csv-software-incompatible/stderr.log`)

### E6-K5-rdf-pin-mismatch

- **Status:** passed; duration **86.743 ms**; 2026-12-15T14:35:00.936Z to 2026-12-15T14:35:01.022Z.
- **Input:** K5, SHA-256 `9a84944e244cde81f7a2430f7aaa0b66b64d71081752427f7a7af25970480926`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"mismatchDetectedAndRejected":true,"condition":"rdf-pin-mismatch","applicationSourceUnchanged":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E6-K5-rdf-pin-mismatch.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K5/negative/rdf-pin-mismatch/observation.json`.
- **Limitations:** Ten prespecified controls per dataset, not exhaustive adversarial/security coverage. Private inert-comment control tests differing observed software bytes at the same declared version, with shared dependencies.
- **Commands:** Product-library/API invocation in the frozen driver; retained case record and HTTP transcripts identify the call; no separate shell command.

### E6-K5-rdf-artifact-missing

- **Status:** passed; duration **45159.848 ms**; 2026-12-15T14:35:01.024Z to 2026-12-15T14:35:46.184Z.
- **Input:** K5, SHA-256 `9a84944e244cde81f7a2430f7aaa0b66b64d71081752427f7a7af25970480926`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"mismatchDetectedAndRejected":true,"condition":"rdf-artifact-missing","applicationSourceUnchanged":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E6-K5-rdf-artifact-missing.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K5/negative/rdf-artifact-missing/observation.json`.
- **Limitations:** Ten prespecified controls per dataset, not exhaustive adversarial/security coverage. Private inert-comment control tests differing observed software bytes at the same declared version, with shared dependencies.
- **Commands:** `"C:\\Program Files\\nodejs\\node.exe" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\services\\api\\dist\\manageDataSnapshots.js" "restore" "--snapshot" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K5\\api-snapshot" "--output" "C:\\Users\\icqsp\\Desktop\\sodpub-code-v1.141.0\\data\\eswc2027-resource-evaluation\\2026-12-15-run-03\\datasets\\K5\\negative\\rdf-artifact-missing\\restored-data" "--manifest-sha256" "69750d926d1000e03c0dd453593c94e7040116c7d4b2b1d42171d3d73a30b703" "--actor" "eswc2027-evaluation-harness" "--rationale" "Prespecified technical evaluation; automated asserted actor, no independent domain judgment." "--all-processes-stopped" "true"` (exit 0, 28501.595 ms; stdout `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0030-K5-negative-restore/stdout.log`, stderr `data/eswc2027-resource-evaluation/2026-12-15-run-03/commands/0030-K5-negative-restore/stderr.log`)

### E6-K5-rdf-software-incompatible

- **Status:** passed; duration **18572.047 ms**; 2026-12-15T14:35:46.185Z to 2026-12-15T14:36:04.757Z.
- **Input:** K5, SHA-256 `9a84944e244cde81f7a2430f7aaa0b66b64d71081752427f7a7af25970480926`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"mismatchDetectedAndRejected":true,"condition":"rdf-software-incompatible","applicationSourceUnchanged":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E6-K5-rdf-software-incompatible.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K5/negative/rdf-software-incompatible/observation.json`.
- **Limitations:** Ten prespecified controls per dataset, not exhaustive adversarial/security coverage. Private inert-comment control tests differing observed software bytes at the same declared version, with shared dependencies.
- **Commands:** Product-library/API invocation in the frozen driver; retained case record and HTTP transcripts identify the call; no separate shell command.

### E6-K5-shacl-input-modified

- **Status:** passed; duration **626.281 ms**; 2026-12-15T14:36:04.759Z to 2026-12-15T14:36:05.385Z.
- **Input:** K5, SHA-256 `9a84944e244cde81f7a2430f7aaa0b66b64d71081752427f7a7af25970480926`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"mismatchDetectedAndRejected":true,"condition":"shacl-input-modified","applicationSourceUnchanged":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E6-K5-shacl-input-modified.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K5/negative/shacl-input-modified/observation.json`.
- **Limitations:** Ten prespecified controls per dataset, not exhaustive adversarial/security coverage. Private inert-comment control tests differing observed software bytes at the same declared version, with shared dependencies.
- **Commands:** Product-library/API invocation in the frozen driver; retained case record and HTTP transcripts identify the call; no separate shell command.

### E6-K5-shacl-shapes-modified

- **Status:** passed; duration **74.418 ms**; 2026-12-15T14:36:05.387Z to 2026-12-15T14:36:05.461Z.
- **Input:** K5, SHA-256 `9a84944e244cde81f7a2430f7aaa0b66b64d71081752427f7a7af25970480926`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"mismatchDetectedAndRejected":true,"condition":"shacl-shapes-modified","applicationSourceUnchanged":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E6-K5-shacl-shapes-modified.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K5/negative/shacl-shapes-modified/observation.json`.
- **Limitations:** Ten prespecified controls per dataset, not exhaustive adversarial/security coverage. Private inert-comment control tests differing observed software bytes at the same declared version, with shared dependencies.
- **Commands:** Product-library/API invocation in the frozen driver; retained case record and HTTP transcripts identify the call; no separate shell command.

### E6-K5-shacl-vocabulary-missing

- **Status:** passed; duration **72.965 ms**; 2026-12-15T14:36:05.463Z to 2026-12-15T14:36:05.536Z.
- **Input:** K5, SHA-256 `9a84944e244cde81f7a2430f7aaa0b66b64d71081752427f7a7af25970480926`; software source `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4`; freeze `5845f4ef253df96ceabcb6364acd199530c7cdbed527149e5c211d13e987321b`.
- **Expected:** `{"mismatchDetectedAndRejected":true,"condition":"shacl-vocabulary-missing","applicationSourceUnchanged":true}`.
- **Observed:** retained in the case JSON and machine summary 
- **Evidence:** `data/eswc2027-resource-evaluation/2026-12-15-run-03/cases/E6-K5-shacl-vocabulary-missing.json`; `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K5/negative/shacl-vocabulary-missing/observation.json`.
- **Limitations:** Ten prespecified controls per dataset, not exhaustive adversarial/security coverage. Private inert-comment control tests differing observed software bytes at the same declared version, with shared dependencies.
- **Commands:** Product-library/API invocation in the frozen driver; retained case record and HTTP transcripts identify the call; no separate shell command.

## Remaining limitations

- Automated asserted technical review inputs; no independent domain reference judgments or human study
- Three existing deterministic 20-row samples; one attempt per frozen configuration, not representative sampling or a throughput benchmark
- Only primary row entities and xsd:string properties; graph acyclicity binding on graphs without object relationships
- No independent researcher reproduction, live portal, Zeebe, Docker, cross-browser, FAIR-compliance or superiority claim
- CSV canonical reviewed arrays are exported using the implemented review projection and checked against retained protocol digests, not an independent review algorithm
- Negative incompatible-software control uses an inert comment in a private copy, same declared version and shared frozen dependency installation
- Complete combined 11,224-file research snapshot restored successfully but native RDF replay plan failed its hardcoded 10,000-file bound in the preceding attempt; the smaller per-dataset configuration does not fix that limitation
- Observed conforming technical metadata with zero severity findings does not establish replay correctness for nonconforming or nonzero-finding assessments
- All previous preparation/execution attempts are disclosed separately; counts across attempts overlap and must not be pooled as independent evidence

Any failed or blocked requirement below remains unresolved for this execution. Successful narrow contracts do not establish the entire tool's readiness, the previously scheduled November campaign, a live portal deployment, or independent reproduction.

## Requirement-based evaluation matrix (R1–R6)

| Requirement | Operational criterion | Passed | Failed | Blocked | Skipped | Outcome | Case evidence IDs |
|---|---|---|---|---|---|---|---|
| R1 | Input bytes preserved | 3 | 0 | 0 | 0 | met-in-scope | `E1-K2-source-preservation`, `E1-K4-source-preservation`, `E1-K5-source-preservation` |
| R2 | Decisions trace to actual modifications, rejects/no-ops excluded | 3 | 0 | 0 | 0 | met-in-scope | `E2-K2-decision-traceability`, `E2-K4-decision-traceability`, `E2-K5-decision-traceability` |
| R3 | Reviewed CSV and reviewed-suggestion replay digests match | 3 | 0 | 0 | 0 | met-in-scope | `E3-K2-reviewed-csv-replay`, `E3-K4-reviewed-csv-replay`, `E3-K5-reviewed-csv-replay` |
| R4 | RDF bytes/count/generator/source/graph-policy replay bindings match | 3 | 0 | 0 | 0 | met-in-scope | `E4-K2-semantic-rdf-replay`, `E4-K4-semantic-rdf-replay`, `E4-K5-semantic-rdf-replay` |
| R5 | Locked SHACL assessment findings replay unchanged | 3 | 0 | 0 | 0 | met-in-scope | `E5-K2-official-shacl-replay`, `E5-K4-official-shacl-replay`, `E5-K5-official-shacl-replay` |
| R6 | Controlled relevant integrity mismatches detected and rejected | 30 | 0 | 0 | 0 | met-in-scope | `E6-K2-csv-source-modified`, `E6-K2-csv-proposals-missing`, `E6-K2-csv-pin-mismatch`, `E6-K2-csv-software-incompatible`, `E6-K2-rdf-pin-mismatch`, `E6-K2-rdf-artifact-missing`, `E6-K2-rdf-software-incompatible`, `E6-K2-shacl-input-modified`, `E6-K2-shacl-shapes-modified`, `E6-K2-shacl-vocabulary-missing`, `E6-K4-csv-source-modified`, `E6-K4-csv-proposals-missing`, `E6-K4-csv-pin-mismatch`, `E6-K4-csv-software-incompatible`, `E6-K4-rdf-pin-mismatch`, `E6-K4-rdf-artifact-missing`, `E6-K4-rdf-software-incompatible`, `E6-K4-shacl-input-modified`, `E6-K4-shacl-shapes-modified`, `E6-K4-shacl-vocabulary-missing`, `E6-K5-csv-source-modified`, `E6-K5-csv-proposals-missing`, `E6-K5-csv-pin-mismatch`, `E6-K5-csv-software-incompatible`, `E6-K5-rdf-pin-mismatch`, `E6-K5-rdf-artifact-missing`, `E6-K5-rdf-software-incompatible`, `E6-K5-shacl-input-modified`, `E6-K5-shacl-shapes-modified`, `E6-K5-shacl-vocabulary-missing` |

## Results text for a Springer LNCS manuscript

We evaluated SODPUB on three fixed 20-row samples derived from municipal, meteorological, and road-accident open government data. Before execution, we retained software and dataset identities, the installed dependency inventory, the execution environment, the locked DCAT-AP.de 3.0 assets, and the experimental configuration. Across the selected execution, the explicitly submitted decisions covered 95 proposals, 33 actual modifications, 31 rejections, and 31 accepted no-ops. The selected frozen execution produced the following requirement-level outcomes: R1: 3 passed, 0 failed, 0 blocked, 0 skipped; R2: 3 passed, 0 failed, 0 blocked, 0 skipped; R3: 3 passed, 0 failed, 0 blocked, 0 skipped; R4: 3 passed, 0 failed, 0 blocked, 0 skipped; R5: 3 passed, 0 failed, 0 blocked, 0 skipped; R6: 30 passed, 0 failed, 0 blocked, 0 skipped. The integrity experiment rejected 30 of 30 exercised controlled mismatch cases; 0 additional cases were blocked and 0 were skipped. These outcomes characterize the recorded contracts and this configuration; unsuccessful and incomplete cases are retained rather than excluded. Review decisions were prespecified automated technical inputs, and the semantic models used generic string-valued properties. The observations therefore support no claim of improved domain-specific data quality, FAIR compliance, comparative superiority, or independent researcher reproduction. The preceding combined 11,224-file research snapshot restored successfully but failed native RDF replay plan validation; this limitation remains unresolved. The selected configuration uses complete separate dataset namespaces and does not establish replay at the larger capacity. Earlier attempts are reported separately and are not pooled as independent repetitions.
