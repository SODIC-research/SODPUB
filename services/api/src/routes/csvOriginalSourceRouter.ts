import type { Express } from 'express';
import { CSV_CHANGE_LIMITS as limits, preservationHash } from '@sodpub/core';
import { requireAnyRole } from '../auth.js';
import { readCsvOriginalSource, CsvOriginalSourceError } from '../csvOriginalSource.js';
export function registerCsvOriginalSourceRoutes(app: Express, dataDir: string) {
  let active = 0;
  const read = (download: boolean) => async (req: import('express').Request, res: import('express').Response) => {
    res.set('Cache-Control', 'no-store').vary('Authorization');
    if (active >= limits.readers) { res.status(429).json({ error: 'csv-original-busy' }); return; }
    active++; let computationDone = false, responseDone = false, released = false;
    const controller = new AbortController();
    const release = () => { if (released || !computationDone || !responseDone) return; released = true; active--; clearTimeout(timer);
      req.off('aborted', abort); res.off('finish', finish); res.off('close', close); };
    const abort = () => controller.abort(), finish = () => { responseDone = true; release(); }, close = () => { responseDone = true; abort(); release(); };
    const timer = setTimeout(() => { abort(); if (!res.writableFinished) res.destroy(); }, limits.transferMs); timer.unref();
    req.once('aborted', abort); res.once('finish', finish); res.once('close', close);
    if (req.aborted || res.destroyed) controller.abort();
    try {
      if (download ? Object.keys(req.query).length !== 1 || !preservationHash(req.query.revision) : Object.keys(req.query).length !== 0)
        throw new CsvOriginalSourceError('csv-original-query-invalid', 400);
      const value = await readCsvOriginalSource(dataDir, req.params.jobId, AbortSignal.any([controller.signal, AbortSignal.timeout(limits.readMs)]), download ? req.query.revision as string : undefined);
      if (res.destroyed) return;
      if (!download) { res.json(value.source); return; }
      if (!value.data) throw new CsvOriginalSourceError('csv-original-bytes-unavailable');
      res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Length': String(value.data.length), 'Content-Disposition': `attachment; filename="sodpub-original-${value.source.jobId}.csv"`,
        'X-SODPUB-CSV-Source': value.source.schemaVersion, 'X-SODPUB-CSV-Job': value.source.jobId, 'X-SODPUB-CSV-Revision': value.source.revision,
        'X-SODPUB-CSV-SHA256': value.source.csv.sha256, 'Access-Control-Expose-Headers': 'Content-Length, Content-Disposition, X-SODPUB-CSV-Source, X-SODPUB-CSV-Job, X-SODPUB-CSV-Revision, X-SODPUB-CSV-SHA256' }).send(value.data);
    } catch (error) {
      if (!res.destroyed && !res.headersSent) res.status(error instanceof CsvOriginalSourceError ? error.status : (error as NodeJS.ErrnoException).code === 'ENOENT' ? 404 : 503)
        .json({ error: error instanceof CsvOriginalSourceError ? error.code : 'csv-original-unavailable' });
      else if (!res.destroyed) res.destroy();
    } finally { computationDone = true; if (res.destroyed || res.writableFinished) responseDone = true; release(); }
  };
  const steward = requireAnyRole(['data-steward']);
  app.get('/api/jobs/:jobId/comparison-source', steward, read(false));
  app.get('/api/jobs/:jobId/comparison-source/csv', steward, read(true));
}
