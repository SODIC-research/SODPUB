# Catalog Federation and Harvesting Readiness Layer

SODPUB 1.19.0 adds a catalog federation and harvesting readiness layer.

## Purpose

SODPUB produces improved CSV data, metadata, provenance, validation reports, and connector artifacts. This layer prepares those outputs for cross-catalog reuse and harvesting workflows without treating any external catalog as the canonical source of truth.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `federation/catalog-federation-plan.json` | Plan for catalog, portal, object-storage, RDF-store, and evidence-package federation. |
| `federation/harvesting-endpoint-descriptor.json` | Descriptor for static DCAT files or future harvesting endpoints. |
| `federation/portal-federation-checklist.json` | Checklist for stable identifiers, distributions, licensing, publisher metadata, and themes. |
| `federation/catalog-record-preview.json` | Preview of the catalog record generated from the SODPUB run. |
| `federation/federation-quality-gate.json` | Quality gate before metadata is exposed to harvesters or catalog federation. |

## API

```text
GET /api/jobs/:jobId/federation
```

## Scientific Role

The federation layer strengthens SODPUB as an open-data publishing workflow because it connects local evidence generation with real catalog interoperability and harvesting scenarios while keeping federation decisions explicit and auditable.
