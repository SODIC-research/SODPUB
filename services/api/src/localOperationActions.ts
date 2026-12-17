import path from 'node:path';
import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { loadManifest, SODPUB_VERSION, createMetadataMaterializationReadiness, localPublicationTarget, isLocalOperationRdfInput, isLocalOperationCompositionInput,
  type ComposedRdfPreview, type LocalOperationCompositionSelection, type CombinedGraphPolicy, type LocalOperation, type LocalOperationKind, type LocalOperationPreview } from '@sodpub/core';
import { archivalInventory, archiveDigest, archiveJobPaths } from './archivalFiles.js';
import { readPublicationMetadataState } from './officialMetadataValidation.js';
import { reviewerIdentityPolicy } from './auth.js';
import { withMetadataLock } from './metadataMutation.js';
import { materializePublicationMetadataUnlocked } from './metadataMaterialization.js';
import { refreshEvidencePackageArchive } from './packageRefresh.js';
import { recordOperatorAction } from './operatorActionHistory.js';
import { readCkanPreviewFromLockedJob, publishToCkanUnlocked } from './ckan.js';
import { readPiveauPreviewFromLockedJob, publishToPiveauUnlocked } from './piveau.js';
import { createArchivalReleaseUnlocked, readArchivalPreviewFromLockedJob } from './archivalReleases.js';
import { exportInstanceRdfUnlocked, previewInstanceRdfUnlocked } from './instanceRdf.js';
import { withTargetRelationLocks } from './targetRowRelations.js';
import { withPreparedComposedRdf } from './composedRdf.js';
import { retainPreparedComposedRdfUnlocked } from './composedRdfRetention.js';
import { readPublicDistributionPreviewUnlocked, uploadPublicDistributionUnlocked } from './publicDistribution.js';
import { isPublicRdfOperationInput, publicRdfSelection, type PublicRdfSelection } from '@sodpub/core';
import { readPublicRdfDistributionPreviewUnlocked, uploadPublicRdfDistributionUnlocked, withPublicRdfDistributionAdmission } from './publicRdfDistribution.js';

export type LocalOperationOptions = { graphPolicy?: CombinedGraphPolicy; composition?: LocalOperationCompositionSelection; publicRdf?: PublicRdfSelection };

export class LocalOperationError extends Error {
  constructor(public code: string, public status = 409) { super(code); }
}
export const operationInputRevision = (input: Pick<LocalOperationPreview, 'jobId' | 'kind' | 'inventorySha256' | 'implementation' | 'profileLockSha256' | 'identityPolicy' | 'draftRevision' | 'fileCount' | 'sourceBytes' | 'publication' | 'archival' | 'rdf' | 'composition' | 'publicRdf'>) =>
  archiveDigest(JSON.stringify({ jobId: input.jobId, kind: input.kind, inventory: input.inventorySha256, implementation: input.implementation,
    profileLockSha256: input.profileLockSha256, identityPolicy: input.identityPolicy, draftRevision: input.draftRevision, fileCount: input.fileCount, sourceBytes: input.sourceBytes,
    ...(input.publication ? { publication: input.publication } : {}), ...(input.archival ? { archival: input.archival } : {}), ...(input.rdf ? { rdf: input.rdf } : {}),
    ...(input.composition ? { composition: input.composition } : {}), ...(input.publicRdf ? { publicRdf: input.publicRdf } : {}) }));

/** Bind accepted work to the running API/core modules, including unversioned source changes. */
export async function operationImplementation() {
  const hash = createHash('sha256').update(SODPUB_VERSION + '\n' + process.version + '\n');
  const api = path.dirname(fileURLToPath(import.meta.url)), ext = path.extname(fileURLToPath(import.meta.url));
  let files = 0, bytes = 0;
  for (const [label, root] of [['api', api], ['core', fileURLToPath(new URL('../../../packages/core/dist/', import.meta.url))]]) {
    const visit = async (relative: string): Promise<void> => {
      for (const entry of (await readdir(path.join(root, relative), { withFileTypes: true })).sort((a, b) => a.name < b.name ? -1 : 1)) {
        const child = path.join(relative, entry.name);
        if (entry.isDirectory()) await visit(child);
        else if (entry.isFile() && entry.name.endsWith(label === 'api' ? ext : '.js') && !entry.name.includes('.test.')) {
          const body = await readFile(path.join(root, child)); bytes += body.length;
          if (++files > 10000 || bytes > 64 * 1024 * 1024) throw new Error('Operation implementation exceeds fingerprint bounds');
          hash.update(label + '/' + child.split(path.sep).join('/') + '\n').update(body);
        }
      }
    };
    await visit('');
  }
  return hash.digest('hex');
}

