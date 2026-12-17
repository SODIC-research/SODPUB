import { evidenceReferencePath, type EvidenceProfileId } from '../../../../packages/core/src/evidenceProfile.js';

type ReportRoute = { label: string; path: string; artifactDirectory: string };

// Directory selections follow the actual API report readers, not inferred publication readiness.
export const readinessRoutes = [
  { id: 'frontend', label: 'Frontend', path: 'frontend-readiness', artifactDirectory: 'frontend' },
  { id: 'integration', label: 'Integration', path: 'integration-health', artifactDirectory: 'integration' },
  { id: 'privacy', label: 'Privacy', path: 'privacy', artifactDirectory: 'privacy' },
  { id: 'release', label: 'Release', path: 'public-release', artifactDirectory: 'release' },
  { id: 'security', label: 'Security', path: 'security-hardening', artifactDirectory: 'security' },
  { id: 'maintainability', label: 'Maintainability', path: 'maintainability', artifactDirectory: 'maintainability' }
] satisfies Array<ReportRoute & { id: string }>;

export const researchRoutes = [
  { label: 'Traceability Matrix', path: 'research-core-traceability-matrix-package', artifactDirectory: 'api-router' },
  { label: 'Audit Report', path: 'research-core-audit-report-package', artifactDirectory: 'api-router' },
  { label: 'Release Capsule', path: 'research-core-release-capsule-package', artifactDirectory: 'api-router' },
  { label: 'Reviewer Handoff', path: 'research-core-reviewer-handoff-package', artifactDirectory: 'api-router' }
] satisfies ReportRoute[];

export const reportExcludedByProfile = (profile: EvidenceProfileId | undefined, route: ReportRoute) =>
  profile === 'dataset' && evidenceReferencePath(route.artifactDirectory + '/');
