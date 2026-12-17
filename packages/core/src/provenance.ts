import { ChangeSuggestion, RunLogEntry } from "./types.js";
import { rdf, resource, serializeTurtle, term } from "./rdf.js";

export const createRunLog = (steps: RunLogEntry[]) => ({ generatedAt: new Date().toISOString(), engine: "sodpub-local-orchestrator", steps });

export const createProvO = (jobId: string, acceptedChanges: ChangeSuggestion[]) => {
  const run = resource("run", jobId);
  const original = resource("entity", jobId, "/original-csv");
  const improved = resource("entity", jobId, "/improved-csv");
  const agent = resource("agent", "sodpub");
  const quads = [
    rdf.quad(agent, term("rdf", "type"), term("prov", "SoftwareAgent")),
    rdf.quad(agent, term("rdfs", "label"), rdf.literal("SODPUB")),
    rdf.quad(original, term("rdf", "type"), term("prov", "Entity")),
    rdf.quad(original, term("rdfs", "label"), rdf.literal("Original CSV dataset")),
    rdf.quad(run, term("rdf", "type"), term("prov", "Activity")),
    rdf.quad(run, term("rdfs", "label"), rdf.literal("SODPUB CSV improvement workflow")),
    rdf.quad(run, term("prov", "used"), original),
    rdf.quad(run, term("prov", "wasAssociatedWith"), agent),
    rdf.quad(run, term("prov", "endedAtTime"), rdf.literal(new Date().toISOString(), term("xsd", "dateTime"))),
    rdf.quad(improved, term("rdf", "type"), term("prov", "Entity")),
    rdf.quad(improved, term("rdfs", "label"), rdf.literal("Improved CSV dataset")),
    rdf.quad(improved, term("prov", "wasGeneratedBy"), run),
    rdf.quad(improved, term("prov", "wasDerivedFrom"), original)
  ];
  const ids = new Set<string>();
  for (const change of acceptedChanges.filter((item) => item.accepted && item.oldValue !== item.newValue)) {
    if (ids.has(change.id)) throw new Error("Duplicate provenance change ID: " + change.id);
    ids.add(change.id);
    const entity = resource("change", jobId, "/" + encodeURIComponent(change.id));
    const source = resource("source-value", jobId, "/" + encodeURIComponent(change.id));
    const sequence = rdf.blankNode();
    quads.push(
      rdf.quad(entity, term("rdf", "type"), term("prov", "Entity")),
      rdf.quad(entity, term("prov", "wasGeneratedBy"), run),
      rdf.quad(entity, term("prov", "wasDerivedFrom"), source),
      rdf.quad(entity, term("sodpub", "suggestionId"), rdf.literal(change.id)),
      rdf.quad(entity, term("sodpub", "columnKey"), rdf.literal(change.column)),
      rdf.quad(entity, term("sodpub", "columnTitle"), rdf.literal(change.columnTitle ?? change.column)),
      rdf.quad(entity, term("sodpub", "targetKind"), rdf.literal(change.rowIndex === null ? "header" : "cell")),
      rdf.quad(entity, term("sodpub", "oldValue"), rdf.literal(change.oldValue)),
      rdf.quad(entity, term("sodpub", "newValue"), rdf.literal(change.newValue)),
      rdf.quad(entity, term("prov", "value"), rdf.literal(change.newValue)),
      rdf.quad(source, term("rdf", "type"), term("prov", "Entity")),
      rdf.quad(source, term("prov", "wasDerivedFrom"), original),
      rdf.quad(source, term("prov", "value"), rdf.literal(change.oldValue)),
      rdf.quad(entity, term("sodpub", "ruleSequence"), sequence),
      rdf.quad(sequence, term("rdf", "type"), term("rdf", "Seq"))
    );
    if (change.columnIndex !== undefined) quads.push(rdf.quad(entity, term("sodpub", "columnIndex"), rdf.literal(String(change.columnIndex), term("xsd", "integer"))));
    if (change.rowIndex !== null) quads.push(rdf.quad(entity, term("sodpub", "rowIndex"), rdf.literal(String(change.rowIndex), term("xsd", "integer"))));
    if (change.rationale) quads.push(rdf.quad(entity, term("sodpub", "rationale"), rdf.literal(change.rationale)));
    if (!Number.isFinite(change.confidence) || change.confidence < 0 || change.confidence > 1) throw new Error("Invalid provenance confidence: " + change.id);
    quads.push(rdf.quad(entity, term("sodpub", "confidence"), rdf.literal(String(change.confidence), term("xsd", "double"))));
    for (const [index, rule] of (change.rules?.length ? change.rules : [change.rule]).entries()) {
      const plan = resource("rule", rule);
      quads.push(rdf.quad(entity, term("sodpub", "appliedRule"), plan), rdf.quad(sequence, term("rdf", "_" + (index + 1)), plan), rdf.quad(plan, term("rdf", "type"), term("prov", "Plan")), rdf.quad(plan, term("dcterms", "identifier"), rdf.literal(rule)));
    }
  }
  return serializeTurtle(quads);
};
