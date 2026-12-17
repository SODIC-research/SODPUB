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

const numberAt = (obj: unknown, key: string) => {
  if (typeof obj !== "object" || obj === null) return null;
  const value = (obj as Record<string, unknown>)[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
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

const csvEscape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;

const main = async () => {
  const dataDir = path.resolve(process.argv[2] ?? "data");
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-conference-submission-package"));
  const packagePath = path.join(dataDir, "pilot-manuscript-package", "pilot-manuscript-package.json");
  const packageDecisionPath = path.join(dataDir, "pilot-manuscript-package", "pilot-manuscript-package-decision.json");

  const manuscriptPackage = await readJson<GenericReport>(packagePath);
  const packageDecision = await readJson<GenericReport>(packageDecisionPath);

  const readyForManuscriptDrafting = boolAt(packageDecision, "readyForManuscriptDrafting");
  const executiveSummary = typeof manuscriptPackage?.executiveSummary === "object" && manuscriptPackage.executiveSummary !== null ? manuscriptPackage.executiveSummary : {};
  const contributionClaims = Array.isArray(manuscriptPackage?.contributionClaims) ? manuscriptPackage.contributionClaims as Array<Record<string, unknown>> : [];
  const manuscriptSections = Array.isArray(manuscriptPackage?.manuscriptSections) ? manuscriptPackage.manuscriptSections as Array<Record<string, unknown>> : [];
  const blockers = Array.isArray(manuscriptPackage?.blockers) ? manuscriptPackage.blockers.map(String) : [];

  const titleCandidates = [
    "SODPUB: Workflow-Driven Evidence Packages for Auditable Open Data Publishing",
    "From Publishing Workflow to Evidence Package: A Pilot Evaluation of SODPUB",
    "Auditable Open Data Publishing Through Reproducible Workflow Evidence"
  ];

  const abstractDraft = [
    "Open data publishing often lacks explicit, reproducible evidence about the process steps, review decisions, and quality gates that led to a dataset release.",
    "SODPUB addresses this gap through a workflow-driven publishing prototype that generates structured evidence packages, readiness gates, and pilot evaluation artifacts.",
    `The manuscript package reports ${numberAt(executiveSummary, "supportedClaims") ?? "n/a"} supported claims out of ${numberAt(executiveSummary, "totalClaims") ?? "n/a"} generated claims and includes a baseline comparison with ${numberAt(executiveSummary, "baselineRecords") ?? "n/a"} baseline records.`,
    "The generated submission package provides a reproducible scaffold for reporting the pilot setup, findings, limitations, and comparison against less structured publishing processes."
  ].join(" ");

  const contributionBullets = [
    {
      id: "CONTRIB-001",
      contribution: "A workflow-driven publishing prototype that turns dataset publication into an auditable evidence-generating process.",
      mappedClaim: "CLAIM-001"
    },
    {
      id: "CONTRIB-002",
      contribution: "A reproducible pilot evaluation chain linking readiness metrics, observed friction, participant feedback, findings, and baseline comparison.",
      mappedClaim: "CLAIM-002"
    },
    {
      id: "CONTRIB-003",
      contribution: "A paper-ready evidence scaffold that distinguishes prototype pilot learning from production connector certification.",
      mappedClaim: "CLAIM-003"
    }
  ];

  const reviewerChecklist = [
    { id: "REV-001", item: "Problem relevance to open data publishing and interoperability is explicit.", status: "ready" },
    { id: "REV-002", item: "Prototype architecture is connected to reproducible evidence artifacts.", status: "ready" },
    { id: "REV-003", item: "Pilot claims are mapped to generated evidence paths.", status: contributionClaims.length >= 3 ? "ready" : "needs-attention" },
    { id: "REV-004", item: "Baseline comparison is reported without overstating causal inference.", status: "ready" },
    { id: "REV-005", item: "Limitations disclose prototype thresholds, mock connectors, and sample-size dependency.", status: "ready" },
    { id: "REV-006", item: "Citations must be added manually in the target conference template.", status: "needs-attention" }
  ];

  const templateGuidance = {
    targetUse: "conference or dissertation manuscript section",
    recommendedFormats: [
      "ACM-style research paper",
      "Springer LNCS-style technical paper",
      "LNI-style German informatics workshop paper",
      "dissertation prototype evaluation chapter"
    ],
    requiredManualWork: [
      "add venue-specific citations",
      "adapt word count and page budget",
      "replace scaffold prose with final narrative",
      "add figures and tables from generated CSV/JSON artifacts",
      "verify anonymization requirements before submission"
    ]
  };

  const submissionPackage = {
    schemaVersion: "sodpub-pilot-conference-submission-package-1.102.0",
    generatedAt: new Date().toISOString(),
    readyForConferenceDrafting: readyForManuscriptDrafting && blockers.length === 0,
    sourceManuscriptPackage: packagePath,
    sourceDecision: packageDecisionPath,
    titleCandidates,
    abstractDraft,
    contributionBullets,
    reviewerChecklist,
    templateGuidance,
    sectionInventory: manuscriptSections.map((section) => ({
      id: textAt(section, "id"),
      section: textAt(section, "section"),
      hasDraft: textAt(section, "draft").length > 0
    })),
    blockers,
    recommendedNextStep: readyForManuscriptDrafting && blockers.length === 0
      ? "select target venue template, add citations, and turn scaffold sections into final prose"
      : "resolve manuscript package blockers before conference drafting"
  };

  const decision = {
    schemaVersion: "sodpub-pilot-conference-submission-package-decision-1.102.0",
    generatedAt: submissionPackage.generatedAt,
    decision: submissionPackage.readyForConferenceDrafting ? "pilot-conference-submission-package-ready" : "pilot-conference-submission-package-blocked",
    readyForConferenceDrafting: submissionPackage.readyForConferenceDrafting,
    blockers,
    reviewerAttentionItems: reviewerChecklist.filter((item) => item.status === "needs-attention").map((item) => item.id),
    recommendedNextStep: submissionPackage.recommendedNextStep
  };

  const markdown = [
    "# SODPUB Pilot Conference Submission Package",
    "",
    `Generated: ${submissionPackage.generatedAt}`,
    "",
    "## Readiness",
    "",
    `- Ready for conference drafting: ${submissionPackage.readyForConferenceDrafting}`,
    `- Reviewer attention items: ${decision.reviewerAttentionItems.length}`,
    "",
    "## Title candidates",
    "",
    ...titleCandidates.map((title) => `- ${title}`),
    "",
    "## Abstract draft",
    "",
    abstractDraft,
    "",
    "## Contribution bullets",
    "",
    ...contributionBullets.map((item) => `- ${item.id}: ${item.contribution}`),
    "",
    "## Reviewer checklist",
    "",
    ...reviewerChecklist.map((item) => `- ${item.id}: ${item.item} (${item.status})`),
    "",
    "## Required manual work",
    "",
    ...templateGuidance.requiredManualWork.map((item) => `- ${item}`),
    "",
    "## Blockers",
    "",
    blockers.length ? blockers.map((blocker) => `- ${blocker}`).join("\n") : "- none",
    ""
  ].join("\n");

  const csvRows = [
    ["id", "item", "status"],
    ...reviewerChecklist.map((item) => [item.id, item.item, item.status])
  ];

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-conference-submission-package.json"), JSON.stringify(submissionPackage, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-conference-submission-package-decision.json"), JSON.stringify(decision, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-conference-submission-package.md"), markdown, "utf-8");
  await writeFile(path.join(outputDir, "pilot-conference-reviewer-checklist.csv"), csvRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");

  console.log(JSON.stringify(decision, null, 2));
  if (!submissionPackage.readyForConferenceDrafting) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
