import test from 'node:test';
import assert from 'node:assert/strict';
import { checkPiveauStatus } from '../services/api/dist/piveauStatus.js';

test('piveau status uses a bounded read-only catalogue query and distinguishes outcomes', async t => {
  const keys = ['PIVEAU_BASE_URL', 'PIVEAU_CATALOGUE_ID', 'PIVEAU_API_KEY'];
  const previous = keys.map(key => process.env[key]);
  t.after(() => keys.forEach((key, i) => { if (previous[i] === undefined) delete process.env[key]; else process.env[key] = previous[i]; }));
  process.env.PIVEAU_BASE_URL = 'https://portal.example.test/repo/';
  process.env.PIVEAU_CATALOGUE_ID = 'catalogue'; process.env.PIVEAU_API_KEY = 'private-key';
  const id = '12345678-1234-1234-1234-123456789abc';
  let handler = () => new Response('@prefix dcat: <http://www.w3.org/ns/dcat#> . <https://example.test/dataset> a dcat:Dataset .', { headers: { 'Content-Type': 'text/turtle; charset=utf-8' } });
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => { calls.push({ url, options }); return handler(); });
  const result = await checkPiveauStatus(id);
  assert.equal(result.status, 'available'); assert.equal(result.indexing, 'not-checked');
  assert.equal(calls[0].url, `https://portal.example.test/repo/catalogues/catalogue/datasets/origin?originalId=sodpub-${id}`);
  assert.equal(calls[0].options.method, 'GET'); assert.equal(calls[0].options.redirect, 'error');
  assert.equal(calls[0].options.headers['X-API-Key'], 'private-key');
  assert.ok(!JSON.stringify(result).includes('private-key'));
  for (const [code, expected] of [[404, 'not-found'], [401, 'unauthorized'], [403, 'unauthorized'], [500, 'unavailable'], [302, 'unavailable']]) {
    handler = () => new Response('private remote error', { status: code });
    const outcome = await checkPiveauStatus(id);
    assert.equal(outcome.status, expected); assert.equal(outcome.httpStatus, code);
    assert.ok(!JSON.stringify(outcome).includes('private remote error'));
  }
  for (const [body, type] of [['<html>login</html>', 'text/html'], ['broken turtle', 'text/turtle'], ['', 'text/turtle'], ['x'.repeat(2 * 1024 * 1024 + 1), 'text/turtle']]) {
    handler = () => new Response(body, { headers: { 'Content-Type': type } });
    assert.equal((await checkPiveauStatus(id)).status, 'invalid-response');
  }
  handler = () => { throw new Error('private-key connection failure'); };
  assert.equal((await checkPiveauStatus(id)).status, 'unavailable');
  const count = calls.length;
  process.env.PIVEAU_BASE_URL = 'https://user:secret@portal.example.test';
  await assert.rejects(() => checkPiveauStatus(id));
  assert.equal(calls.length, count);
});
