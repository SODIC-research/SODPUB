import { parseTurtle, term } from '@sodpub/core';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { comparePiveauMetadata } from './piveauComparison.js';
import { resolvePiveauTarget } from './portalTargets.js';
import { resolvePortalRecord } from './portalRecordState.js';
import { withMetadataLock } from './metadataMutation.js';

/** Explicit read-only check of the currently configured catalogue, not a publication retry. */
export async function checkPiveauStatus(jobId: string, jobDir?: string) {
  if (!/^[0-9a-f-]{36}$/i.test(jobId)) throw new Error('Invalid job ID');
  const legacy = { baseUrl: process.env.PIVEAU_BASE_URL?.trim().replace(/\/+$/, '') ?? '', catalogue: process.env.PIVEAU_CATALOGUE_ID?.trim() ?? '', apiKey: process.env.PIVEAU_API_KEY?.trim() ?? '' };
  const captured = jobDir ? await withMetadataLock(jobDir, async () => {
    const resolved = await resolvePiveauTarget(jobDir, legacy);
    return { resolved, recordTarget: await resolvePortalRecord(jobDir, 'piveau', resolved.settings, resolved.binding),
      local: await readFile(path.join(jobDir, 'metadata/dcat-ap-de.ttl'), 'utf8').catch(() => null) };
  }) : { resolved: { settings: legacy, binding: undefined }, recordTarget: null, local: null };
  const { baseUrl: target, catalogue, apiKey } = captured.resolved.settings;
  const url = new URL(target);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash
    || !/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}$/.test(catalogue) || !apiKey) throw new Error('Invalid piveau configuration');
  const originalId = captured.recordTarget?.binding.recordId ?? 'sodpub-' + jobId;
  const base = { schemaVersion: 'sodpub-piveau-status-1' as const, target, catalogue, originalId,
    checkedAt: new Date().toISOString(), indexing: 'not-checked' as const, ...(captured.recordTarget ? { recordTarget: captured.recordTarget.binding } : {}), ...(captured.resolved.binding ? { portalTarget: captured.resolved.binding } : {}) };
  type Status = 'available' | 'not-found' | 'unauthorized' | 'unavailable' | 'invalid-response';
  const local = captured.local;
  const result = (status: Status, httpStatus: number | null, comparison: ReturnType<typeof comparePiveauMetadata> | null = null) => ({ ...base, status, httpStatus, comparison });
  let response: Response | undefined;
  try {
    response = await fetch(`${target}/catalogues/${encodeURIComponent(catalogue)}/datasets/origin?originalId=${encodeURIComponent(originalId)}`, {
      method: 'GET', headers: { Accept: 'text/turtle', 'X-API-Key': apiKey },
      redirect: 'error', signal: AbortSignal.timeout(15_000), cache: 'no-store'
    });
    if (response.status === 404) return result('not-found', 404);
    if ([401, 403].includes(response.status)) return result('unauthorized', response.status);
    if (!response.ok) return result('unavailable', response.status);
    if (response.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'text/turtle' || !response.body) return result('invalid-response', response.status);
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = []; let size = 0;
    try {
      while (true) {
        const chunk = await reader.read(); if (chunk.done) break;
        size += chunk.value.byteLength;
        if (size > 2 * 1024 * 1024) return result('invalid-response', response.status);
        chunks.push(chunk.value);
      }
    } finally { await reader.cancel().catch(() => {}); reader.releaseLock(); }
    try {
      const remote = Buffer.concat(chunks).toString('utf8');
      const graph = parseTurtle(remote);
      if (!graph.getQuads(null, term('rdf', 'type'), term('dcat', 'Dataset'), null).length) return result('invalid-response', response.status);
      let comparison: ReturnType<typeof comparePiveauMetadata> | null = null;
      if (local !== null) {
        try { comparison = comparePiveauMetadata(local, remote); } catch { /* Availability remains independent of comparison. */ }
      }
      return result('available', response.status, comparison);
    } catch { return result('invalid-response', response.status); }
  } catch { return result('unavailable', response?.status ?? null); }
  finally { await response?.body?.cancel().catch(() => {}); }
}
