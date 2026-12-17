# Camunda Worker Contract

SODPUB separates BPMN orchestration from executable data logic. Camunda 8/Zeebe owns the process state, while each worker owns one deterministic transformation or validation step.

## Worker Topics

| Topic | Responsibility | Main Artifact | Review Risk |
|---|---|---|---|
| `sodpub.precheck` | Detect delimiter, BOM, headers and malformed rows | `validation/validation-result.json` | low |
| `sodpub.profile` | Infer datatypes, missing values and duplicates | `metadata/schema-profile.json` | low |
| `sodpub.suggest` | Generate improvement suggestions | `provenance/suggestions.json` | medium |
| `sodpub.review` | Persist accepted/rejected decisions | `provenance/human-review-matrix.json` | high |
| `sodpub.improve` | Apply approved changes | `improved/dataset_improved.csv` | medium |
| `sodpub.metadata` | Generate CSVW, DCAT and DCAT-AP.de metadata | `metadata/*.ttl` | low |
| `sodpub.provenance` | Generate PROV-O and run logs | `provenance/prov-o.ttl` | low |
| `sodpub.report` | Generate HTML/PDF reports and ZIP package | `report/*` | low |

## Design Rule

Workers must be idempotent where possible. A repeated worker execution must not silently overwrite the original CSV and must always produce auditable evidence.
