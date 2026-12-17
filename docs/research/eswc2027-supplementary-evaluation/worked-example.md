# From a cell proposal to a PROV-O entity

**W1 · K4 · primary run 03 · 15 December 2026.** This is a retrospective extraction from E1–E3. It contributes no new execution. The original review actor was `eswc2027-evaluation-harness`. The ledger label `human-review` describes the software pathway. The decisions were scripted.

For the first K4 daily record (`K4-00011-11939`), SODPUB proposed removing three leading spaces from the quality code `QN_3`. The automated review accepted `chg_000007`, and the output contained the two characters `10`. The ChangeSet and the PROV-O graph identify the same change. In the same row, the review rejected the proposed trim of FX and accepted an override restoring the original FM value. Both wind fields retained their padding. Only the quality-code edit among these three decisions produced a change entity.

## One row, three outcomes

The semicolon-delimited K4 input has a header on line 1. Line 2 is data row 1 (index 0), corresponding to provider data row 11939 in the [selection manifest](evidence/K4/source.selection.json). Field 4 is column index 3 in K4 and index 2 in the provider file. The study identifier occupies the first K4 field. These are the exact input lines.

```text
study_row_id;STATIONS_ID;MESS_DATUM;QN_3;  FX;  FM
K4-00011-11939;         11;20240107;   10;  11.8;   4.9
```

The following strings are JSON-quoted. Spaces inside quotation marks are data. Column indices are zero-based. The original FX and FM labels each start with two spaces.

```text
Proposal    Index  Label   Input     Proposed  Accepted  Applied  Output    Replay
chg_000007  3      "QN_3"  "   10"   "10"      true      true     "10"      "10"
chg_000008  4      "  FX"  "  11.8"  "11.8"    false     false    "  11.8"  "  11.8"
chg_000009  5      "  FM"  "   4.9"  "4.9"     true      false    "   4.9"  "   4.9"
```

Rule `value.trim_whitespace` (“Trim surrounding whitespace”) appears in the [rule catalogue](evidence/W1/rule-catalog.json) with the description “Removes leading and trailing whitespace from cell values without changing the semantic value.” This is a catalogue description. The observed effect here is lexical.

The [submission](evidence/W1/review-submission.json) records acceptance for `chg_000007` at `2026-12-15T14:25:49.725Z`. The original [proposal](evidence/W1/suggestions.json) carries a pre-review default. The [resolved decisions](evidence/W1/review-decisions.json) supply the applied flag. For `chg_000008`, the ledger’s `finalNewValue` still contains `11.8`. Rejection prevents writing it. For `chg_000009`, the submitted override equals the old value and the ledger records `valueEditedDuringReview=true`. Neither identifier occurs in the ChangeSet or the PROV-O document. The FX header was separately renamed to `fx`, so the comparison uses field positions.

The retained K4 E2 record counts 85 proposals including headers, 29 modifications, 28 rejections and 28 accepted no-ops. The three examples were selected to illustrate the categories.

## Exact review and change records

[Ledger](evidence/W1/review-decision-ledger.json), `entries[6]`.

```json
{
  "suggestionId": "chg_000007",
  "rule": "value.trim_whitespace",
  "rowIndex": 0,
  "column": "QN_3",
  "columnIndex": 3,
  "columnTitle": "QN_3",
  "rules": [
    "value.trim_whitespace"
  ],
  "oldValue": "   10",
  "proposedNewValue": "10",
  "finalNewValue": "10",
  "accepted": true,
  "rationale": "Prespecified technical evaluation; automated asserted actor, no independent domain judgment.",
  "confidence": 0.99,
  "valueEditedDuringReview": false
}
```

[ChangeSet](evidence/W1/changeset.json), array index 2.

```json
{
  "id": "chg_000007",
  "rowIndex": 0,
  "column": "QN_3",
  "oldValue": "   10",
  "newValue": "10",
  "rule": "value.trim_whitespace",
  "confidence": 0.99,
  "accepted": true,
  "columnIndex": 3,
  "columnTitle": "QN_3",
  "rules": [
    "value.trim_whitespace"
  ],
  "rationale": "Prespecified technical evaluation; automated asserted actor, no independent domain judgment."
}
```

