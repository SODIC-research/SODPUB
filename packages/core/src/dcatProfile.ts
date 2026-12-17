import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { Store } from "n3";
import type { Quad, Term } from "@rdfjs/types";
import { RdfXmlParser } from "rdfxml-streaming-parser";
import SHACLValidator from "rdf-validate-shacl";
import { parseTurtle, rdf, resource, serializeTurtle, term } from "./rdf.js";

const require = createRequire(import.meta.url);
const engine = { name: "rdf-validate-shacl", version: (require("rdf-validate-shacl/package.json") as { version: string }).version };
const hash = (bytes: Uint8Array | string) => createHash("sha256").update(bytes).digest("hex");
const importsPredicate = rdf.namedNode("http://www.w3.org/2002/07/owl#imports");
const lockUrl = new URL("../../../infra/shacl/dcat-ap-de-3.0.lock.json", import.meta.url);
type ProfileFile = { file: string; role: "shapes" | "imports" | "vocabulary" | "notice"; url: string; baseIRI: string; format: string; sha256: string };
type ProfileLock = { schemaVersion: string; profile: string; upstreamProfile: string; capturedAt: string; upstream: Record<string, string>; engine: typeof engine; importPolicy: string; files: ProfileFile[] };
/** Original source bytes are sufficient for assessment preservation; graph instances stay local. */
export type DcatProfileSources = { lock: ProfileLock; lockBytes: Buffer; lockSha256: string; sourceBytes: Map<string, Buffer> };
export type DcatProfileSourcePayload = {
  schemaVersion: 'sodpub-dcat-profile-sources-1'; lockBytes: Uint8Array; lockSha256: string;
  files: Array<{ file: string; bytes: Uint8Array }>;
};
export type DcatProfile = Awaited<ReturnType<typeof loadDcatProfile>>;

const describeTerm = (value: Term | null) => value ? { termType: value.termType, value: value.value, ...(value.termType === "Literal" ? { language: value.language, datatype: value.datatype.value } : {}) } : null;

const parseProfileFile = async (bytes: Buffer, file: ProfileFile, index: number) => {
  const content = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  if (file.format === "text/turtle") return parseTurtle(content, file.baseIRI, "file" + index + "_");
  if (file.format !== "application/rdf+xml") throw new Error("Unsupported profile RDF format: " + file.format);
  const parser = new RdfXmlParser({ baseIRI: file.baseIRI });
  const quads = await new Promise<Quad[]>((resolve, reject) => {
    const collected: Quad[] = [];
    parser.on("data", (quad: Quad) => collected.push(quad)).on("error", reject).on("end", () => resolve(collected));
    parser.end(content);
  });
  // Separate blank-node scopes even if XML files reuse rdf:nodeID values.
  return parseTurtle(serializeTurtle(quads), file.baseIRI, "file" + index + "_");
};

/** Read only the locked original bytes, without constructing RDF graphs in the caller. */
export const readDcatProfileSources = async (directory: string): Promise<DcatProfileSources> => {
  const lockBytes = await readFile(lockUrl);
  const lock = JSON.parse(lockBytes.toString("utf8")) as ProfileLock;
  if (lock.engine.name !== engine.name || lock.engine.version !== engine.version) throw new Error("DCAT profile requires its locked SHACL engine version");
  const sourceBytes = new Map<string, Buffer>();
  for (const file of lock.files) {
    if (path.basename(file.file) !== file.file || file.file === "." || file.file === "..") throw new Error("Invalid profile filename");
    const bytes = await readFile(path.join(directory, file.file));
    if (hash(bytes) !== file.sha256) throw new Error("DCAT profile hash mismatch: " + file.file);
    sourceBytes.set(file.file, bytes);
  }
  return { lock, lockBytes, lockSha256: hash(lockBytes), sourceBytes };
};

