import test from 'node:test';
import assert from 'node:assert/strict';
import { Parser } from 'n3';
import { parseCsvBuffer } from './csv.js';
import { createInstanceRdf } from './instanceRdf.js';
const definition = { columnIndex: 0, iriPrefix: 'https://example.test/rows/', ontologyImportId: 'a'.repeat(64), classIRI: 'https://example.test/Record' };
const parse = (text: string) => parseCsvBuffer(Buffer.from(text));

test('RDF enforces unique target rules per relationship for local and separate models', async () => {
  const relation = { columnIndex: 1, propertyIRI: 'https://example.test/related', referencePolicy: { uniqueTargets: true } };
  await assert.rejects(() => createInstanceRdf(parse('id,parent\na,a\nb,a\n'), definition, [], [relation]), /target is referenced more than once/);
  const target = { jobId: 'target', csv: parse('id\n001\n002\nunused\n'), definition: { ...definition, iriPrefix: 'https://example.test/target/' } };
  await assert.rejects(() => createInstanceRdf(parse('id,parent\na,001\nb,001\n'), definition, [], [{ ...relation, target }]), /target is referenced more than once/);
  const rdf = await createInstanceRdf(parse('id,p,q\na,001,001\nb,002,002\nc,,\nd,,\n'), definition, [],
    [{ ...relation, target }, { ...relation, columnIndex: 2, propertyIRI: 'https://example.test/other', target }]);
  assert.equal(rdf.emittedRelations, 4); assert.equal(rdf.omittedEmptyReferences, 4);
  assert.deepEqual(rdf.relationColumns.map(c => c.referencePolicy), [{ uniqueTargets: true }, { uniqueTargets: true }]);
});

test('RDF independently enforces retained reference rules and includes them in evidence', async () => {
  const relation = { columnIndex: 1, propertyIRI: 'https://example.test/related', referencePolicy: { required: true, forbidSelfReferences: true } };
  await assert.rejects(() => createInstanceRdf(parse('id,parent\n001,\n'), definition, [], [relation]), /Required relationship/);
  await assert.rejects(() => createInstanceRdf(parse('id,parent\n001,001\n'), definition, [], [relation]), /Forbidden relationship self/);
  const cycle = parse('id,parent\n001,002\n002,001\n');
  const rdf = await createInstanceRdf(cycle, definition, [], [relation]);
  assert.equal(rdf.emittedRelations, 2); assert.deepEqual(rdf.relationColumns[0].referencePolicy, relation.referencePolicy);
  await assert.rejects(() => createInstanceRdf(cycle, definition, [], [{ ...relation, referencePolicy: { required: 'true' } as any }]), /Invalid reference policy/);
  const target = { jobId: 'target', csv: parse('id\n001\n'), definition: { ...definition, iriPrefix: 'https://example.test/other/' } };
  const separate = await createInstanceRdf(parse('id,parent\n001,001\n'), definition, [], [{ ...relation, target }]);
  assert.equal(separate.emittedRelations, 1);
  await assert.rejects(() => createInstanceRdf(parse('id,parent\n001,\n'), definition, [], [{ ...relation, target }]), /Required relationship/);
});

