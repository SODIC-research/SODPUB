# Deployment Readiness and Operations Layer

SODPUB 1.17.0 adds a deployment readiness and operations layer.

## Purpose

SODPUB is moving from a prototype into a deployable research tool. This layer documents how a completed workflow run relates to production operation, environment variables, Docker Compose services, Kubernetes resources, and operational procedures.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `deployment/production-readiness.json` | Production deployment readiness checklist. |
| `deployment/environment-variable-matrix.json` | Grouped environment variable and secret matrix. |
| `deployment/docker-compose-production-profile.json` | Docker Compose service roles and production hardening expectations. |
| `deployment/kubernetes-deployment-sketch.json` | Kubernetes resource sketch for institutional deployments. |
| `deployment/operational-runbook.json` | Operational procedures for validation, connector failure, restore, and archiving. |

## API

```text
GET /api/jobs/:jobId/deployment
```

## Scientific Role

The deployment layer strengthens SODPUB as a reusable research software artifact because operational assumptions and deployment requirements are documented inside the evidence package instead of being implicit developer knowledge.
