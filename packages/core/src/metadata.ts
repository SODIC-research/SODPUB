import { iri, rdf, resource, serializeTurtle, term } from "./rdf.js";
import { createHash } from "node:crypto";
import { DATA_THEME_BASE, normalizeDataThemes } from "./dataThemes.js";
import { DatasetProfile, PreCheckResult } from "./types.js";
import { normalizeMetadataLanguageOptions, type MetadataLanguageOptions } from './metadataLanguages.js';
import { normalizeAdditionalDistributions, METADATA_DISTRIBUTION_FORMATS, type MetadataDistributionOptions } from './metadataDistributions.js';

const datatypeMap: Record<string, string> = {
  integer: "integer",
  decimal: "decimal",
  boolean: "boolean",
  date: "date",
  string: "string",
  empty: "string"
};


export const createCsvwMetadata = (jobId: string, profile: DatasetProfile, preCheck: PreCheckResult) => {
  return {
    "@context": "http://www.w3.org/ns/csvw",
    url: "../improved/dataset_improved.csv",
    dialect: {
      delimiter: preCheck.delimiter,
      header: true,
      encoding: preCheck.encoding
    },
    tableSchema: {
      columns: profile.columns.map((column) => ({
        name: column.name,
        titles: column.sourceName ?? column.name,
        datatype: datatypeMap[column.datatype],
        null: ["", "NA", "N/A", "null"]
      }))
    },
    notes: [
      {
        type: "sodpub-job",
        value: jobId
      }
    ]
  };
};


export type DcatMetadataOptions = MetadataLanguageOptions & MetadataDistributionOptions & {
  publisher?: string; license?: string | null; keywords?: string[]; themes?: string[];
  landingPage?: string | null; distributionUrl?: string;
  spatialCoverage?: string | null; temporalCoverage?: string | null; contactPoint?: string | null;
  temporalStart?: string | null; temporalEnd?: string | null;
  contactEmail?: string | null; contactUrl?: string | null; contactTelephone?: string | null;
};

const dateLiteral = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value) throw new Error("Invalid calendar date (YYYY-MM-DD): " + value);
  return rdf.literal(value, term("xsd", "date"));
};

// Stable within a generated document and distinct across jobs. N3's default
// blank-node counter otherwise changes identical RDF bytes on each materialization.
const metadataNode = (jobId: string, kind: string) =>
  rdf.blankNode(`sodpub_${createHash("sha256").update(jobId).digest("hex")}_${kind}`);

