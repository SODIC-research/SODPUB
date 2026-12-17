# Pilot Empirical Repository Deposit Package Layer

SODPUB 1.119.0 adds an executable empirical repository deposit package generator.

## Commands

```bash
npm run research -- pilot:empirical-repository-deposit-package
npm run research -- pilot:empirical-repository-deposit-ready
```

## Runtime File

```text
services/api/src/pilotEmpiricalRepositoryDepositPackage.ts
```

## Inputs

```text
data/pilot-empirical-data-publication-package/pilot-empirical-data-publication-package.json
data/pilot-empirical-data-publication-package/pilot-empirical-data-publication-package-decision.json
data/pilot-empirical-data-publication-package/pilot-empirical-data-codebook.md
data/pilot-empirical-data-publication-package/pilot-empirical-replication-readme.md
data/pilot-empirical-data-publication-package/pilot-empirical-publication-manifest.csv
data/pilot-empirical-data-publication-package/pilot-empirical-anonymization-checklist.csv
```

## Generated Outputs

```text
data/pilot-empirical-repository-deposit-package/pilot-empirical-repository-deposit-package.json
data/pilot-empirical-repository-deposit-package/pilot-empirical-repository-deposit-package-decision.json
data/pilot-empirical-repository-deposit-package/pilot-empirical-repository-metadata.md
data/pilot-empirical-repository-deposit-package/pilot-empirical-repository-access-plan.md
data/pilot-empirical-repository-deposit-package/pilot-empirical-deposit-file-inventory.csv
data/pilot-empirical-repository-deposit-package/pilot-empirical-repository-deposit-checklist.csv
```

## Scientific Role

This layer prepares empirical pilot data publication artifacts for repository deposit and DOI assignment. It creates repository metadata, an access plan, file inventory, citation text, repository target options, and manual gates for raw data access, DOI insertion, consent, ethics, and data protection release approval.
