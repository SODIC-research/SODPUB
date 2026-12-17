// Browser-safe vocabulary shared by RDF generation and the publication editor.
// Codes match the locked GovData data-theme snapshot (vocab-7.rdf).
// Labels are UI translations; this module never changes the official RDF vocabulary.
export const DATA_THEME_BASE = "http://publications.europa.eu/resource/authority/data-theme/";
export const DATA_THEMES = [
  { code: "AGRI", de: "Landwirtschaft, Fischerei, Forstwirtschaft und Nahrungsmittel", en: "Agriculture, fisheries, forestry and food" },
  { code: "ECON", de: "Wirtschaft und Finanzen", en: "Economy and finance" },
  { code: "EDUC", de: "Bildung, Kultur und Sport", en: "Education, culture and sport" },
  { code: "ENER", de: "Energie", en: "Energy" },
  { code: "ENVI", de: "Umwelt", en: "Environment" },
  { code: "GOVE", de: "Regierung und öffentlicher Sektor", en: "Government and public sector" },
  { code: "HEAL", de: "Gesundheit", en: "Health" },
  { code: "INTR", de: "Internationale Themen", en: "International issues" },
  { code: "JUST", de: "Justiz, Rechtssystem und öffentliche Sicherheit", en: "Justice, legal system and public safety" },
  { code: "REGI", de: "Regionen und Städte", en: "Regions and cities" },
  { code: "SOCI", de: "Bevölkerung und Gesellschaft", en: "Population and society" },
  { code: "TECH", de: "Wissenschaft und Technologie", en: "Science and technology" },
  { code: "TRAN", de: "Verkehr", en: "Transport" },
  { code: "OP_DATPRO", de: "Vorläufige Daten", en: "Provisional data" }
] as const;
export type DataThemeCode = typeof DATA_THEMES[number]["code"];

// Accept codes and exact official HTTP/HTTPS identifiers, never arbitrary URLs
// or an already double-encoded identifier. Invalid saved values remain visible in the UI.
export const dataThemeCode = (value: string): DataThemeCode | null => {
  const trimmed = value.trim();
  const match = /^https?:\/\/publications\.europa\.eu\/resource\/authority\/data-theme\/([A-Za-z_]+)$/.exec(trimmed);
  const code = (match?.[1] ?? trimmed).toUpperCase();
  return DATA_THEMES.find((theme) => theme.code === code)?.code ?? null;
};

export const normalizeDataThemes = (values: readonly string[]): DataThemeCode[] => [...new Set(values.map((value) => {
  const code = dataThemeCode(value);
  if (!code) throw new Error('Invalid EU data theme: "' + value + '". Choose a supported theme code (e.g. TRAN) or its official data-theme URI.');
  return code;
}))];
