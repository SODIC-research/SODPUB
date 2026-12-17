# A reviewed K4 graph with SOSA observations and a shared station

**M1 · one passed case, zero failed, blocked, skipped or incomplete cases.** The export and the native recorded-software replay each produced 222 triples in 28,577 bytes. Their bytes and SHA-256 digests matched. The stricter graph policy was a negative preview within M1.

The retained daily fields support an explicit local model using [SOSA](https://www.w3.org/TR/2017/REC-vocab-ssn-20171019/) observations and [DCMI terms](https://www.dublincore.org/specifications/dublin-core/dcmi-terms/). The [model](evidence/M1/model.ttl) declares direct domains and ranges for this job. These application-specific restrictions on reused terms should stay local. The run did not import the full SOSA/SSN ontology, perform OWL reasoning or establish equivalence to a community application profile.

## Inputs and decisions

Deutscher Wetterdienst (DWD), Climate Data Center, *Tägliche Stationsbeobachtungen (KL)*, station 00011 Donaueschingen (Landeplatz), [historical archive](https://opendata.dwd.de/climate_environment/CDC/observations_germany/climate/daily/kl/historical/tageswerte_KL_00011_19800901_20251231_hist.zip), retrieved 2 October 2026 according to the retained intake, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The K4 sample selects 20 of 366 eligible days in 2024, keeps five source fields and adds a study row identifier. CSV serialization changed. See the [selection](evidence/K4/source.selection.json) and [intake](evidence/K4/source.intake.json).

The [raw K4 CSV](evidence/K4/source.csv) has 1171 bytes and SHA-256 `8039a37cb6ba5e3adb5d257e1666bdcd1c9f91672507498f2206ddb6b68cd992`. Its source member `produkt_klima_tag_19800901_20251231_00011.txt` has SHA-256 `b18e7af8480345b5e228822875cdfee518e33925419f4f216bb6914445d263f1` according to the retained intake. The [DWD source note](../corpus/K4-dwd-2024.md) describes FX as the daily maximum gust and FM as the daily mean wind speed. The identifiers in this graph use the local example namespace.

This was a separate job `c06e50dc-f29b-4938-9b38-c5585eeda5a7`. After checking all 85 proposals against the [frozen proposal fields](evidence/M1/expected-proposals.json), the harness submitted [prespecified decisions](evidence/M1/decisions.json). It rejected the five header proposals and 20 quality-code trims. It accepted 60 whitespace trims on the station identifier and the two wind fields. All 60 changed cells. A direct comparison checked every resulting field against those rules. The [reviewed CSV](evidence/M1/reviewed.csv) is 880 bytes. It retains the quality-code padding that W1 removed in row 1. Its digest is specific to M1.

The workflow used the compiled API factory on loopback with local execution and automatic approval disabled. The asserted technical actor `eswc-supplement-automated` imported the model, saved the row model and accepted three primary property reviews and three nested resource definitions after their compatibility previews. These are automated decisions. The [property reviews](evidence/M1/metadata/imported-property-reviews.json), [active application](evidence/M1/metadata/imported-property-application.json), [row subject](evidence/M1/metadata/row-subject-model.json) and [nested reviews](evidence/M1/metadata/nested-resource-reviews.json) record the bindings.

## Source-to-graph mapping

The [mapping definitions](evidence/M1/mappings.json) use direct hierarchy mode. Indices are zero-based. The table gives the exact input and reviewed field values from the first record. Spaces inside quotation marks are data.

```text
Index  Source label    K4 input          M1 reviewed
0      "study_row_id"  "K4-00011-11939"  "K4-00011-11939"
1      "STATIONS_ID"   "         11"     "11"
2      "MESS_DATUM"    "20240107"        "20240107"
3      "QN_3"          "   10"           "   10"
4      "  FX"          "  11.8"          "11.8"
5      "  FM"          "   4.9"          "4.9"
```

| Index | Class | Property and datatype | Resource and link from the record |
| --- | --- | --- | --- |
| 0 | `k4:DailyWindRecord` | `k4:studyRowId` · `xsd:string` | Record key, also inherited as the two observation keys with different prefixes |
| 1 | `k4:Station` | `dct:identifier` · `xsd:string` | `dct:references` to the station keyed by the trimmed identifier |
| 2 | `k4:DailyWindRecord` | `k4:referenceDateCode` · `xsd:string` | Original eight-character date code |
| 3 | `k4:DailyWindRecord` | `k4:qualityCode` · `xsd:string` | Original quality field with padding |
| 4 | `sosa:Observation` | `sosa:hasSimpleResult` · `xsd:decimal` | `k4:maximumGust` to the gust observation |
| 5 | `sosa:Observation` | `sosa:hasSimpleResult` · `xsd:decimal` | `k4:meanWindSpeed` to the mean-speed observation |

The record, gust and mean-speed identifiers use `record/`, `gust/` and `mean/` followed by the study row ID under `https://example.org/k4/`. The station is `https://example.org/k4/station/11`. The original station field trims to the string `11`. The archive label `00011` was not substituted. The child key uses column 1 with a reject-on-conflict policy. The 20 occurrences produced one station, 19 repeated occurrences and no conflicting literals.

| Prefix | Namespace |
| --- | --- |
| `k4` | `https://example.org/k4/vocab/` |
| `id` | `https://example.org/k4/` |
| `sosa` | `http://www.w3.org/ns/sosa/` |
| `dct` | `http://purl.org/dc/terms/` |
| `owl` | `http://www.w3.org/2002/07/owl#` |
| `rdfs` | `http://www.w3.org/2000/01/rdf-schema#` |
| `rdf` | `http://www.w3.org/1999/02/22-rdf-syntax-ns#` |
| `xsd` | `http://www.w3.org/2001/XMLSchema#` |

The values are two reported daily statistics per source row. Their roles are encoded by the two local link predicates. The input supplies no instrument identifier or observation instant. The model keeps `MESS_DATUM` as a date code, uses no fabricated timestamps and makes no sensor assertion. The DWD note describes m/s, but no unit triples, unit conversion, explicit `sosa:observedProperty` links or SSN axioms were generated. No inference about the quality of the observations follows from the mapping.

## Actual Turtle excerpt

These are lines 5, 141, 142 of [instances.ttl](evidence/M1/export/instances.ttl), in order with intervening triples omitted. The same lines occur in [replayed.ttl](evidence/M1/replay/replayed.ttl).

```turtle
<https://example.org/k4/record/K4-00011-11939> <https://example.org/k4/vocab/maximumGust> <https://example.org/k4/gust/K4-00011-11939> .
<https://example.org/k4/gust/K4-00011-11939> <http://www.w3.org/1999/02/22-rdf-syntax-ns#type> <http://www.w3.org/ns/sosa/Observation> .
<https://example.org/k4/gust/K4-00011-11939> <http://www.w3.org/ns/sosa/hasSimpleResult> "11.8"^^<http://www.w3.org/2001/XMLSchema#decimal> .
```

## Generation, policy and replay

The 20 record subjects, 40 observation subjects and one shared station account for 61 distinct entities. Each record links to three targets. Counting distinct object links between these entities excludes RDF type statements. There are 20 links of each kind. The 222 distinct triples consist of 61 type assertions, 60 object links and 101 literals (60 record strings, one station identifier and 40 decimal results). The [row checks](evidence/M1/source-graph-comparison.json) compare both parsed graphs to the source, covering identifiers, all types, links and literal values. This checks execution of the specified mapping without an external domain reference.

| Measure | Frozen expectation | Export | Replay |
| --- | --- | --- | --- |
| Rows | 20 | 20 | 20 |
| Entities | 61 | 61 | 61 |
| Records / observations / stations | 20 / 40 / 1 | 20 / 40 / 1 | 20 / 40 / 1 |
| Distinct object links | 60 | 60 | 60 |
| Decimal results | 40 | 40 | 40 |
| Triples | 222 | 222 | 222 |
| Bytes | Equality | 28577 | 28577 |
| Turtle SHA-256 | Equality | `4dcfe780cfdba1389101c5645c1e959d4830e658b797cd5d2588f1997d664e81` | `4dcfe780cfdba1389101c5645c1e959d4830e658b797cd5d2588f1997d664e81` |
| Generator | `sodpub-shared-instance-rdf-1` | `sodpub-shared-instance-rdf-1` | `sodpub-shared-instance-rdf-1` |
| Policy outcome | Pass | true | true |

Both [export](evidence/M1/preview.json) and [replayed preview](evidence/M1/replay/replayed-preview.json) returned the same `sodpub-combined-graph-policy-5` assessment. The graph forms one connected group with zero isolated entities and zero cyclic references. All 20 primary entities have outgoing references. The observed maxima are 20 incoming sources for a target and three outgoing targets for a source, equal to the frozen limits. The [stricter preview](evidence/M1/strict-preview.json) lowered only the outgoing bound to two. All 20 records exceeded it and the preview returned `exportable=false`. No export was requested under that policy. This control does not exercise cycle rejection or conflicting station identifiers.

The API stopped before a complete standard-capacity snapshot (2,454 files, 32,880,058 bytes) was created and restored into a separate directory. Its [manifest](evidence/M1/snapshot/manifest.json) has SHA-256 `a82813e66c5230065e44749280c8dfadbaceafc82a59635c708912c85107c6ab`. The native `services/api/dist/manageSemanticReplay.js` commands `inspect`, `run` and `inspect-result` used the restored data and the recorded software policy. The [plan](evidence/M1/plan.json) revision was `e3f90dfc8175fdb75dd37fc095298a586aa3d5711a2d465253decd21b26f3b5a`. The [result](evidence/M1/replay/result.json) for attempt `41f63467-03ea-4a4d-8f6e-c45dd05bc93a` returned `matched` and [inspection](evidence/M1/inspection.json) returned `bytesVerified=true`.

M1 ran from `2026-12-15T21:07:21.175Z` to `2026-12-15T21:09:45.491Z` (144.316 s including the API, snapshot, restore, CLI and checks). The native result records `2026-12-15T21:09:34.086Z` through `2026-12-15T21:09:43.847Z`. See the [case record](evidence/cases/M1.json) for all arguments, timings and exit codes. Implementation paths include `packages/core/src/instanceRdf.ts`, `services/api/src/semanticReplay.ts` and `services/api/src/manageSemanticReplay.ts`.

## Bindings and scope

| Binding | Export | Replay |
| --- | --- | --- |
| Reviewed CSV | `8bba2b764d264ddb7c6d9206bbc6873b9e3721ce01045b04a2c3ce103375fe10` | `8bba2b764d264ddb7c6d9206bbc6873b9e3721ce01045b04a2c3ce103375fe10` |
| CSVW | `e91b1cfaf35d08e6dffb878d2d8f6017e447bcc0aa6bd0f588b39a3d7f900e62` | `e91b1cfaf35d08e6dffb878d2d8f6017e447bcc0aa6bd0f588b39a3d7f900e62` |
| Property application | `d2d2eaff21f85a9e098d90bc8c2429cd53383769b1b8165181a77590d33fda6a` | `d2d2eaff21f85a9e098d90bc8c2429cd53383769b1b8165181a77590d33fda6a` |
| Nested reviews | `242e6414541c5b59f3f494ba2da7f58bd9be8c6f1b4d861715442a7e3d259260` | `242e6414541c5b59f3f494ba2da7f58bd9be8c6f1b4d861715442a7e3d259260` |
| Ontology import ID | `ed15255e059ae66bea09548c9bc04f2fea307d1487fea1c6d221eadfcd7cdc3f` | `ed15255e059ae66bea09548c9bc04f2fea307d1487fea1c6d221eadfcd7cdc3f` |
| RDF revision | `8ed51fad14be11a7dab45d14aafe7e5a1688a2e70e814a9d807a37c36d41e33f` | `8ed51fad14be11a7dab45d14aafe7e5a1688a2e70e814a9d807a37c36d41e33f` |
| Software identity | `3b6939da23f54e21883b54e01f881b58a0a4ec0f657dbeac0b7e5c4b34c3797a` | `3b6939da23f54e21883b54e01f881b58a0a4ec0f657dbeac0b7e5c4b34c3797a` |

The [original evidence](evidence/M1/export/evidence.json), [CSVW metadata](evidence/M1/metadata/csvw-metadata.json) and [reference evidence](evidence/M1/replay/reference-evidence.json) accompany the exported and replayed bytes. Native checks covered RDF bytes, revision, generator, triple count, source bindings, restoration and software after replay. The supplementary comparisons also covered application and review hashes, graph-policy details and row-level values. The native identity is distinct from the project source and compiled-file inventories.

This is one single-job, same-installation replay. It exercises no cross-dataset composition or full deployment. The earlier combined 11,224-file snapshot in primary run 02 failed native replay-plan validation. Its three failures and nine blocked cases remain recorded in `data/eswc2027-resource-evaluation/2026-12-15-run-02/attempt-analysis.json` and the [primary report](../eswc2027-resource-evaluation.md). M1 leaves this limitation unresolved.

See the [manifest](evidence-manifest.json) for repository paths, sizes and SHA-256 digests. The [frozen protocol](evidence/protocol.json) and [software identity](evidence/software.json) precede execution.
