# Pilot Operational Launch Package Layer

SODPUB 1.111.0 adds an executable pilot operational launch package generator.

## Commands

```bash
npm run research -- pilot:operational-launch-package
npm run research -- pilot:operational-ready
```

## Runtime File

```text
services/api/src/pilotOperationalLaunchPackage.ts
```

## Inputs

```text
data/pilot-governance-handover-package/pilot-governance-handover-package.json
data/pilot-governance-handover-package/pilot-governance-handover-package-decision.json
```

## Generated Outputs

```text
data/pilot-operational-launch-package/pilot-operational-launch-package.json
data/pilot-operational-launch-package/pilot-operational-launch-package-decision.json
data/pilot-operational-launch-package/pilot-operational-launch-package.md
data/pilot-operational-launch-package/pilot-operational-launch-register.csv
```

## Scientific Role

This layer converts governance-ready pilot artifacts into an operational launch package. It provides owner assignment templates, a kickoff agenda, launch checklist, first 30/60/90-day plan, and status metrics for the first operational phase of the research artifact.
