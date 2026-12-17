export type DissertationEvaluationRunRecord = {
  jobId: string;
  datasetTitle: string;
  condition: "ad-hoc" | "portal-native" | "sodpub";
  rows: number;
  columns: number;
  qualityBefore: number;
  qualityAfter: number;
  qualityDelta: number;
  qualityMethodologyVersion?: string;
  dataQualityBefore?: number;
  dataQualityAfter?: number;
  metadataBefore?: number;
  metadataAfter?: number;
  metadataDelta?: number;
  acceptedChanges: number;
  rejectedChanges: number;
  validationIssuesAfter: number;
  validationViolationsAfter: number;
  evidenceArtifactCount?: number;
  verifiedChecksums?: number;
  timeToPublicationSeconds?: number | null;
};

const round = (value: number, digits = 3) => Number(value.toFixed(digits));

const avg = (values: number[]) => values.length === 0 ? 0 : values.reduce((sum, value) => sum + value, 0) / values.length;

const median = (values: number[]) => {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle];
};

export const createDissertationStudyProtocol = () => ({
  schemaVersion: "sodpub-dissertation-study-protocol-1.40.0",
  generatedAt: new Date().toISOString(),
  objective: "Evaluate whether SODPUB improves auditability, metadata readiness, and measurable CSV publication quality compared with ad-hoc and portal-native workflows.",
  researchQuestions: [
    {
      id: "RQ1",
      question: "To what extent does SODPUB increase measurable CSV and metadata quality after publication preparation?"
    },
    {
      id: "RQ2",
      question: "To what extent does SODPUB increase process auditability and evidence completeness?"
    },
    {
      id: "RQ3",
      question: "Which rule types create the largest review burden or the largest accepted quality improvement?"
    }
  ],
  recommendedDesign: {
    type: "within-dataset comparative evaluation",
    conditions: ["ad-hoc", "portal-native", "sodpub"],
    minimumRunsPerCondition: 6,
    recommendedDatasets: "At least 5 heterogeneous CSV datasets with different delimiter, date, missing-value, and metadata-quality profiles."
  },
  primaryMeasures: [
    "qualityAfter",
    "qualityDelta",
    "metadataDelta",
    "validationViolationsAfter",
    "evidenceArtifactCount",
    "verifiedChecksums",
    "acceptedChanges",
    "timeToPublicationSeconds"
  ],
  reportingRule: "Report descriptive statistics first. Use inferential statistics only when sample size, independence assumptions, and study design justify it."
});

export const createEvaluationRunRecordSchema = () => ({
  schemaVersion: "sodpub-evaluation-run-record-schema-1.40.0",
  generatedAt: new Date().toISOString(),
  fields: {
    jobId: "string",
    datasetTitle: "string",
    condition: "ad-hoc|portal-native|sodpub",
    rows: "number",
    columns: "number",
    qualityBefore: "number",
    qualityAfter: "number",
    qualityDelta: "number",
    qualityMethodologyVersion: "string (legacy-unversioned for earlier runs)",
    dataQualityBefore: "number",
    dataQualityAfter: "number",
    metadataBefore: "number",
    metadataAfter: "number",
    metadataDelta: "number",
    acceptedChanges: "number",
    rejectedChanges: "number",
    validationIssuesAfter: "number",
    validationViolationsAfter: "number",
    evidenceArtifactCount: "number",
    verifiedChecksums: "number",
    timeToPublicationSeconds: "number|null"
  },
  rule: "Each run record should be derived from validated evidence artifacts, not manual copy-paste tables."
});

export const createConditionComparisonTemplate = () => ({
  schemaVersion: "sodpub-condition-comparison-template-1.40.0",
  generatedAt: new Date().toISOString(),
  conditions: [
    {
      condition: "ad-hoc",
      expectedEvidence: ["submitted CSV", "operator notes", "manual quality assessment"]
    },
    {
      condition: "portal-native",
      expectedEvidence: ["portal metadata record", "portal validation output if available", "publication timestamp"]
    },
    {
      condition: "sodpub",
      expectedEvidence: ["full SODPUB evidence package", "checksums", "run log", "review ledger", "metadata and validation artifacts"]
    }
  ],
  comparisonColumns: [
    "condition",
    "dataset",
    "qualityBefore",
    "qualityAfter",
    "qualityDelta",
    "metadataDelta",
    "validationViolationsAfter",
    "evidenceArtifactCount",
    "timeToPublicationSeconds"
  ]
});

export const createBatchEvaluationAggregationPlan = () => ({
  schemaVersion: "sodpub-batch-evaluation-aggregation-plan-1.40.0",
  generatedAt: new Date().toISOString(),
  aggregationLevels: [
    "per run",
    "per dataset",
    "per condition",
    "overall study"
  ],
  statistics: [
    "n",
    "mean",
    "median",
    "min",
    "max",
    "standard deviation where n >= 2"
  ],
  groupingKeys: ["condition", "datasetTitle"],
  outputArtifact: "evaluation/dissertation-evaluation-aggregation.json"
});

