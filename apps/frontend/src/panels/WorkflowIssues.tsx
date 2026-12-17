import type { PublicationWorkflowDestination } from '../../../../packages/core/src/publicationWorkflow.js';
import { METADATA_DRAFT_FIELDS } from '../../../../packages/core/src/workbenchDrafts.js';
import type { TFunction, TranslationKey } from '../i18n.js';
import '../workflow-issues.css';

type Hint = { message: TranslationKey; destination: PublicationWorkflowDestination | null; detail?: string };
const exact: Record<string, Hint> = {
  'csv-review-required': { message: 'workflow.issue.csvReview', destination: 'review' },
  'metadata-review-required': { message: 'workflow.issue.metadataReview', destination: 'metadata' },
  'metadata-official-validation-required': { message: 'ckan.block.metadata', destination: 'metadata' },
  'semantic-mapping-stale': { message: 'workflow.issue.mapping', destination: 'rdf' },
  'metadata-evidence-unavailable': { message: 'workflow.issue.metadataUnavailable', destination: 'metadata' },
  'approval-evidence-unavailable': { message: 'workflow.issue.approvalUnavailable', destination: 'approvals' },
  'privacy-role-signoff-required': { message: 'workflow.issue.privacy', destination: 'approvals' },
  'privacy-role-not-required-by-retained-policy': { message: 'workflow.issue.privacyNotRequired', destination: null },
  'package-stale': { message: 'workflow.issue.packageStale', destination: 'package' },
  'package-assessment-required': { message: 'workflow.issue.packageAssessment', destination: 'package' },
  'package-evidence-unavailable': { message: 'workflow.issue.packageAssessment', destination: 'package' },
  'post-processing-pending': { message: 'workflow.issue.operationPending', destination: 'operations' },
  'publication-operation-pending': { message: 'workflow.issue.operationPending', destination: 'operations' },
  'referenced-rdf-operation-pending': { message: 'workflow.issue.referencedOperation', destination: 'operations' },
  'operation-coordinator-unavailable': { message: 'workflow.issue.coordinatorUnavailable', destination: 'operations' },
  'publication-inspection-required': { message: 'operations.inspectionRequired', destination: 'operations' },
  'ckan-preview-unavailable': { message: 'workflow.issue.previewUnavailable', destination: 'ckan' },
  'piveau-preview-unavailable': { message: 'workflow.issue.previewUnavailable', destination: 'piveau' },
  'ckan-not-configured': { message: 'ckan.block.config', destination: 'portal-targets' },
  'ckan-base-url-invalid': { message: 'ckan.block.url', destination: 'portal-targets' },
  'ckan-owner-organization-required': { message: 'ckan.block.org', destination: 'portal-targets' },
  'ckan-license-mapping-required': { message: 'ckan.block.license', destination: 'portal-targets' },
  'piveau-url-required': { message: 'piveau.url', destination: 'portal-targets' },
  'piveau-key-required': { message: 'piveau.key', destination: 'portal-targets' },
  'piveau-catalogue-required': { message: 'piveau.catalogueMissing', destination: 'portal-targets' },
  'piveau-distribution-url-required': { message: 'piveau.urlMissing', destination: 'metadata' },
  'piveau-distribution-rdf-mismatch': { message: 'piveau.rdfMismatch', destination: 'metadata' }
};
const roleMessages: Record<string, TranslationKey> = {
  'missing-signoff': 'ckan.block.missing', 'blocking-signoff': 'ckan.block.blocking',
  'missing-rationale': 'ckan.block.rationale', 'stale-signoff': 'ckan.block.stale',
  'unverified-signoff': 'workflow.issue.unverifiedSignoff', 'distinct-reviewer-required': 'workflow.issue.distinctReviewer'
};
const roleLabels: Record<string, TranslationKey> = { 'data-steward': 'ckan.role.steward', 'privacy-reviewer': 'ckan.role.privacy',
  auditor: 'ckan.role.auditor', admin: 'ckan.role.admin', operator: 'ckan.role.operator' };

/** Presentation only. A hint or navigation click never grants readiness or repeats a mutation. */
function explain(reason: string, fallback: PublicationWorkflowDestination, t: TFunction): Hint {
  if (Object.hasOwn(exact, reason)) return exact[reason];
  const colon = reason.indexOf(':'), prefix = colon < 0 ? reason : reason.slice(0, colon), suffix = colon < 0 ? '' : reason.slice(colon + 1);
  if (prefix === 'metadata-field' && suffix) return { message: 'workflow.issue.missingField', destination: 'metadata',
    detail: (METADATA_DRAFT_FIELDS as readonly string[]).includes(suffix) ? t(('publication.field.' + suffix) as TranslationKey) : suffix };
  if (prefix === 'official-validation') return { message: 'workflow.issue.validation', destination: 'metadata' };
  if (Object.hasOwn(roleMessages, prefix) && suffix) return { message: roleMessages[prefix], destination: 'approvals',
    detail: Object.hasOwn(roleLabels, suffix) ? t(roleLabels[suffix]) : suffix };
  if (prefix === 'ckan-additional-distribution-hosting' || prefix === 'piveau-additional-distribution-hosting')
    return { message: 'metadataDistributions.hostingBlocked', destination: 'distribution', detail: suffix.split(':')[0] };
  if (prefix === 'piveau-additional-distribution-rdf-mismatch') return { message: 'metadataDistributions.rdfMismatch', destination: 'metadata', detail: suffix };
  if (reason.startsWith('piveau-managed-distribution-')) return { message: 'workflow.issue.hosting', destination: 'distribution' };
  if (reason === 'publication-not-observed') return { message: 'workflow.issue.publicationObservation', destination: fallback };
  if (reason === 'portal-preflight-required') return { message: 'workflow.issue.preflight', destination: fallback };
  return { message: 'workflow.issue.unknown', destination: fallback };
}

export default function WorkflowIssues({ reasons, destination, t, onNavigate, disabled = false, canNavigate }: {
  reasons: string[]; destination: PublicationWorkflowDestination; t: TFunction;
  onNavigate?: (destination: PublicationWorkflowDestination) => void; disabled?: boolean;
  canNavigate?: (destination: PublicationWorkflowDestination) => boolean;
}) {
  if (!reasons.length) return null;
  // Preserve original code order and complete diagnostics; only identical explanatory rows are combined.
  const rows = new Map<string, Hint>();
  for (const reason of reasons) { const hint = explain(reason, destination, t); rows.set(JSON.stringify([hint.message, hint.destination, hint.detail]), hint); }
  return <div className="workflowIssues">
    <ul>{[...rows.values()].map((hint, index) => <li key={index}>
      <span>{t(hint.message)}{hint.detail && <> <strong>{hint.detail}</strong></>}</span>
      {onNavigate && hint.destination && <button type="button" className="ghostAction"
        disabled={disabled || Boolean(canNavigate && !canNavigate(hint.destination))}
        onClick={() => { if (!disabled && hint.destination && (!canNavigate || canNavigate(hint.destination))) onNavigate(hint.destination); }}>
        {t('workflow.open')}: {t(('workflow.destination.' + hint.destination) as TranslationKey)}
      </button>}
    </li>)}</ul>
    <details><summary>{t('workflow.issue.diagnostics')}</summary><ul>{reasons.map((reason, index) => <li key={index}><code>{reason}</code></li>)}</ul></details>
  </div>;
}
