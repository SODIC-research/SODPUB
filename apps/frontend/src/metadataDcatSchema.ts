import { DATA_THEMES, DATA_THEME_BASE } from "../../../packages/core/src/dataThemes.js";

export type FieldStatus = "mandatory" | "recommended" | "optional";
export type FieldType = "langLiteral" | "literal" | "uri" | "dateTime" | "number" | "vocabulary" | "agent" | "contact" | "datasetRef" | "distributionRef" | "dataServiceRef" | "period" | "checksum";
export type ResourceKind = "catalog" | "dataset" | "distribution" | "dataService" | "agent" | "contactPoint";

export type LangLiteral = { value: string; language: string };
export type UriValue = { uri: string; label?: string };
export type PeriodValue = { startDate?: string; endDate?: string };
export type ChecksumValue = { algorithm?: UriValue; checksumValue?: string };
export type FieldValue = string | number | LangLiteral | UriValue | PeriodValue | ChecksumValue;

export type Resource = {
  id: string;
  uri?: string;
  type: ResourceKind;
  label: string;
  fields: Record<string, FieldValue[]>;
};

export type MetadataDraft = {
  metadataVersion: "sodpub-dcat-ap-metadata-dashboard-1.0";
  lastModified: string;
  catalog: Resource;
  datasets: Resource[];
  distributions: Resource[];
  dataServices: Resource[];
  agents: Resource[];
  contactPoints: Resource[];
  records: Resource[];
};

export type FieldConfig = {
  property: string;
  label: string;
  status: FieldStatus;
  min: number;
  max: number | null;
  type: FieldType;
  help: string;
  vocabulary?: keyof typeof vocabularies;
};

export type ValidationIssue = {
  level: "error" | "warning";
  resourceId: string;
  resourceLabel: string;
  property: string;
  message: string;
};

export type ValidationState = {
  valid: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  mandatoryCompleteness: number;
  recommendedCompleteness: number;
  counts: {
    datasets: number;
    distributions: number;
    dataServices: number;
  };
};

export const vocabularies = {
  languages: [
    { uri: "http://publications.europa.eu/resource/authority/language/DEU", label: "German" },
    { uri: "http://publications.europa.eu/resource/authority/language/ENG", label: "English" },
    { uri: "http://publications.europa.eu/resource/authority/language/FRA", label: "French" },
    { uri: "http://publications.europa.eu/resource/authority/language/SPA", label: "Spanish" }
  ],
  themes: DATA_THEMES.map((theme) => ({ uri: DATA_THEME_BASE + theme.code, label: theme.en })),
  frequencies: [
    { uri: "http://publications.europa.eu/resource/authority/frequency/ANNUAL", label: "Annual" },
    { uri: "http://publications.europa.eu/resource/authority/frequency/MONTHLY", label: "Monthly" },
    { uri: "http://publications.europa.eu/resource/authority/frequency/WEEKLY", label: "Weekly" },
    { uri: "http://publications.europa.eu/resource/authority/frequency/DAILY", label: "Daily" },
    { uri: "http://publications.europa.eu/resource/authority/frequency/IRREG", label: "Irregular" }
  ],
  accessRights: [
    { uri: "http://publications.europa.eu/resource/authority/access-right/PUBLIC", label: "Public" },
    { uri: "http://publications.europa.eu/resource/authority/access-right/RESTRICTED", label: "Restricted" },
    { uri: "http://publications.europa.eu/resource/authority/access-right/NON_PUBLIC", label: "Non-public" }
  ],
  formats: [
    { uri: "http://publications.europa.eu/resource/authority/file-type/CSV", label: "CSV" },
    { uri: "http://publications.europa.eu/resource/authority/file-type/JSON", label: "JSON" },
    { uri: "http://publications.europa.eu/resource/authority/file-type/XML", label: "XML" },
    { uri: "http://publications.europa.eu/resource/authority/file-type/RDF_TURTLE", label: "RDF Turtle" },
    { uri: "http://publications.europa.eu/resource/authority/file-type/ZIP", label: "ZIP" }
  ],
  mediaTypes: [
    { uri: "text/csv", label: "text/csv" },
    { uri: "application/json", label: "application/json" },
    { uri: "application/xml", label: "application/xml" },
    { uri: "text/turtle", label: "text/turtle" },
    { uri: "application/zip", label: "application/zip" }
  ],
  licenses: [
    { uri: "https://creativecommons.org/licenses/by/4.0/", label: "CC BY 4.0" },
    { uri: "https://creativecommons.org/publicdomain/zero/1.0/", label: "CC0 1.0" },
    { uri: "https://www.govdata.de/dl-de/by-2-0", label: "Datenlizenz Deutschland Namensnennung 2.0" },
    { uri: "https://www.govdata.de/dl-de/zero-2-0", label: "Datenlizenz Deutschland Zero 2.0" }
  ],
  publisherTypes: [
    { uri: "http://purl.org/adms/publishertype/NonProfitOrganisation", label: "Organisation" },
    { uri: "http://xmlns.com/foaf/0.1/Person", label: "Person" },
    { uri: "http://purl.org/adms/publishertype/NationalAuthority", label: "Public Authority" },
    { uri: "http://purl.org/adms/publishertype/Company", label: "Company" },
    { uri: "http://purl.org/adms/publishertype/Academia-ScientificOrganisation", label: "Research Institution" },
    { uri: "http://purl.org/adms/publishertype/Other", label: "Other" }
  ],
  checksumAlgorithms: [
    { uri: "http://spdx.org/rdf/terms#checksumAlgorithm_sha1", label: "SHA-1" },
    { uri: "http://spdx.org/rdf/terms#checksumAlgorithm_sha256", label: "SHA-256" },
    { uri: "http://spdx.org/rdf/terms#checksumAlgorithm_sha512", label: "SHA-512" }
  ]
};

