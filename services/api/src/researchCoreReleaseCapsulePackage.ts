import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

type GenericObject = Record<string, unknown>;

const readJson = async <T>(filePath: string): Promise<T | null> => {
  try {
    return JSON.parse(await readFile(filePath, "utf-8")) as T;
  } catch {
    return null;
  }
};

const readText = async (filePath: string): Promise<string | null> => {
  try {
    return await readFile(filePath, "utf-8");
  } catch {
    return null;
  }
};

const sha256 = (text: string) => createHash("sha256").update(text, "utf-8").digest("hex");

const textAt = (obj: unknown, key: string) => {
  if (typeof obj !== "object" || obj === null) return "";
  const value = (obj as Record<string, unknown>)[key];
  return typeof value === "string" ? value : "";
};

const boolAt = (obj: unknown, key: string) => {
  if (typeof obj !== "object" || obj === null) return false;
  return (obj as Record<string, unknown>)[key] === true;
};

const numberAt = (obj: unknown, key: string) => {
  if (typeof obj !== "object" || obj === null) return null;
  const value = (obj as Record<string, unknown>)[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
};

const csvEscape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;

const main = async () => {
  const dataDir = path.resolve(process.argv[2] ?? "data");
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "research-core-release-capsule-package"));

  const handoffDir = path.join(dataDir, "research-core-reviewer-handoff-package");
  const handoffPath = path.join(handoffDir, "research-core-reviewer-handoff-package.json");
  const handoffDecisionPath = path.join(handoffDir, "research-core-reviewer-handoff-decision.json");
  const handoffReadmePath = path.join(handoffDir, "reviewer-handoff-readme.md");
  const protocolPath = path.join(handoffDir, "reviewer-reproducibility-protocol.md");
  const scopeGuardPath = path.join(handoffDir, "reviewer-scope-guard.md");
  const fileIndexPath = path.join(handoffDir, "reviewer-file-index.csv");
  const commandChecklistPath = path.join(handoffDir, "reviewer-command-checklist.csv");
  const evidenceMapPath = path.join(handoffDir, "reviewer-evidence-map.csv");
  const handoffChecklistPath = path.join(handoffDir, "reviewer-handoff-checklist.csv");

  const handoff = await readJson<GenericObject>(handoffPath);
  const handoffDecision = await readJson<GenericObject>(handoffDecisionPath);
  const handoffReadme = await readText(handoffReadmePath);
  const protocol = await readText(protocolPath);
  const scopeGuard = await readText(scopeGuardPath);
  const fileIndex = await readText(fileIndexPath);
  const commandChecklist = await readText(commandChecklistPath);
  const evidenceMap = await readText(evidenceMapPath);
  const handoffChecklist = await readText(handoffChecklistPath);

  const handoffReady = textAt(handoffDecision, "decision") === "research-core-reviewer-handoff-package-ready" && boolAt(handoffDecision, "readyForReviewerHandoff");
  const reviewerFiles = numberAt(handoffDecision, "reviewerFiles") ?? 0;
  const commandChecks = numberAt(handoffDecision, "commandChecks") ?? 0;
  const evidenceMappings = numberAt(handoffDecision, "evidenceMappings") ?? 0;
  const handoffChecks = numberAt(handoffDecision, "handoffChecks") ?? 0;
  const version = textAt(handoff, "version") || "unknown";

  const sourceFiles = [
    { id: "SRC-001", path: handoffPath, label: "handoff-package-json", content: await readText(handoffPath) },
    { id: "SRC-002", path: handoffDecisionPath, label: "handoff-decision-json", content: await readText(handoffDecisionPath) },
    { id: "SRC-003", path: handoffReadmePath, label: "reviewer-handoff-readme", content: handoffReadme },
    { id: "SRC-004", path: protocolPath, label: "reviewer-reproducibility-protocol", content: protocol },
    { id: "SRC-005", path: scopeGuardPath, label: "reviewer-scope-guard", content: scopeGuard },
    { id: "SRC-006", path: fileIndexPath, label: "reviewer-file-index", content: fileIndex },
    { id: "SRC-007", path: commandChecklistPath, label: "reviewer-command-checklist", content: commandChecklist },
    { id: "SRC-008", path: evidenceMapPath, label: "reviewer-evidence-map", content: evidenceMap },
    { id: "SRC-009", path: handoffChecklistPath, label: "reviewer-handoff-checklist", content: handoffChecklist }
  ];

  const integrityRows = sourceFiles.map((file) => ({
    id: file.id,
    sourceLabel: file.label,
    sourcePath: path.relative(dataDir, file.path).replaceAll("\\", "/"),
    present: file.content !== null,
    sha256: file.content === null ? "missing" : sha256(file.content)
  }));

  const releaseManifest = [
    { id: "CAP-001", file: "research-core-release-capsule-readme.md", purpose: "main release capsule entry point", required: true },
    { id: "CAP-002", file: "research-core-release-capsule-manifest.csv", purpose: "release capsule file manifest", required: true },
    { id: "CAP-003", file: "research-core-release-capsule-integrity-list.csv", purpose: "source file presence and SHA-256 integrity list", required: true },
    { id: "CAP-004", file: "research-core-release-capsule-citation-note.md", purpose: "safe citation and acknowledgment note", required: true },
    { id: "CAP-005", file: "research-core-release-capsule-reviewer-index.md", purpose: "short reviewer navigation index", required: true },
    { id: "CAP-006", file: "research-core-release-capsule-sharing-checklist.csv", purpose: "sharing readiness checklist", required: true },
    { id: "CAP-007", file: "research-core-release-capsule-decision.json", purpose: "machine-readable release capsule decision", required: true }
  ];

  const sharingChecklist = [
    { id: "SHARE-001", item: "Reviewer handoff package is ready.", status: handoffReady ? "ready" : "blocked" },
    { id: "SHARE-002", item: "Reviewer handoff README is available.", status: handoffReadme !== null ? "ready" : "blocked" },
    { id: "SHARE-003", item: "Reviewer reproducibility protocol is available.", status: protocol !== null ? "ready" : "blocked" },
    { id: "SHARE-004", item: "Reviewer scope guard is available.", status: scopeGuard !== null ? "ready" : "blocked" },
    { id: "SHARE-005", item: "Reviewer file index is available.", status: fileIndex !== null && reviewerFiles >= 7 ? "ready" : "blocked" },
    { id: "SHARE-006", item: "Reviewer command checklist is available.", status: commandChecklist !== null && commandChecks >= 8 ? "ready" : "blocked" },
    { id: "SHARE-007", item: "Reviewer evidence map is available.", status: evidenceMap !== null && evidenceMappings >= 6 ? "ready" : "blocked" },
    { id: "SHARE-008", item: "Reviewer handoff checklist is available.", status: handoffChecklist !== null && handoffChecks >= 10 ? "ready" : "blocked" },
    { id: "SHARE-009", item: "All source files have integrity hashes.", status: integrityRows.every((row) => row.present) ? "ready" : "blocked" },
    { id: "SHARE-010", item: "Final release capsule wording should be checked manually before external sharing.", status: "needs-manual-work" }
  ];

  const blockedItems = sharingChecklist.filter((item) => item.status === "blocked");
  const readyForReleaseCapsule = handoffReady && blockedItems.length === 0;

  const packageReport = {
    schemaVersion: "sodpub-research-core-release-capsule-package-1.136.0",
    generatedAt: new Date().toISOString(),
    readyForReleaseCapsule,
    sourceResearchCoreReviewerHandoffPackage: handoffPath,
    sourceResearchCoreReviewerHandoffDecision: handoffDecisionPath,
    version,
    releaseManifest,
    integrityRows,
    sharingChecklist,
    recommendedNextStep: readyForReleaseCapsule
      ? "share the release capsule README, reviewer index, integrity list, citation note, and source handoff files as the compact Research Core release package"
      : "complete reviewer handoff artifacts before creating a release capsule"
  };

  const decisionOut = {
    schemaVersion: "sodpub-research-core-release-capsule-package-decision-1.136.0",
    generatedAt: packageReport.generatedAt,
    decision: readyForReleaseCapsule ? "research-core-release-capsule-package-ready" : "research-core-release-capsule-package-blocked",
    readyForReleaseCapsule,
    blockedItems: blockedItems.map((item) => item.id),
    manualWorkRemaining: sharingChecklist.filter((item) => item.status === "needs-manual-work").map((item) => item.id),
    releaseFiles: releaseManifest.length,
    integrityRows: integrityRows.length,
    missingSourceFiles: integrityRows.filter((row) => !row.present).length,
    sharingChecks: sharingChecklist.length,
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const capsuleReadme = [
    "# SODPUB Research Core Release Capsule",
    "",
    `Version: ${version}`,
    "",
    "## Purpose",
    "",
    "This release capsule packages the reviewer-facing SODPUB Research Core materials into a compact handoff. It is intended for reviewers, supervisors, and dissertation committee members who need the smallest reliable path through the scientific core.",
    "",
    "## Included orientation",
    "",
    "- `research-core-release-capsule-reviewer-index.md` gives the short reading path.",
    "- `research-core-release-capsule-integrity-list.csv` records source file hashes.",
    "- `research-core-release-capsule-citation-note.md` gives conservative citation wording.",
    "- The source reviewer handoff files remain the authoritative materials for protocol, scope, commands, and evidence mapping.",
    "",
    "## Scope rule",
    "",
    "The capsule describes generated Research Core and reviewer-handoff artifacts. It does not claim real-world acceptance, publication, citation, indexing, usage, or impact events.",
    ""
  ].join("\n");

  const reviewerIndex = [
    "# Research Core Release Capsule Reviewer Index",
    "",
    "Recommended order:",
    "",
    "1. Read `research-core-release-capsule-readme.md`.",
    "2. Read `reviewer-scope-guard.md` from the reviewer handoff source package.",
    "3. Run the protocol in `reviewer-reproducibility-protocol.md`.",
    "4. Check `reviewer-evidence-map.csv` for question-to-evidence mapping.",
    "5. Verify file integrity using `research-core-release-capsule-integrity-list.csv`.",
    "",
    "The Research Core should be interpreted as the scientific contribution. Operational Support should remain appendix-scope unless explicitly used as reproducibility support.",
    ""
  ].join("\n");

  const citationNote = [
    "# Research Core Release Capsule Citation Note",
    "",
    "Use this capsule as supporting material for the SODPUB Research Core only after the exact release archive, repository, and citation metadata have been finalized.",
    "",
    "Suggested conservative wording:",
    "",
    "The SODPUB Research Core release capsule provides reviewer-facing materials for reproducing and inspecting the system architecture, readiness checks, and Research Core boundary. It does not report publication, citation, indexing, usage, or impact metrics unless those are observed and cited separately.",
    "",
    "Manual action required:",
    "",
    "- Add final repository URL.",
    "- Add final release tag.",
    "- Add DOI only after it resolves.",
    "- Add final citation only after publication metadata are confirmed.",
    ""
  ].join("\n");

  const writeCsv = async (fileName: string, rows: unknown[][]) => {
    await writeFile(path.join(outputDir, fileName), rows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  };

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "research-core-release-capsule-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "research-core-release-capsule-decision.json"), JSON.stringify(decisionOut, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "research-core-release-capsule-readme.md"), capsuleReadme, "utf-8");
  await writeFile(path.join(outputDir, "research-core-release-capsule-reviewer-index.md"), reviewerIndex, "utf-8");
  await writeFile(path.join(outputDir, "research-core-release-capsule-citation-note.md"), citationNote, "utf-8");

  await writeCsv("research-core-release-capsule-manifest.csv", [
    ["id", "file", "purpose", "required"],
    ...releaseManifest.map((row) => [row.id, row.file, row.purpose, String(row.required)])
  ]);
  await writeCsv("research-core-release-capsule-integrity-list.csv", [
    ["id", "sourceLabel", "sourcePath", "present", "sha256"],
    ...integrityRows.map((row) => [row.id, row.sourceLabel, row.sourcePath, String(row.present), row.sha256])
  ]);
  await writeCsv("research-core-release-capsule-sharing-checklist.csv", [
    ["id", "item", "status"],
    ...sharingChecklist.map((row) => [row.id, row.item, row.status])
  ]);

  console.log(JSON.stringify(decisionOut, null, 2));
  if (!readyForReleaseCapsule) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
