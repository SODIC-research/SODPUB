import { useEffect, useRef, useState } from 'react';
import type { CsvIntakeInspection } from '../../../packages/core/src/csvIntake.js';
import { inspectCsvFile, CsvIntakeReadError, type CsvIntakeReadFailure } from './csvIntakeClient.js';
type View = { file: File; delimiter: string; scope: string } & ({ phase: 'running' } | { phase: 'complete'; result: CsvIntakeInspection } | { phase: 'failed'; code: CsvIntakeReadFailure });
export function useCsvIntakeInspection(file: File | null, delimiter: string, scope: string) {
  const [view, setView] = useState<View | null>(null), pending = useRef<AbortController | null>(null), generation = useRef(0);
  const selected = useRef({ file, delimiter, scope }); selected.current = { file, delimiter, scope };
  useEffect(() => { generation.current++; pending.current?.abort(); pending.current = null; setView(null);
    return () => { generation.current++; pending.current?.abort(); pending.current = null; }; }, [file, delimiter, scope]);
  const current = view?.file === file && view.delimiter === delimiter && view.scope === scope ? view : null;
  const clear = () => { generation.current++; pending.current?.abort(); pending.current = null; setView(null); };
  const inspect = async () => {
    if (!file || pending.current) return;
    const controller = new AbortController(), token = ++generation.current; pending.current = controller;
    const context = { file, delimiter, scope }; setView({ ...context, phase: 'running' });
    const valid = () => token === generation.current && !controller.signal.aborted && selected.current.file === file
      && selected.current.delimiter === delimiter && selected.current.scope === scope;
    try { const result = await inspectCsvFile(file, delimiter, controller.signal); if (valid()) setView({ ...context, phase: 'complete', result }); }
    catch (error) { if (valid()) setView({ ...context, phase: 'failed', code: error instanceof CsvIntakeReadError ? error.code : 'unavailable' }); }
    finally { if (pending.current === controller) pending.current = null; }
  };
  const result = current?.phase === 'complete' ? current.result : null;
  return { phase: current?.phase ?? 'idle', result, error: current?.phase === 'failed' ? current.code : null, inspect, clear,
    blocked: current?.phase === 'running' || result?.status === 'invalid' };
}
