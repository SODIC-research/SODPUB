# Pilot System Consolidation Package Layer

SODPUB 1.112.0 adds an executable system consolidation package generator.

## Commands

```bash
npm run research -- pilot:system-consolidation-package
npm run research -- pilot:system-consolidated
```

## Runtime File

```text
services/api/src/pilotSystemConsolidationPackage.ts
```

## Inputs

```text
package.json
services/api/src
packages/core/src
docs
```

## Generated Outputs

```text
data/pilot-system-consolidation-package/pilot-system-consolidation-package.json
data/pilot-system-consolidation-package/pilot-system-consolidation-package-decision.json
data/pilot-system-consolidation-package/pilot-system-simplified-architecture.md
data/pilot-system-consolidation-package/pilot-system-full-readiness-report.md
data/pilot-system-consolidation-package/pilot-system-script-groups.csv
data/pilot-system-consolidation-package/pilot-system-artifact-audit.csv
```

## Scientific Role

This layer consolidates the large SODPUB prototype into a clearer explanation boundary. It marks the Research Core, separates operational support layers, groups scripts, generates a full-system readiness report, and audits generated artifacts for redundancy review. It is intended to make the system easier to explain in a paper, dissertation chapter, or project documentation.
