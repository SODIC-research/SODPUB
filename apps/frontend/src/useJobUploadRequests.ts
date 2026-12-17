import { useCallback, useEffect, useRef, useState } from 'react';
import { boundUploadPrefix, readPendingJobUploads, forgetPendingJobUpload, inspectJobUpload, BoundUploadClientError, type PendingJobUpload } from './jobUploadClient.js';
import type { JobUploadObservation } from '../../../packages/core/src/jobUploadProtocol.js';

export function useJobUploadRequests(apiBase: string, principalId: string | null, headers: Record<string, string>) {
  const prefix = boundUploadPrefix(apiBase, principalId), headersKey = JSON.stringify(headers), key = JSON.stringify([prefix, headersKey]);
  const context = useRef(key); context.current = key;
  const [snapshot, setSnapshot] = useState<{ key: string; records: PendingJobUpload[]; selected: string | null; error: string | null } | null>(null);
  const [reading, setReading] = useState<string | null>(null), [observed, setObserved] = useState<{ key: string; id: string; value: JobUploadObservation } | null>(null);
  const controller = useRef<AbortController | null>(null), generation = useRef(0), loadGeneration = useRef(0), mounted = useRef(false);
  const reload = useCallback(async (preferred?: string | null) => {
    const load = ++loadGeneration.current;
    try { const records = await readPendingJobUploads(prefix); if (!mounted.current || context.current !== key || load !== loadGeneration.current) return;
      setSnapshot(previous => ({ key, records, selected: preferred !== undefined ? preferred : previous?.key === key ? previous.selected : records[0]?.request.requestId ?? null, error: null }));
    } catch (e) { if (mounted.current && context.current === key && load === loadGeneration.current) setSnapshot(previous => ({ key, records: previous?.key === key ? previous.records : [], selected: previous?.key === key ? previous.selected : null, error: e instanceof BoundUploadClientError ? e.code : 'storage' })); }
  }, [prefix, key]);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; controller.current?.abort(); }; }, []);
  useEffect(() => {
    generation.current++; controller.current?.abort(); setObserved(null); setReading(null); void reload();
    const change = (event: StorageEvent) => { if (event.key === null || event.key.startsWith(prefix)) { generation.current++; controller.current?.abort(); setObserved(null); setReading(null); void reload(); } };
    window.addEventListener('storage', change); return () => { generation.current++; controller.current?.abort(); window.removeEventListener('storage', change); };
  }, [key, prefix, reload]);
  const current = snapshot?.key === key ? snapshot : null, selected = current?.records.find(r => r.request.requestId === current.selected) ?? null;
  const choose = (id: string | null) => { generation.current++; loadGeneration.current++; controller.current?.abort(); setObserved(null); setReading(null); setSnapshot(previous => previous?.key === key ? { ...previous, selected: id } : previous); };
  const inspect = async () => {
    if (!selected || reading) return; const id = ++generation.current, local = new AbortController(); controller.current?.abort(); controller.current = local; setReading(selected.request.requestId); setObserved(null);
    setSnapshot(previous => previous?.key === key ? { ...previous, error: null } : previous);
    try { const value = await inspectJobUpload(apiBase, selected, JSON.parse(headersKey), AbortSignal.any([local.signal, AbortSignal.timeout(45000)]));
      if (mounted.current && context.current === key && generation.current === id) setObserved({ key, id: selected.request.requestId, value });
    } catch (e) { if (mounted.current && context.current === key && generation.current === id) setSnapshot(previous => previous?.key === key ? { ...previous, error: e instanceof BoundUploadClientError ? e.code : 'unconfirmed' } : previous); }
    finally { if (mounted.current && context.current === key && generation.current === id) setReading(null); }
  };
  const forget = async (record: PendingJobUpload) => {
    try { forgetPendingJobUpload(prefix, record); setObserved(null); await reload(null); }
    catch (e) { if (mounted.current && context.current === key) setSnapshot(previous => previous?.key === key ? { ...previous, error: e instanceof BoundUploadClientError ? e.code : 'storage' } : previous); throw e; }
  };
  return { prefix, records: current?.records ?? [], selected, selectionMissing: !!current?.selected && !selected, loading: !current, error: current?.error ?? null, reading: !!reading,
    observation: selected && observed?.key === key && observed.id === selected.request.requestId ? observed.value : null, reload, choose, inspect, forget };
}