const f = (property: string, label: string, status: FieldStatus, min: number, max: number | null, type: FieldType, help: string, vocabulary?: keyof typeof vocabularies): FieldConfig => ({
  property,
  label,
  status,
  min,
  max,
  type,
  help,
  vocabulary
});

export const schema: Record<ResourceKind, { label: string; rdfType: string; fields: FieldConfig[] }> = {
  catalog: {
    label: "dcat:Catalog",
    rdfType: "dcat:Catalog",
    fields: [
      f("dct:title", "Title", "mandatory", 1, null, "langLiteral", "Catalog title with language tag."),
      f("dct:description", "Description", "mandatory", 1, null, "langLiteral", "Catalog description with language tag."),
      f("dct:publisher", "Publisher", "mandatory", 1, 1, "agent", "Exactly one publisher agent."),
      f("dcat:dataset", "Datasets", "recommended", 0, null, "datasetRef", "Datasets included in this catalog."),
      f("dcat:service", "Data services", "recommended", 0, null, "dataServiceRef", "Data services included in this catalog."),
      f("dct:spatial", "Spatial coverage", "recommended", 0, null, "uri", "Spatial coverage as URI."),
      f("foaf:homepage", "Homepage", "recommended", 0, 1, "uri", "Catalog homepage URI."),
      f("dct:language", "Language", "recommended", 0, null, "vocabulary", "Catalog language.", "languages"),
      f("dct:license", "License", "recommended", 0, 1, "vocabulary", "Catalog license URI.", "licenses"),
      f("dct:modified", "Modified", "recommended", 0, 1, "dateTime", "Date or date-time of last modification."),
      f("dct:issued", "Issued", "recommended", 0, 1, "dateTime", "Date or date-time of publication."),
      f("dcat:themeTaxonomy", "Theme taxonomy", "recommended", 0, null, "uri", "Theme taxonomy URI."),
      f("dct:rights", "Rights", "optional", 0, 1, "literal", "Rights statement."),
      f("dct:temporal", "Temporal coverage", "optional", 0, null, "period", "Temporal period."),
      f("dcat:record", "Catalog records", "optional", 0, null, "uri", "Catalog record URI.")
    ]
  },
  dataset: {
    label: "dcat:Dataset",
    rdfType: "dcat:Dataset",
    fields: [
      f("dct:title", "Title", "mandatory", 1, null, "langLiteral", "Dataset title with language tag."),
      f("dct:description", "Description", "mandatory", 1, null, "langLiteral", "Dataset description with language tag."),
      f("dcat:contactPoint", "Contact points", "recommended", 0, null, "contact", "Contact point."),
      f("dcat:distribution", "Distributions", "recommended", 0, null, "distributionRef", "Available distributions."),
      f("dct:spatial", "Spatial coverage", "recommended", 0, null, "uri", "Spatial coverage URI."),
      f("dcat:keyword", "Keywords", "recommended", 0, null, "langLiteral", "Keyword with language tag."),
      f("dct:publisher", "Publisher", "recommended", 0, 1, "agent", "Publisher agent."),
      f("dct:temporal", "Temporal coverage", "recommended", 0, null, "period", "Temporal period."),
      f("dcat:theme", "Theme", "recommended", 0, null, "vocabulary", "EU Data Theme.", "themes"),
      f("dct:accessRights", "Access rights", "optional", 0, 1, "vocabulary", "Access rights URI.", "accessRights"),
      f("dct:conformsTo", "Conforms to", "optional", 0, null, "uri", "Standard URI."),
      f("dct:creator", "Creator", "optional", 0, null, "agent", "Creator agent."),
      f("foaf:page", "Page", "optional", 0, null, "uri", "Documentation page URI."),
      f("dct:accrualPeriodicity", "Frequency", "optional", 0, 1, "vocabulary", "Update frequency.", "frequencies"),
      f("dct:identifier", "Identifier", "optional", 0, null, "literal", "Dataset identifier."),
      f("dcat:landingPage", "Landing page", "optional", 0, null, "uri", "Landing page URI."),
      f("dct:language", "Language", "optional", 0, null, "vocabulary", "Dataset language.", "languages"),
      f("dct:modified", "Modified", "optional", 0, 1, "dateTime", "Modification date."),
      f("dct:issued", "Issued", "optional", 0, 1, "dateTime", "Issue date."),
      f("adms:identifier", "ADMS identifier", "optional", 0, null, "literal", "ADMS identifier."),
      f("dct:provenance", "Provenance", "optional", 0, null, "literal", "Provenance statement."),
      f("dcat:version", "Version", "optional", 0, 1, "literal", "Dataset version."),
      f("adms:versionNotes", "Version notes", "optional", 0, null, "langLiteral", "Version notes with language tag.")
    ]
  },
  distribution: {
    label: "dcat:Distribution",
    rdfType: "dcat:Distribution",
    fields: [
      f("dcat:accessURL", "Access URL", "mandatory", 1, null, "uri", "Access URL."),
      f("dct:license", "License", "recommended", 0, 1, "vocabulary", "Distribution license.", "licenses"),
      f("dcat:downloadURL", "Download URL", "recommended", 0, null, "uri", "Download URL."),
      f("dct:format", "Format", "recommended", 0, 1, "vocabulary", "File format URI.", "formats"),
      f("dcat:mediaType", "Media type", "recommended", 0, 1, "vocabulary", "IANA media type.", "mediaTypes"),
      f("dct:title", "Title", "recommended", 0, null, "langLiteral", "Distribution title."),
      f("dct:description", "Description", "recommended", 0, null, "langLiteral", "Distribution description."),
      f("dct:issued", "Issued", "optional", 0, 1, "dateTime", "Issue date."),
      f("dct:modified", "Modified", "optional", 0, 1, "dateTime", "Modified date."),
      f("dcat:byteSize", "Byte size", "optional", 0, 1, "number", "Byte size as number."),
      f("spdx:checksum", "Checksum", "optional", 0, 1, "checksum", "SPDX checksum."),
      f("dct:conformsTo", "Conforms to", "optional", 0, null, "uri", "Standard URI."),
      f("dct:rights", "Rights", "optional", 0, 1, "literal", "Rights statement."),
      f("dcat:accessService", "Access service", "optional", 0, null, "dataServiceRef", "Access service."),
      f("dct:language", "Language", "optional", 0, null, "vocabulary", "Distribution language.", "languages"),
      f("dcat:compressFormat", "Compress format", "optional", 0, 1, "uri", "Compression format URI."),
      f("dcat:packageFormat", "Package format", "optional", 0, 1, "uri", "Package format URI.")
    ]
  },
  dataService: {
    label: "dcat:DataService",
    rdfType: "dcat:DataService",
    fields: [
      f("dcat:endpointURL", "Endpoint URL", "mandatory", 1, null, "uri", "Endpoint URL."),
      f("dct:title", "Title", "mandatory", 1, null, "langLiteral", "Service title."),
      f("dct:conformsTo", "Conforms to", "recommended", 0, null, "uri", "Standard URI."),
      f("dcat:contactPoint", "Contact points", "recommended", 0, null, "contact", "Contact point."),
      f("dcat:endpointDescription", "Endpoint description", "recommended", 0, null, "uri", "Endpoint description URI."),
      f("dcat:keyword", "Keywords", "recommended", 0, null, "langLiteral", "Service keyword."),
      f("dct:publisher", "Publisher", "recommended", 0, 1, "agent", "Publisher agent."),
      f("dcat:servesDataset", "Serves dataset", "recommended", 0, null, "datasetRef", "Dataset served by the service."),
      f("dcat:theme", "Theme", "recommended", 0, null, "vocabulary", "EU Data Theme.", "themes"),
      f("dct:accessRights", "Access rights", "optional", 0, 1, "vocabulary", "Access rights URI.", "accessRights"),
      f("dct:description", "Description", "optional", 0, null, "langLiteral", "Service description."),
      f("foaf:page", "Page", "optional", 0, null, "uri", "Documentation page URI."),
      f("dct:format", "Format", "optional", 0, null, "vocabulary", "Format.", "formats"),
      f("dcat:landingPage", "Landing page", "optional", 0, null, "uri", "Landing page URI."),
      f("dct:license", "License", "optional", 0, 1, "vocabulary", "License URI.", "licenses")
    ]
  },
  agent: {
    label: "foaf:Agent",
    rdfType: "foaf:Agent",
    fields: [
      f("foaf:name", "Name", "mandatory", 1, null, "literal", "Agent name."),
      f("dct:type", "Publisher type", "recommended", 0, 1, "vocabulary", "Publisher type URI.", "publisherTypes")
    ]
  },
  contactPoint: {
    label: "vcard:Kind",
    rdfType: "vcard:Kind",
    fields: [
      f("vcard:fn", "Full name", "recommended", 0, 1, "literal", "Contact display name."),
      f("vcard:hasEmail", "Email", "recommended", 0, 1, "uri", "mailto URI."),
      f("vcard:hasURL", "URL", "optional", 0, 1, "uri", "Contact URL."),
      f("vcard:hasTelephone", "Telephone", "optional", 0, 1, "uri", "Telephone URI."),
      f("vcard:organization-name", "Organization name", "optional", 0, 1, "literal", "Contact organization.")
    ]
  }
};

