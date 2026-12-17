/** Evidence breadth only; this never changes CSV rules, quality scores, model review or publication gates. */
export const EVIDENCE_PROFILE_METHOD = 'sodpub-evidence-profile-1' as const;
export type EvidenceProfileId = 'dataset' | 'full';
export const DATASET_EVIDENCE_SCHEMA = 'sodpub-evidence-package-2' as const;
export const EVIDENCE_REFERENCE_DIRECTORIES = [
  'api-router', 'maintainability', 'refactoring', 'ci', 'api', 'docs', 'cli', 'testing', 'frontend'
] as const;
export const isEvidenceProfile = (value: unknown): value is EvidenceProfileId => value === 'dataset' || value === 'full';

export function effectiveEvidenceProfile(value?: EvidenceProfileId): EvidenceProfileId {
  if (value === undefined) return 'full';
  if (!isEvidenceProfile(value)) throw new Error('evidence-profile-invalid');
  return value;
}

export const evidenceReferencePath = (relative: string) =>
  EVIDENCE_REFERENCE_DIRECTORIES.some(directory => relative.startsWith(directory + '/'));
/** Preserve every legacy binding byte when the option was absent. */
export function evidenceProfileBinding(value?: EvidenceProfileId) {
  effectiveEvidenceProfile(value);
  return value === undefined ? [] : [{ methodVersion: EVIDENCE_PROFILE_METHOD, evidenceProfile: value }];
}

export type DatasetEvidenceScope = {
  methodVersion: typeof EVIDENCE_PROFILE_METHOD;
  id: 'dataset';
  omittedReferenceArtifacts: number;
  excludedDirectories: typeof EVIDENCE_REFERENCE_DIRECTORIES;
};

export function isDatasetEvidenceScope(value: unknown, omitted: number): value is DatasetEvidenceScope {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const v = value as DatasetEvidenceScope;
  return Object.keys(v).length === 4 && v.methodVersion === EVIDENCE_PROFILE_METHOD && v.id === 'dataset'
    && v.omittedReferenceArtifacts === omitted
    && JSON.stringify(v.excludedDirectories) === JSON.stringify(EVIDENCE_REFERENCE_DIRECTORIES);
}
