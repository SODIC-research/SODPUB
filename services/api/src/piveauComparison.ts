import { parseTurtle, term } from '@sodpub/core';
import { metadataHash } from './officialMetadataValidation.js';

export function comparePiveauMetadata(local: string, remote: string) {
  const fields = ['title', 'description', 'license', 'accessURL', 'downloadURL', 'distributions'] as const;
  const extract = (source: string) => {
    const graph = parseTurtle(source);
    const datasets = graph.getQuads(null, term('rdf', 'type'), term('dcat', 'Dataset'), null);
    const subjects = [...new Map(datasets.map(q => [q.subject.value, q.subject])).values()];
    if (subjects.length !== 1) throw new Error('Ambiguous dataset');
    const subject = subjects[0];
    const distributions = [...new Map(graph.getQuads(subject, term('dcat', 'distribution'), null, null)
      .map(q => [JSON.stringify([q.object.termType, q.object.value]), q.object])).values()];
    if (distributions.length > 100 || distributions.some(node => !['NamedNode', 'BlankNode'].includes(node.termType))) throw new Error('Invalid distributions');
    return Object.fromEntries(fields.map(field => {
      if (field === 'distributions') {
        // Preserve multiplicity and property associations, but ignore rewritten node identifiers.
        const values = distributions.map(node => JSON.stringify(Object.fromEntries(
          ['title', 'description', 'license', 'format', 'mediaType', 'accessURL', 'downloadURL'].map(property => {
            const predicate = term(['mediaType', 'accessURL', 'downloadURL'].includes(property) ? 'dcat' : 'dcterms', property);
            const terms = graph.getQuads(node, predicate, null, null).map(q => {
              const value = q.object;
              if (value.termType === 'BlankNode') throw new Error('Unsupported structured value');
              return JSON.stringify(value.termType === 'Literal'
                ? [value.termType, value.value, value.language, value.datatype.value] : [value.termType, value.value]);
            });
            if (terms.length > 100) throw new Error('Comparison too large');
            return [property, [...new Set(terms)].sort()];
          }))));
        if (values.some(value => value.length > 20000)) throw new Error('Comparison too large');
        return [field, values.sort()];
      }
      const nodes = field === 'title' || field === 'description' ? [subject]
        : field === 'license' ? [subject, ...distributions] : distributions;
      const predicate = term(field === 'accessURL' || field === 'downloadURL' ? 'dcat' : 'dcterms', field);
      const values = nodes.flatMap(node => graph.getQuads(node, predicate, null, null).map(q => {
        const value = q.object;
        if (value.termType === 'BlankNode') throw new Error('Unsupported structured value');
        return JSON.stringify(value.termType === 'Literal'
          ? [value.termType, value.value, value.language, value.datatype.value] : [value.termType, value.value]);
      }));
      if (values.length > 100 || values.some(v => v.length > 20000)) throw new Error('Comparison too large');
      return [field, [...new Set(values)].sort()];
    })) as Record<typeof fields[number], string[]>;
  };
  const left = extract(local), right = extract(remote);
  return { localSha256: metadataHash(local), fields: fields.map(field => ({ field, local: left[field], remote: right[field],
    equal: JSON.stringify(left[field]) === JSON.stringify(right[field]) })) };
}
