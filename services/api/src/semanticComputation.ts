import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { ownedComputationCodeSha256, runSemanticComputation, createDcatProfileSourcePayload, readDcatProfileSources, type DcatProfileSources, type validateOfficialDcat, type createInstanceRdf, type createSharedInstanceRdf, type validateDcatMetadata } from '@sodpub/core';
import { createSemanticComputationAdmission } from './semanticComputationAdmission.js';
import { ComposedRdfBuildError, type composeInstanceRdf, type HtmlReportInput } from '@sodpub/core';

// Capture at API module initialization, never lazily after a later core rebuild.
// This is the selected disk snapshot, not attestation of loaded code/dependency closure.
const coreSha256 = await ownedComputationCodeSha256();
const controllerId = randomUUID();
const options = { coreSha256, controllerId };
const admission = createSemanticComputationAdmission(options);
export const semanticComputationSnapshot = () => admission.snapshot();
export const computePublicationReports = (input: HtmlReportInput) =>
  admission.schedule('publication-reports', observe => runSemanticComputation({ method: 'publication-reports', args: [input] }, { ...options, onLifecycle: observe }));

export const computeInstanceRdf = (...args: Parameters<typeof createInstanceRdf>): ReturnType<typeof createInstanceRdf> =>
  admission.schedule('instance-rdf', observe => runSemanticComputation({ method: 'instance-rdf', args }, { ...options, onLifecycle: observe }));
export const computeSharedInstanceRdf = (...args: Parameters<typeof createSharedInstanceRdf>): ReturnType<typeof createSharedInstanceRdf> =>
  admission.schedule('shared-instance-rdf', observe => runSemanticComputation({ method: 'shared-instance-rdf', args }, { ...options, onLifecycle: observe }));
export const computeComposedInstanceRdf = (...args: Parameters<typeof composeInstanceRdf>): ReturnType<typeof composeInstanceRdf> =>
  admission.schedule('composed-instance-rdf', async observe => {
    const result = await runSemanticComputation({ method: 'composed-instance-rdf', args }, { ...options, onLifecycle: observe });
    if (result.status === 'rejected') throw new ComposedRdfBuildError(result.code, result.message);
    return result.value;
  });
export const computeDcatMetadata = async (...args: Parameters<typeof validateDcatMetadata>): ReturnType<typeof validateDcatMetadata> => {
  return admission.schedule('dcat-validation', async observe => {
    const input = args[0];
    // Capture the same source only after a slot is available; no queued copy/child is created.
    const shapesTurtle = input.shapesTurtle ?? await readFile(new URL('../../../infra/shacl/dcat-dataset-shapes.ttl', import.meta.url), 'utf8');
    return runSemanticComputation({ method: 'dcat-validation', args: [{ ...input, shapesTurtle }] }, { ...options, onLifecycle: observe });
  });
};
export const computeOfficialDcat = (input: { jobId: string; turtle: string; profile: DcatProfileSources }): ReturnType<typeof validateOfficialDcat> => {
  return admission.schedule('official-dcat-validation', observe => {
    const profile = createDcatProfileSourcePayload(input.profile);
    return runSemanticComputation({ method: 'official-dcat-validation', args: [{ jobId: input.jobId, turtle: input.turtle, profile }] }, { ...options, onLifecycle: observe });
  });
};
export const computeOfficialDcatFromCache = (directory: string, input: { jobId: string; turtle: string }) =>
  admission.schedule('official-dcat-validation', async observe => {
    const profile = await readDcatProfileSources(directory);
    const payload = createDcatProfileSourcePayload(profile);
    const validation = await runSemanticComputation({ method: 'official-dcat-validation', args: [{ ...input, profile: payload }] }, { ...options, onLifecycle: observe });
    return { profile, validation };
  });