test('separate target RDF resolves compound keys in target order, preserves lexemes and emits only source resources', async () => {
  const csv = parse('id,area,place\nr1,001,a/b\nr2,001,01\nr3,,\n');
  const targetCsv = parse('area,place\n001,01\n001,a/b\n');
  const targetDefinition = { ...definition, columnIndices: [0, 1], iriPrefix: 'https://example.test/places/', classIRI: 'https://example.test/Place' };
  const relation = { columnIndex: 1, columnIndices: [1, 2], propertyIRI: 'https://example.test/locatedAt',
    target: { jobId: 'target-fixture', csv: targetCsv, definition: targetDefinition } };
  const result = await createInstanceRdf(csv, definition, [], [relation]);
  assert.equal(result.subjects, 3); assert.equal(result.triples, 5); assert.equal(result.omittedEmptyReferences, 1);
  const quads = new Parser().parse(result.turtle);
  assert.ok(quads.every(q => q.subject.value.startsWith(definition.iriPrefix)));
  assert.deepEqual(quads.filter(q => q.predicate.value === relation.propertyIRI).map(q => [q.object.value, q.object.termType]), [
    ['https://example.test/places/001/a%2Fb', 'NamedNode'], ['https://example.test/places/001/01', 'NamedNode']
  ]);
  assert.equal(result.relationColumns[0].targetJobId, 'target-fixture');
  await assert.rejects(() => createInstanceRdf(parse('id,area,place\nr1,001,\n'), definition, [], [relation]), /Unresolved/);
  await assert.rejects(() => createInstanceRdf(csv, definition, [], [{ ...relation, target: { ...relation.target, csv: parse('area,place\n001,01\n001,01\n') } }]), /Invalid target model/);
  await assert.rejects(() => createInstanceRdf(parse('id,area,place\n001/a%2Fb,001,a/b\n'), definition, [], [relation, relation]), /Invalid instance relation/);
  const overlap = { columnIndex: 0, propertyIRI: relation.propertyIRI, target: { jobId: 'overlap', csv: parse('id\nr1\n'), definition } };
  await assert.rejects(() => createInstanceRdf(csv, definition, [], [overlap]), /Overlapping/);
});
test('instance RDF preserves subjects and typed literal lexical forms with escaping and empty omission', async () => {
  const csv = parse('id,name,count,ignored\n001,"A ""quoted""\nname",+001,x\na/b,,2,y\n');
  const assignments = [
    { columnIndex: 0, propertyIRI: 'https://example.test/id', datatype: 'string' },
    { columnIndex: 1, propertyIRI: 'https://example.test/name', datatype: 'string' },
    { columnIndex: 2, propertyIRI: 'https://example.test/count', datatype: 'integer' }
  ];
  const rdf = await createInstanceRdf(csv, definition, assignments);
  assert.equal(rdf.subjects, 2); assert.equal(rdf.triples, 7); assert.equal(rdf.omittedEmptyValues, 1);
  assert.deepEqual(rdf.excludedColumns, [{ columnIndex: 3, name: 'ignored' }]);
  const triples = new Parser({ format: 'text/turtle' }).parse(rdf.turtle);
  assert.equal(triples.length, 7);
  assert.ok(triples.some(q => q.subject.value.endsWith('/a%2Fb')));
  assert.ok(triples.some(q => q.predicate.value.endsWith('/name') && q.object.value === 'A "quoted"\nname'));
  const count = triples.find(q => q.predicate.value.endsWith('/count') && q.subject.value.endsWith('/001'))!.object;
  assert.equal(count.value, '+001'); assert.equal(count.termType, 'Literal');
  if (count.termType === 'Literal') assert.equal(count.datatype.value, 'http://www.w3.org/2001/XMLSchema#integer');
  assert.equal((await createInstanceRdf(csv, definition, assignments)).turtle, rdf.turtle);
});
test('identical RDF statements deduplicate while retaining emitted-cell counts', async () => {
  const rdf = await createInstanceRdf(parse('id,a,b\n001,x,x\n'), definition, [1, 2].map(columnIndex => ({ columnIndex, propertyIRI: 'https://example.test/value', datatype: 'string' })));
  assert.equal(rdf.emittedCells, 2); assert.equal(rdf.triples, 2);
});

