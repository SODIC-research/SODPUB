# Automation Policy

SODPUB distinguishes between safe technical normalization and potentially semantic changes.

## Automatic

Low-risk operations such as trimming whitespace, serializing metadata or generating reports may be executed automatically.

## Human Review

Header renaming, boolean normalization, datatype coercion and similar changes must be shown to a user or data steward before being applied.

## Report Only

Ambiguous semantic mappings, unit conversions without explicit source units and category alignments should initially be reported rather than applied.
