import type { ColumnProfile, CsvDatatype, DatasetProfile } from './types.js';

export const SEMANTIC_MAPPING_VERSION = 'sodpub-semantic-mapping-2';
export const SEMANTIC_CATALOG_VERSION = 'sodpub-column-properties-1';

// Curated property subset, not an ontology reasoner. Sources and scope are recorded
// in docs/architecture/semantic-mapping-review.md. No remote vocabulary lookup.
export type SemanticTermId = 'dcterms:identifier' | 'dcterms:title' | 'schema:name' | 'dcterms:description' | 'dcterms:date' | 'schema:startDate' | 'schema:endDate' | 'schema:postalCode' | 'schema:latitude' | 'schema:longitude';
export type SemanticTerm = {
  id: SemanticTermId; iri: string; de: string; en: string;
  aliases: string[]; datatypes: CsvDatatype[];
  context: { de: string; en: string };
  range?: [number, number];
};
const textTypes: CsvDatatype[] = ['string', 'integer'];
export const SEMANTIC_TERMS: SemanticTerm[] = [
  { id: 'dcterms:identifier', iri: 'http://purl.org/dc/terms/identifier', de: 'Kennung', en: 'Identifier', aliases: ['id', 'identifier', 'uuid', 'kennung', 'schluessel', 'schlussel', 'key', 'ags'], datatypes: textTypes,
    context: { de: 'Kennung der durch die Zeile beschriebenen Ressource; keine automatische Primärschlüssel-Festlegung.', en: 'Identifier of the resource described by the row; does not declare a primary key.' } },
  { id: 'dcterms:title', iri: 'http://purl.org/dc/terms/title', de: 'Titel', en: 'Title', aliases: ['title', 'titel', 'bezeichnung'], datatypes: ['string'],
    context: { de: 'Titel der durch die Zeile beschriebenen Ressource.', en: 'Title of the resource described by the row.' } },
  { id: 'schema:name', iri: 'https://schema.org/name', de: 'Name', en: 'Name', aliases: ['name', 'display name', 'bezeichnung'], datatypes: ['string'],
    context: { de: 'Name des durch die Zeile beschriebenen Gegenstands oder Wesens.', en: 'Name of the thing described by the row.' } },
  { id: 'dcterms:description', iri: 'http://purl.org/dc/terms/description', de: 'Beschreibung', en: 'Description', aliases: ['description', 'beschreibung', 'notes'], datatypes: ['string'],
    context: { de: 'Beschreibung der durch die Zeile beschriebenen Ressource.', en: 'Description of the resource described by the row.' } },
  { id: 'dcterms:date', iri: 'http://purl.org/dc/terms/date', de: 'Datum', en: 'Date', aliases: ['date', 'datum'], datatypes: ['date'],
    context: { de: 'Datum eines Ereignisses im Lebenszyklus der Ressource; die fachliche Bedeutung prüfen.', en: 'Date of an event in the resource lifecycle; verify the domain meaning.' } },
  { id: 'schema:startDate', iri: 'https://schema.org/startDate', de: 'Startdatum', en: 'Start date', aliases: ['start date', 'startdatum', 'beginn'], datatypes: ['date'],
    context: { de: 'Beginn z. B. eines Ereignisses oder Zeitraums; muss zum Zeilenbezug passen.', en: 'Start of an event or period, for example; must match the row subject.' } },
  { id: 'schema:endDate', iri: 'https://schema.org/endDate', de: 'Enddatum', en: 'End date', aliases: ['end date', 'enddatum', 'ende'], datatypes: ['date'],
    context: { de: 'Ende z. B. eines Ereignisses oder Zeitraums; muss zum Zeilenbezug passen.', en: 'End of an event or period, for example; must match the row subject.' } },
  { id: 'schema:postalCode', iri: 'https://schema.org/postalCode', de: 'Postleitzahl', en: 'Postal code', aliases: ['postal code', 'postcode', 'postleitzahl', 'plz', 'zip code'], datatypes: ['string'],
    context: { de: 'Postleitzahl einer Adresse. Führende Nullen müssen erhalten bleiben; die Zeile muss eine Adresse beschreiben.', en: 'Postal code of an address. Preserve leading zeros; the row must describe an address.' } },
  { id: 'schema:latitude', iri: 'https://schema.org/latitude', de: 'Breitengrad', en: 'Latitude', aliases: ['latitude', 'lat', 'breitengrad'], datatypes: ['integer', 'decimal'], range: [-90, 90],
    context: { de: 'Breitengrad eines Ortes in Dezimalgrad (WGS 84). Koordinatensystem und Zeilenbezug müssen fachlich bestätigt werden.', en: 'Latitude of a place in decimal degrees (WGS 84). Confirm the coordinate system and row subject.' } },
  { id: 'schema:longitude', iri: 'https://schema.org/longitude', de: 'Längengrad', en: 'Longitude', aliases: ['longitude', 'lon', 'lng', 'laengengrad', 'langengrad'], datatypes: ['integer', 'decimal'], range: [-180, 180],
    context: { de: 'Längengrad eines Ortes in Dezimalgrad (WGS 84). Koordinatensystem und Zeilenbezug müssen fachlich bestätigt werden.', en: 'Longitude of a place in decimal degrees (WGS 84). Confirm the coordinate system and row subject.' } }
];

