# Pilot DOI Deposit Package Layer

SODPUB 1.106.0 adds an executable pilot DOI deposit package generator.

## Commands

```bash
npm run research -- pilot:doi-deposit-package
npm run research -- pilot:doi-ready
```

## Runtime File

```text
services/api/src/pilotDoiDepositPackage.ts
```

## Inputs

```text
data/pilot-repository-release-package/pilot-repository-release-package.json
data/pilot-repository-release-package/pilot-repository-release-package-decision.json
```

## Generated Outputs

```text
data/pilot-doi-deposit-package/pilot-doi-deposit-package.json
data/pilot-doi-deposit-package/pilot-doi-deposit-package-decision.json
data/pilot-doi-deposit-package/pilot-doi-deposit-package.md
data/pilot-doi-deposit-package/pilot-doi-deposit-checklist.csv
```

## Scientific Role

This layer prepares the archive-ready pilot materials for DOI/Zenodo deposition. It generates deposit metadata, citation scaffolds, license and creator fields to fill, and a DOI checklist while preserving venue-policy and anonymity checks as manual work.
