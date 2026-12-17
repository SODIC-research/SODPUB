import type * as German from './de.js';

type Widen<Value> = Value extends string ? string
  : Value extends object ? { readonly [Key in keyof Value]: Widen<Value[Key]> } : Value;

export type LocaleCatalog = { readonly [Group in keyof typeof German]: Widen<(typeof German)[Group]> };
export type TranslationKey = keyof LocaleCatalog['messages'];
