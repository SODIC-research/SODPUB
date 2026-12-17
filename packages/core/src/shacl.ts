import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { writeArtifactFile as writeFile } from './pipeline/artifactWrites.js';
import { createRequire } from "node:module";
import path from "node:path";
import { Store, type Term } from "n3";
import SHACLValidator from "rdf-validate-shacl";
import { parseTurtle, rdf, resource, serializeTurtle, term } from "./rdf.js";
import { safeJsonWrite } from "./fs.js";
import type { ValidationResult } from "./types.js";

const require = createRequire(import.meta.url);
const engine = { name: "rdf-validate-shacl", version: (require("rdf-validate-shacl/package.json") as { version: string }).version };
export const shaclProfile = "sodpub-dcat-core-1";
export const sha256 = (text: string) => createHash("sha256").update(text, "utf8").digest("hex");
const shapeNode = rdf.namedNode("https://example.org/sodpub/shapes/DatasetShape");
const describeTerm = (value: Term | undefined) => value ? {
  termType: value.termType, value: value.value,
  ...(value.termType === "Literal" ? { language: value.language, datatype: value.datatype.value } : {})
} : null;

/** Two independent data graphs are checked; one artifact cannot fill gaps in the other. */
export const validateDcatMetadata = async (input: { jobId: string; dcat: string; dcatApDe: string; shapesTurtle?: string }) => {
  const sourceShapes = input.shapesTurtle ?? await readFile(new URL("../../../infra/shacl/dcat-dataset-shapes.ttl", import.meta.url), "utf8");
  const shapes = parseTurtle(sourceShapes);
  if (!shapes.has(rdf.quad(shapeNode, term("rdf", "type"), term("sh", "NodeShape")))) throw new Error("Missing SODPUB DatasetShape in SHACL profile");
  // An explicit target prevents an empty or incorrectly typed dataset from passing vacuously.
  shapes.add(rdf.quad(shapeNode, term("sh", "targetNode"), resource("dataset", input.jobId)));
  const shapesTurtle = serializeTurtle(shapes);
  const report = new Store();
  const reportNode = resource("validation", input.jobId, "/shacl");
  report.add(rdf.quad(reportNode, term("rdf", "type"), term("sh", "ValidationReport")));
  const sources = [
    { path: "metadata/dcat.ttl", content: input.dcat },
    { path: "metadata/dcat-ap-de.ttl", content: input.dcatApDe }
  ];
  const artifacts = [];
  const results = [];
  for (const [index, source] of sources.entries()) {
    const baseIRI = "https://example.org/sodpub/package/" + encodeURIComponent(input.jobId) + "/" + source.path;
    const data = parseTurtle(source.content, baseIRI);
    // No importGraph callback: remote owl:imports cannot cause network-dependent validation.
    const validation = await new SHACLValidator(shapes).validate(data);
    const graph = parseTurtle(serializeTurtle(validation.dataset), baseIRI, "report" + index + "_");
    const root = graph.getQuads(null, term("rdf", "type"), term("sh", "ValidationReport"), null)[0]?.subject;
    if (!root) throw new Error("SHACL engine did not return a validation report");
    for (const quad of graph) if (!quad.subject.equals(root)) report.add(quad);
    for (const link of graph.getQuads(root, term("sh", "result"), null, null)) {
      const resultNode = link.object;
      if (resultNode.termType !== "BlankNode" && resultNode.termType !== "NamedNode") throw new Error("Invalid SHACL result node");
      const object = (property: string) => graph.getQuads(resultNode, term("sh", property), null, null)[0]?.object;
      report.add(rdf.quad(reportNode, term("sh", "result"), resultNode));
      report.add(rdf.quad(resultNode, term("dcterms", "source"), rdf.namedNode(baseIRI)));
      const severityIri = object("resultSeverity")?.value ?? term("sh", "Violation").value;
      const severity = severityIri === term("sh", "Warning").value ? "warning" as const : severityIri === term("sh", "Info").value ? "info" as const : "violation" as const;
      results.push({
        artifact: source.path, severity, severityIri,
        focusNode: describeTerm(object("focusNode")), path: describeTerm(object("resultPath")),
        value: describeTerm(object("value")), sourceShape: describeTerm(object("sourceShape")),
        sourceConstraintComponent: object("sourceConstraintComponent")?.value ?? null,
        messages: graph.getQuads(resultNode, term("sh", "resultMessage"), null, null).map((q) => describeTerm(q.object))
      });
    }
    artifacts.push({ path: source.path, baseIRI, sha256: sha256(source.content), quadCount: data.size, conforms: validation.conforms });
  }
  const conforms = artifacts.every((artifact) => artifact.conforms);
  report.add(rdf.quad(reportNode, term("sh", "conforms"), rdf.literal(String(conforms), term("xsd", "boolean"))));
  const summary = {
    schemaVersion: "sodpub-shacl-validation-1", status: "completed" as const,
    generatedAt: new Date().toISOString(), engine, profile: shaclProfile, conforms,
    shapes: { artifact: "validation/shacl-shapes.ttl", sha256: sha256(shapesTurtle), sourceSha256: sha256(sourceShapes) },
    artifacts, results,
    limitations: [
      "Checks only the versioned SODPUB DCAT core shapes; not full CSVW, DCAT-AP.de, FAIR or domain conformance.",
      "IRIs are checked structurally; download links are not fetched and external vocabularies are not dereferenced.",
      "Validation is a snapshot of the listed file hashes; later metadata changes require revalidation."
    ]
  };
  return { summary, reportTurtle: serializeTurtle(report), shapesTurtle };
};

