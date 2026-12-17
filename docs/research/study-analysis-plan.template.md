# Pilot analysis plan — complete before freeze

Status: unfinished template. The maintainer and study supervisors must decide the items below before data collection. This file is not a preregistration or an executed evaluation.

Concrete proposals for completing this template are in the [corpus plan](corpus-plan.md) (primary repair recall with mandatory introduced-error reporting, six candidates, sampling and limitations) and [assessment guide](assessment-guide.md) (independent judgments, manual-outcome denominators, shared instructions and rehearsal). Copy the reviewed decisions into the frozen plan; links to evolving proposals alone do not fix the study choices.

## Identification and design

- Study ID and protocol version: TODO.
- Research questions and intended dissertation claims: TODO; start from [the proposed protocol](evaluation-protocol.md).
- Evidence kind: observed pilot or explicitly synthetic software rehearsal. Keep these in separate collections.
- Baseline A tools and versions, portal B and version, SODPUB C source snapshot: TODO.
- This implemented allocation has six participant slots, six distinct datasets and 36 planned tasks. Justify the descriptive pilot scope and recruitment criteria: TODO. It is not a sample-size justification for a confirmatory study.
- Condition C executes the local orchestrator. Any BPMN execution claim needs separate implementation verification and another frozen condition.
- Primary endpoint for this pilot and why it answers the research question: TODO. Report both correctly repaired defects and introduced errors; do not select the endpoint after observing favorable results.
- Secondary outcomes, assessment rubrics and missing-response rules: TODO.
- Optional semantic-mapping benchmark: specify exact CSV snapshots, independent property/context references and timing relative to data repair using the [mapping evaluation guide](mapping-evaluation.md). Select the planned candidate precision/coverage/abstention outcomes and retain reference hashes before inspecting proposals. Catalog coverage, final human assignments and reviewer effort are distinct outcomes; the mapping CLI only scores candidate snapshots. Decide per-dataset reporting/aggregation prospectively: TODO.

## Corpus and reference assessment

- Inclusion/exclusion criteria fixed without seeing SODPUB output: TODO.
- Independent development/practice data and evaluation data: TODO.
- For each D1–D6 record source URL/local origin, retrieval date, reuse license, original snapshot hash, transformations, immutable row ID, natural/seeded defects and limitations in `provenance.md`.
- Two assessor pseudonyms, qualifications, separate original ratings, disagreements, adjudication evidence and unresolved cases: TODO. Keep the initial ratings with the study evidence; listing two names in the final reference is not proof of independence.
- Freeze the agreed full header/cell references, dataset-specific metadata answers and audit selection/rating rules before participant outputs. Output-dependent audit answers can only be established afterwards from retained evidence by independent assessors; record that timing explicitly. The independent scorer uses `sodpub-reference-repair-1`; it does not infer correct answers from SODPUB.

## Observation and exclusions

- Equal practice, guidance, allowed assistance, task instructions and expected deliverables in each condition: TODO.
- Task limit and timeout handling: TODO (the proposed protocol suggests 30 minutes; choose before collection).
- Start/end trigger, pause rules, active-review timing procedure and observer responsibility: TODO.
- Completion definition and separate portal-publication verification if required: TODO. A `completed` record only states the observer's decision.
- Criteria distinguishing infrastructure failure, usability failure and repair failure: TODO. Preserve partial output with failure/timeout records.
- Reruns/amendments: retain the original collection and create a separately identified collection; never replace a bad result silently.

## Implemented descriptive analysis

- Retain all 36 planned slots. Missing records, `not-started`, `completed`, `timed-out` and `failed` are counted separately. A completed output may still be unscorable; report both facts.
- Report reference-based repair precision/recall and introduced errors for headers, cells, natural and seeded defect subsets, plus ambiguous changes. All score definitions are in [study-tools.md](study-tools.md).
- Repair summaries include every scoreable retained output, including partial output from failed/timed-out tasks. Report the condition-by-status view alongside the overall condition view. Do not interpret repair recall as task completion.
- A zero denominator or absent/unscorable result is `null`. Report the number of defined values and the number unavailable for every median/range. No zero imputation, outcome-based exclusion or pooled cell-level ratio is applied.
- Separate elapsed time, pauses, elapsed-minus-pauses task time and observed active-review time. Unknown pauses give unknown task time. Failed and timed-out durations remain visible; they are not completion-time estimates.
- Present individual observations and summaries by condition, participant × condition, dataset × condition and order × condition. These summaries are descriptive; they do not model clustering or establish independence.
- No p-values, confidence intervals, automatic significance tests, power calculation or causal effect estimate are implemented. Any later confirmatory model needs its own justified design and prospective specification.
- Metadata judgments, audit reconstruction and perceived control remain independent manual assessments. Freeze their rubrics in `instruments.md` and pre-specify their analysis here: TODO. The CLI preserves checksummed rating files without automatically scoring them.

## Review record

Responsible reviewer, date, unresolved decisions, institutional study process and participant information/consent procedure: TODO. A local checksum freeze cannot establish that these steps happened or replace an external timestamped registration.
