# Pilot Research Writing Package Layer

SODPUB 1.113.0 adds an executable research writing package generator.

## Commands

```bash
npm run research -- pilot:research-writing-package
npm run research -- pilot:writing-ready
```

## Runtime File

```text
services/api/src/pilotResearchWritingPackage.ts
```

## Inputs

```text
data/pilot-system-consolidation-package/pilot-system-consolidation-package.json
data/pilot-system-consolidation-package/pilot-system-consolidation-package-decision.json
```

## Generated Outputs

```text
data/pilot-research-writing-package/pilot-research-writing-package.json
data/pilot-research-writing-package/pilot-research-writing-package-decision.json
data/pilot-research-writing-package/pilot-research-architecture-narrative.md
data/pilot-research-writing-package/pilot-paper-section-drafts.md
data/pilot-research-writing-package/pilot-contribution-boundary.csv
data/pilot-research-writing-package/pilot-writing-checklist.csv
```

## Scientific Role

This layer turns the consolidated system architecture into paper/dissertation-ready writing artifacts. It provides a one-sentence contribution, paper and dissertation framing, draft paragraphs for the system architecture section, a contribution boundary, and an overclaim-aware support layer treatment.
