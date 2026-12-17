# DWD corpus preparation verification — 2026-10-02

Scope: acquisition and reproducible preparation of candidate K4, not a human evaluation or final study freeze. Real DWD source observations remain distinct from synthetic software-test fixtures. No SODPUB proposals or repair/mapping scores were generated for this candidate.

## Retained evidence

- Five official downloads retained locally with URL, UTC retrieval time, server modification date, byte length and SHA-256: historical index, station list, dataset description, license terms and the selected station archive.
- Selection followed the pre-existing smallest-station-ID rule for coverage of 2024. Station 00011 was retained. Before row sampling, the provisional field list was amended to documented wind fields because the selected station did not provide the proposed temperature/precipitation measurements. The [provenance record](corpus/K4-dwd-2024.md) records this decision and the remaining scientific review.
- All 13 extracted ZIP members matched hashes computed directly from their archive streams. The original product contained 12,663 data rows, including 366 eligible observations in 2024.
- Twenty rows selected by the recorded seed/source-hash/original-row algorithm; five original columns plus an immutable study ID. Original selected cell/header strings, including whitespace, were preserved. No seeded errors or repaired values.
- Two executions produced byte-identical CSV and selection manifests. Every selected value was separately compared with its original row/column. The repository excerpt and manifest match their recorded intake hashes.
- Two blank repair sheets (126 targets each) and two blank semantic sheets (six targets each) prepared in the local evidence directory. No assessor identity, timing, classification or accepted value was invented.

Raw downloads/extracted files and blank working sheets are under ignored `data/corpus-candidates/K4-dwd-2026-10-02/`; preserve that directory separately. The small licensed excerpt and provenance/selection records are included in the source tree, with Git newline conversion disabled for hash-bound files. This task did not publish a release or upload data to another service.

## Executed checks

`npm test` passed **1,152 tests**, zero failures, including core compilation and four new sampler/CLI/integrity cases. Log: `data/dwd-corpus-full-tests.log`. The new tests cover deterministic selection, exact padding/header/fehlwert preservation, small eligible populations, invalid encodings/dates/station IDs/duplicate dates/missing fields, replay identity, refusal to overwrite an existing output directory, and retained candidate hashes. They do not assess the substantive quality of real observations. No new npm alias or dependency was added.

Archive extraction checks are retained in `data/corpus-candidates/K4-dwd-2026-10-02/extraction-verification.json`. The [intake manifest](corpus/K4-dwd-2024.intake.json) retains source receipts, member hashes and the actual verification results; the [selection manifest](corpus/K4-dwd-2024.selection.json) records every chosen original row and implementation fingerprints. Historical files may change remotely; identical names alone are not a reproducible snapshot.

Application API, UI and Docker paths were unchanged and their suites were not repeated. Independent reference judgments, metadata/audit expectations, the other five acquisitions and participant work remain outstanding. K4 is a candidate awaiting review, not evidence of empirical effectiveness or a representative meteorological sample.