export const newResource = (type: ResourceKind, label: string): Resource => ({
  id: `${type}-${crypto.randomUUID()}`,
  type,
  label,
  fields: {}
});

export const createInitialDraft = (): MetadataDraft => {
  const agent = newResource("agent", "Publisher");
  const contact = newResource("contactPoint", "Contact point");
  const distribution = newResource("distribution", "Distribution 1");
  const dataset = newResource("dataset", "Dataset 1");
  const service = newResource("dataService", "Data service 1");
  const catalog = newResource("catalog", "Catalog");
  catalog.fields["dct:publisher"] = [{ uri: agent.id, label: agent.label }];
  catalog.fields["dcat:dataset"] = [{ uri: dataset.id, label: dataset.label }];
  dataset.fields["dcat:contactPoint"] = [{ uri: contact.id, label: contact.label }];
  dataset.fields["dcat:distribution"] = [{ uri: distribution.id, label: distribution.label }];
  return {
    metadataVersion: "sodpub-dcat-ap-metadata-dashboard-1.0",
    lastModified: new Date().toISOString(),
    catalog,
    datasets: [dataset],
    distributions: [distribution],
    dataServices: [service],
    agents: [agent],
    contactPoints: [contact],
    records: []
  };
};

const collectionForType = (type: ResourceKind): keyof Pick<MetadataDraft, "datasets" | "distributions" | "dataServices" | "agents" | "contactPoints"> | null => {
  if (type === "dataset") return "datasets";
  if (type === "distribution") return "distributions";
  if (type === "dataService") return "dataServices";
  if (type === "agent") return "agents";
  if (type === "contactPoint") return "contactPoints";
  return null;
};

