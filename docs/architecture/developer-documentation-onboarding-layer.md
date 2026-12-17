# Developer Documentation and Onboarding Layer

SODPUB 1.50.0 adds a developer documentation and onboarding layer.

## Purpose

SODPUB now contains many research, API, stewardship, evaluation, CI, and operational artifacts. This layer makes the project easier to reuse by documenting first-run commands, evidence package structure, architecture decisions, dissertation mapping, troubleshooting, and documentation site structure.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `docs/developer-onboarding-guide.json` | Developer onboarding guide for local setup and first successful run. |
| `docs/local-demo-runbook.json` | Deterministic local demo runbook and troubleshooting. |
| `docs/evidence-package-guide.json` | Guide to evidence package directories and their scientific meaning. |
| `docs/architecture-decision-record-index.json` | Architecture decision record index. |
| `docs/dissertation-integration-guide.json` | Mapping from SODPUB artifacts to dissertation contributions. |
| `docs/troubleshooting-knowledge-base.json` | Troubleshooting knowledge base for common failures. |
| `docs/documentation-site-map.json` | Documentation site map for external reuse. |
| `docs/documentation-readiness-gate.json` | Documentation readiness checks. |
| `docs/developer-documentation-api-contract.json` | API contract for documentation guide endpoints. |

## API

```text
GET /api/docs/guides
```

## Repository Guides

```text
docs/guides/getting-started.md
docs/guides/evidence-package.md
docs/guides/api-quickstart.md
docs/guides/dissertation-evaluation.md
docs/guides/troubleshooting.md
```

## Scientific Role

This layer improves scientific reuse because future researchers can run, inspect, validate, cite, and extend SODPUB without reverse engineering the codebase.
