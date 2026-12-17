# SODPUB evaluation protocol — proposed pilot v0.4

Status: a concrete study proposal, not a preregistration, executed experiment or empirical result. Freeze the final protocol, datasets, software revision and analysis before collecting the main study data. The pilot below is descriptive; its sample size is not a power calculation for a confirmatory study.

Preparation tools implement the allocation and an explicit independent repair metric. See [study-tools.md](study-tools.md) for the reference format and [the empirical workflow](empirical-evaluation.md) for checksum freezes, observation validation and descriptive analysis. Version 0.2 clarified ambiguous-case denominators and stable-ID alignment; version 0.3 adds the executable evidence workflow and explicit collection accounting. The design is still a proposal, not a frozen human study.

Version 0.4 (2026-10-01) adds the [corpus proposal](corpus-plan.md) and [assessment procedure](assessment-guide.md), clarifies natural versus separately seeded evidence and records the dataset/order limitation. Primary recall with mandatory introduced-error reporting is proposed for review, not silently adopted as an approved endpoint.

## Questions and conditions

RQ1: Does SODPUB improve correctly repaired defects without introducing new errors? RQ2: Does it improve reconstruction of the publication process from evidence? RQ3: What review effort, task duration and perceived control does it require?

Use three conditions: A = ad hoc editing using an agreed baseline toolset; B = one named portal and its documented native workflow; C = SODPUB with individual review. Fix tool versions, available guidance and target deliverables for all conditions. The current C condition is explicitly **SODPUB local orchestration**. A later claim about executable BPMN requires a separately verified Zeebe implementation and its own frozen condition/version.

Treat workflow fault recovery as a separate engineering experiment. Tests of parsing, RDF syntax, SHACL execution and package checksums establish implementation behavior; they are not measurements of human task effectiveness.

## Corpus and independent reference answers

Prepare six datasets covering administrative identifiers, dates, numeric values, categorical/text data, missing observations and richer metadata. Preserve source licenses and snapshots. Include clean values that must remain unchanged, ambiguous values with more than one acceptable outcome, and cases needing no repair. Do not interpret every normalization as an improvement.

Two domain-informed assessors establish admissible corrections and metadata requirements before the main runs, independently of SODPUB proposals and scores. They record disagreements and resolve them against a documented source; unresolved items remain ambiguous and are reported separately. Reference answers identify row/column positions, source values, acceptable final values, defect type and supporting evidence. The proposed natural corpus retains clean sources and does not require that every source contain defects. Any additional seeded-defect experiment needs a separately specified injection procedure and collection; never relabel seeded errors as natural or choose datasets for favorable repair scores.

Keep a development corpus separate from the frozen evaluation corpus. Record dataset and reference-answer hashes. Do not tune rules, weights or shapes against the main evaluation outcomes. A later fix receives a new software/method version and a separate evaluation batch.

## Proposed pilot allocation

Six participants each perform six tasks with distinct datasets: 36 runs in total and two tasks per condition per participant. The following allocation balances each dataset across conditions and the six initial condition orders. Randomly assign participants to rows and dataset identities to D1–D6 before the study, retain the random seed, and record the actual task order.

Dataset order is shuffled once and shared across participants in the current implementation. Each dataset therefore occupies the same task position for everyone: dataset and order effects cannot be separately identified. Descriptive order views do not solve this limitation; a confirmatory design would need further counterbalancing and justification.

| Participant slot | D1 | D2 | D3 | D4 | D5 | D6 |
|---|---|---|---|---|---|---|
| P1 | A | B | C | A | B | C |
| P2 | B | C | A | B | C | A |
| P3 | C | A | B | C | A | B |
| P4 | A | C | B | A | C | B |
| P5 | C | B | A | C | B | A |
| P6 | B | A | C | B | A | C |

Each participant sees each dataset once, reducing direct recall of earlier repairs. Across participants each dataset appears twice in each condition. Observations remain clustered by participant and dataset; the 36 runs are not 36 independent participants. Give equal introductory practice on separate data, record prior experience, and apply the same assistance policy. Proposed task limit: 30 minutes, followed by saved work and a recorded timeout. Pilot feedback may change the main protocol before it is frozen.

## Outcomes and denominators

