import { DataFactory, Parser, Store, Writer } from "n3";
import type { Quad } from "@rdfjs/types";

export const namespaces = {
  rdf: "http://www.w3.org/1999/02/22-rdf-syntax-ns#", rdfs: "http://www.w3.org/2000/01/rdf-schema#",
  xsd: "http://www.w3.org/2001/XMLSchema#", dcat: "http://www.w3.org/ns/dcat#",
  dcterms: "http://purl.org/dc/terms/", foaf: "http://xmlns.com/foaf/0.1/",
  adms: "http://www.w3.org/ns/adms#", skos: "http://www.w3.org/2004/02/skos/core#",
  vcard: "http://www.w3.org/2006/vcard/ns#", prov: "http://www.w3.org/ns/prov#",
  sh: "http://www.w3.org/ns/shacl#", sodpub: "https://example.org/sodpub/ontology#"
};
export const rdf = DataFactory;
export const term = (prefix: keyof typeof namespaces, local: string) => rdf.namedNode(namespaces[prefix] + local);
export const resource = (kind: string, id: string, suffix = "") => rdf.namedNode(`https://example.org/sodpub/${kind}/${encodeURIComponent(id)}${suffix}`);

/** URI fields are not Turtle fragments. Reject malformed input before serialization. */
export const iri = (value: string, allowRelative = false) => {
  if (!value || /[\u0000-\u0020<>"{}|^`\\]/u.test(value) || (!allowRelative && !/^[a-z][a-z0-9+.-]*:/i.test(value))) throw new Error(`Invalid RDF IRI: ${JSON.stringify(value)}`);
  return rdf.namedNode(value);
};

/** N3 serializes RDF terms, including multiline/control-character literals. */
export const serializeTurtle = (quads: Iterable<Quad>) => {
  const prefixes = Object.entries(namespaces).map(([prefix, value]) => `@prefix ${prefix}: <${value}> .`).join("\n");
  return `${prefixes}\n\n${new Writer({ prefixes: namespaces, format: "text/turtle" }).quadsToString([...quads])}`;
};
export const parseTurtle = (text: string, baseIRI = "https://example.org/sodpub/artifacts/", blankNodePrefix?: string) =>
  new Store(new Parser({ format: "text/turtle", baseIRI, ...(blankNodePrefix ? { blankNodePrefix } : {}) }).parse(text));