## CSV replay evidence

The retained E3 [result](evidence/W1/replay-result.json) records `matched` from `2026-12-15T14:26:21.368Z` to `2026-12-15T14:26:28.099Z`. The job identifiers are `cdafd83d-035a-4115-be33-34a2985bd2e6` and `3a145fb2-5234-4a9a-817a-7168f8e2e9c3`. Direct byte comparisons of each retained pair also matched during extraction.

| Artifact | Original SHA-256 | Replay SHA-256 |
| --- | --- | --- |
| Retained source (1171 B) | `8039a37cb6ba5e3adb5d257e1666bdcd1c9f91672507498f2206ddb6b68cd992` | `8039a37cb6ba5e3adb5d257e1666bdcd1c9f91672507498f2206ddb6b68cd992` |
| Reviewed CSV (1048 B) | `0dd360f6b5630d60cac0f86694938013c429c022c393d9998ebd66dece7a619b` | `0dd360f6b5630d60cac0f86694938013c429c022c393d9998ebd66dece7a619b` |
| Reviewed suggestions (29507 B) | `d16d5ccc9afd5a4128ec1531c4e253a08e8a1088c96405a30416739c8830c42c` | `d16d5ccc9afd5a4128ec1531c4e253a08e8a1088c96405a30416739c8830c42c` |

The [initial protocol](evidence/W1/original-protocol.json) and [replayed protocol](evidence/W1/replayed-protocol.json) bind the reviewed CSV and the product’s reviewed-suggestion projection. The projection files come from the retained primary harness. The source pair is an additional extraction check. E3 does not require byte equality of the complete packages, timestamps, job IDs or PROV-O serializations.

## Exact PROV-O excerpt

The [original Turtle](evidence/W1/prov-o.ttl) supplies the prefix declarations (lines 1–12), workflow context (14–26) and the [change block](evidence/W1/change-excerpt.ttl) below (71–93). The block includes every statement naming `chg_000007`, its source value, the ordered rule reference and the accompanying plan declarations. Blank node labels are local to the serialization. The [machine-readable extraction](worked-example.json) also retains the workflow context, all three ledger entries, proposals, resolutions and source indices.

