export type LiteralLengthRange = { min?: number; max?: number };

/** Inclusive Unicode code-point counts of the unchanged lexical value. */
export function normalizeLiteralLengthRange(value: unknown): LiteralLengthRange {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).some(key => !['min', 'max'].includes(key))) throw new Error('Invalid literal length range');
  const input = value as LiteralLengthRange;
  if (input.min === undefined && input.max === undefined) throw new Error('At least one literal length bound required');
  for (const bound of [input.min, input.max]) if (bound !== undefined && (typeof bound !== 'number' || !Number.isSafeInteger(bound) || bound < 0 || bound > 1000000)) throw new Error('Invalid literal length bound');
  if (input.min !== undefined && input.max !== undefined && input.min > input.max) throw new Error('Literal length minimum exceeds maximum');
  return { ...(input.min !== undefined ? { min: input.min } : {}), ...(input.max !== undefined ? { max: input.max } : {}) };
}
export function literalCodePointLength(value: string): number {
  let length = 0; for (const ignored of value) length++; return length;
}
