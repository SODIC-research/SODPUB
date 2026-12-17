import test from 'node:test';
import assert from 'node:assert/strict';
import { comparePiveauMetadata } from '../services/api/dist/piveauComparison.js';
const rdf = (id, title = 'Title', language = 'en', url = 'https://example.test/data.csv') => `
@prefix dcat: <http://www.w3.org/ns/dcat#> .
@prefix dct: <http://purl.org/dc/terms/> .
<https://example.test/${id}> a dcat:Dataset; dct:title "${title}"@${language};
 dcat:distribution [ dcat:accessURL <${url}>; dct:license <https://example.test/license> ].`;
test('compares values independently of dataset identifiers and blank-node labels', () => {
  assert.ok(comparePiveauMetadata(rdf('local'), rdf('remote')).fields.every(f => f.equal));
});
test('detects changed titles, language tags and distribution URLs', () => {
  const result = comparePiveauMetadata(rdf('local'), rdf('remote', 'Changed', 'de', 'https://example.test/new.csv'));
  assert.deepEqual(result.fields.filter(f => !f.equal).map(f => f.field), ['title', 'accessURL', 'distributions']);
  assert.equal(comparePiveauMetadata(rdf('local'), rdf('remote', 'Title', 'de')).fields[0].equal, false);
});
test('rejects ambiguous datasets and structured values instead of claiming equality', () => {
  assert.throws(() => comparePiveauMetadata(rdf('local'), rdf('one') + rdf('two')), /Ambiguous/);
  assert.throws(() => comparePiveauMetadata(rdf('local'), rdf('remote').replace('"Title"@en', '[]')), /Unsupported/);
});

const grouped = (swapped = false, duplicate = false) => `
@prefix dcat: <http://www.w3.org/ns/dcat#> .
@prefix dct: <http://purl.org/dc/terms/> .
<https://example.test/dataset> a dcat:Dataset; dcat:distribution
 [ dcat:accessURL <https://example.test/a>; dct:license <https://example.test/${swapped ? 'two' : 'one'}> ],
 [ dcat:accessURL <https://example.test/b>; dct:license <https://example.test/${swapped ? 'one' : 'two'}> ]
 ${duplicate ? ', [ dcat:accessURL <https://example.test/a>; dct:license <https://example.test/one> ]' : ''} .`;
test('detects swapped licences although flattened sets remain equal', () => {
 const fields = comparePiveauMetadata(grouped(), grouped(true)).fields;
 assert.ok(fields.filter(f => f.field !== 'distributions').every(f => f.equal));
 assert.equal(fields.find(f => f.field === 'distributions').equal, false);
});
test('preserves multiplicity of distinct distributions with identical properties', () => {
 const field = comparePiveauMetadata(grouped(), grouped(false, true)).fields.find(f => f.field === 'distributions');
 assert.equal(field.equal, false); assert.equal(field.local.length, 2); assert.equal(field.remote.length, 3);
});