export const getAllResources = (draft: MetadataDraft): Resource[] => [
  draft.catalog,
  ...draft.datasets,
  ...draft.distributions,
  ...draft.dataServices,
  ...draft.agents,
  ...draft.contactPoints,
  ...draft.records
];

export const getResourceOptions = (draft: MetadataDraft, type: FieldType): UriValue[] => {
  const source = type === "agent"
    ? draft.agents
    : type === "contact"
      ? draft.contactPoints
      : type === "datasetRef"
        ? draft.datasets
        : type === "distributionRef"
          ? draft.distributions
          : type === "dataServiceRef"
            ? draft.dataServices
            : [];
  return source.map((resource) => ({ uri: resource.uri?.trim() || resource.id, label: resource.label }));
};

export const getResourceById = (draft: MetadataDraft, id: string) => getAllResources(draft).find((resource) => resource.id === id);

export const updateResourceInDraft = (draft: MetadataDraft, resource: Resource): MetadataDraft => {
  if (resource.type === "catalog") return touchDraft({ ...draft, catalog: resource });
  const collection = collectionForType(resource.type);
  if (!collection) return touchDraft(draft);
  return touchDraft({
    ...draft,
    [collection]: draft[collection].map((item) => item.id === resource.id ? resource : item)
  });
};

