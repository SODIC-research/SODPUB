# Screenshot collection for ESWC 2027

**SODPUB: Evidence-Centric Workflows for Reproducible Semantic Open Data Publishing**

## Contents and figure selection

The archive contains **41 lossless PNGs** covering 13 of the 14 requested topics. It contains 29 new workflow views, 8 views of retained evidence and 4 local documentation views. Each PNG is a direct browser capture. The [index](SCREENSHOT_INDEX.md) gives a proposed caption, placement, section, contribution and limitation for each. The [manifest](SCREENSHOT_MANIFEST.json) records dimensions, capture times, routes or commands, metrics, sources and SHA-256 digests.

| Manuscript use | Recommended images | Point to retain in the caption |
| --- | --- | --- |
| Resource overview | [13c](13c-publishing-workflow.png) | CSV completion leaves evidence refresh and publication approval as separate steps. |
| Worked example | [02](02-transformation-review.png), [03](03-transformation-results.png), [03c](03c-decision-evidence.png) | A change, rejection and accepted override have different effects. Pair 03 with 03c if space is limited. |
| Semantic model | [04](04-semantic-modeling.png) | The gust mapping connects an actual column, SOSA class, typed property and object relation. |
| Graph policy | [14](14-graph-policy.png) and [14b](14b-graph-policy-strict.png) | The same graph passes a three-target bound and exceeds a two-target bound. |
| Validation | [07b](07b-shacl-validation-details.png) and [08](08-shacl-validation-findings.png) | Two new local assessments. For a statement specifically about H3, use [08b](08b-h3-assessment.png) and [11c](11c-shacl-replay.png). |
| Replay evidence | [11](11-replay-results.png) and [11b](11b-semantic-replay.png) | The retained results identify which bytes were compared. |

For a short paper, prioritise 03 with 03c, 04 and the policy pair. Use full column width for the wider panels. Put long digests and serialized graphs in supplementary material. No captions, arrows, simulated controls, styling overrides or image edits were applied.

## What was observed

