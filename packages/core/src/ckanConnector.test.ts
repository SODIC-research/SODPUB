import test from "node:test";
import assert from "node:assert/strict";
import { createCkanActionPayload, createCkanMetadataPayload, createCkanMetadataArtifacts, createCkanPublicationContract, createCkanPublicationDryRun, createPortalPublicationReadiness } from "./ckanConnector.js";
import { createPublicationMetadataDraft } from './metadataStewardship.js';

test("creates CKAN action payload", () => {
  const payload = createCkanActionPayload({
    jobId: "job-1",
    title: "Municipal Budget 2026",
    description: "Budget data"
  });
  assert.equal(payload.packageCreateOrUpdate.name, "sodpub-job-1");
  assert.equal(payload.packageCreateOrUpdate.license_id, '');
  assert.ok(payload.resources.length >= 4);
});

test("creates CKAN publication contract", () => {
  const contract = createCkanPublicationContract();
  assert.equal(contract.connector, "CKAN Action API");
  assert.equal(contract.safety.defaultMode, "dry-run");
  assert.equal(contract.safety.doesNotDeleteRemoteResources, true);
});

test('CKAN metadata comes from the current draft and preserves original keyword and theme meanings', () => {
  const draft = { ...createPublicationMetadataDraft({ jobId: 'job-1', title: 'Reviewed title', description: 'Reviewed description' }),
    publisher: 'Example office', license: 'https://example.org/license', keywords: ['Öffentliche Finanzen', 'x', 'finance', 'finance'],
    themes: ['ECON'], contactPoint: 'Data team', contactEmail: 'team@example.org', landingPage: 'https://example.org/data',
    temporalStart: '2026-01-01', temporalEnd: '2026-12-31', spatialCoverage: 'Chemnitz' };
  const payload = createCkanMetadataPayload(draft, { ownerOrg: 'organization', licenseId: 'explicit-license' });
  assert.equal(payload.packageCreateOrUpdate.title, draft.title);
  assert.equal(payload.packageCreateOrUpdate.notes, draft.description);
  assert.equal(payload.packageCreateOrUpdate.maintainer_email, draft.contactEmail);
  assert.equal(payload.packageCreateOrUpdate.url, draft.landingPage);
  assert.equal(payload.packageCreateOrUpdate.owner_org, 'organization');
  assert.equal(payload.packageCreateOrUpdate.license_id, 'explicit-license');
  const extras = Object.fromEntries(payload.packageCreateOrUpdate.extras.map(({ key, value }) => [key, value]));
  assert.equal(extras.sodpub_publisher, draft.publisher);
  assert.equal(extras.sodpub_license_uri, draft.license);
  assert.deepEqual(JSON.parse(extras.sodpub_keywords), draft.keywords);
  assert.deepEqual(JSON.parse(extras.sodpub_themes), ['http://publications.europa.eu/resource/authority/data-theme/ECON']);
  assert.equal(extras.sodpub_temporal_start, draft.temporalStart);
  assert.equal(extras.sodpub_spatial_coverage, draft.spatialCoverage);
  assert.deepEqual(payload.packageCreateOrUpdate.tags, [{ name: 'offentliche-finanzen' }, { name: 'finance' }]);
  assert.ok(payload.resources.some((item) => item.localPath === 'metadata/dcat-ap-de.ttl'));
});

test('title edits keep CKAN identity stable; no default license or organization is inferred', () => {
  const draft = createPublicationMetadataDraft({ jobId: 'job-1', title: 'Old title', description: '' });
  const before = createCkanMetadataPayload(draft);
  const after = createCkanMetadataPayload({ ...draft, title: 'Completely new title' });
  assert.equal(before.packageCreateOrUpdate.name, after.packageCreateOrUpdate.name);
  assert.equal(after.packageCreateOrUpdate.license_id, '');
  assert.equal(after.packageCreateOrUpdate.owner_org, null);
  assert.notEqual(createCkanMetadataPayload({ ...draft, jobId: 'job-2' }).packageCreateOrUpdate.name, before.packageCreateOrUpdate.name);
});

test('CKAN artifact projections stay consistent and explicit empty fields can clear prior values', () => {
  const draft = { ...createPublicationMetadataDraft({ jobId: 'job-1', title: 'Current title', description: 'Current description' }), keywords: [] };
  const artifacts = createCkanMetadataArtifacts(draft);
  const payload = artifacts['ckan-action-payload.json'].packageCreateOrUpdate;
  assert.equal(artifacts['ckan-package-preview.json'].title, draft.title);
  assert.deepEqual(artifacts['ckan-publication-dry-run.json'].wouldPublish.package, payload);
  assert.deepEqual(payload.tags, []);
  assert.equal(payload.maintainer, '');
  assert.equal(payload.extras.find((item) => item.key === 'sodpub_temporal_end')?.value, '');
  const legacy = createCkanMetadataPayload({ ...draft, themes: ['UNKNOWN', 'ECON'] });
  assert.deepEqual(JSON.parse(legacy.packageCreateOrUpdate.extras.find((item) => item.key === 'sodpub_themes')!.value), ['UNKNOWN', 'http://publications.europa.eu/resource/authority/data-theme/ECON']);
});

test("creates CKAN dry-run publication plan", () => {
  const dryRun = createCkanPublicationDryRun({
    jobId: "job-1",
    title: "Dataset",
    description: "Description"
  });
  assert.equal(dryRun.remoteCalls[0].action, "package_show");
  assert.ok(dryRun.remoteCalls.some((call) => call.action === 'package_create'));
  assert.ok(dryRun.remoteCalls.some((call) => call.action === "resource_create"));
});

test("creates portal publication readiness gate", () => {
  const readiness = createPortalPublicationReadiness({
    qualityAfterOverall: 0.9,
    dcatRequiredCoverage: 1,
    acceptedChanges: 2,
    rejectedChanges: 1
  });
  assert.equal(readiness.ready, true);
});
