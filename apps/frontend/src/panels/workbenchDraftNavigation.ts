import type { WorkbenchDraftKind } from '../../../../packages/core/src/workbenchDrafts.js';
import type { PublicationWorkflowDestination } from '../../../../packages/core/src/publicationWorkflow.js';
import type { EditableWorkbenchArea } from './useWorkbenchAreas.js';

export type WorkbenchDraftDestination = WorkbenchDraftKind | 'overview';
export type WorkbenchDraftNavigation = { id: string; jobId: string } & (
  { kind: WorkbenchDraftDestination; workflow?: never } | { kind: 'workflow'; workflow: PublicationWorkflowDestination }
  | { kind: 'area'; area: EditableWorkbenchArea; workflow?: never }
);
/** Shared by saved-draft links and workflow/handoff links. Null destinations are outside the editor areas. */
export function workbenchNavigationArea(request: WorkbenchDraftNavigation): EditableWorkbenchArea | 'review' | null {
  if (request.kind === 'overview') return null;
  if (request.kind === 'area') return request.area;
  if (request.kind !== 'workflow') return request.kind === 'csv-review' ? 'review' : request.kind === 'metadata' ? 'metadata' : 'semantic';
  switch (request.workflow) {
    case 'review': return 'review';
    case 'metadata': return 'metadata';
    case 'rdf': case 'composition': return 'semantic';
    case 'ckan': case 'piveau': case 'distribution': case 'portal-targets': return 'publication';
    default: return null;
  }
}
