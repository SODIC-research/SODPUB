export const INTEGER_LITERAL_VERSION = 'sodpub-integer-literal-1';
const xsd = 'http://www.w3.org/2001/XMLSchema#';
/** Inclusive XSD built-in bounds, kept as strings to avoid floating-point loss. */
export const INTEGER_BOUNDS: Readonly<Record<string, { min?: string; max?: string }>> = {
  nonPositiveInteger: { max: '0' }, negativeInteger: { max: '-1' },
  long: { min: '-9223372036854775808', max: '9223372036854775807' },
  int: { min: '-2147483648', max: '2147483647' },
  short: { min: '-32768', max: '32767' }, byte: { min: '-128', max: '127' },
  nonNegativeInteger: { min: '0' }, positiveInteger: { min: '1' },
  unsignedLong: { min: '0', max: '18446744073709551615' },
  unsignedInt: { min: '0', max: '4294967295' },
  unsignedShort: { min: '0', max: '65535' }, unsignedByte: { min: '0', max: '255' }
};
export const isRestrictedIntegerRange = (range: string | null): boolean =>
  typeof range === 'string' && range.startsWith(xsd) && Object.hasOwn(INTEGER_BOUNDS, range.slice(xsd.length));
export type IntegerFindingReason = 'integer-format' | 'integer-bounds' | 'integer-length';
export function inspectIntegerLiteral(value: string, datatype: string):
  { result: 'valid' } | { result: 'invalid' | 'unassessed'; reason: IntegerFindingReason } {
  if (!Object.hasOwn(INTEGER_BOUNDS, datatype)) throw new Error('Unsupported restricted integer datatype');
  if (value.length > 500) return { result: 'unassessed', reason: 'integer-length' };
  // Do not trim; the final assertion also rejects a trailing newline (unlike $).
  if (!/^[+-]?[0-9]+(?![\s\S])/.test(value)) return { result: 'invalid', reason: 'integer-format' };
  const number = BigInt(value), bounds = INTEGER_BOUNDS[datatype];
  if ((bounds.min !== undefined && number < BigInt(bounds.min)) || (bounds.max !== undefined && number > BigInt(bounds.max))) {
    return { result: 'invalid', reason: 'integer-bounds' };
  }
  return { result: 'valid' };
}
