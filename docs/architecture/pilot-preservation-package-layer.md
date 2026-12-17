# Pilot Preservation Package Layer

SODPUB 1.107.0 adds an executable pilot preservation package generator.

## Commands

```bash
npm run research -- pilot:preservation-package
npm run research -- pilot:preservation-ready
```

## Runtime File

```text
services/api/src/pilotPreservationPackage.ts
```

## Inputs

```text
data/pilot-doi-deposit-package/pilot-doi-deposit-package.json
data/pilot-doi-deposit-package/pilot-doi-deposit-package-decision.json
```

## Generated Outputs

```text
data/pilot-preservation-package/pilot-preservation-package.json
data/pilot-preservation-package/pilot-preservation-package-decision.json
data/pilot-preservation-package/pilot-preservation-package.md
data/pilot-preservation-package/pilot-preservation-checklist.csv
```

## Scientific Role

This layer translates DOI-ready pilot artifacts into a long-term preservation plan. It combines FAIR checks, fixity policy, retention planning, format migration triggers, access-policy checks, and manual metadata completion items.
