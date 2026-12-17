# Quality methodology: sodpub-quality-2

This version replaces the previous constant metadata scores of 0.35 before and 0.85 after a run. Those constants created a fixed 0.125 increase in the equally weighted overall score, regardless of the available metadata evidence. Earlier outputs must not be compared or pooled directly with this method.

## Interpretation and formulas

All dimensions are descriptive heuristics, bounded to [0, 1] and rounded to three decimals. Weights are design choices, not empirically estimated measures of usefulness, FAIR maturity or standards compliance. Report the separate dimensions alongside any overall score.

Let R be the number of data records, C the number of columns, M the number of missing cells, D the duplicate-record count after the first occurrence, E the number of empty header labels, H the duplicate-header occurrences after the first, F malformed records and N the normalized-header count. Divisors use at least 1 for empty inputs.

| Indicator | Definition |
|---|---|
| technical | clamp(1 − (F + E + H) / max(1, R + C)) |
| completeness | clamp(1 − M / max(1, R × C)) |
| consistency | mean(N / max(1, C), 1 − D / max(1, R)) |
| metadata | Passed observed checks / 8 |
| overall | mean(technical, completeness, consistency, metadata) |
| metrics.dataQuality | mean(technical, completeness, consistency), excluding metadata |

Header normalization uses the existing naming policy; duplicates are evaluated separately. String columns are valid data and receive no type penalty. Missing markers are trimmed empty strings, `na`, `n/a`, `null`, `undefined` and `-`, case-insensitive. Duplicate records are exact parsed-value duplicates; this policy does not infer domain equivalence. Invalid UTF-8 or uneven row widths fail before producing a scored run. A header-only input can obtain high indicators despite having no observations; scores must therefore be read with row and column counts and never serve as a standalone release decision.

## Observed metadata checks

1. Non-empty title.
2. Non-empty description.
3. Non-empty dataset license supplied as evidence.
4. Expected CSVW context declared.
5. Non-empty CSVW table URL.
6. CSVW dialect matches observed delimiter, UTF-8 encoding and header presence.
7. CSVW column count, order, keys and source labels match the observed profile.
8. CSVW datatypes match inferred column datatypes (empty columns are represented as string).

Absent evidence fails its check. These checks verify presence and internal agreement with generated metadata, not an independent CSVW validator result. The CSV-only upload baseline observes its title and description (including API defaults), but cannot observe external metadata that a dataset may already have. The completion stage additionally observes the generated CSVW artifact. The upload pipeline currently supplies no dataset-license evidence; a software license is never substituted for it. Later metadata-stewardship edits do not retrospectively change this scoring snapshot.

For an unchanged table with title and description, metadata can move from 2/8 to 7/8 because five CSVW checks become observable. Data-only indicators remain unchanged. Report this as generated metadata coverage, not as evidence that CSV values or domain quality improved. The unchanged-input browser test verifies this separation.

## Reproducible evaluation

Each new report embeds `measurement.version`, observed metadata checks and limitations. `validation/quality-methodology.json` records criteria and weights. JSON/CSV evaluation exports include `qualityMethodologyVersion`, `dataQualityBefore` and `dataQualityAfter`. Runs without a version are marked `legacy-unversioned`; aggregation rejects mixtures of methods, including legacy with version 2. Before/after versions within one evaluated job must also match. Merely adding a version label to old numeric results is not a valid migration; re-run the original input.

Post-review issue counts come from `validation-result-after.json`. Accepted suggestions, actual applied changes and metadata gains are distinct outcomes. No-op approved edits belong in the review ledger but not in the changeset. Evaluation readiness does not exclude zero or negative quality outcomes; study inclusion follows the pre-specified protocol. Evidence-file counts and checksum verification measure package availability/integrity, not the scientific validity of the generated claims. Automated tests demonstrate implementation behavior, not causal research effectiveness.
