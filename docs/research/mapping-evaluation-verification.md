# Semantic mapping evaluation tooling verification — 2026-10-01

## Extension verified 2026-10-02: retained review decisions

`score-mapping-review` now evaluates current saved SODPUB decisions against supplied independent references and the associated CSVW bytes. It checks source/CSVW hashes, supported versions, timestamp/actor/rationale, full decision coverage, datatype compatibility, column names and direct applied properties. Inherited property assignments are rejected; this is not a general CSVW validator. Historical review entries are not counted as additional observations.

The report separates accepted, rejected, pending and ambiguous cases; it counts wrong assignments, correct rejections and rejected assignable columns. Precision, assignable coverage and justified rejection rates retain their denominators and undefined values. Exact reference/review/source/CSVW hashes are retained; reports are deterministic and never overwrite existing destinations. Scoring a retained export does not establish that it is the current live job, authenticate the reviewer or measure effort.

Core compilation passed. **41 targeted study/mapping tests passed**, including five new review unit/CLI cases. All four workspace type checks passed; the final additional inherited-property guard and rejection regression also passed core compilation and the targeted suite. Logs: `data/study-mapping-review-tests.log` and `data/study-mapping-review-typecheck.log`. Tests used synthetic judgments and temporary artifacts, including a wrong accepted assignment, pending states, ambiguous assignments, justified versus unjustified rejections, stale hashes, inconsistent/inherited CSVW properties, invalid decisions, deterministic replay and overwrite refusal. Application UI/API/Docker paths were unchanged and were not retested.

Actual independent references, participant data, baseline assessment and observed effort remain outstanding. The sections below retain the earlier 2026-10-01 scope and results.

Scope: Unreleased local study tooling after prepared source version 1.143.0. No participant study, real independent reference assessment, corpus download or publication was performed. Application mapping rules/catalog, UI and API behavior were not modified.

## Delivered and checked

- `init-mapping-ratings`: one source-bound blank judgment per column, preserving duplicate/empty labels without exposing predictions or inventing reference answers.
- `capture-mappings`: deterministic software execution on exact CSV bytes, using the existing full-column mapper and retained method/catalog snapshot. This is not a participant observation or historical UI replay.
- `score-mappings`: validates complete references and candidate captures; distinguishes acceptable alternatives, no-assignment, ambiguous meanings and properties outside the catalog. Reports candidate precision, proposal/assignable/catalog coverage, abstention and singleton precision with explicit counts and null empty denominators. Explicit absence yields `no-capture`; malformed/unreadable evidence fails execution.
- Exclusive UTF-8 file creation, reference/capture hashes and deterministic reports. Expanded existing study runtime fingerprints include imported mapping, profiling and rating modules; older locks must be replayed with their retained runtime, not rewritten.
- German independent-assessment/adjudication instructions, manual review-observation CSV and an executable synthetic example. Human final-assignment assessment, effort analysis and corpus aggregation remain manual work.

## Executed verification

| Check | Result |
|---|---|
| Core TypeScript build | Passed. |
| Targeted study and existing semantic-mapping regressions | **36 passed**, zero failures, including eight new unit/CLI cases. |
| `npm run check` | All four workspaces passed. |

New tests cover blank/source-only forms, duplicate/empty labels, invalid CSV, source hashes, all-row coordinate checks, exact synthetic metric denominators, acceptable alternatives, catalog gaps, ambiguous exclusions, no capture versus abstention, null denominators, incomplete/contradictory references, tampered versions/catalog/identities/coordinates, duplicate/mismatched candidates, exclusive writes, invalid UTF-8 and deterministic CLI replay. Existing repair/freeze/analysis and application mapper tests also passed.

Logs: `data/study-mapping-tests.log` and `data/study-mapping-typecheck.log`. CLI tests run the supplied synthetic fixture in isolated temporary directories with guarded cleanup. The example's assessor identities and judgments are deliberately synthetic. No API/browser/container suites were repeated because those application paths were unchanged.

The [workflow](mapping-evaluation.md) records remaining limits: human judgments and their independence are not authenticated, property semantics are not automatically verified, capture hashes identify bytes rather than prove generator provenance, and the 36-run repair analyzer does not aggregate semantic outcomes. Reference retention before proposal inspection remains an explicit study procedure.
