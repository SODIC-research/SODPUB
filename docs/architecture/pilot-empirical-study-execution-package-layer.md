# Pilot Empirical Study Execution Package Layer

SODPUB 1.114.0 adds an executable empirical study execution package generator.

## Commands

```bash
npm run research -- pilot:empirical-study-execution-package
npm run research -- pilot:empirical-execution-ready
```

## Runtime File

```text
services/api/src/pilotEmpiricalStudyExecutionPackage.ts
```

## Inputs

```text
data/pilot-research-writing-package/pilot-research-writing-package.json
data/pilot-research-writing-package/pilot-research-writing-package-decision.json
```

## Generated Outputs

```text
data/pilot-empirical-study-execution-package/pilot-empirical-study-execution-package.json
data/pilot-empirical-study-execution-package/pilot-empirical-study-execution-package-decision.json
data/pilot-empirical-study-execution-package/pilot-empirical-study-protocol.md
data/pilot-empirical-study-execution-package/pilot-study-run-matrix.csv
data/pilot-empirical-study-execution-package/pilot-measurement-template.csv
data/pilot-empirical-study-execution-package/pilot-empirical-execution-checklist.csv
```

## Scientific Role

This layer converts the writing-ready architecture into an executable empirical pilot plan. It generates a 5-organization, 3-condition, 90-run matrix, a measurement template, a task protocol, and an analysis plan. It is the bridge from architecture and paper framing to real pilot execution with organizations, datasets, participants, and measurable outcomes.