test('reviewed relationships emit named targets with exact identifiers, empty omission and independent literal mappings', async () => {
  const csv = parse('id,parent\n001,\na/b,001\n1,a/b\n');
  const relations = [{ columnIndex: 1, propertyIRI: 'https://example.test/related' }];
  const rdf = await createInstanceRdf(csv, definition, [], relations);
  assert.equal(rdf.methodVersion, 'sodpub-instance-rdf-36');
  assert.equal(rdf.triples, 5); assert.equal(rdf.emittedRelations, 2); assert.equal(rdf.omittedEmptyReferences, 1);
  assert.deepEqual(rdf.excludedColumns, [{ columnIndex: 0, name: 'id' }]);
  const links = new Parser().parse(rdf.turtle).filter(q => q.predicate.value === relations[0].propertyIRI);
  assert.deepEqual(links.map(q => [q.subject.value, q.object.value, q.object.termType]), [
    ['https://example.test/rows/a%2Fb', 'https://example.test/rows/001', 'NamedNode'],
    ['https://example.test/rows/1', 'https://example.test/rows/a%2Fb', 'NamedNode']
  ]);
  const mixed = await createInstanceRdf(csv, definition, [{ columnIndex: 1, propertyIRI: 'https://example.test/parentCode', datatype: 'string' }], relations);
  assert.equal(mixed.triples, 7); assert.equal(mixed.emittedCells, 2); assert.equal(mixed.emittedRelations, 2);
  await assert.rejects(() => createInstanceRdf(parse('id,parent\n001,1\n'), definition, [], relations), /Unresolved/);
  await assert.rejects(() => createInstanceRdf(csv, definition, [], [...relations, ...relations]), /Invalid instance relation/);
});
test('invalid subjects, unsupported values, unsafe IRIs and oversized exports are rejected', async () => {
  const assignments = [{ columnIndex: 1, propertyIRI: 'https://example.test/value', datatype: 'boolean' }];
  await assert.rejects(() => createInstanceRdf(parse('id,value\n001,yes\n'), definition, assignments), /literal policy/);
  await assert.rejects(() => createInstanceRdf(parse('id,value\n001,true\n001,false\n'), definition, assignments), /valid row/);
  await assert.rejects(() => createInstanceRdf(parse('id,value\n001,true\n'), definition, []), /assignments/);
  await assert.rejects(() => createInstanceRdf(parse('id,value\n001,true\n'), definition, [{ ...assignments[0], propertyIRI: 'relative' }]), /Invalid URL/);
  await assert.rejects(() => createInstanceRdf(parse('id,value\n001,true\n'), definition, [...assignments, ...assignments]), /Invalid instance/);
  const large = parse('id,value\n' + Array.from({ length: 50001 }, (_, i) => `${i},true`).join('\n'));
  await assert.rejects(() => createInstanceRdf(large, definition, assignments), /100000/);
});

test('composite subjects serialize literal assignments but refuse ambiguous single-column relationship targets', async () => {
  const csv = parse('area,id,name\n001,01,First\n001,02,Second\n');
  const composite = { ...definition, columnIndices: [0, 1] };
  const assignments = [{ columnIndex: 2, propertyIRI: 'https://example.test/name', datatype: 'string' }];
  const result = await createInstanceRdf(csv, composite, assignments);
  const triples = new Parser().parse(result.turtle);
  assert.deepEqual([...new Set(triples.map(q => q.subject.value))], ['https://example.test/rows/001/01', 'https://example.test/rows/001/02']);
  assert.equal(result.triples, 4);
  await assert.rejects(() => createInstanceRdf(csv, composite, assignments, [{ columnIndex: 1, propertyIRI: 'https://example.test/related' }]), /Reference columns/);
});

test('composite RDF relationships use named tuple targets, omit only completely empty references and exclude all mapped components', async () => {
  const csv = parse('area,id,parentArea,parentId\n001,01,,\n001,02,001,01\n002,01,001,02\n');
  const composite = { ...definition, columnIndices: [0, 1] };
  const relations = [{ columnIndex: 2, columnIndices: [2, 3], propertyIRI: 'https://example.test/related' }];
  const rdf = await createInstanceRdf(csv, composite, [], relations);
  assert.equal(rdf.triples, 5); assert.equal(rdf.emittedRelations, 2); assert.equal(rdf.omittedEmptyReferences, 1);
  assert.deepEqual(rdf.excludedColumns.map(c => c.columnIndex), [0, 1]);
  const links = new Parser().parse(rdf.turtle).filter(q => q.predicate.value === relations[0].propertyIRI);
  assert.deepEqual(links.map(q => [q.subject.value, q.object.value, q.object.termType]), [
    [definition.iriPrefix + '001/02', definition.iriPrefix + '001/01', 'NamedNode'],
    [definition.iriPrefix + '002/01', definition.iriPrefix + '001/02', 'NamedNode']
  ]);
  await assert.rejects(() => createInstanceRdf(parse('area,id,p,q\n001,01,001,\n'), composite, [], relations), /Unresolved/);
  await assert.rejects(() => createInstanceRdf(csv, composite, [], [...relations, ...relations]), /Invalid instance relation/);
});
