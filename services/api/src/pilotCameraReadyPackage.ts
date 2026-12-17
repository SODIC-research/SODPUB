import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

type GenericReport = Record<string, unknown>;

const readJson = async <T>(filePath: string): Promise<T | null> => {
  try {
    return JSON.parse(await readFile(filePath, "utf-8")) as T;
  } catch {
    return null;
  }
};

const boolAt = (obj: unknown, key: string) => {
  if (typeof obj !== "object" || obj === null) return false;
  return (obj as Record<string, unknown>)[key] === true;
};

const textAt = (obj: unknown, key: string) => {
  if (typeof obj !== "object" || obj === null) return "";
  const value = (obj as Record<string, unknown>)[key];
  return typeof value === "string" ? value : "";
};

const numberAt = (obj: unknown, key: string) => {
  if (typeof obj !== "object" || obj === null) return null;
  const value = (obj as Record<string, unknown>)[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
};

const csvEscape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;

const main = async () => {
  const dataDir = path.resolve(process.argv[2] ?? "data");
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-camera-ready-package"));
  const submissionPath = path.join(dataDir, "pilot-conference-submission-package", "pilot-conference-submission-package.json");
  const submissionDecisionPath = path.join(dataDir, "pilot-conference-submission-package", "pilot-conference-submission-package-decision.json");

  const submissionPackage = await readJson<GenericReport>(submissionPath);
  const submissionDecision = await readJson<GenericReport>(submissionDecisionPath);

  const readyForConferenceDrafting = boolAt(submissionDecision, "readyForConferenceDrafting");
  const reviewerAttentionItems = Array.isArray(submissionDecision?.reviewerAttentionItems) ? submissionDecision.reviewerAttentionItems.map(String) : [];
  const blockers = Array.isArray(submissionPackage?.blockers) ? submissionPackage.blockers.map(String) : [];
  const titleCandidates = Array.isArray(submissionPackage?.titleCandidates) ? submissionPackage.titleCandidates.map(String) : [];
  const abstractDraft = textAt(submissionPackage, "abstractDraft");
  const contributionBullets = Array.isArray(submissionPackage?.contributionBullets) ? submissionPackage.contributionBullets as Array<Record<string, unknown>> : [];

  const cameraReadyChecklist = [
    { id: "CR-001", item: "Final title selected and aligned with contribution claims.", required: true, status: titleCandidates.length > 0 ? "ready" : "blocked" },
    { id: "CR-002", item: "Abstract is present and can be shortened for target venue word limits.", required: true, status: abstractDraft.length > 0 ? "ready" : "blocked" },
    { id: "CR-003", item: "Contribution bullets are mapped to manuscript claims.", required: true, status: contributionBullets.length >= 3 ? "ready" : "blocked" },
    { id: "CR-004", item: "Data/Software Access Statement is prepared.", required: true, status: "ready" },
    { id: "CR-005", item: "Reproducibility statement is prepared.", required: true, status: "ready" },
    { id: "CR-006", item: "Limitations and non-certification disclaimer are explicitly preserved.", required: true, status: "ready" },
    { id: "CR-007", item: "Venue-specific citations and formatting must be completed manually.", required: true, status: "needs-manual-work" },
    { id: "CR-008", item: "Author, affiliation, acknowledgements, and anonymization state must be checked manually.", required: true, status: "needs-manual-work" }
  ];

  const dataSoftwareAccessStatement = {
    schemaVersion: "sodpub-data-software-access-statement-1.103.0",
    statement: "The SODPUB prototype, pilot execution scripts, generated evidence contracts, and reproducibility scaffolds should be made available in the project repository accompanying the submission. The repository should include the source code, example datasets, execution commands, and generated JSON/CSV evidence artifacts needed to reproduce the pilot preparation chain.",
    requiredRepositoryContents: [
      "source code",
      "example datasets",
      "package-lock.json",
      "pilot readiness artifacts",
      "pilot findings and baseline comparison artifacts",
      "manuscript and conference submission scaffolds"
    ],
    manualFieldsToFill: [
      "repository URL",
      "release tag",
      "archival DOI if available",
      "license",
      "artifact access restrictions if any"
    ]
  };

  const reproducibilityStatement = {
    schemaVersion: "sodpub-reproducibility-statement-1.103.0",
    commands: [
      "npm install",
      "npm run build",
      "npm run doctor",
      "npm run validate:demo",
      "npm run research -- pilot:conference-ready",
      "npm run research -- pilot:camera-ready"
    ],
    expectedOutputs: [
      "evidence package manifest",
      "pilot findings report",
      "baseline comparison",
      "study dossier",
      "manuscript package",
      "conference submission package",
      "camera-ready package"
    ],
    note: "Generated artifacts support reproducibility of the prototype execution chain. They do not certify production connector behavior or replace empirical reporting of the actual pilot context."
  };

  const openManualItems = cameraReadyChecklist.filter((item) => item.status !== "ready");
  const readyForCameraReadyWork = readyForConferenceDrafting && blockers.length === 0 && cameraReadyChecklist.every((item) => item.status !== "blocked");

  const packageReport = {
    schemaVersion: "sodpub-pilot-camera-ready-package-1.103.0",
    generatedAt: new Date().toISOString(),
    readyForCameraReadyWork,
    sourceConferenceSubmissionPackage: submissionPath,
    sourceConferenceSubmissionDecision: submissionDecisionPath,
    selectedTitleRecommendation: titleCandidates[0] ?? "",
    abstractDraft,
    contributionCount: contributionBullets.length,
    reviewerAttentionItems,
    cameraReadyChecklist,
    dataSoftwareAccessStatement,
    reproducibilityStatement,
    manualWorkRemaining: openManualItems.map((item) => ({
      id: item.id,
      item: item.item,
      status: item.status
    })),
    blockers,
    recommendedNextStep: readyForCameraReadyWork
      ? "apply target venue template, add citations, and fill repository/license fields"
      : "resolve blocked camera-ready checklist items before final submission work"
  };

  const decision = {
    schemaVersion: "sodpub-pilot-camera-ready-package-decision-1.103.0",
    generatedAt: packageReport.generatedAt,
    decision: readyForCameraReadyWork ? "pilot-camera-ready-package-ready" : "pilot-camera-ready-package-blocked",
    readyForCameraReadyWork,
    blockers,
    manualWorkRemaining: packageReport.manualWorkRemaining.map((item) => item.id),
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const markdown = [
    "# SODPUB Pilot Camera-Ready Package",
    "",
    `Generated: ${packageReport.generatedAt}`,
    "",
    "## Readiness",
    "",
    `- Ready for camera-ready work: ${readyForCameraReadyWork}`,
    `- Manual work remaining: ${packageReport.manualWorkRemaining.length}`,
    `- Reviewer attention items: ${reviewerAttentionItems.length}`,
    "",
    "## Recommended title",
    "",
    packageReport.selectedTitleRecommendation || "n/a",
    "",
    "## Abstract draft",
    "",
    abstractDraft || "n/a",
    "",
    "## Data/Software Access Statement",
    "",
    dataSoftwareAccessStatement.statement,
    "",
    "Manual fields to fill:",
    "",
    ...dataSoftwareAccessStatement.manualFieldsToFill.map((item) => `- ${item}`),
    "",
    "## Reproducibility Statement",
    "",
    `Commands: ${reproducibilityStatement.commands.join(", ")}`,
    "",
    reproducibilityStatement.note,
    "",
    "## Camera-ready checklist",
    "",
    ...cameraReadyChecklist.map((item) => `- ${item.id}: ${item.item} (${item.status})`),
    "",
    "## Blockers",
    "",
    blockers.length ? blockers.map((blocker) => `- ${blocker}`).join("\n") : "- none",
    ""
  ].join("\n");

  const csvRows = [
    ["id", "item", "required", "status"],
    ...cameraReadyChecklist.map((item) => [item.id, item.item, String(item.required), item.status])
  ];

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-camera-ready-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-camera-ready-package-decision.json"), JSON.stringify(decision, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-camera-ready-package.md"), markdown, "utf-8");
  await writeFile(path.join(outputDir, "pilot-camera-ready-checklist.csv"), csvRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");

  console.log(JSON.stringify(decision, null, 2));
  if (!readyForCameraReadyWork) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
