export type TargetCardinality = { min?: number; max?: number };
export function normalizeTargetCardinality(value: unknown): TargetCardinality | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).some(k => !['min', 'max'].includes(k))) throw new Error('Invalid target cardinality');
  const input = value as TargetCardinality;
  if (input.min === undefined && input.max === undefined) throw new Error('Target cardinality needs at least one bound');
  for (const bound of [input.min, input.max]) if (bound !== undefined && (!Number.isSafeInteger(bound) || bound < 0 || bound > 100000)) throw new Error('Target cardinality bounds must be integers between 0 and 100000');
  if (input.min !== undefined && input.max !== undefined && input.min > input.max) throw new Error('Target cardinality bounds are reversed');
  return input.min || input.max !== undefined ? { ...(input.min ? { min: input.min } : {}), ...(input.max !== undefined ? { max: input.max } : {}) } : undefined;
}
/** Count this exact selection over all targets, including those with zero references. */
export function assessTargetCardinality(targets: Array<{ targetIRI: string; targetRow: number }>, counts: Map<string, number>, bounds: TargetCardinality) {
  let belowMinimum = 0, aboveMaximum = 0;
  const findings: Array<{ targetRow: number; targetIRI: string; references: number; reason: 'below-minimum' | 'above-maximum' }> = [];
  for (const target of targets) {
    const references = counts.get(target.targetIRI) ?? 0;
    const reason = references < (bounds.min ?? 0) ? 'below-minimum' : bounds.max !== undefined && references > bounds.max ? 'above-maximum' : null;
    if (reason === 'below-minimum') belowMinimum++;
    if (reason === 'above-maximum') aboveMaximum++;
    if (reason && findings.length < 20) findings.push({ ...target, references, reason });
  }
  return { ...bounds, totalTargets: targets.length, withinBounds: targets.length - belowMinimum - aboveMaximum, belowMinimum, aboveMaximum, findings };
}
