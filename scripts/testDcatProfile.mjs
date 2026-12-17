import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { prepareProfileAsset } from './profileAsset.mjs';
import { DATA_THEMES, DATA_THEME_BASE, loadDcatProfile, validateOfficialDcat, assessDcatPackage, replayDcatAssessment, createDcatApDe, parseTurtle, serializeTurtle, rdf, term, resource } from '../packages/core/dist/index.js';

// This integration suite requires the pinned official assets; it never silently skips.
const cache = path.resolve(process.env.SODPUB_DCAT_PROFILE_CACHE ?? 'data/shacl-profiles/dcat-ap-de-3.0');
const profile = await loadDcatProfile(cache);
const valid = () => createDcatApDe('official-fixture', 'Transport statistics', 'Synthetic validation fixture', { publisher: 'Example publisher', license: 'http://dcat-ap.de/def/licenses/cc-by/4.0', themes: ['TRAN'] });
const check = (turtle) => validateOfficialDcat({ jobId: 'official-fixture', turtle, profile });

test('EU vocabulary normalization ignores statement order but preserves RDF changes', async () => {
  const entry = { normalization: 'sorted-ground-ntriples-v1', sourceFormat: 'application/rdf+xml', baseIRI: 'https://example.org/' };
  const wrap = (body) => Buffer.from('<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns:ex="urn:ex:">' + body + '</rdf:RDF>');
  const first = '<rdf:Description rdf:about="urn:a"><ex:p>one</ex:p></rdf:Description>';
  const second = '<rdf:Description rdf:about="urn:b"><ex:p>two</ex:p></rdf:Description>';
  assert.deepEqual(await prepareProfileAsset(wrap(first + second), entry), await prepareProfileAsset(wrap(second + first + first), entry));
  assert.notDeepEqual(await prepareProfileAsset(wrap(first), entry), await prepareProfileAsset(wrap(first.replace('one', 'changed')), entry));
  await assert.rejects(prepareProfileAsset(wrap('<rdf:Description rdf:nodeID="blank"><ex:p>value</ex:p></rdf:Description>'), entry), /blank nodes/);
});

test('official shape set and all direct vocabulary imports execute on generated metadata', async () => {
  assert.equal(profile.lock.upstreamProfile, 'v30_de_spec');
  assert.equal(profile.lock.files.filter((f) => f.role === 'vocabulary').length, 16);
  const result = await check(valid());
  assert.equal(result.summary.conforms, true);
  assert.deepEqual(result.summary.counts, { violations: 0, warnings: 0, info: 0 });
  assert.equal(result.summary.shapeQuads, 3089);
  assert.ok(result.summary.contextQuads > 30000);
});

test('theme choices match the locked vocabulary and full URIs pass official validation', async () => {
  const locked = profile.context.getQuads(null, term('skos', 'inScheme'), rdf.namedNode(DATA_THEME_BASE.slice(0, -1)), null).map((quad) => quad.subject.value).sort();
  assert.deepEqual(DATA_THEMES.map((theme) => DATA_THEME_BASE + theme.code).sort(), locked);
  const result = await check(createDcatApDe('official-fixture', 'Themes', 'Synthetic fixture', {
    publisher: 'Example publisher', license: 'http://dcat-ap.de/def/licenses/cc-by/4.0',
    themes: DATA_THEMES.map((theme) => DATA_THEME_BASE + theme.code)
  }));
  assert.equal(result.summary.conforms, true, JSON.stringify(result.summary.results));
});

test('unknown source license is retained as a real violation', async () => {
  const result = await check(createDcatApDe('official-fixture', 'Title', 'Description'));
  assert.equal(result.summary.conforms, false);
  assert.ok(result.summary.results.some((r) => r.path?.value === term('dcterms', 'license').value && r.focusNode?.value === resource('distribution', 'official-fixture', '/csv').value));
});

test('structured contact, spatial coverage and period produce conforming official RDF', async () => {
  const result = await check(createDcatApDe('official-fixture', 'Title', 'Description', {
    publisher: 'Example publisher', license: 'http://dcat-ap.de/def/licenses/cc-by/4.0', themes: ['TRAN'],
    contactPoint: 'Data office', contactEmail: 'data@example.org', contactUrl: 'https://example.org/contact', contactTelephone: 'tel:+493012345',
    temporalStart: '2024-02-29', temporalEnd: '2025-12-31', temporalCoverage: 'Observation period', spatialCoverage: 'Berlin'
  }));
  assert.equal(result.summary.conforms, true, JSON.stringify(result.summary.results));
  assert.throws(() => createDcatApDe('id', 'Title', 'Description', { temporalStart: '2025-02-29' }), /Invalid calendar date/);
  assert.throws(() => createDcatApDe('id', 'Title', 'Description', { temporalStart: '2025-01-01', temporalEnd: '2024-12-31' }), /start must not follow/);
  assert.throws(() => createDcatApDe('id', 'Title', 'Description', { contactEmail: 'invalid' }), /Invalid contact email/);
});

