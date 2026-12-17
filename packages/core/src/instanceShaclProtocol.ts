export const INSTANCE_SHACL_VERSION = 'sodpub-instance-shacl-1' as const;
export const INSTANCE_SHACL_LIMITS = { profiles: 20, attempts: 20, shapesBytes: 128 * 1024, shapeQuads: 4000, shapes: 128,
  dataBytes: 16 * 1024 * 1024, dataQuads: 100000, reportBytes: 2 * 1024 * 1024, jsonBytes: 1024 * 1024,
  findings: 20, resultLimit: 200, focusPairs: 200000, workerMs: 20000, workerHeapMb: 256, iriUnits: 2000, attemptBytes: 26 * 1024 * 1024 } as const;
export type InstanceShaclTerm = { kind: string; value: string; language?: string; datatype?: string } | null;
export type InstanceShaclResult = {
  schemaVersion: typeof INSTANCE_SHACL_VERSION; status: 'completed'; engine: { name: 'rdf-validate-shacl'; version: string };
  runtime: { node: string; platform: string; arch: string; timezone: string; locale: string };
  dataSha256: string; shapesSha256: string; effectiveShapesSha256: string; dataQuads: number; shapeQuads: number; engineConforms: boolean;
  outcome: 'conforming' | 'violations' | 'result-limit' | 'no-data-focus'; complete: boolean;
  resultCount: number; previewTruncated: boolean;
  coverage: { activeTargetShapes: number; targetPairs: number; distinctFocusNodes: number; focusNodesInData: number };
  results: Array<{ severity: InstanceShaclTerm; focusNode: InstanceShaclTerm; path: InstanceShaclTerm; value: InstanceShaclTerm; shape: InstanceShaclTerm; component: InstanceShaclTerm; messages: string[] }>;
};
export type InstanceShaclWorkerOutput = { summary: InstanceShaclResult; reportTurtle: string; effectiveShapesTurtle: string };
export const isInstanceShaclResult = (value: unknown): value is InstanceShaclResult => {
  const v = value as InstanceShaclResult, hash = (s: unknown) => typeof s === 'string' && /^[a-f0-9]{64}$/.test(s);
  const text = (s: unknown, maximum: number) => typeof s === 'string' && s.length <= maximum;
  const count = (n: unknown) => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0;
  const term = (t: InstanceShaclTerm) => t === null || !!t && typeof t === 'object'
    && ['NamedNode', 'BlankNode', 'Literal'].includes(t.kind) && text(t.value, 2001)
    && (t.kind === 'Literal' ? text(t.language, 2001) && text(t.datatype, 2001) : t.language === undefined && t.datatype === undefined);
  return !!v && typeof v === 'object' && v.schemaVersion === INSTANCE_SHACL_VERSION && v.status === 'completed'
    && v.engine?.name === 'rdf-validate-shacl' && text(v.engine.version, 80) && [v.dataSha256, v.shapesSha256, v.effectiveShapesSha256].every(hash)
    && !!v.runtime && ['node', 'platform', 'arch', 'timezone', 'locale'].every(k => text(v.runtime[k as keyof typeof v.runtime], 200))
    && typeof v.engineConforms === 'boolean' && typeof v.complete === 'boolean'
    && !!v.coverage && [v.dataQuads, v.shapeQuads, v.coverage.activeTargetShapes, v.coverage.targetPairs, v.coverage.distinctFocusNodes, v.coverage.focusNodesInData].every(count)
    && v.dataQuads <= INSTANCE_SHACL_LIMITS.dataQuads && v.shapeQuads <= INSTANCE_SHACL_LIMITS.shapeQuads && v.coverage.targetPairs <= INSTANCE_SHACL_LIMITS.focusPairs
    && v.coverage.focusNodesInData <= v.coverage.distinctFocusNodes && v.coverage.distinctFocusNodes <= v.coverage.targetPairs
    && count(v.resultCount) && typeof v.previewTruncated === 'boolean'
    && Array.isArray(v.results) && v.results.length <= INSTANCE_SHACL_LIMITS.findings
    && v.results.length === Math.min(v.resultCount, INSTANCE_SHACL_LIMITS.findings) && (v.resultCount <= v.results.length || v.previewTruncated)
    && v.results.every(r => !!r && typeof r === 'object' && [r.severity, r.focusNode, r.path, r.value, r.shape, r.component].every(term)
      && Array.isArray(r.messages) && r.messages.length <= 4 && r.messages.every(m => text(m, 500)))
    && v.outcome === (!v.complete ? 'result-limit' : !v.coverage.focusNodesInData ? 'no-data-focus' : v.engineConforms ? 'conforming' : 'violations');
};
