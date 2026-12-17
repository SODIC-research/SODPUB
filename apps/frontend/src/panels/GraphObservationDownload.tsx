import { useEffect, useState } from 'react';
import type { previewInstanceRdf } from '../../../../services/api/src/instanceRdf.js';
import type { TFunction } from '../i18n.js';

export function GraphObservationDownload({ preview, disabled, t }: { preview: Awaited<ReturnType<typeof previewInstanceRdf>>; disabled: boolean; t: TFunction }) {
  const [error, setError] = useState(false);
  useEffect(() => { setError(false); }, [preview]);
  const download = () => {
    if (disabled) return;
    try {
      const snapshot = { schemaVersion: 'sodpub-combined-graph-observation-1', observationOnly: true, downloadedAt: new Date().toISOString(),
        revision: preview.revision, generator: preview.methodVersion, sourceSha256: preview.sourceSha256, csvwSha256: preview.csvwSha256,
        applicationSha256: preview.applicationSha256, relationReviewsSha256: preview.relationReviewsSha256,
        nestedResourceReviewsSha256: preview.nestedResourceReviewsSha256, nestedRelationReviewsSha256: preview.nestedRelationReviewsSha256,
        targets: preview.targetEvidence.map(entry => ({ jobId: entry.targetJobId, snapshotSha256: entry.targetSnapshot,
          ...(entry.sourceResourceKey ? { sourceResourceKey: entry.sourceResourceKey, sourceSnapshotSha256: entry.sourceSnapshot, sourceChildReviewsSha256: entry.sourceChildReview?.historySha256 } : {}),
          ...(entry.targetResourceKey ? { resourceKey: entry.targetResourceKey, childReviewsSha256: entry.targetChildReview?.historySha256 } : {}) })),
        candidateTurtleSha256: preview.turtleSha256, graphPolicy: preview.graphPolicy ?? null, graphPolicyAssessment: preview.graphPolicyAssessment ?? null,
        graphPolicyPassed: preview.graphPolicyAssessment?.passed ?? null, report: preview.combinedRelations };
      const url = URL.createObjectURL(new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' }));
      const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'sodpub-graph-observation-' + preview.revision.slice(0, 12) + '.json';
      try { anchor.click(); } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
      setError(false);
    } catch { setError(true); }
  };
  return <div>
    <p>{t('instanceRdf.graphObservationScope')}</p>
    <button type="button" disabled={disabled} onClick={download}>{t('instanceRdf.graphObservationDownload')}</button>
    {error && <p role="alert">{t('instanceRdf.graphObservationError')}</p>}
  </div>;
}