export function createLocalOperationActions(dataDir: string, implementation: string) {
  const locked = <T>(paths: Awaited<ReturnType<typeof archiveJobPaths>>, kind: LocalOperationKind, action: () => Promise<T>, publicRdf?: PublicRdfSelection) =>
    kind === 'instance-rdf-export' || publicRdf ? withTargetRelationLocks(paths.jobDir, action) : withMetadataLock(paths.lockDir, action);
  const observeUnlocked = async (jobId: string, kind: LocalOperationKind, paths: Awaited<ReturnType<typeof archiveJobPaths>>, graphPolicy?: CombinedGraphPolicy, composed?: ComposedRdfPreview, selection?: PublicRdfSelection): Promise<LocalOperationPreview> => {
    const manifest = await loadManifest(dataDir, jobId);
    if (manifest.status !== 'completed') throw new LocalOperationError('operation-job-not-completed');
    const metadata = await readPublicationMetadataState(paths.jobDir);
    const inventory = await archivalInventory(paths.jobDir);
    const profileLockSha256 = archiveDigest(await readFile(new URL('../../../infra/shacl/dcat-ap-de-3.0.lock.json', import.meta.url)));
    const publicationTarget = localPublicationTarget(kind);
    const hostedRdf = selection ? await readPublicRdfDistributionPreviewUnlocked(paths.jobDir, jobId, publicRdfSelection(selection)) : undefined;
    const publicRdf = hostedRdf ? { ...hostedRdf.selection, targetJobIds: hostedRdf.targetJobIds } : undefined;
    if (publicRdf && !isPublicRdfOperationInput(publicRdf, jobId)) throw new LocalOperationError('operation-public-rdf-binding-invalid', 413);
    const portal = publicationTarget === 'ckan' ? await readCkanPreviewFromLockedJob(paths.jobDir) : publicationTarget === 'piveau' ? await readPiveauPreviewFromLockedJob(paths.jobDir)
      : publicationTarget === 'distribution' ? hostedRdf ?? await readPublicDistributionPreviewUnlocked(paths.jobDir, jobId) : null;
    const publication = portal && publicationTarget ? { target: publicationTarget, revision: portal.revision } : undefined;
    const archive = kind === 'archive-create' ? await readArchivalPreviewFromLockedJob(dataDir, jobId) : undefined;
    if (archive && !archive.revision) throw new LocalOperationError('archive-preview-unavailable');
    const archival = archive ? { revision: archive.revision! } : undefined;
    const semantic = kind === 'instance-rdf-export' ? await previewInstanceRdfUnlocked(paths.jobDir, graphPolicy) : undefined;
    const rdf = semantic ? { revision: semantic.revision, turtleSha256: semantic.turtleSha256,
      targetJobIds: [...new Set(semantic.targetEvidence.map(entry => entry.targetJobId))].sort(), ...(graphPolicy ? { graphPolicy } : {}) } : undefined;
    if (rdf && !isLocalOperationRdfInput(rdf, jobId)) throw new LocalOperationError('operation-rdf-binding-invalid', 413);
    const composition = composed ? { methodVersion: composed.methodVersion, revision: composed.revision, nquadsSha256: composed.nquadsSha256,
      bytes: composed.bytes, statements: composed.report.statements, jobIds: composed.jobIds, validationJobIds: composed.validationJobIds, policy: composed.policy } : undefined;
    if (composition && !isLocalOperationCompositionInput(composition, jobId)) throw new LocalOperationError('operation-composition-binding-invalid', 413);
    const binding = { jobId, kind, inventorySha256: inventory.sha256!, implementation, profileLockSha256, identityPolicy: reviewerIdentityPolicy(), ...(publication ? { publication } : {}), ...(archival ? { archival } : {}),
      ...(rdf ? { rdf } : {}), ...(composition ? { composition } : {}), ...(publicRdf ? { publicRdf } : {}), draftRevision: metadata.draftRevision, fileCount: inventory.files.length, sourceBytes: inventory.bytes };
    const reasons = composed ? composed.report.exportable ? [] : ['composition-identity-or-policy-not-satisfied'] : semantic ? semantic.exportable === false ? ['rdf-graph-policy-not-satisfied'] : [] : archive ? [...archive.blockingReasons] : portal ? [...portal.blockingReasons] : kind === 'metadata-validation' && !createMetadataMaterializationReadiness(metadata.draft).readyForMaterialization ? ['metadata-review-required'] : [];
    return { schemaVersion: 'sodpub-local-operation-preview-1', observedAt: new Date().toISOString(), revision: operationInputRevision(binding),
      ...binding, ready: reasons.length === 0, reasons };
  };
  return {
    async preview(jobId: string, kind: LocalOperationKind, options: LocalOperationOptions = {}) {
      const paths = await archiveJobPaths(dataDir, jobId);
      if (kind === 'composed-rdf-retain') {
        if (!options.composition) throw new LocalOperationError('operation-options-invalid', 400);
        return withPreparedComposedRdf(dataDir, jobId, options.composition, prepared => observeUnlocked(jobId, kind, paths, undefined, prepared.preview));
      }
      const observe = () => locked(paths, kind, () => observeUnlocked(jobId, kind, paths, options.graphPolicy, undefined, options.publicRdf), options.publicRdf);
      return options.publicRdf ? withPublicRdfDistributionAdmission(paths.jobDir, observe) : observe();
    },
    async execute(record: LocalOperation, step: (event: string) => Promise<void>): Promise<NonNullable<LocalOperation['result']>> {
      const paths = await archiveJobPaths(dataDir, record.jobId);
      if (record.kind === 'composed-rdf-retain') {
        const input = record.input.composition!;
        await step('checking-input'); await step('composition-validating-models');
        return withPreparedComposedRdf(dataDir, record.jobId, { jobIds: input.jobIds, policy: input.policy }, async prepared => {
          const preview = await observeUnlocked(record.jobId, record.kind, paths, undefined, prepared.preview);
          if (preview.revision !== record.revision || record.implementation !== implementation) throw new LocalOperationError('operation-input-changed');
          if (!preview.ready) throw new LocalOperationError('operation-not-ready');
          await step('effects-starting');
          const result = await retainPreparedComposedRdfUnlocked(dataDir, record.jobId, { jobIds: input.jobIds, policy: input.policy, revision: input.revision,
            actor: record.actor, rationale: record.rationale, confirmed: true }, prepared, record.verifiedActor, step);
          return { composition: { entry: result.entry, alreadyRetained: result.alreadyRetained, auditRecorded: result.alreadyRetained ? null : false } };
        });
      }
      return locked(paths, record.kind, async () => {
        await step('checking-input');
        const preview = await observeUnlocked(record.jobId, record.kind, paths, record.input.rdf?.graphPolicy, undefined, record.input.publicRdf);
        if (preview.revision !== record.revision || record.implementation !== implementation) throw new LocalOperationError('operation-input-changed');
        if (!preview.ready) throw new LocalOperationError('operation-not-ready');
        await step('effects-starting');
        if (record.kind === 'instance-rdf-export') {
          const result = await exportInstanceRdfUnlocked(paths.jobDir, { revision: preview.rdf!.revision, graphPolicy: preview.rdf!.graphPolicy, actor: record.actor, confirmed: true },
            { operationId: record.operationId, rationale: record.rationale, ...(record.verifiedActor ? { verifiedActor: record.verifiedActor } : {}) }, step);
          return { rdf: { ...result, auditRecorded: false } };
        }
        if (record.kind === 'archive-create') {
          await step('archiving-dataset');
          const { release, reused } = await createArchivalReleaseUnlocked(dataDir, record.jobId, { releaseId: record.operationId, revision: preview.archival!.revision,
            actor: record.actor, rationale: record.rationale, confirmed: true, verifiedActor: record.verifiedActor }, step);
          return { archive: { releaseId: release.releaseId, sourceRevision: release.sourceRevision, receiptSha256: release.receiptSha256,
            archiveSha256: release.archive.sha256, archiveBytes: release.archive.bytes, fileCount: release.fileCount, reused, auditRecorded: false } };
        }
        if (record.kind === 'distribution-upload') {
          await step('publishing-distribution');
          if (preview.publicRdf) {
            const result = await uploadPublicRdfDistributionUnlocked(paths.jobDir, record.jobId, publicRdfSelection(preview.publicRdf), { operationId: record.operationId,
              revision: preview.publication!.revision, actor: record.actor, rationale: record.rationale, verifiedActor: record.verifiedActor }, step);
            return { publication: { target: 'distribution', attemptId: result.attemptId, outcome: result.status, remoteId: result.publicUrl,
              httpStatus: result.httpStatus, publicVerification: result.publicVerification!.status,
              ...(result.publicVerification!.sha256 !== null ? { publicRdfSha256: result.publicVerification!.sha256!, publicRdfBytes: result.publicVerification!.bytes! } : {}) } };
          }
          const result = await uploadPublicDistributionUnlocked(paths.jobDir, record.jobId, { operationId: record.operationId, revision: preview.publication!.revision,
            actor: record.actor, rationale: record.rationale, ...(record.verifiedActor ? { verifiedActor: record.verifiedActor } : {}) }, step);
          return { publication: { target: 'distribution', attemptId: result.attemptId, outcome: result.status, remoteId: result.publicUrl, httpStatus: result.httpStatus,
            publicVerification: result.publicVerification!.status,
            ...(result.publicVerification!.sha256 !== null ? { publicCsvSha256: result.publicVerification!.sha256!, publicCsvBytes: result.publicVerification!.bytes! } : {}) } };
        }
        if (record.kind === 'ckan-publication') {
          await step('publishing-ckan');
          const result = await publishToCkanUnlocked(paths.jobDir, { dryRun: false, revision: preview.publication!.revision, actor: record.actor }, record.operationId, () => step('remote-effects-starting'));
          if (!('attemptId' in result) || typeof result.attemptId !== 'string' || !('remotePackageId' in result) || typeof result.remotePackageId !== 'string') throw new LocalOperationError('operation-publication-result-unavailable');
          return { publication: { target: 'ckan', attemptId: result.attemptId, outcome: 'completed', remoteId: result.remotePackageId.length <= 2000 ? result.remotePackageId : null, resourcesUploaded: result.resourcesUploaded } };
        }
        if (record.kind === 'piveau-publication') {
          await step('publishing-piveau');
          const result = await publishToPiveauUnlocked(paths.jobDir, { dryRun: false, revision: preview.publication!.revision, actor: record.actor, confirmed: true }, record.operationId, () => step('remote-effects-starting'));
          if (!('status' in result) || !['accepted', 'rejected', 'uncertain'].includes(result.status)) throw new LocalOperationError('operation-publication-result-unavailable');
          return { publication: { target: 'piveau', attemptId: result.attemptId, outcome: result.status as 'accepted' | 'rejected' | 'uncertain', remoteId: result.originalId, httpStatus: result.httpStatus } };
        }
        if (record.kind === 'metadata-validation') {
          await step('validating-metadata');
          const result = await materializePublicationMetadataUnlocked(paths.jobDir, preview.draftRevision, step, record.operationId);
          await recordOperatorAction(paths.jobDir, { actionId: 'metadata-materialization', label: 'Materialize metadata',
            endpoint: `/api/jobs/${record.jobId}/operations`, method: 'POST', result: 'completed', actor: record.actor,
            evidenceEffect: 'updated materialized metadata and official assessment', requiresRefreshAfterwards: true, error: null });
          return { metadataConforms: result.officialValidation.current && result.officialValidation.conforms,
            ...(result.officialValidation.assessmentPath ? { assessmentPath: result.officialValidation.assessmentPath } : {}) };
        }
        await step('rebuilding-package');
        const result = await refreshEvidencePackageArchive({ jobDir: paths.jobDir, packagePath: path.join(paths.root, 'sodpub-output.zip'), actor: record.actor, rationale: record.rationale,
          step,
          beforeFinalArchive: async validation => {
            await recordOperatorAction(paths.jobDir, { actionId: 'refresh-package-assessment', label: 'Assess evidence before archive creation',
              endpoint: `/api/jobs/${record.jobId}/operations`, method: 'POST', result: validation.valid ? 'completed' : 'failed', actor: record.actor,
              evidenceEffect: 'assessed local evidence; final archive creation follows', requiresRefreshAfterwards: false,
              error: validation.valid ? null : 'Package integrity assessment failed' });
          } });
        return { packageValid: result.validation.valid, checkedArtifacts: result.validation.checkedArtifacts, verifiedChecksums: result.validation.verifiedChecksums };
      }, record.input.publicRdf);
    }
  };
}
