# ADR 0001: Evidence package as primary research artifact

## Status

Accepted for prototype version 0.4.0.

## Context

SODPUB is intended as a research tool for reproducible Open Data publishing. A single improved CSV file is not sufficient for scientific reuse because it does not explain how the file was changed, which rules were applied, which decisions required human approval, and whether metadata quality improved.

## Decision

Every SODPUB run produces a complete evidence package. The package contains the original CSV, the improved CSV, metadata, validation outputs, provenance, rule results, human-review decisions, graph exports, reports, checksums, and reproducibility information.

## Consequences

The evidence package becomes the main object for evaluation and reuse. It allows an external researcher to inspect the technical result, the semantic metadata, the process trace, and the human decisions without having to trust the user interface.
