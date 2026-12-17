# Pilot Rehearsal Execution Layer

SODPUB 1.92.0 adds an executable pilot rehearsal execution generator.

## Commands

```bash
npm run research -- pilot:rehearsal-execution
npm run research -- pilot:session-ready
```

## Runtime File

```text
services/api/src/pilotRehearsalExecution.ts
```

## Input

```text
data/pilot-rehearsal/pilot-rehearsal-decision-record.json
```

## Generated Reports

```text
data/pilot-rehearsal-execution/pilot-rehearsal-session-brief.json
data/pilot-rehearsal-execution/pilot-rehearsal-observation-workbook.json
data/pilot-rehearsal-execution/pilot-rehearsal-acceptance-worksheet.json
data/pilot-rehearsal-execution/pilot-rehearsal-execution-readiness.json
```

## Execution Scope

The execution layer turns the rehearsal plan into session-ready artifacts: role confirmation, opening checklist, stop conditions, observation prompts, friction scale, acceptance criteria, and execution readiness.

## Scientific Role

This layer makes the first observed pilot rehearsal measurable. It gives the observer and operator a structured way to record friction, evaluate evidence usability, and preserve the session context for later analysis.
