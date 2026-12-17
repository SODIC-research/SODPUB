# Getting Started with SODPUB

## Requirements

- Node.js 22.x
- npm
- Docker and Docker Compose for infrastructure scenarios

## First successful run

```bash
npm ci
npm run build
npm test
npm run validate:demo
```

## Development mode

```bash
npm run dev
```

The API runs on port 8080 and the frontend runs on port 5173.

## Key directories

- `packages/core`: deterministic pipeline, evidence artifacts, schemas, and tests
- `services/api`: Express API and post-completion actions
- `apps/frontend`: React frontend
- `services/worker`: guarded Camunda/Zeebe worker runtime
- `examples/datasets`: deterministic demo fixtures
