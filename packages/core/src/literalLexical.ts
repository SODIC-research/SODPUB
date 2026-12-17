export type LiteralCharacterSet = 'ascii-digits' | 'ascii-letters' | 'ascii-alphanumeric';
export type LiteralLexicalRules = { characterSet?: LiteralCharacterSet; prefix?: string; suffix?: string; noOuterWhitespace?: true };
export const LITERAL_CHARACTER_SETS: readonly LiteralCharacterSet[] = ['ascii-digits', 'ascii-letters', 'ascii-alphanumeric'];

/** Exact lexical rules; no arbitrary regular expressions, trimming or rewriting. */
export function normalizeLiteralLexicalRules(value: unknown): LiteralLexicalRules {
  if (!value || typeof value !== 'object' || Array.isArray(value)
    || Object.keys(value).some(key => !['characterSet', 'prefix', 'suffix', 'noOuterWhitespace'].includes(key))) throw new Error('Invalid literal lexical rules');
  const input = value as Record<string, unknown>;
  if (input.characterSet !== undefined && !LITERAL_CHARACTER_SETS.includes(input.characterSet as LiteralCharacterSet)) throw new Error('Unknown literal character set');
  for (const key of ['prefix', 'suffix']) if (input[key] !== undefined) {
    const text = input[key];
    if (typeof text !== 'string' || !text.length || text.length > 500 || /[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/u.test(text)) throw new Error('Literal affixes require nonempty Unicode text of at most 500 UTF-16 units');
  }
  if (input.noOuterWhitespace !== undefined && typeof input.noOuterWhitespace !== 'boolean') throw new Error('Invalid outer whitespace rule');
  const rules: LiteralLexicalRules = {
    ...(input.characterSet !== undefined ? { characterSet: input.characterSet as LiteralCharacterSet } : {}),
    ...(input.prefix !== undefined ? { prefix: input.prefix as string } : {}),
    ...(input.suffix !== undefined ? { suffix: input.suffix as string } : {}),
    ...(input.noOuterWhitespace ? { noOuterWhitespace: true } : {})
  };
  if (!Object.keys(rules).length) throw new Error('At least one literal lexical rule required');
  return rules;
}

export function inspectLiteralLexicalValue(value: string, rules: LiteralLexicalRules) {
  const validCharacters = rules.characterSet === 'ascii-digits' ? value.length > 0 && !/[^0-9]/.test(value)
    : rules.characterSet === 'ascii-letters' ? value.length > 0 && !/[^A-Za-z]/.test(value)
    : rules.characterSet === 'ascii-alphanumeric' ? value.length > 0 && !/[^A-Za-z0-9]/.test(value) : true;
  return { invalidCharacters: !validCharacters,
    missingPrefix: rules.prefix !== undefined && !value.startsWith(rules.prefix),
    missingSuffix: rules.suffix !== undefined && !value.endsWith(rules.suffix),
    outerWhitespace: Boolean(rules.noOuterWhitespace && value.trim() !== value) };
}