const parseDcatProfileSources = async (sources: DcatProfileSources) => {
  const { lock, lockBytes, lockSha256, sourceBytes } = sources;
  const shapes = new Store();
  const context = new Store();
  const requiredImports: string[] = [];
  for (const [index, file] of lock.files.entries()) {
    const bytes = sourceBytes.get(file.file);
    if (!bytes) throw new Error("Missing locked profile source: " + file.file);
    if (file.role === "notice") continue;
    const graph = await parseProfileFile(bytes, file, index);
    if (file.role === "imports") requiredImports.push(...graph.getQuads(null, importsPredicate, null, null).map((q) => q.object.value));
    else if (file.role === "shapes") shapes.addQuads([...graph]);
    else context.addQuads([...graph]);
  }
  for (const imported of requiredImports) if (!lock.files.some((file) => file.role === "vocabulary" && file.baseIRI === imported)) throw new Error("Unresolved official profile import: " + imported);
  if (requiredImports.length !== 16 || shapes.size === 0) throw new Error("Incomplete official DCAT profile");
  // Official constraints are SHACL Core; refuse an unnoticed future executable extension.
  for (const predicate of ["sparql", "js", "rule", "target"]) if (shapes.countQuads(null, term("sh", predicate), null, null)) throw new Error("Unsupported SHACL extension: " + predicate);
  if (shapes.countQuads(null, importsPredicate, null, null)) throw new Error("Shape imports must be listed in the profile lock");
  return { lock, lockBytes, lockSha256, shapes, context, sourceBytes };
};

/** Loads only the exact checked-in lock; missing or changed assets fail closed. */
export const loadDcatProfile = async (directory: string) => parseDcatProfileSources(await readDcatProfileSources(directory));

/** Ordered original byte copies; do not serialize N3 Store instances through IPC. */
export const createDcatProfileSourcePayload = (sources: DcatProfileSources): DcatProfileSourcePayload => {
  if (hash(sources.lockBytes) !== sources.lockSha256) throw new Error("DCAT source lock changed before dispatch");
  const lock = JSON.parse(sources.lockBytes.toString("utf8")) as ProfileLock;
  if (sources.sourceBytes.size !== lock.files.length) throw new Error("Incomplete DCAT profile source inventory");
  return { schemaVersion: 'sodpub-dcat-profile-sources-1', lockBytes: Buffer.from(sources.lockBytes), lockSha256: sources.lockSha256,
    files: lock.files.map(file => {
      const bytes = sources.sourceBytes.get(file.file);
      if (!bytes || hash(bytes) !== file.sha256) throw new Error("DCAT profile source changed before dispatch: " + file.file);
      return { file: file.file, bytes: Buffer.from(bytes) };
    }) };
};

/** Recheck the current lock and every received original asset before local graph construction. */
export const loadDcatProfileSourcePayload = async (payload: DcatProfileSourcePayload) => {
  if (!payload || payload.schemaVersion !== 'sodpub-dcat-profile-sources-1' || !(payload.lockBytes instanceof Uint8Array) || !Array.isArray(payload.files)) throw new Error("Invalid DCAT profile source payload");
  const lockBytes = Buffer.from(payload.lockBytes);
  if (hash(lockBytes) !== payload.lockSha256 || !lockBytes.equals(await readFile(lockUrl))) throw new Error("DCAT profile source lock differs from the current checked-in lock");
  const lock = JSON.parse(lockBytes.toString("utf8")) as ProfileLock;
  if (lock.engine.name !== engine.name || lock.engine.version !== engine.version) throw new Error("DCAT profile requires its locked SHACL engine version");
  if (payload.files.length !== lock.files.length) throw new Error("Incomplete DCAT profile source inventory");
  const sourceBytes = new Map<string, Buffer>();
  for (const [index, file] of lock.files.entries()) {
    if (path.basename(file.file) !== file.file || file.file === "." || file.file === "..") throw new Error("Invalid profile filename");
    const received = payload.files[index];
    if (!received || received.file !== file.file || !(received.bytes instanceof Uint8Array) || sourceBytes.has(file.file)) throw new Error("Changed DCAT profile source order or bytes");
    const bytes = Buffer.from(received.bytes);
    if (hash(bytes) !== file.sha256) throw new Error("DCAT profile hash mismatch: " + file.file);
    sourceBytes.set(file.file, bytes);
  }
  return parseDcatProfileSources({ lock, lockBytes, lockSha256: hash(lockBytes), sourceBytes });
};