export const addResourceToDraft = (draft: MetadataDraft, type: Exclude<ResourceKind, "catalog">): MetadataDraft => {
  const collection = collectionForType(type);
  if (!collection) return touchDraft(draft);
  const nextIndex = draft[collection].length + 1;
  const label = `${schema[type].label.replace(/^[^:]+:/, "")} ${nextIndex}`;
  const resource = newResource(type, label);
  return touchDraft({ ...draft, [collection]: [...draft[collection], resource] });
};

export const removeResourceFromDraft = (draft: MetadataDraft, resourceId: string): MetadataDraft => {
  const resource = getAllResources(draft).find((item) => item.id === resourceId);
  const collection = resource ? collectionForType(resource.type) : null;
  if (!collection || draft[collection].length <= 1) return touchDraft(draft);
  const nextDraft = {
    ...draft,
    [collection]: draft[collection].filter((item) => item.id !== resourceId)
  };
  for (const item of getAllResources(nextDraft)) {
    item.fields = Object.fromEntries(
      Object.entries(item.fields).map(([property, values]) => [
        property,
        values.filter((value) => !isUriValue(value) || value.uri !== resourceId)
      ])
    );
  }
  return touchDraft(nextDraft);
};

export const touchDraft = (draft: MetadataDraft): MetadataDraft => ({ ...draft, lastModified: new Date().toISOString() });

export const emptyValueForField = (field: FieldConfig, draft?: MetadataDraft): FieldValue => {
  if (field.type === "langLiteral") return { value: "", language: "de" };
  if (field.type === "number") return 0;
  if (field.type === "vocabulary") return field.vocabulary ? { ...vocabularies[field.vocabulary][0] } : { uri: "", label: "" };
  if (field.type === "period") return { startDate: "", endDate: "" };
  if (field.type === "checksum") return { algorithm: vocabularies.checksumAlgorithms[1], checksumValue: "" };
  if (field.type === "agent" || field.type === "contact" || field.type === "datasetRef" || field.type === "distributionRef" || field.type === "dataServiceRef") {
    return draft ? getResourceOptions(draft, field.type)[0] ?? { uri: "", label: "" } : { uri: "", label: "" };
  }
  return "";
};

const isLangLiteral = (value: FieldValue): value is LangLiteral => typeof value === "object" && value !== null && "value" in value && "language" in value;
const isUriValue = (value: FieldValue): value is UriValue => typeof value === "object" && value !== null && "uri" in value;
const isPeriodValue = (value: FieldValue): value is PeriodValue => typeof value === "object" && value !== null && ("startDate" in value || "endDate" in value);
const isChecksumValue = (value: FieldValue): value is ChecksumValue => typeof value === "object" && value !== null && ("algorithm" in value || "checksumValue" in value);
const isAbsoluteUri = (value: string) => /^[a-z][a-z0-9+.-]*:/i.test(value.trim());
const isLocalReference = (value: string) => /^(dataset|distribution|dataService|agent|contactPoint|catalog)-[0-9a-f-]+$/i.test(value.trim());
const isMediaType = (value: string) => /^[a-z0-9.+-]+\/[a-z0-9.+-]+$/i.test(value.trim());
const isDateOrDateTime = (value: string) => /^\d{4}-\d{2}-\d{2}($|T\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:\d{2})?$)/.test(value.trim()) && !Number.isNaN(Date.parse(value.trim().length === 10 ? `${value.trim()}T00:00:00Z` : value.trim()));
const hasText = (value: string | undefined) => typeof value === "string" && value.trim().length > 0;

const isFilledValue = (value: FieldValue | undefined, field: FieldConfig) => {
  if (value === undefined || value === null) return false;
  if (typeof value === "string") return value.trim().length > 0;
  if (typeof value === "number") return Number.isFinite(value);
  if (isLangLiteral(value)) return hasText(value.value) && hasText(value.language);
  if (isUriValue(value)) return hasText(value.uri);
  if (isPeriodValue(value)) return hasText(value.startDate) || hasText(value.endDate);
  if (isChecksumValue(value)) return hasText(value.checksumValue) || Boolean(value.algorithm?.uri);
  return field.type === "literal";
};

