import type { Express } from 'express';
import { createHash } from 'node:crypto';
import { createPipelinePaths, loadManifest } from '@sodpub/core';
import { requireAnyRole } from '../auth.js';
import { MetadataRevisionConflict } from '../metadataMutation.js';
import { readInstanceShaclState, previewInstanceShaclProfile, importInstanceShaclProfile, runInstanceShaclAssessment, replayInstanceShaclAssessment, inspectInstanceShaclAssessment, downloadInstanceShaclArtifact, InstanceShaclProfileInputError } from '../instanceShacl.js';

export function registerInstanceShaclRoutes(app: Express, deps: { dataDir: string; audit: { recordEvent(event: { jobId: string; eventType: string; payload: Record<string, unknown> }): Promise<unknown> } }) {
  const base = '/api/jobs/:jobId/instance-shacl', role = requireAnyRole(['data-steward', 'admin']);
  const context = async (jobId: string) => {
    if (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(jobId)) throw new Error('Invalid SHACL job');
    const manifest = await loadManifest(deps.dataDir, jobId); return { manifest, jobDir: createPipelinePaths(deps.dataDir, jobId).jobDir };
  };
  app.get(base, role, async (req, res) => {
    res.set('Cache-Control', 'no-store');
    try { if (Object.keys(req.query).length) throw new Error(); const { jobDir } = await context(req.params.jobId); res.json(await readInstanceShaclState(jobDir)); }
    catch { res.status(400).json({ error: 'Retained instance SHACL observations unavailable' }); }
  });
  for (const action of ['profiles/preview', 'profiles/import', 'assessments', 'assessments/replay']) app.post(base + '/' + action, role, async (req, res) => {
    res.set('Cache-Control', 'no-store');
    try {
      if (Object.keys(req.query).length) throw new Error();
      const { jobDir, manifest } = await context(req.params.jobId);
      if (manifest.status !== 'completed') { res.status(409).json({ error: 'Complete CSV review before instance SHACL work' }); return; }
      const input = req.body;
      const allowed = action.startsWith('profiles/') ? ['turtle', 'baseIRI', 'profileId', 'name', 'actor', 'confirmed']
        : action.endsWith('/replay') ? ['attemptId', 'sourceAttemptId', 'sourceReceiptSha256', 'actor', 'rationale', 'confirmed']
          : ['attemptId', 'profileId', 'profileRecordSha256', 'revision', 'turtleSha256', 'evidenceSha256', 'actor', 'rationale', 'confirmed'];
      if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).some(key => !allowed.includes(key))) throw new Error();
      const result = action === 'profiles/preview' ? previewInstanceShaclProfile(input) : action === 'profiles/import' ? await importInstanceShaclProfile(jobDir, input)
        : action === 'assessments' ? await runInstanceShaclAssessment(jobDir, input) : await replayInstanceShaclAssessment(jobDir, input);
      const assessment = action.startsWith('assessments') ? result as Awaited<ReturnType<typeof inspectInstanceShaclAssessment>> : null;
      if (action !== 'profiles/preview') await deps.audit.recordEvent({ jobId: req.params.jobId, eventType: action === 'profiles/import' ? 'instance_shacl.profile_imported' : 'instance_shacl.assessed',
        payload: { actor: input.actor, profileId: input.profileId ?? assessment?.request.source.profileId ?? null, attemptId: input.attemptId ?? null,
          replay: action.endsWith('/replay'), status: assessment?.status ?? null, outcome: assessment?.summary?.outcome ?? null, receiptSha256: assessment?.receiptSha256 ?? null } });
      res.json(result);
    } catch (error) { res.status(error instanceof MetadataRevisionConflict ? 409 : 400).json(error instanceof InstanceShaclProfileInputError
      ? { error: 'instance-shacl-profile-input', detail: error.message }
      : { error: 'SHACL request rejected; reload exact profile/export pins and inspect retained attempts before repeating an unclear request.' }); }
  });
  app.get(base + '/assessments/:attemptId', role, async (req, res) => {
    res.set('Cache-Control', 'no-store');
    try { if (Object.keys(req.query).length) throw new Error(); const { jobDir } = await context(req.params.jobId); res.json(await inspectInstanceShaclAssessment(jobDir, req.params.attemptId)); }
    catch { res.status(400).json({ error: 'SHACL attempt unavailable or damaged' }); }
  });
  app.get(base + '/assessments/:attemptId/:artifact', role, async (req, res) => {
    res.set('Cache-Control', 'no-store');
    try {
      if (Object.keys(req.query).length !== 1) throw new Error();
      const { jobDir } = await context(req.params.jobId), bytes = await downloadInstanceShaclArtifact(jobDir, req.params.attemptId, req.params.artifact, req.query.receiptSha256);
      const digest = createHash('sha256').update(bytes).digest('hex');
      res.set('Content-Type', req.params.artifact.endsWith('.ttl') ? 'text/turtle; charset=utf-8' : 'application/json; charset=utf-8');
      res.set('Access-Control-Expose-Headers', 'X-SODPUB-SHA256,Content-Length,Content-Disposition');
      res.set('Content-Disposition', `attachment; filename="${req.params.artifact}"`); res.set('X-SODPUB-SHA256', digest); res.send(bytes);
    } catch (error) { res.status(error instanceof MetadataRevisionConflict ? 409 : 400).json({ error: 'Checked SHACL artifact unavailable' }); }
  });
}
