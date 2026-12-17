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
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-doi-deposit-package"));
  const repositoryPath = path.join(dataDir, "pilot-repository-release-package", "pilot-repository-release-package.json");
  const repositoryDecisionPath = path.join(dataDir, "pilot-repository-release-package", "pilot-repository-release-package-decision.json");

  const repositoryPackage = await readJson<GenericReport>(repositoryPath);
  const repositoryDecision = await readJson<GenericReport>(repositoryDecisionPath);

  const readyForRepositoryRelease = boolAt(repositoryDecision, "readyForRepositoryRelease");
  const repositoryMetadata = typeof repositoryPackage?.repositoryMetadata === "object" && repositoryPackage.repositoryMetadata !== null ? repositoryPackage.repositoryMetadata : {};
  const citationMetadata = typeof repositoryPackage?.citationMetadata === "object" && repositoryPackage.citationMetadata !== null ? repositoryPackage.citationMetadata : {};
  const zenodoMetadata = typeof repositoryPackage?.zenodoMetadata === "object" && repositoryPackage.zenodoMetadata !== null ? repositoryPackage.zenodoMetadata : {};
  const archiveSummary = typeof repositoryPackage?.archiveSummary === "object" && repositoryPackage.archiveSummary !== null ? repositoryPackage.archiveSummary : {};
  const blockers = Array.isArray(repositoryPackage?.blockers) ? repositoryPackage.blockers.map(String) : [];
  const manualWorkRemaining = Array.isArray(repositoryDecision?.manualWorkRemaining) ? repositoryDecision.manualWorkRemaining.map(String) : [];

  const releaseTag = textAt(repositoryMetadata, "releaseTag") || "v1.106.0";
  const title = textAt(citationMetadata, "title") || textAt(repositoryMetadata, "releaseName") || "SODPUB Pilot Evidence and Release Archive";
  const artifactType = textAt(citationMetadata, "artifactType") || "software and pilot evidence package";
  const uploadType = textAt(zenodoMetadata, "uploadType") || "software";
  const accessRight = textAt(zenodoMetadata, "accessRight") || "open";

  const depositMetadata = {
    schemaVersion: "sodpub-pilot-doi-deposit-metadata-1.106.0",
    title,
    version: releaseTag,
    uploadType,
    accessRight,
    artifactType,
    description: "SODPUB prototype pilot evidence release containing source-code-oriented release metadata, generated pilot evaluation scaffolds, archive manifests, camera-ready preparation artifacts, and reproducibility-supporting JSON/CSV/Markdown outputs.",
    creatorsToFill: [
      { field: "name", required: true },
      { field: "affiliation", required: true },
      { field: "orcid", required: false }
    ],
    identifiersToFill: [
      "repository URL",
      "GitHub release URL",
      "paper DOI if available",
      "Zenodo DOI after deposition"
    ],
    licenseToConfirm: [
      "software license",
      "documentation license",
      "generated artifact license",
      "example data license"
    ],
    keywords: [
      "open data",
      "open government data",
      "workflow",
      "evidence package",
      "reproducibility",
      "metadata quality"
    ],
    relatedArtifacts: [
      "pilot-repository-release-notes.md",
      "pilot-release-archive-manifest.csv",
      "pilot-camera-ready-package.md",
      "pilot-conference-submission-package.md",
      "pilot-study-dossier.md"
    ]
  };

  const citationCffDraft = {
    cffVersion: "1.2.0",
    title,
    version: releaseTag,
    type: "software",
    message: "If you use SODPUB or its pilot evidence package, please cite this release.",
    authorsToFill: [
      "family-names",
      "given-names",
      "orcid",
      "affiliation"
    ],
    identifiersToFill: [
      "doi",
      "url"
    ]
  };

  const doiDepositChecklist = [
    { id: "DOI-001", item: "Repository release package is ready.", status: readyForRepositoryRelease ? "ready" : "blocked" },
    { id: "DOI-002", item: "Deposit title and version are available.", status: title && releaseTag ? "ready" : "blocked" },
    { id: "DOI-003", item: "Archive summary is available.", status: numberAt(archiveSummary, "presentFiles") !== null ? "ready" : "blocked" },
    { id: "DOI-004", item: "Zenodo upload type and access right are available.", status: uploadType && accessRight ? "ready" : "blocked" },
    { id: "DOI-005", item: "Citation CFF draft fields are generated.", status: "ready" },
    { id: "DOI-006", item: "Creator names, affiliations, and optional ORCID values must be filled manually.", status: "needs-manual-work" },
    { id: "DOI-007", item: "Repository URL, release URL, license, and DOI fields must be filled manually.", status: "needs-manual-work" },
    { id: "DOI-008", item: "Venue policy and anonymity constraints must be checked before public DOI deposit.", status: "needs-manual-work" }
  ];

  const blockedItems = doiDepositChecklist.filter((item) => item.status === "blocked");
  const readyForDoiDeposit = readyForRepositoryRelease && blockers.length === 0 && blockedItems.length === 0;

  const packageReport = {
    schemaVersion: "sodpub-pilot-doi-deposit-package-1.106.0",
    generatedAt: new Date().toISOString(),
    readyForDoiDeposit,
    sourceRepositoryReleasePackage: repositoryPath,
    sourceRepositoryReleaseDecision: repositoryDecisionPath,
    depositMetadata,
    citationCffDraft,
    doiDepositChecklist,
    archiveSummary: {
      presentFiles: numberAt(archiveSummary, "presentFiles"),
      missingFiles: numberAt(archiveSummary, "missingFiles"),
      totalSizeBytes: numberAt(archiveSummary, "totalSizeBytes")
    },
    blockers,
    manualWorkRemaining: [
      ...manualWorkRemaining,
      ...doiDepositChecklist.filter((item) => item.status === "needs-manual-work").map((item) => item.id)
    ],
    recommendedNextStep: readyForDoiDeposit
      ? "fill creator, repository, DOI, and license fields, then create the repository/Zenodo deposit when venue policy allows"
      : "resolve repository release blockers before DOI deposit preparation"
  };

  const decision = {
    schemaVersion: "sodpub-pilot-doi-deposit-package-decision-1.106.0",
    generatedAt: packageReport.generatedAt,
    decision: readyForDoiDeposit ? "pilot-doi-deposit-package-ready" : "pilot-doi-deposit-package-blocked",
    readyForDoiDeposit,
    blockedItems: blockedItems.map((item) => item.id),
    blockers,
    manualWorkRemaining: packageReport.manualWorkRemaining,
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const markdown = [
    "# SODPUB Pilot DOI Deposit Package",
    "",
    `Generated: ${packageReport.generatedAt}`,
    "",
    "## Readiness",
    "",
    `- Ready for DOI deposit preparation: ${readyForDoiDeposit}`,
    `- Blocked checklist items: ${blockedItems.length}`,
    `- Manual work remaining: ${packageReport.manualWorkRemaining.length}`,
    "",
    "## Deposit metadata",
    "",
    `- Title: ${depositMetadata.title}`,
    `- Version: ${depositMetadata.version}`,
    `- Upload type: ${depositMetadata.uploadType}`,
    `- Access right: ${depositMetadata.accessRight}`,
    `- Artifact type: ${depositMetadata.artifactType}`,
    "",
    "## Description",
    "",
    depositMetadata.description,
    "",
    "## Fields to fill",
    "",
    ...depositMetadata.identifiersToFill.map((field) => `- ${field}`),
    "",
    "## License fields to confirm",
    "",
    ...depositMetadata.licenseToConfirm.map((field) => `- ${field}`),
    "",
    "## DOI deposit checklist",
    "",
    ...doiDepositChecklist.map((item) => `- ${item.id}: ${item.item} (${item.status})`),
    "",
    "## Citation CFF draft",
    "",
    "```json",
    JSON.stringify(citationCffDraft, null, 2),
    "```",
    "",
    "## Non-certification note",
    "",
    "This DOI deposit package documents prototype execution and pilot evidence generation. It does not certify production connector behavior.",
    ""
  ].join("\n");

  const csvRows = [
    ["id", "item", "status"],
    ...doiDepositChecklist.map((item) => [item.id, item.item, item.status])
  ];

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-doi-deposit-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-doi-deposit-package-decision.json"), JSON.stringify(decision, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-doi-deposit-package.md"), markdown, "utf-8");
  await writeFile(path.join(outputDir, "pilot-doi-deposit-checklist.csv"), csvRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");

  console.log(JSON.stringify(decision, null, 2));
  if (!readyForDoiDeposit) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
