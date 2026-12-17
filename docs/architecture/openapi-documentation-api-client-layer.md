# OpenAPI Documentation and API Client Readiness Layer

SODPUB 1.49.0 adds an OpenAPI documentation and API client readiness layer.

## Purpose

SODPUB has many specialized API endpoints. This layer turns the canonical endpoint contract into generated OpenAPI documentation, an endpoint index, a Postman collection, API examples, and client-generation guidance for TypeScript and Python.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `api/openapi.json` | Generated OpenAPI 3.1 specification. |
| `api/openapi-endpoint-index.json` | Grouped API endpoint index. |
| `api/api-client-generation-plan.json` | Client-generation plan for TypeScript and Python clients. |
| `api/api-documentation-portal-spec.json` | Documentation portal specification. |
| `api/api-example-requests.json` | curl examples for common API workflows. |
| `api/postman-collection.json` | Generated Postman collection. |
| `api/api-docs-readiness-gate.json` | API documentation readiness gate. |
| `api/openapi-api-contract.json` | API contract for documentation endpoints. |

## API

```text
GET /api/docs/openapi.json
GET /api/docs/postman.json
GET /api/docs/index
```

## Scientific Role

This layer improves external reuse because researchers and developers can generate clients, inspect endpoints, and reproduce API workflows without reverse engineering the codebase.
