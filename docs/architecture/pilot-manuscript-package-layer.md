# Pilot Manuscript Package Layer

SODPUB 1.101.0 adds an executable pilot manuscript package generator.

## Commands

```bash
npm run research -- pilot:manuscript-package
npm run research -- pilot:manuscript-ready
```

## Runtime File

```text
services/api/src/pilotManuscriptPackage.ts
```

## Inputs

```text
data/pilot-study-dossier/pilot-study-dossier.json
data/pilot-study-dossier/pilot-study-dossier-decision.json
```

## Generated Outputs

```text
data/pilot-manuscript-package/pilot-manuscript-package.json
data/pilot-manuscript-package/pilot-manuscript-package-decision.json
data/pilot-manuscript-package/pilot-manuscript-package.md
data/pilot-manuscript-package/pilot-manuscript-sections.csv
```

## Scientific Role

This layer turns the study dossier into a manuscript-oriented draft scaffold. It provides draft sections, contribution claims, appendix artifacts, and a manuscript-ready decision while preserving the distinction between prototype learning evidence and production certification.
