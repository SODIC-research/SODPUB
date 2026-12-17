import type { RunLogEntry } from './types.js';

/** Actual sequential artifact writers, not independently activated BPMN workers. */
export const PIPELINE_ARTIFACT_GROUPS = [
  { id: 'core', step: 'evidence-core' },
  { id: 'privacyRelease', step: 'evidence-privacy-release' },
  { id: 'governance', step: 'evidence-governance' },
  { id: 'researchOrchestration', step: 'evidence-research-orchestration' },
  { id: 'architecture', step: 'evidence-architecture' },
  { id: 'workbenchOperations', step: 'evidence-workbench-operations' },
  { id: 'integrationDistribution', step: 'evidence-integration-distribution' }
] as const;
export type PipelineArtifactGroupId = typeof PIPELINE_ARTIFACT_GROUPS[number]['id'];
export type PipelineArtifactObserver = {
  onCheckpoint?: () => void | Promise<void>;
  artifactProgress?: boolean;
  onProgress?: (entry: RunLogEntry) => void | Promise<void>;
};

/** Observer entries do not modify the historical scientific core run-log array. */
export async function observeArtifactGroup(input: PipelineArtifactObserver, group: PipelineArtifactGroupId, status: 'started' | 'completed') {
  if (status === 'started') await input.onCheckpoint?.();
  const index = PIPELINE_ARTIFACT_GROUPS.findIndex(entry => entry.id === group);
  if (index < 0) throw new Error('Unknown artifact group');
  if (input.artifactProgress && input.onProgress) await input.onProgress({ step: PIPELINE_ARTIFACT_GROUPS[index].step, status, timestamp: new Date().toISOString(),
    details: { artifactGroup: { id: group, position: index + 1, total: PIPELINE_ARTIFACT_GROUPS.length } } });
  // Completion happened before a late stop; preserve that observation first.
  if (status === 'completed') await input.onCheckpoint?.();
}
