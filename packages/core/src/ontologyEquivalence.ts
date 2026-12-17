import {createNamedRdfsContext,NAMED_RDFS_LIMITS,type NamedRdfsOnlyContext} from './ontologyHierarchy.js';
export const NAMED_EQUIVALENCE_VERSION='sodpub-named-equivalence-1' as const;
export type NamedEquivalenceContext=Omit<NamedRdfsOnlyContext,'methodVersion'|'semantics'> & {
  methodVersion:typeof NAMED_EQUIVALENCE_VERSION;
  equivalences:{classAxioms:[string,string][];propertyAxioms:[string,string][];unsupportedClassAxioms:number};
  semantics:{scope:'one-retained-local-source';owlInference:'named-equivalence-only';externalImports:false;emittedTypes:'reviewed-only'};
};
/** Explicit named equal-extension axioms plus RDFS reachability; no class expressions, identity substitution or consistency checking. */
export function createNamedEquivalenceContext(sourceSha256:string,classEdges:[string,string][],propertyEdges:[string,string][],unsupportedClassEdges:number,unsupportedPropertySubjects:string[],
  classInput:[string,string][],propertyInput:[string,string][],unsupportedClassAxioms:number):NamedEquivalenceContext{
  const canonical=(edges:[string,string][])=>[...new Map(edges.map(edge=>[JSON.stringify(edge),edge])).values()].sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:a[1]<b[1]?-1:a[1]>b[1]?1:0);
  const classAxioms=canonical(classInput),propertyAxioms=canonical(propertyInput);
  if(classAxioms.length>NAMED_RDFS_LIMITS.edges||propertyAxioms.length>NAMED_RDFS_LIMITS.edges)throw new Error('Named equivalence axioms exceed limits');
  const base=createNamedRdfsContext(sourceSha256,classEdges,propertyEdges,unsupportedClassEdges,unsupportedPropertySubjects);
  const symmetric=(edges:[string,string][]):[string,string][]=>edges.flatMap(([a,b])=>[[a,b],[b,a]] as [string,string][]);
  // Validate the whole effective graph, including both directions, against the same complete bounds.
  createNamedRdfsContext(sourceSha256,[...base.classEdges,...symmetric(classAxioms)],[...base.propertyEdges,...symmetric(propertyAxioms)],unsupportedClassEdges,unsupportedPropertySubjects);
  return {...base,methodVersion:NAMED_EQUIVALENCE_VERSION,equivalences:{classAxioms,propertyAxioms,unsupportedClassAxioms},
    semantics:{scope:'one-retained-local-source',owlInference:'named-equivalence-only',externalImports:false,emittedTypes:'reviewed-only'}};
}
