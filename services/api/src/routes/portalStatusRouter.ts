import type { Express } from 'express';
import { requireAnyRole, requireMinimumRole } from '../auth.js';
import { disabledPortalStatus, type createPortalStatusMonitor } from '../portalStatus.js';

export function registerPortalStatusRoutes(app: Express, monitor?: ReturnType<typeof createPortalStatusMonitor>) {
  app.get('/api/ops/portal-status', requireMinimumRole('auditor'), async (req, res) => {
    res.set('Cache-Control', 'no-store').vary('Authorization');
    if (Object.keys(req.query).length) { res.status(400).json({ error: 'No portal-status query parameters are supported' }); return; }
    try { res.json(monitor ? await monitor.snapshot() : disabledPortalStatus()); }
    catch { res.status(503).json({ error: 'Portal monitoring observation unavailable' }); }
  });
  app.post('/api/ops/portal-status/check', requireAnyRole(['operator', 'data-steward', 'admin']), async (req, res) => {
    res.set('Cache-Control', 'no-store').vary('Authorization');
    if (Object.keys(req.query).length || req.body !== undefined && (!req.body || typeof req.body !== 'object' || Array.isArray(req.body) || Object.keys(req.body).length)) {
      res.status(400).json({ error: 'Portal checks accept no targets, credentials, query parameters or body fields' }); return;
    }
    if (!monitor) { res.status(409).json({ error: 'Named portal monitoring is disabled' }); return; }
    // An admitted read/check owns its transport and persistence lifetime even if the caller disconnects.
    try { await monitor.check(); if (!res.destroyed) res.json(await monitor.snapshot()); }
    catch { if (!res.destroyed) res.status(503).json({ error: 'Portal monitoring check unavailable' }); }
  });
}