| Outcome | Measurement |
|---|---|
| Correct repair precision | Correctly repaired known defects / changed unambiguous targets, assessed against admissible reference answers |
| Repair recall | Resolved known, unambiguous defects / all known, unambiguous defects |
| Introduced errors | Changes that damage previously correct cells/headers; report counts and affected share |
| Metadata validity | Required fields valid under the pre-specified independent checklist; report missing, invalid and inapplicable separately |
| Audit reconstruction | A blinded assessor answers fixed questions about source, applied changes, decisions and responsible process steps from each condition's available evidence |
| Review burden | Proposals inspected, edited, accepted/rejected, assistance events and active review time |
| Task duration / completion | Observer-recorded start/end and pauses; timeouts and failures retained |
| Perceived control | Identical post-task questions and qualitative comments across conditions |

Report header and cell repairs separately. A zero denominator is undefined/NA, never automatically perfect. Count actual changed targets, not individual composed rules or accepted no-op proposals. Metadata generated by SODPUB must undergo the same independent assessment as metadata from the other conditions. Where a baseline has no RDF, do not equate absence of a SODPUB-format artifact with incorrect underlying metadata; preserve the assessment mapping and original evidence.

The executable `sodpub-reference-repair-1` method excludes unresolved ambiguous targets from precision/recall and reports their changes separately. Admissible normalization of a previously clean value is a non-repair change: it does not increase the repair numerator and is not an introduced error. All conditions preserve column positions and a frozen, unique row-ID field; row sorting is supported. Changed dimensions or broken IDs remain unscorable outcomes with reasons and null metrics. Include every header/cell in the independent reference, not just proposed repairs. Freeze these task constraints before selecting the evaluation corpus.

`sodpub-quality-2` dimensions and SHACL results are secondary descriptive measures. Freeze the scoring version, SHACL engine and shapes for comparisons. The API's `timeToPublicationSeconds` is elapsed job-manifest time; it does not establish active user time or successful external publication. Record those outcomes separately. Provenance artifact count is not a substitute for successful audit reconstruction.

## Analysis, failures and reporting

The implemented `sodpub-study-analysis-1` workflow retains all 36 planned slots and verifies their allocation, source/reference hashes, actual tools and timings. It recomputes repairs from retained outputs, reports missing/not-started/failed/timed-out outcomes separately and supplies condition, participant, dataset, order and status views. Partial outputs from failed/timed-out tasks are scored when possible and remain identifiable by status. Unknown values stay null with explicit denominators. Manual metadata, audit and perceived-control instruments require their own frozen assessment and analysis plan; the CLI retains their evidence but does not supply their ratings or substantive conclusions.

Report per-dataset and per-condition counts, medians, ranges and individual observations first. Show participant-level results and task-order effects. With this small pilot, avoid claims of population effects based on treating all runs as independent. Determine any later inferential model, power analysis and primary endpoint before a confirmatory study, accounting for both participant and dataset dependence.

Retain unchanged, negative, failed and timed-out runs. Mark infrastructure failures separately from usability or repair failures, with reasons fixed before inspection of aggregate outcomes. Do not exclude cases because their quality delta is negative. Preserve both the original result and any later rerun. Distinguish descriptive associations from causal conclusions and report assessment disagreement.

For each run retain pseudonymous participant ID, condition, allocation slot/order, dataset/reference hashes, software and dependency versions, engine/profile hashes, raw inputs/outputs, observed timings, review decisions, independent ratings and failure reasons. Keep any identity mapping separately with restricted access. Publish only material permitted for reuse and participant disclosure. Provide analysis code that regenerates tables from the retained observations.

## Freeze checklist

Before collecting the main data, record the exact portal/baseline tools, participant recruitment criteria, dataset sources and licenses, reference-answer adjudication, task instructions, assistance/timeout rules, allocation seed, planned exclusions, primary outcomes and analysis. Obtain the institution's applicable study clearance and participant consent before running a human study. Register the finalized protocol where appropriate and identify subsequent amendments explicitly.

Implementation tests and the current protocol are documented separately in [semantic validation](../architecture/semantic-validation.md) and [quality methodology](quality-methodology.md). No participant study has been conducted by this implementation task.
