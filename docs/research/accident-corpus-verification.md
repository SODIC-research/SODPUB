# Unfallatlas corpus preparation verification — 2026-10-02

Scope: acquisition and reproducible preparation of K5, the second real corpus candidate. No independent assessment, participant observation, SODPUB suggestion generation or study freeze was performed.

## Evidence and preparation

- Retained four official downloads with URL, retrieval time, size and SHA-256: the Hessian catalog's JSON response, its linked 2024 CSV ZIP, the German codebook from the same official download server and the license text. The resource itself declares `dl-by-de/2.0`; attribution and modifications are documented in the [provenance record](corpus/K5-unfallatlas-2024.md).
- Both extracted files, `csv/schema.ini` and `csv/Unfallorte2024_LinRef.csv`, matched SHA-256 values computed directly from their ZIP streams. The remaining ZIP entry is a directory.
- The original CSV has 268,519 rows; `ULAND=14` and `UJAHR=2024` yield 12,847 observations. The codebook confirms the Saxony code. Six fields implement the existing corpus plan without an amendment.
- Selected 20 rows using the fixed seed/source-table-hash/original-row algorithm, retaining their original order. Added a stable study ID; preserved selected field strings, headers and leading zeros. No value-dependent ranking, semantic repair or seeded defects.
- A separate replay produced identical CSV and selection-manifest bytes. Selected values were independently compared with their original source coordinates. All four download receipts matched the retained files.
- Generated two separate blank repair sheets (147 targets each) and two blank mapping sheets (seven targets each). No names, judgments, accepted corrections or observation times were filled.

Raw files, extraction checks, replay and working sheets remain in ignored `data/corpus-candidates/K5-accidents-2026-10-02/` and require separate archival. The small excerpt and [intake](corpus/K5-unfallatlas-2024.intake.json)/[selection](corpus/K5-unfallatlas-2024.selection.json) records are retained in the repository with byte-preserving Git attributes. No public release was uploaded.

## Executed verification

`npm test` passed **1,156 tests**, zero failures, including core compilation and four new Unfallatlas sampler/CLI/integrity cases. Log: `data/accident-corpus-full-tests.log`.

New tests verify geography/year filtering while retaining original row numbers, deterministic hash selection, leading-zero preservation, deliberately questionable/empty values remaining uncorrected, small eligible cohorts, malformed/invalidly encoded sources, duplicate/missing required fields, replay identity, overwrite refusal and retained artifact hashes. Synthetic data exercises behavior; the real-candidate test only verifies hashes and does not generate or judge proposals.

No new npm alias or dependency was introduced. Application TypeScript/API/UI/Docker behavior was unchanged; browser/API/container suites were not repeated. Exact original/retrieval/member/selection hashes are in the linked machine-readable records. The offline sampler does not itself download archives, authenticate a publisher, evaluate code correctness or establish independent human judgments.

K4 and K5 are now acquired candidates. Four other acquisitions, all actual reference judgments, baseline selection and participant collection remain outstanding. The 20-row subset is a bounded pilot task, not a representative estimate of Saxony accident patterns.
