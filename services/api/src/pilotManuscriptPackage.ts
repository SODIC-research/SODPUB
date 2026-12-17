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
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-manuscript-package"));
  const dossierPath = path.join(dataDir, "pilot-study-dossier", "pilot-study-dossier.json");
  const dossierDecisionPath = path.join(dataDir, "pilot-study-dossier", "pilot-study-dossier-decision.json");

  const dossier = await readJson<GenericReport>(dossierPath);
  const decision = await readJson<GenericReport>(dossierDecisionPath);

  const readyForWriting = boolAt(decision, "readyForPilotStudyWriting");
  const executiveSummary = typeof dossier?.executiveSummary === "object" && dossier.executiveSummary !== null ? dossier.executiveSummary : {};
  const comparativeFindings = typeof dossier?.comparativeFindings === "object" && dossier.comparativeFindings !== null ? dossier.comparativeFindings : {};
  const paperSections = Array.isArray(dossier?.paperSections) ? dossier.paperSections as Array<Record<string, unknown>> : [];
  const limitations = Array.isArray(dossier?.limitations) ? dossier.limitations.map(String) : [];
  const blockers = Array.isArray(dossier?.blockers) ? dossier.blockers.map(String) : [];

  const manuscriptSections = [
    {
      id: "MS-001",
      section: "Evaluation design",
      purpose: "Explain how the pilot compared SODPUB against baseline publishing observations.",
      draft: "We evaluated SODPUB through a structured pilot protocol combining technical readiness evidence, observed rehearsal friction, participant feedback, and baseline publishing observations."
    },
    {
      id: "MS-002",
      section: "Pilot evidence chain",
      purpose: "Summarize generated evidence and readiness gates.",
      draft: `The pilot evidence chain reached ${numberAt(executiveSummary, "supportedClaims") ?? "n/a"} supported claims out of ${numberAt(executiveSummary, "totalClaims") ?? "n/a"} generated claims and was marked ready for study writing.`
    },
    {
      id: "MS-003",
      section: "Baseline comparison",
      purpose: "Report comparative deltas against baseline publishing.",
      draft: `Compared with baseline observations, SODPUB changed skipped steps by ${numberAt(comparativeFindings, "skippedStepsDelta") ?? "n/a"}, failed checks by ${numberAt(comparativeFindings, "failedChecksDelta") ?? "n/a"}, transparency by ${numberAt(comparativeFindings, "transparencyDelta") ?? "n/a"}, and controllability by ${numberAt(comparativeFindings, "controllabilityDelta") ?? "n/a"}.`
    },
    {
      id: "MS-004",
      section: "Interpretation",
      purpose: "State the paper-level interpretation without overclaiming.",
      draft: "The pilot results support the claim that a workflow-driven evidence package can improve auditability and controllability compared with less structured publishing processes, while remaining a prototype-level result."
    },
    {
      id: "MS-005",
      section: "Limitations",
      purpose: "Make limitations explicit.",
      draft: limitations.length
        ? `The interpretation is limited by the following factors: ${limitations.join("; ")}.`
        : "The interpretation is limited by prototype thresholds, sample size, and the distinction between mock connector evidence and production connector certification."
    }
  ];

  const contributionClaims = [
    {
      id: "CLAIM-001",
      claim: "SODPUB provides an auditable evidence chain for dataset publishing.",
      evidencePath: dossierPath,
      status: readyForWriting ? "draft-supported" : "blocked"
    },
    {
      id: "CLAIM-002",
      claim: "SODPUB is comparable against baseline publishing via explicit deltas.",
      evidencePath: dossierPath,
      status: readyForWriting && numberAt(executiveSummary, "baselineRecords") !== null ? "draft-supported" : "blocked"
    },
    {
      id: "CLAIM-003",
      claim: "Pilot findings are suitable as prototype-level learning evidence, not production certification.",
      evidencePath: dossierPath,
      status: readyForWriting ? "draft-supported-with-limitation" : "blocked"
    }
  ];

  const packageReport = {
    schemaVersion: "sodpub-pilot-manuscript-package-1.101.0",
    generatedAt: new Date().toISOString(),
    readyForManuscriptDrafting: readyForWriting && blockers.length === 0,
    sourceDossier: dossierPath,
    sourceDecision: dossierDecisionPath,
    executiveSummary: {
      supportedClaims: numberAt(executiveSummary, "supportedClaims"),
      totalClaims: numberAt(executiveSummary, "totalClaims"),
      baselineRecords: numberAt(executiveSummary, "baselineRecords"),
      empiricalCompletenessScore: numberAt(executiveSummary, "empiricalCompletenessScore"),
      empiricalAcceptanceScore: numberAt(executiveSummary, "empiricalAcceptanceScore")
    },
    manuscriptSections,
    contributionClaims,
    appendixArtifacts: [
      "pilot-study-dossier.json",
      "pilot-study-dossier.md",
      "pilot-baseline-comparison.csv",
      "pilot-findings-claims.csv",
      "pilot-empirical-synthesis.csv"
    ],
    blockers,
    recommendedNextStep: readyForWriting && blockers.length === 0
      ? "convert manuscript package into the target conference template and add citations"
      : "resolve study dossier blockers before manuscript drafting"
  };

  const decisionOut = {
    schemaVersion: "sodpub-pilot-manuscript-package-decision-1.101.0",
    generatedAt: packageReport.generatedAt,
    decision: packageReport.readyForManuscriptDrafting ? "pilot-manuscript-package-ready" : "pilot-manuscript-package-blocked",
    readyForManuscriptDrafting: packageReport.readyForManuscriptDrafting,
    blockers,
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const markdown = [
    "# SODPUB Pilot Manuscript Package",
    "",
    `Generated: ${packageReport.generatedAt}`,
    "",
    "## Manuscript readiness",
    "",
    `- Ready for manuscript drafting: ${packageReport.readyForManuscriptDrafting}`,
    `- Supported claims: ${packageReport.executiveSummary.supportedClaims ?? "n/a"}/${packageReport.executiveSummary.totalClaims ?? "n/a"}`,
    `- Baseline records: ${packageReport.executiveSummary.baselineRecords ?? "n/a"}`,
    "",
    "## Draft sections",
    "",
    ...manuscriptSections.flatMap((section) => [
      `### ${section.id}: ${section.section}`,
      "",
      `Purpose: ${section.purpose}`,
      "",
      section.draft,
      ""
    ]),
    "## Contribution claims",
    "",
    ...contributionClaims.map((claim) => `- ${claim.id}: ${claim.claim} (${claim.status})`),
    "",
    "## Appendix artifacts",
    "",
    ...packageReport.appendixArtifacts.map((artifact) => `- ${artifact}`),
    "",
    "## Blockers",
    "",
    blockers.length ? blockers.map((blocker) => `- ${blocker}`).join("\n") : "- none",
    ""
  ].join("\n");

  const csvRows = [
    ["id", "section", "purpose", "draft"],
    ...manuscriptSections.map((section) => [section.id, section.section, section.purpose, section.draft])
  ];

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-manuscript-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-manuscript-package-decision.json"), JSON.stringify(decisionOut, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-manuscript-package.md"), markdown, "utf-8");
  await writeFile(path.join(outputDir, "pilot-manuscript-sections.csv"), csvRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");

  console.log(JSON.stringify(decisionOut, null, 2));
  if (!packageReport.readyForManuscriptDrafting) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
