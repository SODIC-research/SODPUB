# Pilot Governance Handover Package Layer

SODPUB 1.110.0 adds an executable pilot governance handover package generator.

## Commands

```bash
npm run research -- pilot:governance-handover-package
npm run research -- pilot:governance-ready
```

## Runtime File

```text
services/api/src/pilotGovernanceHandoverPackage.ts
```

## Inputs

```text
data/pilot-stewardship-review-package/pilot-stewardship-review-package.json
data/pilot-stewardship-review-package/pilot-stewardship-review-package-decision.json
```

## Generated Outputs

```text
data/pilot-governance-handover-package/pilot-governance-handover-package.json
data/pilot-governance-handover-package/pilot-governance-handover-package-decision.json
data/pilot-governance-handover-package/pilot-governance-handover-package.md
data/pilot-governance-handover-package/pilot-governance-handover-register.csv
```

## Scientific Role

This layer converts stewardship-ready pilot artifacts into an operational governance handover. It provides a dashboard, role inventory, review calendar, runbook, checklist, and issue-aware handover package for sustaining the research artifact after publication.
