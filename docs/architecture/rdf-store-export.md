# RDF Store Export

SODPUB 1.6.0 adds an optional RDF store export layer.

## Purpose

The SODPUB evidence package already contains RDF artifacts such as DCAT, DCAT-AP.de-oriented metadata, PROV-O provenance, SHACL reports, and RDF quality measurements. The RDF store export layer prepares these artifacts for SPARQL-based reuse.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `rdf-store/export-plan.json` | Describes which RDF artifacts should be uploaded to which named graphs. |
| `rdf-store/named-graph-index.json` | Maps local artifacts to named graph IRIs. |
| `rdf-store/sparql-smoke-queries.rq` | Contains basic SPARQL queries for testing exported graphs. |
| `rdf-store/readiness.json` | Provides a gate before graph-store export. |

## API

```text
POST /api/jobs/:jobId/rdf-store/export?dryRun=true
```

The default is dry-run mode. A real export can be attempted with:

```text
POST /api/jobs/:jobId/rdf-store/export?dryRun=false
```

## Configuration

```text
RDF_STORE_GRAPH_STORE_ENDPOINT=http://localhost:3030/sodpub/data
RDF_STORE_SPARQL_ENDPOINT=http://localhost:3030/sodpub/query
```

## Safety Model

Each SODPUB run uses job-specific named graphs. This avoids mixing unrelated dataset runs in the same graph.

## Scientific Role

The RDF store is an exploration and query layer. The ZIP evidence package plus checksums remain the canonical scientific artifact.