export const createDescriptiveStatisticsTemplate = () => ({
  schemaVersion: "sodpub-descriptive-statistics-template-1.40.0",
  generatedAt: new Date().toISOString(),
  metrics: [
    "qualityDelta",
    "metadataDelta",
    "acceptedChanges",
    "validationViolationsAfter",
    "evidenceArtifactCount",
    "verifiedChecksums",
    "timeToPublicationSeconds"
  ],
  template: {
    metric: "string",
    condition: "string",
    n: "number",
    mean: "number",
    median: "number",
    min: "number",
    max: "number",
    sd: "number|null"
  }
});

export const createValidityThreatRegister = () => ({
  schemaVersion: "sodpub-validity-threat-register-1.40.0",
  generatedAt: new Date().toISOString(),
  threats: [
    {
      category: "internal validity",
      threat: "Learning effects across conditions",
      mitigation: "Counterbalance condition order or use different operators per condition."
    },
    {
      category: "construct validity",
      threat: "Quality score may not capture domain-specific data value",
      mitigation: "Report SODPUB quality metrics separately from domain-specific usefulness."
    },
    {
      category: "external validity",
      threat: "Small or homogeneous datasets may not represent real portal publishing work",
      mitigation: "Use heterogeneous datasets from multiple administrative domains."
    },
    {
      category: "conclusion validity",
      threat: "Small n can make inferential tests unstable",
      mitigation: "Use descriptive statistics and confidence intervals where justified."
    },
    {
      category: "tool validity",
      threat: "SODPUB evidence completeness may favor SODPUB over baselines",
      mitigation: "Separate artifact completeness from data-quality and metadata-quality measures."
    }
  ]
});

export const createDissertationEvaluationApiContract = () => ({
  schemaVersion: "sodpub-dissertation-evaluation-api-contract-1.40.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/evaluation/dissertation",
      purpose: "Read dissertation evaluation protocol, run-record schema, comparison template, aggregation plan, statistics template, validity threats, and API contract."
    },
    {
      method: "POST",
      path: "/api/evaluation/aggregate",
      purpose: "Aggregate completed SODPUB jobs into dissertation evaluation run records and descriptive statistics."
    }
  ],
  aggregationRequest: {
    jobIds: "string[] optional",
    condition: "ad-hoc|portal-native|sodpub optional default=sodpub"
  }
});

const sd = (values: number[]) => {
  if (values.length < 2) return null;
  const mean = avg(values);
  const variance = values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (values.length - 1);
  return round(Math.sqrt(variance));
};

const summarizeMetric = (runs: DissertationEvaluationRunRecord[], metric: keyof DissertationEvaluationRunRecord) => {
  const values = runs.map((run) => run[metric]).filter((value): value is number => typeof value === "number" && Number.isFinite(value));
  return {
    metric,
    n: values.length,
    mean: round(avg(values)),
    median: round(median(values)),
    min: values.length === 0 ? 0 : Math.min(...values),
    max: values.length === 0 ? 0 : Math.max(...values),
    sd: sd(values)
  };
};

export const createDissertationEvaluationAggregation = (runs: DissertationEvaluationRunRecord[]) => {
  const versions = new Set(runs.map((run) => run.qualityMethodologyVersion ?? "legacy-unversioned"));
  if (versions.size > 1) throw new Error("Cannot aggregate different quality methodology versions. Re-evaluate the inputs using one version.");
  const byCondition = new Map<string, DissertationEvaluationRunRecord[]>();
  for (const run of runs) {
    byCondition.set(run.condition, [...(byCondition.get(run.condition) ?? []), run]);
  }

  const metrics: Array<keyof DissertationEvaluationRunRecord> = [
    "qualityDelta",
    "dataQualityBefore",
    "dataQualityAfter",
    "metadataDelta",
    "acceptedChanges",
    "validationViolationsAfter",
    "evidenceArtifactCount",
    "verifiedChecksums",
    "timeToPublicationSeconds"
  ];

  return {
    schemaVersion: "sodpub-dissertation-evaluation-aggregation-1.40.0",
    qualityMethodologyVersion: [...versions][0] ?? null,
    generatedAt: new Date().toISOString(),
    runCount: runs.length,
    conditions: Array.from(byCondition.entries()).map(([condition, conditionRuns]) => ({
      condition,
      runCount: conditionRuns.length,
      statistics: metrics.map((metric) => summarizeMetric(conditionRuns, metric))
    })),
    overall: metrics.map((metric) => summarizeMetric(runs, metric)),
    runs,
    interpretation: "This aggregation is descriptive. It does not by itself establish causal effectiveness."
  };
};
