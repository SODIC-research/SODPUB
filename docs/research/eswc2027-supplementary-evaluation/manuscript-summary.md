# Supplementary results for the ESWC 2027 Resources Track

*SODPUB: Evidence-Centric Workflows for Reproducible Semantic Open Data Publishing*

## Manuscript text

We traced three proposals on the first daily record of the DWD wind sample (K4) in the primary evaluation. Of these, only the removal of leading spaces from a quality code changed the CSV and generated a corresponding PROV-O change entity. A rejected edit and an accepted override restoring the original value both left their cells unchanged. The retained replay matched the reviewed CSV and reviewed-suggestion digests.

We then froze four metadata variants and a separate semantic mapping for the same sample. Reassessment under the locked DCAT-AP.de 3.0 profile reproduced the conformance flag and severity counts for each variant. The unchanged input conformed. Removing the dataset title yielded one violation, adding deprecated version information yielded one warning, and combining both edits with removal of the description yielded two violations and one warning. The engine reported non-conformance even for the warning alone. A supplementary comparison matched every returned finding field and the order of findings in all three non-empty pairs.

The semantic mapping represented 20 daily records as 20 record entities linked to 40 SOSA observations and one shared station. The graph contained 60 object links and 40 decimal results. Native replay from a restored snapshot reproduced all 222 triples and the exact 28,577 Turtle bytes. Both graphs matched the source-to-property checks. A stricter preview limiting each source to two targets identified all 20 records as exceeding the limit.

## Scope and next steps

All five supplementary cases passed their prespecified checks, with zero failed, blocked, skipped or incomplete cases. The stricter preview belongs to the semantic case. The worked example reuses the 45-case primary evaluation. These dependent observations share one installation and automated technical decisions. We do not pool them as independent repetitions. No clean build, external installation, independent reproduction, domain-quality improvement, FAIR compliance, scalability or comparative advantage was established.

Future work should use an independent installation and reviewer, test additional constraints and compare complete validation report graphs. Domain experts could assess the mapping and unit representation. The earlier combined-snapshot failure remains open.

## Evidence guide

[Worked example](worked-example.md) · [SHACL pairs](shacl-replay-extension.md) · [Semantic replay](semantic-model-extension.md) · [LaTeX tables](manuscript-tables.tex) · [Results JSON](results.json) · [Five case rows](results.csv) · [Evidence manifest](evidence-manifest.json) · [Protocol and verification](protocol/record.md).

On 15 December 2026, we froze the supplement at `2026-12-15T21:06:54.209Z` and executed it from `2026-12-15T21:07:08.439Z` to `2026-12-15T21:09:53.597Z`. SODPUB 1.145.0 used the same selected source and compiled API/core as [primary run 03](../eswc2027-resource-evaluation.md). Deutscher Wetterdienst (DWD), Climate Data Center, *Tägliche Stationsbeobachtungen (KL)*, station 00011 Donaueschingen (Landeplatz), [historical archive](https://opendata.dwd.de/climate_environment/CDC/observations_germany/climate/daily/kl/historical/tageswerte_KL_00011_19800901_20251231_hist.zip), retrieved 2 October 2026 according to the retained intake, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The K4 sample selects 20 of 366 eligible days in 2024, keeps five source fields and adds a study row identifier. CSV serialization changed. See the [selection](evidence/K4/source.selection.json) and [intake](evidence/K4/source.intake.json).

## Additional claims supported

- **Decision traceability.** The retained K4 example distinguishes a recorded decision from a realized cell modification and links that modification to the ledger, ChangeSet and exact PROV-O statements.
- **SHACL replay.** For these four controlled inputs, the native flag and severity counts matched. Complete returned finding arrays also matched under an additional comparison. This result is limited to the structured fields exposed by the engine.
- **Semantic replay.** One reviewed model with decimal SOSA results, distinct object links, a shared station and explicit graph-policy checks replayed byte for byte from the small restored snapshot.