const normalizeLabel = (value: string) => value.replace(/([a-z])([A-Z])/g, '$1 $2').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export function semanticTermCompatible(term: SemanticTerm, column: ColumnProfile, values: string[] = column.examples) {
  if (!column.nonEmptyCount || !term.datatypes.includes(column.datatype)) return false;
  const present = values.filter((value) => !['', 'na', 'n/a', 'null', 'undefined', '-'].includes(value.trim().toLowerCase())).map((value) => value.trim());
  if (column.datatype === 'date') return present.every((value) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !value.startsWith('0000-') && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value);
  if (!term.range) return true;
  const [min, max] = term.range;
  return present.every((value) => /^[-+]?\d+(?:\.\d+)?$/.test(value) && Number(value) >= min && Number(value) <= max);
}

export function createSemanticMappingSuggestions(profile: DatasetProfile, rows?: Record<string, string>[]) {
  return {
    schemaVersion: SEMANTIC_MAPPING_VERSION,
    catalogVersion: SEMANTIC_CATALOG_VERSION,
    catalog: SEMANTIC_TERMS,
    generatedAt: new Date().toISOString(),
    reviewPolicy: 'Every assignment requires explicit human review. Rule matches are not calibrated probabilities or proof of domain correctness.',
    mappings: profile.columns.map((column, columnIndex) => {
      const label = normalizeLabel(column.sourceName ?? column.name);
      const values = rows?.map((row) => row[column.name]);
      const eligible = SEMANTIC_TERMS.filter((term) => semanticTermCompatible(term, column, values));
      const candidates = eligible.flatMap((term) => {
        const exact = term.aliases.some((alias) => label === alias);
        const token = term.aliases.some((alias) => alias.length > 1 && (` ${label} `).includes(` ${alias} `));
        return exact || token ? [{ termId: term.id, predicate: term.iri, match: exact ? 'exact-label' as const : 'label-token' as const }] : [];
      }).sort((a, b) => Number(b.match === 'exact-label') - Number(a.match === 'exact-label') || a.termId.localeCompare(b.termId, 'en'));
      return { columnIndex, column: column.name, sourceName: column.sourceName ?? column.name, inferredDatatype: column.datatype,
        candidates, eligibleTermIds: eligible.map((term) => term.id),
        candidatePredicate: candidates.length === 1 ? candidates[0].termId : null,
        status: candidates.length === 0 ? 'unmapped' : candidates.length === 1 ? 'suggested' : 'ambiguous',
        reviewRequired: true };
    })
  };
}

export type SemanticMappingDecision = { columnIndex: number; decision: 'pending' | 'rejected' | 'accepted'; termId: string | null };
export function validateSemanticMappingDecisions(input: unknown, suggestions: ReturnType<typeof createSemanticMappingSuggestions>): SemanticMappingDecision[] {
  if (!Array.isArray(input) || input.length !== suggestions.mappings.length) throw new Error('One decision per column is required.');
  const seen = new Set<number>();
  const decisions = input.map((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item) || !Number.isInteger(item.columnIndex) || seen.has(item.columnIndex)) throw new Error('Invalid or duplicate column index.');
    const column = suggestions.mappings[item.columnIndex];
    if (!column || !['pending', 'rejected', 'accepted'].includes(item.decision)) throw new Error('Invalid column decision.');
    seen.add(item.columnIndex);
    if (item.decision === 'accepted') {
      if (typeof item.termId !== 'string' || !column.eligibleTermIds.includes(item.termId)) throw new Error('Property is unknown or incompatible with column ' + item.columnIndex);
    } else if (item.termId !== null) throw new Error('Unaccepted columns must not have a property.');
    return { columnIndex: item.columnIndex as number, decision: item.decision as SemanticMappingDecision['decision'], termId: item.termId as string | null };
  });
  return decisions.sort((a, b) => a.columnIndex - b.columnIndex);
}
