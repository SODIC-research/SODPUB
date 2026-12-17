# SODPUB Evaluation Plan

This early outline is superseded by the [proposed pilot protocol v0.3](evaluation-protocol.md) and its [executable evidence workflow](empirical-evaluation.md), which specify allocation, independent reference answers, measurements and treatment of failures. The headings below retain the historical research direction, not the current approved instruments or primary endpoints. No study has been executed. The current executable condition uses local orchestration; BPMN execution remains a separate implementation requirement.

## Goal

The evaluation should demonstrate whether a BPMN-orchestrated publishing workflow improves CSV datasets, metadata completeness and process traceability compared with ad hoc or portal-native publishing.

## Conditions

1. Ad hoc publishing without SODPUB support.
2. Portal-native publishing with existing upload forms and default metadata fields.
3. SODPUB-assisted publishing with automated checks, human review, RDF metadata and provenance export.

## Units of Analysis

- Dataset release
- Publishing process run
- Generated metadata record
- Evidence package

## Primary Measures

- Technical CSV quality before and after processing
- Metadata completeness score
- Number of detected and resolved validation issues
- Number of explicit process steps documented in the run log
- Share of changes with provenance evidence
- User-perceived transparency and controllability

## Recommended Design

A repeated-measures design is preferable because every participating organization can publish comparable datasets under more than one condition. This reduces between-organization variance and makes the effect of the workflow more visible even with a small number of organizations.

## Minimum Evidence

A valid study package should contain the original CSV, improved CSV, CSVW metadata, DCAT metadata, PROV-O provenance, validation reports, BPMN execution log, changeset and a human-readable report.