export type SemanticValidation = Awaited<ReturnType<typeof validateDcatMetadata>>;

export const attachSemanticValidation = (csv: ValidationResult, validation: SemanticValidation): ValidationResult => ({
  ...csv, shaclConformant: validation.summary.conforms,
  semanticValidation: { status: "completed", profile: shaclProfile, conforms: validation.summary.conforms, report: "validation/shacl-validation.json" },
  issues: [...csv.issues.filter((issue) => issue.source !== "shacl"), ...validation.summary.results.map((result) => ({
    source: "shacl" as const, severity: result.severity,
    message: result.messages.map((message) => message?.value ?? "").join("; ") || "SHACL constraint not satisfied",
    path: result.path?.value, focusNode: result.focusNode?.value, artifact: result.artifact,
    sourceConstraintComponent: result.sourceConstraintComponent ?? undefined
  }))]
});

export const writeSemanticValidation = async (validationDir: string, validation: SemanticValidation) => {
  await writeFile(path.join(validationDir, "shacl-report.ttl"), validation.reportTurtle, "utf8");
  await writeFile(path.join(validationDir, "shacl-shapes.ttl"), validation.shapesTurtle, "utf8");
  await safeJsonWrite(path.join(validationDir, "shacl-validation.json"), validation.summary);
};

/** Re-execute the packaged shapes against the exact, recorded metadata bytes. */
export const revalidateSemanticPackage = async (jobDir: string) => {
  const manifest = JSON.parse(await readFile(path.join(jobDir, "manifest.json"), "utf8")) as { job?: { jobId?: string } };
  if (!manifest.job?.jobId) throw new Error("Package manifest has no job ID");
  const recorded = JSON.parse(await readFile(path.join(jobDir, "validation", "shacl-validation.json"), "utf8")) as SemanticValidation["summary"];
  if (recorded.profile !== shaclProfile || recorded.status !== "completed") throw new Error("Unsupported or incomplete SHACL snapshot");
  if (recorded.engine.name !== engine.name || recorded.engine.version !== engine.version) throw new Error("SHACL engine differs from the recorded version; use the recorded dependency lockfile");
  const shapesTurtle = await readFile(path.join(jobDir, "validation", "shacl-shapes.ttl"), "utf8");
  if (sha256(shapesTurtle) !== recorded.shapes.sha256) throw new Error("SHACL shapes hash mismatch");
  const contents = [];
  for (const artifact of ["metadata/dcat.ttl", "metadata/dcat-ap-de.ttl"]) {
    const content = await readFile(path.join(jobDir, artifact), "utf8");
    if (sha256(content) !== recorded.artifacts.find((item) => item.path === artifact)?.sha256) throw new Error("SHACL metadata hash mismatch: " + artifact);
    contents.push(content);
  }
  const validation = await validateDcatMetadata({ jobId: manifest.job.jobId, dcat: contents[0], dcatApDe: contents[1], shapesTurtle });
  if (recorded.conforms !== validation.summary.conforms) throw new Error("Replayed SHACL conformance differs from the recorded result");
  return { ...validation.summary, shapes: recorded.shapes, inputHashesVerified: true, recordedShapesSha256: recorded.shapes.sha256 };
};
