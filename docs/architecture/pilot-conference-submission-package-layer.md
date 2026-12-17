# Pilot Conference Submission Package Layer

SODPUB 1.102.0 adds an executable pilot conference submission package generator.

## Commands

```bash
npm run research -- pilot:conference-submission-package
npm run research -- pilot:conference-ready
```

## Runtime File

```text
services/api/src/pilotConferenceSubmissionPackage.ts
```

## Inputs

```text
data/pilot-manuscript-package/pilot-manuscript-package.json
data/pilot-manuscript-package/pilot-manuscript-package-decision.json
```

## Generated Outputs

```text
data/pilot-conference-submission-package/pilot-conference-submission-package.json
data/pilot-conference-submission-package/pilot-conference-submission-package-decision.json
data/pilot-conference-submission-package/pilot-conference-submission-package.md
data/pilot-conference-submission-package/pilot-conference-reviewer-checklist.csv
```

## Scientific Role

This layer turns the manuscript package into a conference-oriented submission scaffold. It provides title candidates, an abstract draft, contribution bullets, reviewer checklist items, and manual-work reminders for target venue adaptation.
