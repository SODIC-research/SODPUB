# Pilot Maintenance Package Layer

SODPUB 1.108.0 adds an executable pilot maintenance package generator.

## Commands

```bash
npm run research -- pilot:maintenance-package
npm run research -- pilot:maintenance-ready
```

## Runtime File

```text
services/api/src/pilotMaintenancePackage.ts
```

## Inputs

```text
data/pilot-preservation-package/pilot-preservation-package.json
data/pilot-preservation-package/pilot-preservation-package-decision.json
```

## Generated Outputs

```text
data/pilot-maintenance-package/pilot-maintenance-package.json
data/pilot-maintenance-package/pilot-maintenance-package-decision.json
data/pilot-maintenance-package/pilot-maintenance-package.md
data/pilot-maintenance-package/pilot-maintenance-schedule.csv
```

## Scientific Role

This layer converts preservation-ready pilot artifacts into a post-release maintenance plan. It schedules fixity checks, dependency/security review, link review, license review, errata logging, and escalation actions for checksum mismatches, broken links, security advisories, and license ambiguity.
