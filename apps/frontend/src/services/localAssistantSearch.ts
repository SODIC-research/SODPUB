import { Index } from "flexsearch";
import { noLocalHelpAnswer, sodpubAssistantKnowledge } from "../data/sodpubAssistantKnowledge.js";
import type { SodpubKnowledgeEntry } from "../data/sodpubAssistantKnowledge.js";

export type AssistantConfidence = "high" | "medium" | "low";

export type AssistantSearchHit = {
  entry: SodpubKnowledgeEntry;
  score: number;
};

export type AssistantSearchResponse = {
  answer: string;
  confidence: AssistantConfidence;
  hits: AssistantSearchHit[];
  sourceLabel: string;
  fallback: boolean;
};

const normalize = (value: string) => value.toLocaleLowerCase("de-DE").normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
const tokenize = (value: string) => normalize(value).split(/[^a-z0-9äöüß.-]+/i).filter((token) => token.length >= 2);
const entryText = (entry: SodpubKnowledgeEntry) => [
  entry.title,
  entry.category,
  entry.relatedDashboardArea,
  entry.keywords.join(" "),
  entry.questionExamples.join(" "),
  entry.answer
].join(" ");

const index = new Index({ tokenize: "forward", cache: true, resolution: 9 });
const entryById = new Map(sodpubAssistantKnowledge.map((entry) => [entry.id, entry]));

for (const entry of sodpubAssistantKnowledge) {
  index.add(entry.id, entryText(entry));
}

const scoreEntry = (entry: SodpubKnowledgeEntry, query: string) => {
  const queryTerms = tokenize(query);
  const title = normalize(entry.title);
  const category = normalize(entry.category);
  const area = normalize(entry.relatedDashboardArea);
  const keywords = entry.keywords.map(normalize);
  const questions = entry.questionExamples.map(normalize);
  const answer = normalize(entry.answer);
  let score = 0;

  if (title.includes(normalize(query))) score += 12;
  if (questions.some((question) => question.includes(normalize(query)))) score += 10;

  for (const term of queryTerms) {
    if (title.includes(term)) score += 5;
    if (keywords.some((keyword) => keyword.includes(term))) score += 4;
    if (questions.some((question) => question.includes(term))) score += 4;
    if (category.includes(term)) score += 2;
    if (area.includes(term)) score += 2;
    if (answer.includes(term)) score += 1;
  }

  if (entry.importance === "high" && score > 0) score += 1;
  return score;
};

const getFlexIds = (query: string) => {
  const result = index.search(query, { limit: 12, suggest: true });
  return Array.isArray(result) ? result.map(String) : [];
};

const confidenceFor = (hits: AssistantSearchHit[]): AssistantConfidence => {
  if (hits.length === 0) return "low";
  if (hits[0].score >= 12) return "high";
  if (hits[0].score >= 6 || hits.length > 1) return "medium";
  return "low";
};

const composeAnswer = (hits: AssistantSearchHit[], confidence: AssistantConfidence) => {
  if (confidence === "low" || hits.length === 0) return noLocalHelpAnswer;
  if (hits.length === 1 || confidence === "high") return hits[0].entry.answer;
  return hits.slice(0, 3).map((hit) => `${hit.entry.title}: ${hit.entry.answer}`).join("\n");
};

export const searchLocalAssistantKnowledge = (query: string): AssistantSearchResponse => {
  const trimmed = query.trim();
  if (!trimmed) {
    return {
      answer: noLocalHelpAnswer,
      confidence: "low",
      hits: [],
      sourceLabel: "Lokale Hilfe",
      fallback: true
    };
  }

  const flexIds = getFlexIds(trimmed);
  const candidates = new Map<string, SodpubKnowledgeEntry>();
  for (const id of flexIds) {
    const entry = entryById.get(id);
    if (entry) candidates.set(entry.id, entry);
  }
  for (const entry of sodpubAssistantKnowledge) {
    const score = scoreEntry(entry, trimmed);
    if (score > 0) candidates.set(entry.id, entry);
  }

  const hits = Array.from(candidates.values())
    .map((entry) => ({ entry, score: scoreEntry(entry, trimmed) + (flexIds.includes(entry.id) ? 2 : 0) }))
    .filter((hit) => hit.score > 0)
    .sort((left, right) => right.score - left.score)
    .slice(0, 3);

  const confidence = confidenceFor(hits);
  const fallback = confidence === "low";
  return {
    answer: composeAnswer(hits, confidence),
    confidence,
    hits: fallback ? [] : hits,
    sourceLabel: hits[0] ? `Lokale Hilfe: ${hits[0].entry.category} / ${hits[0].entry.relatedDashboardArea}` : "Lokale Hilfe",
    fallback
  };
};

export const assistantQuickActions = [
  "Welche Datei kann ich hochladen?",
  "Warum ist meine CSV ungültig?",
  "Was bedeutet DCAT-AP?",
  "Was passiert im Workflow?",
  "Wie verbessere ich Metadaten?",
  "Was kann ich herunterladen?",
  "Sind meine Daten privat?"
];
