# Researcher CLI and Command Reproducibility Layer

SODPUB 1.51.0 adds a researcher CLI and command reproducibility layer.

## Purpose

SODPUB is not only a web tool. Researchers need stable command-line workflows for reproducibility, dissertation evaluation, package validation, and batch execution. This layer documents the CLI surface, npm shortcuts, expected outputs, diagnostics, and command contracts.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `cli/cli-command-catalog.json` | Catalog of CLI commands and npm shortcuts. |
| `cli/researcher-command-cookbook.json` | Researcher-oriented CLI recipes. |
| `cli/automation-script-index.json` | Maintained index of repository automation scripts. |
| `cli/environment-diagnostics-plan.json` | Environment diagnostics plan used by the doctor command. |
| `cli/package-validation-command-contract.json` | Contract for package validation CLI output and exit codes. |
| `cli/batch-evaluation-command-contract.json` | Contract for batch evaluation CLI output. |
| `cli/cli-output-schema.json` | Expected JSON stdout schemas for CLI tools. |
| `cli/command-readiness-gate.json` | Readiness checks for documented CLI commands. |
| `cli/cli-api-contract.json` | API contract for CLI command documentation access. |

## New commands

```bash
npm run doctor
npm run cli:catalog
```

## API

```text
GET /api/cli/commands
```

## Scientific Role

This layer improves reproducibility because the most important research workflows can be executed, diagnosed, documented, and cited as stable commands.