/** Executes all locked official shapes with their direct vocabulary imports as data context. */
export const validateOfficialDcat = async (input: { jobId: string; turtle: string; profile: DcatProfile }) => {
  const { profile } = input;
  const baseIRI = "https://example.org/sodpub/package/" + encodeURIComponent(input.jobId) + "/metadata/dcat-ap-de.ttl";
  const data = parseTurtle(input.turtle, baseIRI, "input_");
  const dataQuadCount = data.size;
  data.addAll(profile.context);
  const shapes = new Store([...profile.shapes]);
  // Preserve the official shapes, adding an explicit existence/type guard for this package.
  const guard = rdf.namedNode("https://example.org/sodpub/shapes/ExpectedDcatDataset");
  shapes.addQuads([
    rdf.quad(guard, term("rdf", "type"), term("sh", "NodeShape")),
    rdf.quad(guard, term("sh", "targetNode"), resource("dataset", input.jobId)),
    rdf.quad(guard, term("sh", "class"), term("dcat", "Dataset")),
    rdf.quad(guard, term("sh", "nodeKind"), term("sh", "IRI"))
  ]);
  // The pinned engine supports this option, although its declarations omit it.
  const validatorOptions: NonNullable<ConstructorParameters<typeof SHACLValidator>[1]> & { maxNodeChecks: number } = { maxNodeChecks: 0 };
  const report = await new SHACLValidator(shapes, validatorOptions).validate(data);
  const results = report.results.map((result) => ({
    severity: result.severity?.value ?? term("sh", "Violation").value,
    focusNode: describeTerm(result.focusNode), path: describeTerm(result.path), value: describeTerm(result.value),
    sourceShape: describeTerm(result.sourceShape), constraint: result.sourceConstraintComponent?.value ?? null,
    messages: result.message.map((message) => describeTerm(message))
  }));
  return {
    summary: {
      schemaVersion: "sodpub-official-dcat-validation-1", status: "completed", generatedAt: new Date().toISOString(),
      jobId: input.jobId, profile: profile.lock.profile, upstreamProfile: profile.lock.upstreamProfile,
      upstream: profile.lock.upstream, profileLockSha256: profile.lockSha256, engine,
      conforms: report.conforms,
      counts: { violations: results.filter((r) => r.severity === term("sh", "Violation").value).length, warnings: results.filter((r) => r.severity === term("sh", "Warning").value).length, info: results.filter((r) => r.severity === term("sh", "Info").value).length },
      input: { artifact: "metadata/dcat-ap-de.ttl", baseIRI, sha256: hash(input.turtle), quadCount: dataQuadCount },
      shapeQuads: shapes.size, contextQuads: profile.context.size, results,
      limitations: [
        "Executes the locked GovData v30_de_spec SHACL files and all 16 direct vocabulary imports, with an additional expected-dataset guard.",
        profile.lock.importPolicy,
        "Strict engine conformance includes warnings/info. This is not a GovData ingestion approval or proof of every normative requirement, domain correctness or live link availability.",
        "The upstream 3.0 shapes are under development. No equivalence certification with the hosted ITB validator is claimed."
      ]
    },
    reportTurtle: serializeTurtle(report.dataset), shapesTurtle: serializeTurtle(shapes)
  };
};