const validateFieldValue = (value: FieldValue, field: FieldConfig) => {
  if (!isFilledValue(value, field)) return "Value is empty.";
  if (field.type === "langLiteral") {
    if (!isLangLiteral(value)) return "Expected a language-tagged literal.";
    if (!/^[a-z]{2,3}(-[A-Za-z0-9]+)?$/.test(value.language.trim())) return "Language tag must follow BCP47, for example de or en.";
    return "";
  }
  if (field.type === "uri") {
    const uri = typeof value === "string" ? value : isUriValue(value) ? value.uri : "";
    if (field.property === "vcard:hasEmail" && !uri.startsWith("mailto:")) return "Email must use a mailto: URI.";
    if (field.property === "vcard:hasTelephone" && !uri.startsWith("tel:")) return "Telephone must use a tel: URI.";
    if (!isAbsoluteUri(uri)) return "Value must be an absolute URI.";
    return "";
  }
  if (field.type === "dateTime") {
    if (typeof value !== "string" || !isDateOrDateTime(value)) return "Date must be YYYY-MM-DD or ISO date-time.";
    return "";
  }
  if (field.type === "number") {
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return "Value must be a non-negative number.";
    return "";
  }
  if (field.type === "vocabulary") {
    if (!isUriValue(value)) return "Expected a vocabulary URI.";
    if (!isAbsoluteUri(value.uri) && !isMediaType(value.uri)) return "Vocabulary value must be a URI or valid media type.";
    return "";
  }
  if (field.type === "agent" || field.type === "contact" || field.type === "datasetRef" || field.type === "distributionRef" || field.type === "dataServiceRef") {
    if (!isUriValue(value)) return "Expected a resource reference.";
    if (!isLocalReference(value.uri) && !isAbsoluteUri(value.uri)) return "Reference must be a local resource or absolute URI.";
    return "";
  }
  if (field.type === "period") {
    if (!isPeriodValue(value)) return "Expected a period with start and/or end date.";
    if (hasText(value.startDate) && !isDateOrDateTime(value.startDate ?? "")) return "Start date must be YYYY-MM-DD or ISO date-time.";
    if (hasText(value.endDate) && !isDateOrDateTime(value.endDate ?? "")) return "End date must be YYYY-MM-DD or ISO date-time.";
    if (hasText(value.startDate) && hasText(value.endDate) && Date.parse(value.startDate ?? "") > Date.parse(value.endDate ?? "")) return "Start date must be before end date.";
    return "";
  }
  if (field.type === "checksum") {
    if (!isChecksumValue(value)) return "Expected an SPDX checksum.";
    if (!value.algorithm?.uri || !isAbsoluteUri(value.algorithm.uri)) return "Checksum algorithm must be an SPDX URI.";
    if (!hasText(value.checksumValue)) return "Checksum value is required.";
    return "";
  }
  return "";
};

const issue = (level: ValidationIssue["level"], resource: Resource, property: string, message: string): ValidationIssue => ({
  level,
  resourceId: resource.id,
  resourceLabel: resource.label,
  property,
  message
});

