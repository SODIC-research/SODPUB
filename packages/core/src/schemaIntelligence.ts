import { DatasetProfile } from "./types.js";

const round = (value: number, digits = 3) => Number(value.toFixed(digits));

export const createPrimaryKeyCandidates = (profile: DatasetProfile) => {
  const candidates = profile.columns
    .map((column) => {
      const missingShare = profile.rowCount === 0 ? 0 : column.missingCount / profile.rowCount;
      const uniqueness = column.nonEmptyCount === 0 ? 0 : column.distinctCount / column.nonEmptyCount;
      const nameHint = /(id|identifier|uuid|key|kennzeichen|ags|ars)$/i.test(column.normalizedName) ? 0.15 : 0;
      const typeHint = column.datatype === "integer" || column.datatype === "string" ? 0.1 : 0;
      const score = round((uniqueness * 0.65) + ((1 - missingShare) * 0.25) + nameHint + typeHint);
      return {
        column: column.name,
        normalizedName: column.normalizedName,
        datatype: column.datatype,
        missingCount: column.missingCount,
        distinctCount: column.distinctCount,
        uniqueness: round(uniqueness),
        score,
        recommended: missingShare === 0 && uniqueness === 1 && score >= 0.9
      };
    })
    .sort((a, b) => b.score - a.score);

  return {
    schemaVersion: "sodpub-primary-key-candidates-1.9.0",
    generatedAt: new Date().toISOString(),
    rowCount: profile.rowCount,
    candidates
  };
};

export const createColumnConstraintProfile = (profile: DatasetProfile) => ({
  schemaVersion: "sodpub-column-constraint-profile-1.9.0",
  generatedAt: new Date().toISOString(),
  rowCount: profile.rowCount,
  columnCount: profile.columnCount,
  constraints: profile.columns.map((column) => {
    const missingShare = profile.rowCount === 0 ? 0 : column.missingCount / profile.rowCount;
    const distinctShare = column.nonEmptyCount === 0 ? 0 : column.distinctCount / column.nonEmptyCount;
    return {
      column: column.name,
      normalizedName: column.normalizedName,
      datatype: column.datatype,
      required: column.missingCount === 0,
      nullable: column.missingCount > 0,
      missingShare: round(missingShare),
      distinctShare: round(distinctShare),
      uniqueCandidate: column.missingCount === 0 && distinctShare === 1,
      examples: column.examples,
      csvwDatatype: column.datatype === "integer"
        ? "integer"
        : column.datatype === "decimal"
          ? "decimal"
          : column.datatype === "boolean"
            ? "boolean"
            : column.datatype === "date"
              ? "date"
              : "string"
    };
  })
});

export const createSchemaDriftPolicy = (profile: DatasetProfile) => ({
  schemaVersion: "sodpub-schema-drift-policy-1.9.0",
  generatedAt: new Date().toISOString(),
  policy: {
    unknownColumns: "warn",
    missingRequiredColumns: "block-publication",
    datatypeChange: "human-review",
    nullableChange: "human-review",
    headerRename: "human-review"
  },
  baselineSchema: profile.columns.map((column) => ({
    name: column.name,
    normalizedName: column.normalizedName,
    datatype: column.datatype,
    required: column.missingCount === 0
  }))
});

export const createSchemaValidationPlan = (profile: DatasetProfile) => {
  const primaryKeys = createPrimaryKeyCandidates(profile);
  const constraints = createColumnConstraintProfile(profile);
  const recommendedPrimaryKeys = primaryKeys.candidates.filter((candidate) => candidate.recommended);
  return {
    schemaVersion: "sodpub-schema-validation-plan-1.9.0",
    generatedAt: new Date().toISOString(),
    validationSteps: [
      {
        order: 1,
        step: "validate-required-columns",
        description: "Check whether all baseline columns are present in future releases.",
        blocking: true
      },
      {
        order: 2,
        step: "validate-datatypes",
        description: "Check whether values remain compatible with inferred CSVW datatypes.",
        blocking: false,
        reviewRequired: true
      },
      {
        order: 3,
        step: "validate-primary-key-candidates",
        description: "Check uniqueness and non-nullness for recommended identifier columns.",
        blocking: recommendedPrimaryKeys.length > 0
      },
      {
        order: 4,
        step: "validate-controlled-metadata",
        description: "Check whether generated DCAT and CSVW metadata still match the dataset schema.",
        blocking: false,
        reviewRequired: true
      }
    ],
    recommendedPrimaryKeys,
    constraintCount: constraints.constraints.length
  };
};

export const createForeignKeyCandidateHints = (profile: DatasetProfile) => ({
  schemaVersion: "sodpub-foreign-key-candidate-hints-1.9.0",
  generatedAt: new Date().toISOString(),
  hints: profile.columns
    .filter((column) => /(id|identifier|key|code|ags|ars)$/i.test(column.normalizedName))
    .map((column) => ({
      column: column.name,
      normalizedName: column.normalizedName,
      datatype: column.datatype,
      distinctCount: column.distinctCount,
      nonEmptyCount: column.nonEmptyCount,
      confidence: column.missingCount === 0 ? 0.7 : 0.5,
      note: "This is a naming-based hint only. External reference data are required to confirm a foreign key."
    }))
});