**Dataset and attribution.** Deutscher Wetterdienst, Climate Data Center, *Tägliche Stationsbeobachtungen (KL)*, station 00011 Donaueschingen (Landeplatz), [historical source](https://opendata.dwd.de/climate_environment/CDC/observations_germany/climate/daily/kl/historical/tageswerte_KL_00011_19800901_20251231_hist.zip), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The retained intake records retrieval on 2 October 2026. K4 selects 20 of 366 eligible days in 2024, retains five provider columns, adds a study row identifier and reserializes the sample. W1 and M1 apply different reviews to these bytes. See `docs/research/eswc2027-supplementary-evaluation/evidence/K4/attribution.md`.

The sample `K4-dwd-wind-2024.csv` is the 1,171-byte semicolon-delimited file `data/eswc2027-resource-evaluation/2026-12-15-run-03/inputs/K4/source.csv`. Its SHA-256 is `8039a37cb6ba5e3adb5d257e1666bdcd1c9f91672507498f2206ddb6b68cd992`. The supplementary `frozen/K4.csv` and all three new jobs' original CSVs matched it. Figure 01 is a local pre-upload inspection, captured again with settings expanded. The uploaded file and completed job appear in 13. Figure 01b reports the server profile and issue index. Zero index findings can coexist with whitespace proposals and the QN_3 frequency profile in 01c.

**Retained evidence from 15 December 2026.** The primary reference is `data/eswc2027-resource-evaluation/2026-12-15-run-03` and the supplement is `data/eswc2027-supplementary-evaluation/attempt-01`. W1 is a retrospective extraction from K4 E1–E3. K4 job `cdafd83d-035a-4115-be33-34a2985bd2e6` supplies the native report, provenance, initial checksums and reviewed CSV replay. The H cases use metadata derived from that job. M1 uses separate job `c06e50dc-f29b-4938-9b38-c5585eeda5a7`. The screenshots do not increase the original 45-case evaluation or add statistical repetitions.

| Retained case | Conforms | Violations | Warnings | Info | Replay flag and counts agree | Images |
| --- | --- | ---: | ---: | ---: | --- | --- |
| H0 | true | 0 | 0 | 0 | Yes | Context only |
| H1 | false | 1 | 0 | 0 | Yes | Context only |
| H2 | false | 0 | 1 | 0 | Yes | Context only |
| H3 | false | 2 | 1 | 0 | Yes | 08b and 11c |

H0–H2 provide context only. For H3, the assessment targets the missing title and description and the deprecated owl:versionInfo statement. The editor has no arbitrary Turtle input for that perturbation. Figure 08b selects actual finding details from the retained assessment. Figure 11c shows assessment followed by replay. Severity totals alone cannot establish finding-level equality. The original comparison record in `data/eswc2027-supplementary-evaluation/attempt-01/cases/H3.json` is the separate evidence for that question.

The native CSV replay (11) compared the improved CSV and reviewed-suggestion projection. The M1 result (11b) records matching Turtle bytes, generator, graph-policy and source checks. The eight-file integrity result (11d) applies to that result capsule. No new replay was counted. The CLI figures display ordinary Chromium plain text from the commands in the manifest. Figures 11 and 11d use the saved stdout verbatim. The other command views are explicit field or line selections. Figure 03c additionally derives counts and joins the ledger to the decision records, ChangeSet and CSV. Figure 10d reads the primary checksum file and rehashes all 14 displayed entries. The retained HTML report in 03d checks the internal profile `sodpub-dcat-core-1` separately from GovData validation.

## Newly executed illustrations on 16 December 2026

| Local job | Identifier | Processing |
| --- | --- | --- |
| W1 recipe | `d9b4a117-ecbf-40d8-b789-37e7374636ea` | Full evidence profile, browser upload, original K4 title and description, scripted decisions in the classic editor, then API metadata review and materialization. |
| M1 recipe | `cb302d41-3e7a-4f42-b36e-9d9818d42c89` | Native API upload, separate frozen decisions, import, primary and child model review, preview and export. The browser inspected the saved model, column profile, export and two policies. |
| F | `5f07bc30-97d6-4b6f-acca-a9ba49242c34` | Distinct local job with the supplementary title and description, W1 decisions and the licence label `CC BY 4.0` in place of its URI. This is a separate illustration of the findings UI. |

**Review.** The W1 upload uses a descriptive filename where the retained package records `dataset.csv`. The automation checked all 85 proposals against the frozen tuples and the submitted decision array against `data/eswc2027-resource-evaluation/2026-12-15-run-03/datasets/K4/decisions.json`. Of 57 acceptances, 29 produced entries in the ChangeSet and 28 left the value unchanged. The other 28 proposals were rejected. These totals include header suggestions. In the first row, `chg_000007` removes three leading spaces from QN_3, `chg_000008` leaves the original FX after rejection, and `chg_000009` retains the original FM by override. The reviewed CSV hash `0dd360f6b5630d60cac0f86694938013c429c022c393d9998ebd66dece7a619b` matches the retained result. The rationales came from automated technical review. They do not document independent human decisions.

**Semantic export.** M1 applies 60 trims and rejects 25 suggestions, preserving QN_3. Its reviewed CSV SHA-256 is `8bba2b764d264ddb7c6d9206bbc6873b9e3721ce01045b04a2c3ce103375fe10`. The local K4 vocabulary describes daily records and station resources, with SOSA observations and xsd:decimal results. Parsing the new `instances.ttl` counted 61 subjects (20 records, 40 observations and one station), 60 distinct non-type object statements, 40 decimal results and 222 triples. The 28,577-byte export from `sodpub-shared-instance-rdf-1` matched both retained reference and replay Turtle digests, `4dcfe780cfdba1389101c5645c1e959d4830e658b797cd5d2588f1997d664e81`. The new CSVW digest `75fc769a4d9da91c12bf4058bd1b8243c390ad564f8a91d793ae79e334be67ba` differs from the original `e91b1cfaf35d08e6dffb878d2d8f6017e447bcc0aa6bd0f588b39a3d7f900e62`. Matching Turtle does not imply identical metadata, evidence revisions or packages.

The baseline requires acyclicity, connectivity, outgoing coverage and maximum incoming and outgoing counts of 20 and 3. The second preview changes only the outgoing bound to 2. All 20 primary sources then exceed the limit. The preview reports the same Turtle digest and blocks export. No stricter export was requested.

**Official validation.** The saved W1 metadata uses the DWD publisher, TECH theme and the controlled licence URI. The positive assessment returned true and zero findings. Job F returned false, one licence violation, one vocabulary warning and zero informational findings. Both used `govdata-dcat-ap-de-3.0`, `rdf-validate-shacl` 0.6.5 and profile lock `850a1a2dd2245ccc6ee402163c69169c8bae16100b11d7aebfdb66dce79f982b`. Their 27-quad inputs carry new job identifiers. Neither is the retained H0 or H3 input. The title and description in F also differ from W1. No added representation was saved in 06b. No publication or approval was performed.

## Boundaries and technical issues

- **05-knowledge-graph.png was skipped.** The Graph tab in `apps/frontend/src/panels/InsightPanels.tsx` displays a fixed schematic. `apps/frontend/src/panels/CombinedRelationGraph.tsx` provides analytical summaries. Neither renders the actual M1 instance network. See 04b, 04d and 14 for the child entities, serialized triples and graph counts.
- **Evidence explorer.** The tab shows a two-item badge and no grouped links. The actual `GET /api/jobs/{jobId}/artifacts` response contains 1,181 entries. Figure 10c selects 14 from this response. The displayed badge is unreliable for counting files. The initial local checksum list no longer matches the working manifest and DCAT file after materialization. The workflow flags the package as outdated. Figure 10d therefore uses the retained primary package. Figure 10b shows controls only. This capture did not test a new ZIP download or rebuild.
- **Language and rendering.** The workbench used English and light mode. Native German strings remain in some controls and SHACL messages. Swagger uses its own dark theme. The embedded help launcher can appear at the margin. The browser viewport was 1920 × 1080 CSS pixels with scale factor 2. Clipped sections can exceed the viewport height. Each manifest entry gives the actual PNG dimensions and capture time in UTC.
- **Recovery.** The original upload succeeded while automation waited on a different endpoint. It resumed the admitted job after checking its state. A conservative path filter initially misread an HTTP URI and was narrowed to drive paths. An empty explorer caused a visibility timeout. The native Swagger assets required network access and its operation blocks required scrolling. A stalled report capture was interrupted and superseded by an offline view of the existing HTML. A local-storage check designed for the workbench was replaced there by a check of the report job identifier. The interrupted service left an ownership marker under `data/eswc-shots-01/api`. It was left intact. Use a fresh isolated capture directory for future runs. These technical retries were not new evaluation results.
- **Scope.** The API contract served OpenAPI 3.1.0 with 209 paths and 220 operations across 21 tags. Figures 12–12d describe documentation, not endpoint execution coverage. There is no claim of independent reproduction, clean installation, new empirical outcomes, domain correctness, FAIR compliance, scalability or comparative advantage.

## Capture and verification record

The working copy reported SODPUB 1.145.0. A Git commit could not be resolved locally, so the manifest records `null`. Capture used existing builds with the following digests matched to the primary freeze before submitting any job.

| Component | SHA-256 |
| --- | --- |
| Build inputs | `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4` |
| Compiled API and core | `e17a46df434102b4c925439323fd7f9ac12050e92fd7b17687b7021fca74d19c` |
| Frontend | `0a66819e7fbd9295ddd97448bb524a076829e2537e7f11ea7ec640cf5bf799e2` |

Node v24.14.0, Playwright 1.63.0 and Chromium 153.0.8010.12 ran on Windows with UTC browser time. The compiled API and frontend listened on isolated loopback ports. No main workspace service, public portal or external data upload was required. The job store is separate from both evaluations. The capture scripts, index, report, manifest and original selected PNGs are the contents of the delivery. Local job stores, input archives and validation dependencies remain external to it.

After capture, 78 pre-capture references were rehashed. The read-only command `node docs/research/eswc2027-supplementary-evaluation/protocol/verify.mjs --local` verified 68 primary files and 7,680 raw files, reporting 100 bundle members. Each image digest, dimensions and PNG CRCs were checked. Each command view was reselected and its stdout digest compared. The packaging script extracts the ZIP into a fresh directory, checks every member and decodes each extracted image with a PNG reader and Chromium.

### Repeating the capture

Use the SODPUB repository root, the original private research stores, the matching compiled builds and installed packages including Playwright Chromium. Copy the three scripts to `research/eswc2027/screenshots/` if needed. The example uses a fresh directory. Swagger needs access to its native web assets. These commands create new job IDs and timestamps. The captions and selection are specific to this collection and must be checked before using them for another run.

```text
node research/eswc2027/screenshots/capture.mjs eswc-shots-new start
node research/eswc2027/screenshots/capture.mjs eswc-shots-new workbench
node research/eswc2027/screenshots/capture.mjs eswc-shots-new semantic
node research/eswc2027/screenshots/capture.mjs eswc-shots-new findings
node research/eswc2027/screenshots/capture.mjs eswc-shots-new extras
node research/eswc2027/screenshots/capture.mjs eswc-shots-new focus
node research/eswc2027/screenshots/capture.mjs eswc-shots-new swagger
node research/eswc2027/screenshots/capture.mjs eswc-shots-new report
node research/eswc2027/screenshots/capture.mjs eswc-shots-new outputs
node research/eswc2027/screenshots/assemble.mjs eswc-shots-new check
```

Use `assemble.mjs <run-name> build` only in a fresh output directory containing the scripts. Existing delivery files are protected against replacement. `assemble.mjs <run-name> verify` checks a built archive with the corresponding local capture records. All screenshot files are at the root of the archive.
