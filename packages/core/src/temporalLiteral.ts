export const TEMPORAL_LITERAL_VERSION = 'sodpub-temporal-literal-1';
export type TemporalFindingReason = 'temporal-format' | 'temporal-calendar' | 'temporal-clock' | 'temporal-offset' | 'temporal-year-scope' | 'temporal-length';
type Result = { result: 'valid'; hasTimezone: boolean } | { result: 'invalid' | 'unassessed'; reason: TemporalFindingReason };
export const isTemporalRange = (range: string | null) => range === 'http://www.w3.org/2001/XMLSchema#dateTime' || range === 'http://www.w3.org/2001/XMLSchema#time';

/** Bounded XSD lexical check; never uses Date, guesses zones, or rewrites values. */
export function inspectTemporalLiteral(value: string, datatype: 'dateTime' | 'time'): Result {
  if (value.length > 500) return { result: 'unassessed', reason: 'temporal-length' };
  if (!value || /\s/u.test(value)) return { result: 'invalid', reason: 'temporal-format' };
  let clock = value;
  if (datatype === 'dateTime') {
    const date = /^(-?\d{4,})-(\d{2})-(\d{2})T(.+)$/.exec(value);
    if (!date) return { result: 'invalid', reason: 'temporal-format' };
    if (date[1].length !== 4 || date[1] === '0000') return { result: 'unassessed', reason: 'temporal-year-scope' };
    const year = Number(date[1]), month = Number(date[2]), day = Number(date[3]);
    const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    if (month < 1 || month > 12 || day < 1 || day > days[month - 1]) return { result: 'invalid', reason: 'temporal-calendar' };
    clock = date[4];
  }
  const match = /^(\d{2}):(\d{2}):(\d{2})(?:\.(\d+))?(Z|[+-]\d{2}:\d{2})?$/.exec(clock);
  if (!match) return { result: 'invalid', reason: 'temporal-format' };
  const hour = Number(match[1]), minute = Number(match[2]), second = Number(match[3]);
  if (hour > 24 || minute > 59 || second > 59 || (hour === 24 && (minute !== 0 || second !== 0 || /[1-9]/.test(match[4] ?? '')))) return { result: 'invalid', reason: 'temporal-clock' };
  const zone = match[5];
  if (zone && zone !== 'Z') {
    const hours = Number(zone.slice(1, 3)), minutes = Number(zone.slice(4, 6));
    if (hours > 14 || minutes > 59 || (hours === 14 && minutes !== 0)) return { result: 'invalid', reason: 'temporal-offset' };
  }
  return { result: 'valid', hasTimezone: !!zone };
}
