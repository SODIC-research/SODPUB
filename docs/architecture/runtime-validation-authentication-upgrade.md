# Runtime, Validation, and Authentication Upgrade

SODPUB 1.20.0 addresses the main remaining gaps toward a deployable end-to-end tool.

## Implemented in this version

| Area | Implementation |
|---|---|
| API authentication | Optional Bearer-token authentication controlled by `SODPUB_AUTH_TOKEN`. |
| API authorization | Role checks for mutating endpoints using the `x-sodpub-role` header. |
| Strict validation | Adapter contracts and gates for CSVW, SHACL, DCAT, and DCAT-AP.de-oriented validation. |
| Camunda runtime migration | Runtime adapter contract, worker checklist, and equivalence plan for local API versus Camunda execution. |
| CSV improvement logic | Additional suggestions for missing markers, German decimal formats, datetime-to-date conversion, and AGS-like code padding. |

## Authentication

When `SODPUB_AUTH_TOKEN` is set, all `/api/*` routes require:

```text
Authorization: Bearer <token>
```

Mutating routes additionally require the `x-sodpub-role` header. Supported roles are:

```text
operator
data-steward
privacy-reviewer
auditor
admin
```

## Strict Validation

The strict validation layer defines how external validators should be connected and how their raw outputs should be preserved. This version does not bundle official third-party validators. It prepares the integration contract and gates so validators can be wired in deployment environments.

## Camunda Runtime

The local API runner remains implemented and tested. The Camunda runtime layer now defines the adapter contract and equivalence plan required to move from local execution to Zeebe-backed execution without changing the evidence package semantics.

## Scientific Role

This version moves SODPUB from evidence-rich prototype toward a deployable research tool by adding concrete runtime controls and stricter validation integration points.