```turtle
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#> .
@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .
@prefix xsd: <http://www.w3.org/2001/XMLSchema#> .
@prefix dcat: <http://www.w3.org/ns/dcat#> .
@prefix dcterms: <http://purl.org/dc/terms/> .
@prefix foaf: <http://xmlns.com/foaf/0.1/> .
@prefix adms: <http://www.w3.org/ns/adms#> .
@prefix skos: <http://www.w3.org/2004/02/skos/core#> .
@prefix vcard: <http://www.w3.org/2006/vcard/ns#> .
@prefix prov: <http://www.w3.org/ns/prov#> .
@prefix sh: <http://www.w3.org/ns/shacl#> .
@prefix sodpub: <https://example.org/sodpub/ontology#> .

<https://example.org/sodpub/change/cdafd83d-035a-4115-be33-34a2985bd2e6/chg_000007> rdf:type prov:Entity .
<https://example.org/sodpub/change/cdafd83d-035a-4115-be33-34a2985bd2e6/chg_000007> prov:wasGeneratedBy <https://example.org/sodpub/run/cdafd83d-035a-4115-be33-34a2985bd2e6> .
<https://example.org/sodpub/change/cdafd83d-035a-4115-be33-34a2985bd2e6/chg_000007> prov:wasDerivedFrom <https://example.org/sodpub/source-value/cdafd83d-035a-4115-be33-34a2985bd2e6/chg_000007> .
<https://example.org/sodpub/change/cdafd83d-035a-4115-be33-34a2985bd2e6/chg_000007> sodpub:suggestionId "chg_000007" .
<https://example.org/sodpub/change/cdafd83d-035a-4115-be33-34a2985bd2e6/chg_000007> sodpub:columnKey "QN_3" .
<https://example.org/sodpub/change/cdafd83d-035a-4115-be33-34a2985bd2e6/chg_000007> sodpub:columnTitle "QN_3" .
<https://example.org/sodpub/change/cdafd83d-035a-4115-be33-34a2985bd2e6/chg_000007> sodpub:targetKind "cell" .
<https://example.org/sodpub/change/cdafd83d-035a-4115-be33-34a2985bd2e6/chg_000007> sodpub:oldValue "   10" .
<https://example.org/sodpub/change/cdafd83d-035a-4115-be33-34a2985bd2e6/chg_000007> sodpub:newValue "10" .
<https://example.org/sodpub/change/cdafd83d-035a-4115-be33-34a2985bd2e6/chg_000007> prov:value "10" .
<https://example.org/sodpub/source-value/cdafd83d-035a-4115-be33-34a2985bd2e6/chg_000007> rdf:type prov:Entity .
<https://example.org/sodpub/source-value/cdafd83d-035a-4115-be33-34a2985bd2e6/chg_000007> prov:wasDerivedFrom <https://example.org/sodpub/entity/cdafd83d-035a-4115-be33-34a2985bd2e6/original-csv> .
<https://example.org/sodpub/source-value/cdafd83d-035a-4115-be33-34a2985bd2e6/chg_000007> prov:value "   10" .
<https://example.org/sodpub/change/cdafd83d-035a-4115-be33-34a2985bd2e6/chg_000007> sodpub:ruleSequence _:n3-18 .
_:n3-18 rdf:type rdf:Seq .
<https://example.org/sodpub/change/cdafd83d-035a-4115-be33-34a2985bd2e6/chg_000007> sodpub:columnIndex 3 .
<https://example.org/sodpub/change/cdafd83d-035a-4115-be33-34a2985bd2e6/chg_000007> sodpub:rowIndex 0 .
<https://example.org/sodpub/change/cdafd83d-035a-4115-be33-34a2985bd2e6/chg_000007> sodpub:rationale "Prespecified technical evaluation; automated asserted actor, no independent domain judgment." .
<https://example.org/sodpub/change/cdafd83d-035a-4115-be33-34a2985bd2e6/chg_000007> sodpub:confidence "0.99"^^xsd:double .
<https://example.org/sodpub/change/cdafd83d-035a-4115-be33-34a2985bd2e6/chg_000007> sodpub:appliedRule <https://example.org/sodpub/rule/value.trim_whitespace> .
_:n3-18 rdf:_1 <https://example.org/sodpub/rule/value.trim_whitespace> .
<https://example.org/sodpub/rule/value.trim_whitespace> rdf:type prov:Plan .
<https://example.org/sodpub/rule/value.trim_whitespace> dcterms:identifier "value.trim_whitespace" .
```

## Provenance of this extraction

- Original package `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K4/initial-package` with `provenance/` records.
- Replay package `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K4/csv-replay/3a145fb2-5234-4a9a-817a-7168f8e2e9c3/sodpub-output`.
- Reviewed projections `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K4/source-reviewed-suggestions.json` and `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K4/replay-reviewed-suggestions.json`.
- Source and primary evidence manifest `data/eswc2027-resource-evaluation/2026-12-15-run-03/freeze-manifest.json` and `docs/research/eswc2027-resource-evaluation/evidence-manifest.json`.

Deutscher Wetterdienst (DWD), Climate Data Center, *Tägliche Stationsbeobachtungen (KL)*, station 00011 Donaueschingen (Landeplatz), [historical archive](https://opendata.dwd.de/climate_environment/CDC/observations_germany/climate/daily/kl/historical/tageswerte_KL_00011_19800901_20251231_hist.zip), retrieved 2 October 2026 according to the retained intake, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The K4 sample selects 20 of 366 eligible days in 2024, keeps five source fields and adds a study row identifier. CSV serialization changed. See the [selection](evidence/K4/source.selection.json) and [intake](evidence/K4/source.intake.json).

The [semantic supplement](semantic-model-extension.md) applies a separate prespecified review to the same raw input. Its reviewed CSV differs from W1.
