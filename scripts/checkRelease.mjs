import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('../', import.meta.url));
const read = (file) => readFile(path.join(root, file), 'utf8');
const json = async (file) => JSON.parse(await read(file));
export const checkRelease = async () => {
  const pkg = await json('package.json');
  const version = pkg.version;
  assert.match(version, /^\d+\.\d+\.\d+$/);
  const lock = await json('package-lock.json');
  assert.equal(lock.version, version, 'Root lockfile version');
  for (const workspace of ['', ...pkg.workspaces]) {
    const manifest = await json(path.posix.join(workspace, 'package.json'));
    assert.equal(manifest.version, version, `Version mismatch: ${workspace || 'root'}`);
    assert.equal(manifest.license, 'Apache-2.0', `License mismatch: ${workspace || 'root'}`);
    assert.equal(lock.packages[workspace]?.version, version, `Lockfile mismatch: ${workspace || 'root'}`);
    assert.equal(lock.packages[workspace]?.license, 'Apache-2.0', `Lockfile license mismatch: ${workspace || 'root'}`);
  }
  assert.equal((await json('docs/api/openapi.json')).info.version, version, 'Regenerate OpenAPI after building');
  assert((await read('README.md')).includes(`**Version ${version} `), 'Root README version');
  assert((await read('CHANGELOG.md')).includes(`## ${version} — `), 'Dated changelog entry');
  await access(path.join(root, 'docs/releases', version + '.md'));
  assert((await read('CITATION.cff')).split(/\r?\n/).includes(`version: ${version}`), 'Citation version');
  for (const old of ['docs/public/README.github.md', 'docs/public/README-update.md']) {
    await assert.rejects(access(path.join(root, old)), { code: 'ENOENT' }, `Duplicate project README: ${old}`);
  }
  const compose = await read('docker-compose.yml');
  for (const component of ['api', 'frontend', 'worker', 'monitor']) assert(compose.includes(`sodpub-${component}:${version}`), `Compose ${component} version`);
  const license = await read('LICENSE');
  const readme = await read('README.md');
  assert(license.includes('Apache License') && license.includes('Version 2.0, January 2004'), 'Apache license text missing');
  assert(readme.includes('SODPUB is licensed under the Apache License 2.0.'), 'README license mismatch');
  assert(/not licensed\r?\nunder the Apache License 2\.0/.test(await read('NOTICE')), 'Branding notice missing');
  if (process.env.GITHUB_REF?.startsWith('refs/tags/')) assert.equal(process.env.GITHUB_REF, `refs/tags/v${version}`, 'Release tag and package version differ');
  return { version, workspaces: pkg.workspaces.length, status: 'consistent' };
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(await checkRelease(), null, 2));
}
