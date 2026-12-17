# Corpus and rating preparation verification — 2026-10-01

Scope: local Unreleased preparation after source version 1.143.0. No source release or public repository update was made. Candidate research used official publisher/catalog pages and DWD documentation; candidate data files were not downloaded. Catalog metadata, resource-specific license evidence and open verification work are distinguished in the [corpus plan](corpus-plan.md).

## Delivered

- Six named dataset candidates, inclusion/selection rules and a provenance form. Two CSV-resource license scopes remain unresolved; all actual source snapshots and references remain to be prepared.
- Proposed primary recall with mandatory introduced-error reporting; clean/ambiguous data remain eligible. Separately planned seeded experiments, missing denominators and the existing dataset/order confounding are explicit.
- German separate-assessment procedure, blank adjudication/outcome CSV forms, neutral shared task instructions and a rehearsal checklist. Output-dependent audit answers are established after outputs; only known source facts and assessment rules can be frozen beforehand.
- `init-ratings`: a local CLI command producing complete blank header/cell sheets with exact source values and hash. Its schema is intentionally distinct from final references; no judgments, assessor identities or independence declarations are inferred. Completed sheets and adjudication are handled manually, not validated/merged automatically by this command.

## Verification

- Core TypeScript build passed.
- All **22 targeted study tests passed**, covering existing scoring/freeze/analysis behavior and three new rating/CLI cases. New checks exercise duplicate/empty headers, whitespace, leading zeros, quoted separators, multiline values, full coverage, blank judgments, source hashes, rejection as a final reference, invalid IDs/positions/encoding/shape and refusal to overwrite an existing sheet.
- All four workspace type checks passed with `npm run check`.
- 102 local documentation links checked across 14 relevant Markdown files; no missing targets. Root npm scripts remain at 31; the new command uses the existing study CLI directly.
- Targeted test log: `data/study-corpus-tests.log`. Workspace type-check log: `data/study-corpus-typecheck.log`.

Only synthetic fixtures and isolated temporary test directories were used. No human ratings, study downloads, participant timings or empirical improvements were invented. Sampling is specified in documentation; an automated corpus downloader/sampler and automatic manual-outcome analysis are not implemented. API, browser and Docker behavior was unchanged and those suites were not repeated.