/** Writes a separate assessment; never modifies the original evidence package. */
export const assessDcatPackage = async (packageDirectory: string, profileDirectory: string, outputDirectory: string) => {
  const relativeOutput = path.relative(path.resolve(packageDirectory), path.resolve(outputDirectory));
  if (!relativeOutput || (!relativeOutput.startsWith(".." + path.sep) && relativeOutput !== ".." && !path.isAbsolute(relativeOutput))) throw new Error("Assessment directory must be outside the evidence package");
  const manifest = JSON.parse(await readFile(path.join(packageDirectory, "manifest.json"), "utf8")) as { job?: { jobId?: string } };
  if (typeof manifest.job?.jobId !== "string" || !manifest.job.jobId) throw new Error("Package has no job ID");
  const inputBytes = await readFile(path.join(packageDirectory, "metadata", "dcat-ap-de.ttl"));
  const turtle = new TextDecoder("utf-8", { fatal: true }).decode(inputBytes);
  const profile = await loadDcatProfile(profileDirectory);
  const validation = await validateOfficialDcat({ jobId: manifest.job.jobId, turtle, profile });
  return writeDcatAssessment(outputDirectory, inputBytes, profile, validation);
};

/** Persist one reproducible assessment in a new directory; assessment.json is the completion marker. */
export const writeDcatAssessment = async (outputDirectory: string, inputBytes: Buffer, profile: DcatProfileSources, validation: Awaited<ReturnType<typeof validateOfficialDcat>>) => {
  if (hash(inputBytes) !== validation.summary.input.sha256 || profile.lockSha256 !== validation.summary.profileLockSha256) throw new Error("Assessment input or profile differs from validation");
  // Never overwrite an earlier assessment; keep partial writes visibly incomplete.
  await mkdir(outputDirectory);
  await mkdir(path.join(outputDirectory, "profile"));
  for (const [file, bytes] of profile.sourceBytes) await writeFile(path.join(outputDirectory, "profile", file), bytes, { flag: "wx" });
  await writeFile(path.join(outputDirectory, "profile.lock.json"), profile.lockBytes, { flag: "wx" });
  await writeFile(path.join(outputDirectory, "input.ttl"), inputBytes, { flag: "wx" });
  await writeFile(path.join(outputDirectory, "shapes.ttl"), validation.shapesTurtle, { flag: "wx" });
  await writeFile(path.join(outputDirectory, "report.ttl"), validation.reportTurtle, { flag: "wx" });
  const summary = { ...validation.summary, input: { ...validation.summary.input, sha256: hash(inputBytes) }, evidence: { shapesSha256: hash(validation.shapesTurtle), reportSha256: hash(validation.reportTurtle) } };
  await writeFile(path.join(outputDirectory, "assessment.json"), JSON.stringify(summary, null, 2) + "\n", { flag: "wx" });
  return summary;
};

export const replayDcatAssessment = async (directory: string) => {
  const recorded = JSON.parse(await readFile(path.join(directory, "assessment.json"), "utf8")) as Awaited<ReturnType<typeof assessDcatPackage>>;
  if (recorded.schemaVersion !== "sodpub-official-dcat-validation-1" || recorded.status !== "completed") throw new Error("Unsupported or incomplete DCAT assessment");
  const profile = await loadDcatProfile(path.join(directory, "profile"));
  if (recorded.profileLockSha256 !== profile.lockSha256 || hash(await readFile(path.join(directory, "profile.lock.json"))) !== profile.lockSha256) throw new Error("DCAT profile lock changed");
  if (recorded.engine.name !== engine.name || recorded.engine.version !== engine.version) throw new Error("DCAT engine version changed");
  const input = await readFile(path.join(directory, "input.ttl"));
  if (hash(input) !== recorded.input.sha256) throw new Error("DCAT input hash mismatch");
  for (const [file, expected] of [["shapes.ttl", recorded.evidence.shapesSha256], ["report.ttl", recorded.evidence.reportSha256]]) if (hash(await readFile(path.join(directory, file))) !== expected) throw new Error("DCAT evidence hash mismatch: " + file);
  const checked = await validateOfficialDcat({ jobId: recorded.jobId, turtle: new TextDecoder("utf-8", { fatal: true }).decode(input), profile });
  if (checked.summary.conforms !== recorded.conforms || JSON.stringify(checked.summary.counts) !== JSON.stringify(recorded.counts)) throw new Error("DCAT replay differs from the recorded result");
  return { ...checked.summary, input: { ...checked.summary.input, sha256: recorded.input.sha256 }, inputHashesVerified: true };
};
