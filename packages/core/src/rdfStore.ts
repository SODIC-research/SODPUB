export type RdfStoreExportInput = {
  jobId: string;
  title: string;
};

export const rdfArtifacts = [
  {
    artifactKey: "dcatTurtle",
    localPath: "metadata/dcat.ttl",
    graphSuffix: "metadata/dcat",
    mediaType: "text/turtle",
    role: "dataset metadata"
  },
  {
    artifactKey: "dcatApDeTurtle",
    localPath: "metadata/dcat-ap-de.ttl",
    graphSuffix: "metadata/dcat-ap-de",
    mediaType: "text/turtle",
    role: "German profile-oriented dataset metadata"
  },
  {
    artifactKey: "provOTurtle",
    localPath: "provenance/prov-o.ttl",
    graphSuffix: "provenance/prov-o",
    mediaType: "text/turtle",
    role: "workflow provenance"
  },
  {
    artifactKey: "shaclReport",
    localPath: "validation/shacl-report.ttl",
    graphSuffix: "validation/shacl-report",
    mediaType: "text/turtle",
    role: "validation report"
  },
  {
    artifactKey: "qualityRdf",
    localPath: "validation/quality.ttl",
    graphSuffix: "quality/measurements",
    mediaType: "text/turtle",
    role: "quality measurements"
  }
];

export const createRdfStoreExportPlan = (input: RdfStoreExportInput) => ({
  schemaVersion: "sodpub-rdf-store-export-plan-1.6.0",
  generatedAt: new Date().toISOString(),
  jobId: input.jobId,
  target: "SPARQL Graph Store Protocol compatible RDF store",
  defaultBaseGraph: `https://example.org/sodpub/graph/${input.jobId}`,
  graphCount: rdfArtifacts.length,
  graphs: rdfArtifacts.map((artifact) => ({
    ...artifact,
    namedGraph: `https://example.org/sodpub/graph/${input.jobId}/${artifact.graphSuffix}`,
    sourceArtifact: artifact.localPath
  })),
  safety: {
    defaultMode: "dry-run",
    nonDestructive: true,
    graphIsolation: "Each SODPUB run uses job-specific named graphs."
  }
});

export const createNamedGraphIndex = (input: RdfStoreExportInput) => ({
  schemaVersion: "sodpub-named-graph-index-1.6.0",
  generatedAt: new Date().toISOString(),
  jobId: input.jobId,
  title: input.title,
  namedGraphs: rdfArtifacts.map((artifact) => ({
    artifactKey: artifact.artifactKey,
    role: artifact.role,
    localPath: artifact.localPath,
    namedGraph: `https://example.org/sodpub/graph/${input.jobId}/${artifact.graphSuffix}`
  }))
});

export const createSparqlSmokeQueries = (jobId: string) => `# SODPUB SPARQL smoke queries
# Replace GRAPH IRIs when you use another graph naming strategy.

PREFIX dcat: <http://www.w3.org/ns/dcat#>
PREFIX prov: <http://www.w3.org/ns/prov#>
PREFIX dqv: <http://www.w3.org/ns/dqv#>
PREFIX sh: <http://www.w3.org/ns/shacl#>

ASK WHERE {
  GRAPH <https://example.org/sodpub/graph/${jobId}/metadata/dcat> {
    ?dataset a dcat:Dataset .
  }
}

ASK WHERE {
  GRAPH <https://example.org/sodpub/graph/${jobId}/provenance/prov-o> {
    ?activity a prov:Activity .
  }
}

ASK WHERE {
  GRAPH <https://example.org/sodpub/graph/${jobId}/quality/measurements> {
    ?measurement a dqv:QualityMeasurement .
  }
}

ASK WHERE {
  GRAPH <https://example.org/sodpub/graph/${jobId}/validation/shacl-report> {
    ?report a sh:ValidationReport .
  }
}

SELECT ?graph ?s ?p ?o WHERE {
  GRAPH ?graph {
    ?s ?p ?o .
  }
  FILTER(STRSTARTS(STR(?graph), "https://example.org/sodpub/graph/${jobId}/"))
}
LIMIT 25
`;

export const createRdfStoreReadiness = (input: {
  rdfArtifactCount: number;
  contractConformant?: boolean;
  dcatRequiredCoverage?: number;
}) => {
  const checks = [
    {
      check: "rdf-artifacts-present",
      passed: input.rdfArtifactCount >= rdfArtifacts.length,
      observed: input.rdfArtifactCount,
      threshold: rdfArtifacts.length
    },
    {
      check: "rdf-contract-conformant",
      passed: input.contractConformant !== false,
      observed: input.contractConformant ?? null,
      threshold: true
    },
    {
      check: "dcat-required-coverage",
      passed: (input.dcatRequiredCoverage ?? 0) >= 0.75,
      observed: input.dcatRequiredCoverage ?? null,
      threshold: 0.75
    }
  ];
  return {
    schemaVersion: "sodpub-rdf-store-readiness-1.6.0",
    generatedAt: new Date().toISOString(),
    ready: checks.every((check) => check.passed),
    checks,
    recommendation: checks.every((check) => check.passed)
      ? "RDF artifacts are ready for graph-store export."
      : "Resolve failed RDF readiness checks before graph-store export."
  };
};
