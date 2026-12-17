# Pilot Stewardship Review Package Layer

SODPUB 1.109.0 adds an executable pilot stewardship review package generator.

## Commands

```bash
npm run research -- pilot:stewardship-review-package
npm run research -- pilot:stewardship-ready
```

## Runtime File

```text
services/api/src/pilotStewardshipReviewPackage.ts
```

## Inputs

```text
data/pilot-maintenance-package/pilot-maintenance-package.json
data/pilot-maintenance-package/pilot-maintenance-package-decision.json
```

## Generated Outputs

```text
data/pilot-stewardship-review-package/pilot-stewardship-review-package.json
data/pilot-stewardship-review-package/pilot-stewardship-review-package-decision.json
data/pilot-stewardship-review-package/pilot-stewardship-review-package.md
data/pilot-stewardship-review-package/pilot-stewardship-review-register.csv
```

## Scientific Role

This layer converts maintenance-ready pilot artifacts into a periodic stewardship review package. It produces review metrics, an issue register, role assignment checks, review checklist items, and escalation-ready stewardship outputs for post-release governance of the evidence package.
