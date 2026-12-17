import { parseTurtle, term, namespaces } from "./rdf.js";

export type RdfContractInput = { dcat: string; dcatApDe: string; prov: string; shacl: string };

const parseArtifact = (content: string, artifact: string) => {
  try { return { graph: parseTurtle(content, "https://example.org/sodpub/package/" + artifact), error: null }; }
  catch (error) { return { graph: null, error: error instanceof Error ? error.message : String(error) }; }
};
const containsTerm = (graph: ReturnType<typeof parseTurtle> | null, token: string) => {
  if (!graph) return false;
  const [prefix, local] = token.split(":") as [keyof typeof namespaces, string];
  const node = term(prefix, local);
  // Class requirements must be rdf:type assertions, not text in a literal or comment.
  return /^[A-Z]/.test(local) ? graph.countQuads(null, term("rdf", "type"), node, null) > 0 : graph.countQuads(null, node, null, null) > 0;
};

export const createRdfContractValidation = (input: RdfContractInput) => {
  const documents = [
    { artifact: "metadata/dcat.ttl", content: input.dcat, required: ["dcat:Dataset", "dcat:Distribution", "dcterms:title", "dcterms:description"] },
    { artifact: "metadata/dcat-ap-de.ttl", content: input.dcatApDe, required: ["dcat:Dataset", "dcterms:publisher"] },
    { artifact: "provenance/prov-o.ttl", content: input.prov, required: ["prov:Activity", "prov:Entity", "prov:wasGeneratedBy"] },
    { artifact: "validation/shacl-report.ttl", content: input.shacl, required: ["sh:ValidationReport", "sh:conforms"] }
  ];
  const parsed = documents.map((document) => ({ ...document, ...parseArtifact(document.content, document.artifact) }));
  const checks = parsed.flatMap((document) => [
    { artifact: document.artifact, token: "valid-turtle", present: !document.error, severity: "error", message: document.error ?? "Parsed as Turtle" },
    ...document.required.map((token) => {
      const present = containsTerm(document.graph, token);
      return { artifact: document.artifact, token, present, severity: "error", message: present ? "Required RDF statement found: " + token : "Missing RDF statement: " + token };
    })
  ]);
  return {
    schemaVersion: "sodpub-rdf-contract-validation-2",
    generatedAt: new Date().toISOString(),
    conformant: checks.every((check) => check.present),
    checkedArtifacts: documents.map((document) => document.artifact),
    summary: { checks: checks.length, passed: checks.filter((check) => check.present).length, missingErrors: checks.filter((check) => !check.present).length, missingWarnings: 0 },
    checks,
    interpretation: "Turtle syntax and basic graph structure only. Consult shacl-validation.json for the separately executed, scoped SHACL validation."
  };
};

export const createDcatApDeFieldCoverage = (dcatApDe: string) => {
  const parsed = parseArtifact(dcatApDe, "metadata/dcat-ap-de.ttl");
  const fields = [
    { field: "dcterms:title", required: true }, { field: "dcterms:description", required: true },
    { field: "dcterms:publisher", required: true }, { field: "dcterms:license", required: false },
    { field: "dcat:keyword", required: false }, { field: "dcat:theme", required: false },
    { field: "dcat:Distribution", required: true }, { field: "dcat:downloadURL", required: false }
  ].map((entry) => ({ ...entry, present: containsTerm(parsed.graph, entry.field) }));
  const required = fields.filter((field) => field.required);
  const optional = fields.filter((field) => !field.required);
  return {
    schemaVersion: "sodpub-dcat-ap-de-field-coverage-2", generatedAt: new Date().toISOString(),
    parsed: !parsed.error, parseError: parsed.error,
    requiredCoverage: Number((required.filter((field) => field.present).length / required.length).toFixed(3)),
    optionalCoverage: Number((optional.filter((field) => field.present).length / optional.length).toFixed(3)),
    fields, interpretation: "Presence of RDF statements after Turtle parsing, not full DCAT-AP.de profile conformance."
  };
};
