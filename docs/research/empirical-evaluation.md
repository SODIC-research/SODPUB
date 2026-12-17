# Empirical evaluation workflow

Status: executable preparation and descriptive analysis for the proposed six-participant, six-dataset pilot. No participants have been recruited or evaluated by these tools. Actual dataset selection, independent references, tool choices and the study decision remain human work. CKAN operation is managed separately by the maintainer.

The [protocol](evaluation-protocol.md) defines the questions and allocation. The [analysis-plan template](study-analysis-plan.template.md) and [instrument template](study-instruments.template.md) make remaining decisions explicit. Complete them before collection. Prospective planning and separating planned from exploratory analyses follow the [Center for Open Science guidance](https://www.cos.io/initiatives/prereg). A local checksum lock is an integrity record, not an external preregistration or proof of assessment independence.

The [corpus plan](corpus-plan.md) proposes six specific public-data candidates, distinguishes checked catalog/license information from missing file inspections, and specifies selection before SODPUB output is seen. Use the [provenance form](corpus-provenance.template.md) and German [assessment guide](assessment-guide.md) for separate initial ratings, adjudication, manual outcomes and rehearsal. `studyCli init-ratings` creates complete blank header/cell sheets without supplying judgments. These materials prepare actual selection and assessment; they do not establish that either has happened.

The acquired candidates [DWD K4](corpus/K4-dwd-2024.md), [Unfallatlas K5](corpus/K5-unfallatlas-2024.md) and [Münster K2](corpus/K2-muenster-2024.md) have exact retained snapshots, reproducible 20-row excerpts and blank assessor sheets. Source acquisition is complete for those candidates; their independent assessments, three other acquisitions and the final six-dataset selection remain open. Keep these real candidates separate from the synthetic practice fixtures.

For semantic column assignments, use the separate [mapping evaluation workflow](mapping-evaluation.md): blank column-level ratings, deterministic candidate captures and independent-reference suggestion scoring. Repair references do not establish semantic correctness. Mapping reports and manual reviewer observations can be retained as supplemental evidence; the 36-run repair analyzer does not aggregate their metrics. Mapping references/captures need their own prospective retention and hash checks as described in that guide.

## 1. Prepare the evidence directory

Create a private working directory such as `data/study-pilot/` and copy [study-manifest.template.json](study-manifest.template.json) to `study.json`. Fill every null value. The implemented design requires exactly six distinct dataset snapshots, six anonymous participant slots and conditions A/B/C. A different study design requires an explicitly revised allocation and analysis method.

```text
study-pilot/
  study.json
  protocol.md
  analysis-plan.md
  instruments.md
  instructions/A.md, B.md, C.md
  software/sodpub-source.zip
  software/package-lock.json
  datasets/D1/source.csv, reference.json, provenance.md
  ... D2 through D6 ...
```

Retain exact software sources and dependencies; source version 1.143.0 alone does not identify later Unreleased changes. Create a source archive that actually contains the intended study implementation. Copy its matching dependency lock. List exact tool names/versions and participant instructions for each condition, including the chosen baseline and portal. The analyzer also records Node version, dependency-lock hash and hashes of its compiled modules. Build first; replay uses that frozen runtime. The lock records files, not a verified rebuild of the source archive or proof that installed dependencies match it; use the retained lock with `npm ci` and retain build verification.

Choose datasets by pre-specified coverage criteria, with separate practice/development data. In each `provenance.md`, retain origin, retrieval date, reuse license, original snapshot identity, transformations and defect provenance. Do not select a corpus because SODPUB obtains high scores. Require unique immutable row IDs and preserve column positions as described in [study-tools.md](study-tools.md). Distinct file hashes are checked; independence and representative domain coverage require scientific judgment.

Two domain-informed assessors create separate reference ratings before participant outputs. Preserve their initial ratings and adjudication evidence. Each complete `sodpub-study-reference-1` reference must match its source hash and dataset ID. Software verifies coverage and consistency, not that human judgments occurred. The supplied `examples/research/` data are synthetic software fixtures and must not be used as empirical results.

Paths in the manifest are relative to its directory and must stay within it, including symlinks. Use `/` separators; absolute paths, `..`, backslashes and Windows alternate-stream paths are rejected. Copy required snapshots into the collection. These commands read local files and never contact portals or participants.

## 2. Freeze and create observation templates

After building the project, run from the repository root:

```sh
node packages/core/dist/studyCli.js freeze data/study-pilot/study.json
node packages/core/dist/studyCli.js verify data/study-pilot/study.lock.json
node packages/core/dist/studyCli.js init-runs data/study-pilot/study.lock.json data/study-pilot/observations.json
```

`freeze` validates inputs and writes `study.lock.json` alongside the manifest. It binds the exact manifest, protocol, analysis plan, instruments, instructions, source archive, dependency lock, dataset sources/references/provenance, allocation and analysis runtime. Retain its reported SHA-256 externally with the reviewed plan. All command-created JSON files use UTF-8 and exclusive creation: an existing freeze, observation template or report is never overwritten.

`init-runs` creates 36 `not-started` records, with participant slots P1–P6, frozen dataset IDs, condition, order and source/reference hashes. No timings, actual tools or outcome observations are filled. Assign people to the pseudonymous slots under the retained allocation procedure; keep any identity mapping outside this directory. These templates implement the allocation, not a participant sample or collection approval.

The manifest `evidenceKind` is `observed-pilot` for real pilot collection or `synthetic` for a software rehearsal. Keep them in separate frozen collections. The marker remains visible in reports; software cannot authenticate the origin of human-entered observations.

## 3. Record actual tasks

Edit the generated observation records as tasks finish. Keep the allocated identifiers and hashes unchanged. Preserve earlier collection snapshots if correcting transcription mistakes.

| Field | Required meaning |
|---|---|
| `status` | `completed`, `timed-out` or `failed`; untouched slots remain `not-started`. |
| `toolNamesAndVersions` | Actual tool list matching the frozen condition. Unexpected versions require a separate batch or documented protocol amendment, not silent pooling. |
| `startedAt`, `endedAt` | Valid UTC ISO timestamps with milliseconds, e.g. `2026-10-15T09:00:00.000Z`. Start must follow the freeze. |
| `pauseSeconds` | Observed nonnegative duration, or `null` if unknown. Zero means observed no pauses. |
| `activeReviewSeconds` | Measured review time or `null`; bounded by available task duration. |
| `outcomeReason` | Required for failures/timeouts; explain the pre-defined failure category. |
| `output` | `{ "file": "outputs/P1-D1.csv", "sha256": "..." }` for retained final/partial output, otherwise `null`. |
| `noOutputReason` | Required if an observed task has no output; otherwise `null`. |
| `supplementalEvidence` | List of `{ "file": "...", "sha256": "..." }` for independent ratings, assistance logs and other raw evidence. |
| `observerNotes` | Optional observations, deviations or correction rationale; `null` when absent. |

Output and supplemental paths are relative to `observations.json` and confined to that directory. Compute exact file hashes with PowerShell `(Get-FileHash -Algorithm SHA256 -LiteralPath <file>).Hash.ToLowerInvariant()` or an equivalent SHA-256 tool. Do not copy SODPUB quality scores into independent outcome fields. A `completed` task is not automatically proof of external publication.

Missing entries remain visible as missing planned runs. Duplicate or unplanned run IDs are rejected. A rerun belongs in a separate retained collection with its relationship and analysis rule documented; it cannot silently replace the original attempt in a report.

## 4. Validate and analyze

```sh
node packages/core/dist/studyCli.js analyze data/study-pilot/study.lock.json data/study-pilot/observations.json data/study-pilot/analysis-01.json
```

Analysis verifies the freeze and all observation bindings, recomputes scores from the retained source/reference/output bytes, checks timing and actual tools, and retains every planned slot. Changed evidence, incorrect allocation, incomplete references, unreadable declared files or inconsistent timings stop execution. Explicit no-output outcomes and retained malformed/structurally changed outputs are unscorable observations, with reasons and null scores.

The report includes all individual rows, counts of missing/not-started/completed/timed-out/failed/scored/unscorable tasks, and descriptive views by condition, participant × condition, dataset × condition, order × condition and condition × status. Each metric shows defined/missing counts, median, minimum and maximum. Header/cell and natural/seeded results remain separate. No pooled repair ratio, zero imputation, significance test or independence assumption is added. Raw repair counts are summed over scored runs only; use their per-run denominators and unavailable counts when interpreting results.

Elapsed time, pauses, task time and active-review time are distinct. Unknown pauses yield unknown task time. Failed/timed-out partial outputs remain scored when possible; inspect their separate status view. No observed runs produces `no-observations` and null outcome summaries. `complete-collection` only means every planned slot has a terminal record, including failures; it does not mean successful tasks or an adequate sample.

Manual metadata, audit and perceived-control ratings are retained as checksummed supplemental files. Their substantive validation, adjudication and planned analysis remain to be performed. The implemented analysis covers repair outcomes, task timing and collection accounting; it does not yet automate every dissertation outcome.

Exit code 0 means successful command execution, including incomplete collections and unfavorable/unscorable outcomes. Exit code 2 means an execution/evidence error and no new report. The older single-file `score` command retains its existing exit codes 0/1/2. New JSON reports contain no wall-clock generation field, so identical verified inputs/runtime produce the same output bytes. The reports' hashes are printed by the CLI.

## Relationship to existing reports

API evaluation exports, `batch:evaluate`, generated benchmark protocols and `research -- pilot:*` dossiers describe technical pipeline observations or earlier planning scaffolds. They are not independent participant outcomes, sample-size justifications or a substitute for this frozen collection. Follow the dated protocol and explicit manual instruments for empirical claims. Existing historical packages are not rewritten by these tools.
