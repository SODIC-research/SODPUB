import { canonicalProcessEventSelection, isProcessEventCollection, PROCESS_EVENT_EXPORT_FORMATS, PROCESS_EVENT_XES_SCHEMA, type ProcessEventExportFormat, type ProcessEventSelection, type ProcessAuditSnapshot } from '../../../../packages/core/src/processEventCollections.js';
import { readWorkbenchDraftBytes } from './workbenchDraftClient.js';
import { digestArchivalBytes } from './archivalDownload.js';

export class ProcessExportError extends Error {
  constructor(readonly code: 'denied' | 'conflict' | 'tooLarge' | 'representation' | 'failed') { super(code); }
}
/** Verify complete bytes and request binding before any caller can create a downloadable object URL. */
export async function readProcessExport(options: {
  url: string; headers: Record<string, string>; format: ProcessEventExportFormat; snapshot: ProcessAuditSnapshot; signal: AbortSignal; maximumBytes: number;
  selection?: ProcessEventSelection; caseId?: string;
}) {
  const { selection, snapshot, format, signal } = options;
  const selectionHash = selection ? await digestArchivalBytes(new TextEncoder().encode(canonicalProcessEventSelection(selection))) : undefined;
  signal.throwIfAborted();
  const response = await fetch(options.url, { method: selection ? 'POST' : 'GET', headers: { ...options.headers, ...(selection ? { 'Content-Type': 'application/json' } : {}) },
    ...(selection ? { body: JSON.stringify({ ...selection, format }) } : {}), cache: 'no-store', redirect: 'error', signal });
  if (!response.ok) {
    await response.body?.cancel().catch(() => undefined);
    throw new ProcessExportError([401, 403].includes(response.status) ? 'denied' : response.status === 409 ? 'conflict' : response.status === 413 ? 'tooLarge' : response.status === 422 && format === 'xes' ? 'representation' : 'failed');
  }
  const digest = response.headers.get('X-SODPUB-Export-SHA256'), lengthHeader = response.headers.get('Content-Length');
  const length = lengthHeader && /^[1-9][0-9]*$/.test(lengthHeader) ? Number(lengthHeader) : NaN;
  if (!digest || !/^[a-f0-9]{64}$/.test(digest) || !Number.isSafeInteger(length) || length < 1 || length > options.maximumBytes
    || response.headers.get('Content-Type')?.split(';')[0].trim() !== PROCESS_EVENT_EXPORT_FORMATS[format]
    || response.headers.get('X-SODPUB-Audit-Store') !== snapshot.storeId || response.headers.get('X-SODPUB-Audit-Head-Sequence') !== String(snapshot.headSequence)
    || response.headers.get('X-SODPUB-Audit-Head-SHA256') !== (snapshot.headSha256 ?? 'none')
    || format === 'xes' && response.headers.get('X-SODPUB-Process-Schema') !== PROCESS_EVENT_XES_SCHEMA
    || format === 'xes' && !selection && (!options.caseId || response.headers.get('X-SODPUB-Process-Case') !== options.caseId)
    || selection && (response.headers.get('X-SODPUB-Selection-SHA256') !== selectionHash || response.headers.get('X-SODPUB-Process-Schema') !== (format === 'xes' ? PROCESS_EVENT_XES_SCHEMA : 'sodpub-process-event-collection-1'))) {
    await response.body?.cancel().catch(() => undefined); throw new ProcessExportError('failed');
  }
  const bytes = await readWorkbenchDraftBytes(response, options.maximumBytes, signal);
  if (bytes.byteLength !== length || await digestArchivalBytes(bytes) !== digest) throw new ProcessExportError('failed');
  if (format === 'json') {
    const value: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    if (selection) {
      if (!isProcessEventCollection(value) || value.selectionSha256 !== selectionHash || canonicalProcessEventSelection(value.selection) !== canonicalProcessEventSelection(selection)) throw new ProcessExportError('failed');
    } else {
      const log = value as { schemaVersion?: string; caseId?: string; source?: ProcessAuditSnapshot } | null;
      if (!log || log.schemaVersion !== 'sodpub-process-event-log-1' || log.caseId !== options.caseId || log.source?.storeId !== snapshot.storeId
        || log.source.headSequence !== snapshot.headSequence || log.source.headSha256 !== snapshot.headSha256) throw new ProcessExportError('failed');
    }
  }
  signal.throwIfAborted(); return { bytes, sha256: digest, selectionSha256: selectionHash };
}