const dcatQuads = (jobId: string, title: string, description: string, options: DcatMetadataOptions) => {
  const languageOptions = normalizeMetadataLanguageOptions(options);
  const primaryLiteral = (value: string) => languageOptions.metadataLanguage ? rdf.literal(value, languageOptions.metadataLanguage) : rdf.literal(value);
  const dataset = resource("dataset", jobId);
  const distribution = resource("distribution", jobId, "/csv");
  const publisher = metadataNode(jobId, "publisher");
  const quads = [
    rdf.quad(dataset, term("rdf", "type"), term("dcat", "Dataset")),
    rdf.quad(dataset, term("dcterms", "title"), primaryLiteral(title)),
    rdf.quad(dataset, term("dcterms", "description"), primaryLiteral(description)),
    rdf.quad(dataset, term("dcterms", "identifier"), rdf.literal(jobId)),
    rdf.quad(dataset, term("dcterms", "publisher"), publisher),
    rdf.quad(publisher, term("rdf", "type"), term("foaf", "Agent")),
    rdf.quad(publisher, term("foaf", "name"), rdf.literal(options.publisher ?? "SODPUB")),
    rdf.quad(dataset, term("dcat", "distribution"), distribution),
    rdf.quad(distribution, term("rdf", "type"), term("dcat", "Distribution")),
    rdf.quad(distribution, term("dcterms", "title"), rdf.literal("Improved CSV distribution")),
    rdf.quad(distribution, term("dcat", "mediaType"), iri("https://www.iana.org/assignments/media-types/text/csv")),
    rdf.quad(distribution, term("dcterms", "format"), iri("http://publications.europa.eu/resource/authority/file-type/CSV")),
    rdf.quad(distribution, term("dcat", "accessURL"), iri(options.distributionUrl ?? "../improved/dataset_improved.csv", true)),
    rdf.quad(distribution, term("dcat", "downloadURL"), iri(options.distributionUrl ?? "../improved/dataset_improved.csv", true))
  ];
  if (options.license) {
    const license = /^https?:\/\//i.test(options.license) ? iri(options.license) : rdf.literal(options.license);
    quads.push(rdf.quad(dataset, term("dcterms", "license"), license), rdf.quad(distribution, term("dcterms", "license"), license));
  }
  for (const extra of normalizeAdditionalDistributions(options.additionalDistributions, options.distributionUrl)) {
    const node = resource('distribution', jobId, '/additional/' + extra.id);
    quads.push(rdf.quad(dataset, term('dcat', 'distribution'), node), rdf.quad(node, term('rdf', 'type'), term('dcat', 'Distribution')),
      rdf.quad(node, term('dcterms', 'title'), rdf.literal(extra.title)), rdf.quad(node, term('dcat', 'accessURL'), iri(extra.url)), rdf.quad(node, term('dcat', 'downloadURL'), iri(extra.url)),
      rdf.quad(node, term('dcat', 'mediaType'), iri('https://www.iana.org/assignments/media-types/' + METADATA_DISTRIBUTION_FORMATS[extra.format])),
      rdf.quad(node, term('dcterms', 'format'), iri('http://publications.europa.eu/resource/authority/file-type/' + extra.format)));
    if (extra.description) quads.push(rdf.quad(node, term('dcterms', 'description'), rdf.literal(extra.description)));
    if (options.license) quads.push(rdf.quad(node, term('dcterms', 'license'), /^https?:\/\//i.test(options.license) ? iri(options.license) : rdf.literal(options.license)));
  }
  if (options.landingPage) quads.push(rdf.quad(dataset, term("dcat", "landingPage"), iri(options.landingPage)));
  for (const keyword of options.keywords ?? []) if (keyword.trim()) quads.push(rdf.quad(dataset, term("dcat", "keyword"), primaryLiteral(keyword)));
  for (const translation of languageOptions.translations ?? []) {
    if (translation.title) quads.push(rdf.quad(dataset, term('dcterms', 'title'), rdf.literal(translation.title, translation.language)));
    if (translation.description) quads.push(rdf.quad(dataset, term('dcterms', 'description'), rdf.literal(translation.description, translation.language)));
    for (const keyword of translation.keywords ?? []) quads.push(rdf.quad(dataset, term('dcat', 'keyword'), rdf.literal(keyword, translation.language)));
  }
  for (const theme of normalizeDataThemes(options.themes ?? [])) quads.push(rdf.quad(dataset, term("dcat", "theme"), iri(DATA_THEME_BASE + theme)));
  if (options.spatialCoverage) {
    const location = metadataNode(jobId, "location");
    quads.push(rdf.quad(dataset, term("dcterms", "spatial"), location), rdf.quad(location, term("rdf", "type"), term("dcterms", "Location")), rdf.quad(location, term("rdfs", "label"), rdf.literal(options.spatialCoverage)));
  }
  if (options.temporalCoverage || options.temporalStart || options.temporalEnd) {
    const period = metadataNode(jobId, "period");
    quads.push(rdf.quad(dataset, term("dcterms", "temporal"), period), rdf.quad(period, term("rdf", "type"), term("dcterms", "PeriodOfTime")));
    if (options.temporalCoverage) quads.push(rdf.quad(period, term("rdfs", "label"), rdf.literal(options.temporalCoverage)));
    if (options.temporalStart) quads.push(rdf.quad(period, term("dcat", "startDate"), dateLiteral(options.temporalStart)));
    if (options.temporalEnd) quads.push(rdf.quad(period, term("dcat", "endDate"), dateLiteral(options.temporalEnd)));
    if (options.temporalStart && options.temporalEnd && options.temporalStart > options.temporalEnd) throw new Error("Temporal start must not follow temporal end");
  }
  if (options.contactPoint || options.contactEmail || options.contactUrl || options.contactTelephone) {
    const contact = metadataNode(jobId, "contact");
    quads.push(rdf.quad(dataset, term("dcat", "contactPoint"), contact), rdf.quad(contact, term("rdf", "type"), term("vcard", "Kind")));
    if (options.contactPoint) quads.push(rdf.quad(contact, term("vcard", "fn"), rdf.literal(options.contactPoint)));
    if (options.contactEmail) {
      const email = options.contactEmail.replace(/^mailto:/i, "");
      if (!/^[^\s@<>:?]+@[^\s@<>:?]+\.[^\s@<>:?]+$/.test(email)) throw new Error("Invalid contact email");
      quads.push(rdf.quad(contact, term("vcard", "hasEmail"), iri("mailto:" + email)));
    }
    if (options.contactUrl) {
      if (!/^https?:\/\//i.test(options.contactUrl)) throw new Error("Contact URL must use HTTP or HTTPS");
      quads.push(rdf.quad(contact, term("vcard", "hasURL"), iri(options.contactUrl)));
    }
    if (options.contactTelephone) {
      if (!/^tel:\+?[0-9().;-]+$/.test(options.contactTelephone)) throw new Error("Contact telephone must be a tel: IRI");
      quads.push(rdf.quad(contact, term("vcard", "hasTelephone"), iri(options.contactTelephone)));
    }
  }
  return quads;
};

export const createDcat = (jobId: string, title: string, description: string, options: DcatMetadataOptions = {}) => serializeTurtle(dcatQuads(jobId, title, description, options));

export const createDcatApDe = (jobId: string, title: string, description: string, options: DcatMetadataOptions = {}) => {
  const identifier = metadataNode(jobId, "identifier");
  return serializeTurtle([
    ...dcatQuads(jobId, title, description, options),
    rdf.quad(resource("dataset", jobId), term("adms", "identifier"), identifier),
    rdf.quad(identifier, term("rdf", "type"), term("adms", "Identifier")),
    rdf.quad(identifier, term("skos", "notation"), rdf.literal(jobId))
  ]);
};