test('official European and German constraints reject real graph defects', async (t) => {
  const cases = [
    ['title absent', term('dcterms', 'title'), null, resource('dataset', 'official-fixture')],
    ['publisher absent', term('dcterms', 'publisher'), null],
    ['access URL absent', term('dcat', 'accessURL'), null],
    ['license is a token', term('dcterms', 'license'), rdf.literal('CC-BY-4.0'), resource('distribution', 'official-fixture', '/csv')],
    ['media type is a literal', term('dcat', 'mediaType'), rdf.literal('text/csv')],
    ['unknown controlled theme', term('dcat', 'theme'), rdf.namedNode('http://publications.europa.eu/resource/authority/data-theme/NOT_A_THEME')],
    ['HTTPS alias is not the controlled concept IRI', term('dcat', 'theme'), rdf.namedNode('https://publications.europa.eu/resource/authority/data-theme/TRAN')]
  ];
  for (const [name, predicate, replacement, subject] of cases) await t.test(name, async () => {
    const graph = parseTurtle(valid());
    const previous = graph.getQuads(subject ?? null, predicate, null, null);
    assert.ok(previous.length);
    graph.removeQuads(previous);
    if (replacement) graph.add(rdf.quad(previous[0].subject, predicate, replacement));
    const result = await check(serializeTurtle(graph));
    assert.equal(result.summary.conforms, false);
    assert.ok(result.summary.results.length > 0);
  });
});

test('German contact alternative-path and period constraints are evaluated', async () => {
  const graph = parseTurtle(valid());
  const contact = rdf.blankNode('contact');
  graph.add(rdf.quad(resource('dataset', 'official-fixture'), term('dcat', 'contactPoint'), contact));
  graph.add(rdf.quad(contact, term('rdf', 'type'), term('vcard', 'Kind')));
  graph.add(rdf.quad(contact, term('vcard', 'fn'), rdf.literal('Named contact')));
  assert.equal((await check(serializeTurtle(graph))).summary.conforms, false);
  graph.add(rdf.quad(contact, term('vcard', 'hasEmail'), rdf.namedNode('mailto:contact@example.org')));
  assert.equal((await check(serializeTurtle(graph))).summary.conforms, true);
  const period = rdf.blankNode('period');
  graph.add(rdf.quad(resource('dataset', 'official-fixture'), term('dcterms', 'temporal'), period));
  graph.add(rdf.quad(period, term('rdf', 'type'), term('dcterms', 'PeriodOfTime')));
  assert.equal((await check(serializeTurtle(graph))).summary.conforms, false);
  graph.add(rdf.quad(period, term('dcat', 'startDate'), rdf.literal('2024-01-01', term('xsd', 'date'))));
  assert.equal((await check(serializeTurtle(graph))).summary.conforms, true);
});

test('empty graphs do not pass and malformed Turtle fails execution', async () => {
  assert.equal((await check('')).summary.conforms, false);
  await assert.rejects(check('<urn:s> <urn:p> "unterminated'));
});

test('assessment is reproducible, preserves input and rejects tampered evidence/assets', async (t) => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'sodpub-official-dcat-'));
  t.after(async () => {
    if (path.dirname(directory) !== os.tmpdir() || !path.basename(directory).startsWith('sodpub-official-dcat-')) throw Error('Unexpected fixture directory');
    await rm(directory, { recursive: true, force: true });
  });
  const packageDir = path.join(directory, 'package');
  await mkdir(path.join(packageDir, 'metadata'), { recursive: true });
  await writeFile(path.join(packageDir, 'manifest.json'), JSON.stringify({ job: { jobId: 'official-fixture' } }));
  const original = valid();
  await writeFile(path.join(packageDir, 'metadata', 'dcat-ap-de.ttl'), original);
  const output = path.join(directory, 'assessment');
  assert.equal((await assessDcatPackage(packageDir, cache, output)).conforms, true);
  assert.equal((await replayDcatAssessment(output)).inputHashesVerified, true);
  assert.equal(await readFile(path.join(packageDir, 'metadata', 'dcat-ap-de.ttl'), 'utf8'), original);
  await assert.rejects(assessDcatPackage(packageDir, cache, output), /EEXIST/);
  const report = await readFile(path.join(output, 'report.ttl'));
  await writeFile(path.join(output, 'report.ttl'), 'changed');
  await assert.rejects(replayDcatAssessment(output), /evidence hash mismatch/);
  await writeFile(path.join(output, 'report.ttl'), report);
  await writeFile(path.join(output, 'input.ttl'), original + '\n# changed bytes');
  await assert.rejects(replayDcatAssessment(output), /input hash mismatch/);
  await writeFile(path.join(output, 'profile', 'dcat-ap-SHACL-DE.ttl'), 'changed');
  await assert.rejects(loadDcatProfile(path.join(output, 'profile')), /profile hash mismatch/);
  await writeFile(path.join(packageDir, 'metadata', 'dcat-ap-de.ttl'), createDcatApDe('official-fixture', 'Title', 'Description'));
  const cli = spawnSync(process.execPath, ['packages/core/dist/validateDcatProfile.js', packageDir, cache, path.join(directory, 'negative')], { encoding: 'utf8' });
  assert.equal(cli.status, 1, cli.stderr);
  assert.equal(JSON.parse(cli.stdout).conforms, false);
  assert.equal((await replayDcatAssessment(path.join(directory, 'negative'))).conforms, false);
});
