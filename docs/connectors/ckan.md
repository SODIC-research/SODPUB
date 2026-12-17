# CKAN Connector Design

The CKAN connector is planned as an integration boundary between SODPUB and existing Open Data portals. It should not replace portal-native publishing, but enrich it with reproducible validation, metadata and provenance artifacts.

## Planned Operations

- fetch package metadata through the CKAN Action API
- fetch CSV resources and store them as immutable `original/dataset.csv` inputs
- generate improved distributions and metadata artifacts
- optionally write back improved metadata through an authenticated CKAN API client

## Scientific Rationale

Keeping the connector outside the core improvement pipeline makes SODPUB portable across CKAN, Piveau, DKAN and custom portal stacks. The canonical output remains the evidence package, not a portal-specific API response.
