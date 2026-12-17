# Independent pilot measurement tools

Status: implemented allocation, independent repair scoring, checksum freeze and descriptive collection analysis. No participant study has been executed. The [pilot protocol](evaluation-protocol.md) remains a proposal until the actual tools, datasets, reference judgments, recruitment and analysis are fixed. Start with the [empirical evaluation workflow](empirical-evaluation.md) for the manifest, observation records and reproducible reports.

## Allocation and observation records

After `npm run build`, run `npm run --silent study:allocate -- your-recorded-seed`. Save the JSON output and its hash before assigning participants. The output implements the protocol's 36-run allocation: six anonymous participant slots, six dataset slots and two tasks in each condition per participant. Dataset identities and participant slots are shuffled reproducibly with a versioned SHA-256-based generator. This is a plan, not observed data. Bind slots to the frozen datasets and pseudonymous participants separately.

For checked collection records, use `studyCli freeze` and `studyCli init-runs` as described in the [workflow](empirical-evaluation.md). They generate all 36 bound run templates without creating observations. Record `completed`, `timed-out` or `failed` with timestamps and reasons; do not remove failed or unchanged runs. Keep manual metadata-checklist, audit-question and perceived-control observations as checksummed supplemental evidence. The earlier [study-run.template.json](study-run.template.json) is a historical unvalidated single-run sketch; it is not accepted by the new analyzer and must not be treated as a frozen collection.

## Independent reference judgments

Semantic property judgments use a separate reference and candidate-scoring method documented in [mapping-evaluation.md](mapping-evaluation.md). They are not interchangeable with the header/cell repair judgments below.

Use the [assessment guide](assessment-guide.md) and `node packages/core/dist/studyCli.js init-ratings <source.csv> <dataset-id> <row-id-column> <new-sheet.json>` to create separate blank assessor sheets. The column number is zero-based. This command retains every source header/cell, binds the source hash and refuses existing destinations. Its `sodpub-study-rating-sheet-1` output is deliberately not a valid reference; independent judgments and documented manual adjudication are still required.

The reference format is `sodpub-study-reference-1`, illustrated by the explicitly [synthetic fixture](../../examples/research/README.md). Two domain-informed assessors must judge the frozen source independently and resolve disagreements before inspecting study outputs. The file records their pseudonymous IDs and an adjudication note. Software checks that these fields exist; it cannot verify that the human assessment actually occurred.

Use a stable, unique, non-empty row identifier and record its zero-based column index as `rowIdColumn`. All three experimental conditions must preserve this identifier and column positions. Row sorting is allowed and handled by ID alignment. If a dataset has no suitable identifier, establish and document an evaluation copy with a dedicated immutable ID before freezing the corpus; retain the original as well. The current scorer does not assess row insertion/deletion, column reordering or identifier repair. Such tasks require a separate alignment protocol, not silent exclusion after observing results.

Every source header and cell needs one target judgment. Header targets have `kind: "header"` and `columnIndex`; cell targets additionally have `rowId`. Each records `before`, `classification`, `acceptedValues` and supporting `evidence`:

- `clean`: the source value is admissible and must be listed among accepted values. Other independently approved representations may also be listed.
- `defect`: accepted values must exclude the defective source; `origin` is `natural` or `seeded`.
- `ambiguous`: unresolved interpretation, excluded from automatic correctness judgments. Record the reason; an empty accepted-values list is permitted.

Alignment-ID cells must be clean and accept only their original value. Incomplete references, duplicate coordinates, mismatched source hashes, inconsistent before-values and contradictory judgments fail execution. A complete judgment map is necessary to count newly introduced errors on previously correct cells, rather than inspecting only the defects a tool proposes to fix.

## Scoring retained outputs

```bash
npm run --silent study:score -- reference.json original.csv output.csv
npm run --silent study:score -- reference.json original.csv --no-output
```

Save stdout as the run's score JSON. Scores bind to exact input, output and reference SHA-256 hashes. CSV values and original header labels are compared; quoting or line-ending changes alone do not count as repairs. CSV parsing and hashing use the same in-memory bytes.

The scorer reports headers/cells separately, as well as natural/seeded defect subsets. Its version is `sodpub-reference-repair-1`:

| Indicator | Denominator and interpretation |
|---|---|
| Repair precision | Correctly repaired known defects / changed unambiguous targets |
| Repair recall | Correctly repaired known defects / all known unambiguous defects |
| Introduced error rate | Previously clean targets made inadmissible / all previously clean targets |
| Ambiguous changes | Separate count, excluded from precision and recall |
| Acceptable non-repair changes | Valid alternative representations of clean values; count as changes, not repaired defects |

Precision is thus deliberately conservative about unnecessary normalization: an admissible change to a clean value is not an error, but it does not increase the repair numerator. This operational definition must be frozen before the main study. In the natural/seeded subsets, denominators cover only targets in that subset; do not present their precision as the overall run precision. Zero denominators produce JSON `null` (undefined), never a perfect score. Unchanged output has zero recall when defects exist and undefined precision.

Missing output explicitly recorded with `--no-output`, malformed retained output, changed dimensions or broken IDs produce `status: "unscorable"`, a reason and null scores. Retain them as observed failures; do not convert them to zero or omit them. A nonexistent file path, unreadable file or invalid reference is an execution error to correct before analysis. Exit codes: 0 = scored (including poor/negative results); 1 = retained unscorable outcome; 2 = execution/reference error.

## Analysis boundary

The collection analyzer now verifies the freeze, observation bindings and retained files, recomputes repair measures and summarizes observed timing and collection status. It does not generate participant outcomes, infer metadata correctness, conduct significance tests or establish a causal benefit. Participant/dataset/order views expose the repeated observations without modeling their dependence. A confirmatory study still needs a justified sample size and pre-specified inferential analysis. See [empirical-evaluation.md](empirical-evaluation.md) for limitations and exit codes.