export const validateDraft = (draft: MetadataDraft): ValidationState => {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];
  let mandatoryTotal = 0;
  let mandatoryFilled = 0;
  let recommendedTotal = 0;
  let recommendedFilled = 0;

  for (const resource of getAllResources(draft)) {
    const config = schema[resource.type];
    if (!config) continue;
    for (const field of config.fields) {
      const values = (resource.fields[field.property] ?? []).filter((value) => isFilledValue(value, field));
      if (field.status === "mandatory") mandatoryTotal += field.min || 1;
      if (field.status === "recommended") recommendedTotal += 1;
      if (field.status === "mandatory" && values.length >= field.min) mandatoryFilled += Math.min(values.length, field.min || 1);
      if (field.status === "recommended" && values.length > 0) recommendedFilled += 1;
      if (values.length < field.min) {
        const target = field.status === "mandatory" ? errors : warnings;
        target.push(issue(field.status === "mandatory" ? "error" : "warning", resource, field.property, `${field.label} requires at least ${field.min} value${field.min === 1 ? "" : "s"}.`));
      }
      if (field.max !== null && values.length > field.max) {
        errors.push(issue("error", resource, field.property, `${field.label} allows at most ${field.max} value${field.max === 1 ? "" : "s"}.`));
      }
      for (const value of values) {
        const message = validateFieldValue(value, field);
        if (message) errors.push(issue("error", resource, field.property, `${field.label}: ${message}`));
      }
      if (field.status === "recommended" && values.length === 0) {
        warnings.push(issue("warning", resource, field.property, `${field.label} is recommended for DCAT-AP publication.`));
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    mandatoryCompleteness: mandatoryTotal === 0 ? 1 : mandatoryFilled / mandatoryTotal,
    recommendedCompleteness: recommendedTotal === 0 ? 1 : recommendedFilled / recommendedTotal,
    counts: {
      datasets: draft.datasets.length,
      distributions: draft.distributions.length,
      dataServices: draft.dataServices.length
    }
  };
};

const context = {
  dcat: "http://www.w3.org/ns/dcat#",
  dct: "http://purl.org/dc/terms/",
  foaf: "http://xmlns.com/foaf/0.1/",
  vcard: "http://www.w3.org/2006/vcard/ns#",
  skos: "http://www.w3.org/2004/02/skos/core#",
  adms: "http://www.w3.org/ns/adms#",
  spdx: "http://spdx.org/rdf/terms#",
  xsd: "http://www.w3.org/2001/XMLSchema#"
};

const propertyName = (property: string) => property;
const resourceId = (resource: Resource) => resource.uri?.trim() || `_:${resource.id}`;
const asJsonLdArray = (value: unknown): unknown[] => Array.isArray(value) ? value : value ? [value] : [];

const jsonLdValue = (value: FieldValue, field: FieldConfig): unknown => {
  if (typeof value === "string") {
    if (field.type === "uri") return { "@id": value };
    if (field.type === "dateTime") return { "@value": value, "@type": value.trim().length === 10 ? "xsd:date" : "xsd:dateTime" };
    return value;
  }
  if (typeof value === "number") return value;
  if (isLangLiteral(value)) return { "@value": value.value, "@language": value.language };
  if (isUriValue(value)) return { "@id": isLocalReference(value.uri) ? `_:${value.uri}` : value.uri };
  if (isPeriodValue(value)) {
    const period: Record<string, unknown> = { "@type": "dct:PeriodOfTime" };
    if (value.startDate) period["dcat:startDate"] = { "@value": value.startDate, "@type": value.startDate.length === 10 ? "xsd:date" : "xsd:dateTime" };
    if (value.endDate) period["dcat:endDate"] = { "@value": value.endDate, "@type": value.endDate.length === 10 ? "xsd:date" : "xsd:dateTime" };
    return period;
  }
  if (isChecksumValue(value)) {
    return {
      "@type": "spdx:Checksum",
      "spdx:algorithm": value.algorithm?.uri ? { "@id": value.algorithm.uri } : undefined,
      "spdx:checksumValue": value.checksumValue ?? ""
    };
  }
  return value;
};

export const toJsonLd = (draft: MetadataDraft) => {
  const graph = getAllResources(draft).map((resource) => {
    const config = schema[resource.type];
    const node: Record<string, unknown> = {
      "@id": resourceId(resource),
      "@type": config.rdfType
    };
    for (const field of config.fields) {
      const values = (resource.fields[field.property] ?? []).filter((value) => isFilledValue(value, field)).map((value) => jsonLdValue(value, field));
      if (values.length === 1 && field.max === 1) node[propertyName(field.property)] = values[0];
      if (values.length > 1 || field.max !== 1) node[propertyName(field.property)] = values;
    }
    if (resource.type === "catalog") {
      const existingDatasets = new Set(asJsonLdArray(node["dcat:dataset"]).map((value) => JSON.stringify(value)));
      const linkedDatasets = draft.datasets.map((dataset) => ({ "@id": resourceId(dataset) })).filter((value) => !existingDatasets.has(JSON.stringify(value)));
      node["dcat:dataset"] = [...asJsonLdArray(node["dcat:dataset"]), ...linkedDatasets];
    }
    if (resource.type === "dataset") {
      const existingDistributions = new Set(asJsonLdArray(node["dcat:distribution"]).map((value) => JSON.stringify(value)));
      const linkedDistributions = draft.distributions.map((distribution) => ({ "@id": resourceId(distribution) })).filter((value) => !existingDistributions.has(JSON.stringify(value)));
      node["dcat:distribution"] = [...asJsonLdArray(node["dcat:distribution"]), ...linkedDistributions];
    }
    return Object.fromEntries(Object.entries(node).filter(([, value]) => value !== undefined));
  });
  return { "@context": context, "@graph": graph };
};

const escapeTurtle = (value: string) => value.replace(/\\/g, "\\\\").replace(/"/g, "\\\"");
const turtleSubject = (resource: Resource) => resource.uri?.trim() ? `<${resource.uri.trim()}>` : `_:${resource.id.replace(/[^A-Za-z0-9]/g, "_")}`;
const turtleObject = (value: FieldValue, field: FieldConfig): string => {
  if (typeof value === "number") return `"${value}"^^xsd:decimal`;
  if (typeof value === "string") {
    if (field.type === "uri") return `<${value}>`;
    if (field.type === "dateTime") return `"${escapeTurtle(value)}"^^${value.length === 10 ? "xsd:date" : "xsd:dateTime"}`;
    return `"${escapeTurtle(value)}"`;
  }
  if (isLangLiteral(value)) return `"${escapeTurtle(value.value)}"@${value.language}`;
  if (isUriValue(value)) return isLocalReference(value.uri) ? `_:${value.uri.replace(/[^A-Za-z0-9]/g, "_")}` : `<${value.uri}>`;
  if (isPeriodValue(value)) {
    const start = value.startDate ? ` dcat:startDate "${escapeTurtle(value.startDate)}"^^${value.startDate.length === 10 ? "xsd:date" : "xsd:dateTime"} ;` : "";
    const end = value.endDate ? ` dcat:endDate "${escapeTurtle(value.endDate)}"^^${value.endDate.length === 10 ? "xsd:date" : "xsd:dateTime"} ;` : "";
    return `[ a dct:PeriodOfTime ;${start}${end} ]`;
  }
  if (isChecksumValue(value)) {
    const algorithm = value.algorithm?.uri ? ` spdx:algorithm <${value.algorithm.uri}> ;` : "";
    const checksumValue = value.checksumValue ? ` spdx:checksumValue "${escapeTurtle(value.checksumValue)}" ;` : "";
    return `[ a spdx:Checksum ;${algorithm}${checksumValue} ]`;
  }
  return "\"\"";
};

export const toTurtle = (draft: MetadataDraft) => {
  const prefixes = [
    "@prefix dcat: <http://www.w3.org/ns/dcat#> .",
    "@prefix dct: <http://purl.org/dc/terms/> .",
    "@prefix foaf: <http://xmlns.com/foaf/0.1/> .",
    "@prefix vcard: <http://www.w3.org/2006/vcard/ns#> .",
    "@prefix adms: <http://www.w3.org/ns/adms#> .",
    "@prefix spdx: <http://spdx.org/rdf/terms#> .",
    "@prefix xsd: <http://www.w3.org/2001/XMLSchema#> ."
  ];
  const nodes = getAllResources(draft).map((resource) => {
    const config = schema[resource.type];
    const triples = [`a ${config.rdfType}`];
    for (const field of config.fields) {
      const values = (resource.fields[field.property] ?? []).filter((value) => isFilledValue(value, field));
      for (const value of values) triples.push(`${field.property} ${turtleObject(value, field)}`);
    }
    if (resource.type === "catalog") {
      for (const dataset of draft.datasets) triples.push(`dcat:dataset ${turtleSubject(dataset)}`);
    }
    if (resource.type === "dataset") {
      for (const distribution of draft.distributions) triples.push(`dcat:distribution ${turtleSubject(distribution)}`);
    }
    return `${turtleSubject(resource)}\n  ${triples.join(" ;\n  ")} .`;
  });
  return `${prefixes.join("\n")}\n\n${nodes.join("\n\n")}\n`;
};

export const normalizeImportedDraft = (value: unknown): MetadataDraft | null => {
  if (typeof value !== "object" || value === null) return null;
  const draft = value as Partial<MetadataDraft>;
  if (!draft.catalog || !Array.isArray(draft.datasets) || !Array.isArray(draft.distributions) || !Array.isArray(draft.dataServices)) return null;
  return touchDraft({
    metadataVersion: "sodpub-dcat-ap-metadata-dashboard-1.0",
    lastModified: typeof draft.lastModified === "string" ? draft.lastModified : new Date().toISOString(),
    catalog: draft.catalog,
    datasets: draft.datasets,
    distributions: draft.distributions,
    dataServices: draft.dataServices,
    agents: Array.isArray(draft.agents) ? draft.agents : [],
    contactPoints: Array.isArray(draft.contactPoints) ? draft.contactPoints : [],
    records: Array.isArray(draft.records) ? draft.records : []
  });
};
