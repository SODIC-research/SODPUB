# Pilot instruments — proposed, not validated

Complete and review this template for the selected datasets before freezing it. Keep identical questions and assessment opportunities across A, B and C. Use assessor/participant pseudonyms; store the identity mapping separately. These items are proposed study instruments, not validated psychological scales or observed results.

Use the German [assessment guide](assessment-guide.md), [outcome recording form](assessment-outcomes.template.csv) and [adjudication form](assessment-adjudication.template.csv) for the practical procedure. Blank forms are not completed assessments.

## Independent metadata checklist

For each dataset, write an admissible answer and supporting source for each applicable item before examining condition outputs. Add domain-specific items only before freeze. Rate `valid`, `invalid`, `missing` or `not-applicable`, with the inspected evidence location and assessor rationale. Record inapplicability in advance. Do not require a SODPUB-specific file format from the baseline conditions.

| ID | Item to assess | Dataset-specific answer/source |
|---|---|---|
| M1 | Title identifies the dataset accurately | TODO |
| M2 | Description explains the meaning, scope and relevant limitations | TODO |
| M3 | Publishing organization is correctly identified | TODO |
| M4 | Recorded reuse license matches the documented source/permissions | TODO |
| M5 | Contact information identifies the responsible contact | TODO |
| M6 | Temporal and spatial coverage match the dataset where applicable | TODO |
| M7 | Distribution/landing address identifies the intended data and is assessed under the same access rule | TODO |
| M8 | Subjects/keywords reflect the content, under a shared rubric | TODO |

Store separate initial assessments, disagreements and adjudication. Define denominators and any aggregation in the analysis plan; artifact presence or SHACL conformance alone does not decide these ratings.

## Audit reconstruction task

Give a blinded assessor the evidence available from each condition under the same time limit. Freeze selection/rating rules and known source facts before collection. Output-dependent expected answers must be established afterwards by a separate assessor from retained source/output/process evidence; preserve their timing and unresolved facts. Do not claim future participant decisions were known before collection. Log answer, evidence cited, time, `correct` / `partially-correct` / `incorrect` / `not-answerable`, and rationale. The treatment of partial correctness and unanswered items must be fixed in the analysis plan.

| ID | Question | Expected answer/source |
|---|---|---|
| A1 | Which source snapshot produced this output? | TODO |
| A2 | Which specified header/cell values changed, and from what to what? | TODO; select the same assessment targets across conditions |
| A3 | Which proposed changes were accepted, altered or rejected, where proposals exist? | TODO; define how conditions without proposals are assessed fairly |
| A4 | What recorded reasoning supports the selected changes or unchanged values? | TODO |
| A5 | Which validation/review steps were actually performed, and what remained unresolved? | TODO |

Do not award correctness solely for the number of files, workflow steps or RDF triples. Record where blinding fails because an artifact reveals its originating tool.

## Post-task perceived-control questions

Proposed identical prompts on a 1–7 response scale (1 = strongly disagree; 7 = strongly agree), with a separate `not-answerable` option. Record individual answers and missing responses. No composite score, reliability or validated-scale claim is supplied by this template.

- C1: I understood which changes were made to the dataset.
- C2: I could decide which changes to keep.
- C3: I could identify what still needed checking before publication.
- C4: I could explain the reasons for the final dataset state.
- Open response: Which parts of the task were difficult to understand or control?

## Observer record

For each task retain the frozen allocation slot, actual tools/versions, start/end in UTC, observed pauses, active-review time if measured, assistance events, outcome and reason, partial/final output, and any deviation. Use a supplemental file for assistance, detailed timings and ratings; record its SHA-256 in the generated observation record. Do not estimate active time from API processing time. A missing output must have an explicit reason.
