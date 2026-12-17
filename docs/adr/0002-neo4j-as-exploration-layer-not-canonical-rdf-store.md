# ADR 0002: Neo4j as exploration layer, not canonical RDF store

## Status

Accepted for prototype version 0.4.0.

## Context

SODPUB exports metadata and provenance as RDF. Neo4j is useful for visualizing process graphs, quality issues, and transformation dependencies, but it is not a native RDF triplestore.

## Decision

The canonical semantic artifacts remain RDF/Turtle and JSON-LD files in the evidence package. Neo4j import files are generated as secondary exploration artifacts. A dedicated RDF store such as Apache Jena Fuseki, RDF4J, or GraphDB can be added for SPARQL-based deployments.

## Consequences

The prototype remains interoperable with Semantic Web tooling while still offering a practical property-graph representation for exploration and demonstrations.
