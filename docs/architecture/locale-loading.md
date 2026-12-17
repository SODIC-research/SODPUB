# Selected-language frontend catalogs

Unreleased implementation after finalized 1.145.0. The main frontend now loads its selected German or English catalog separately. This complements the [deferred workbench domains](workbench-areas.md#deferred-domain-modules); language loading and code loading remain separate operations. Functional/browser/Node/Docker verification remains deferred to 23–30 November 2026.

## Start and switch languages

The public bootstrap reads the existing `sodpub-language` preference, falling back to `sodpub-locale`, and chooses English only for `en`; otherwise it uses German. An unreadable preference falls back to German. A short bilingual loading view appears before authentication and application mounting. Failure shows an explicit manual reload action; it never starts a job or submits a form.

The normal DE/EN controls request the selected catalog without remounting the application. The current language remains active until the requested catalog loads successfully. Loading and failure have separate translated messages. Only the latest still-current selection may commit; choosing the current language cancels a pending selection locally. An older response cannot overwrite a later selection. It can still populate the public code/text cache.

The public language state lives outside the authentication gate, so rebuilding the signed-in application cannot reset it to the page's original language. Account/job state keeps its existing access context beneath that gate. This is separate from cross-tab preference synchronization, which is not added.

The normal language persistence/document-language effect runs after a successful committed selection. A failed load keeps the previous language, preference and mounted forms. No automatic page reload, editor reset, operation retry, dataset-language change or publication action is introduced. Existing account/job unsaved-input guards and component-specific language effects remain; complete form continuity is still a browser acceptance obligation.

Successful module imports are cached for the page. Concurrent requests for the same language share the current import. A failed pending promise is released; this does not promise that every browser will refetch a previously failed module URL. Module fetching is not covered by the generic JSON-read pool or a new abort/deadline guarantee. Versioned assets and old page/chunk references still need normal deployment handling.

## Authoritative text and existing imports

Authoritative grouped text definitions live in `apps/frontend/src/locales/de.ts` and `en.ts`. Each group identifies its previous text-module path. German defines the type shape; the English catalog must satisfy that same string-valued shape at compilation. The two languages retain their original literal text and ordering. Shared theme and semantic-term expressions remain in `i18nTerms.ts`, using the same controlled core metadata.

The previous 62 text-module exports remain as small compatibility modules. They reference the authoritative language groups instead of keeping another copy of the strings. The semantic mapping helper retains its callable interface. Importing a legacy object explicitly can load both language catalogs; it is not the current application's selected-language path.

The four status/operation consumers that previously imported bilingual objects now use `localeText(locale, group)` from the already loaded catalog. `createTranslator(locale)` and the `translations.de`/`.en` getters remain synchronous **after** explicit `await loadLocale(locale)`. Calling them for an unloaded language fails visibly. Standalone embeddings/test setup must preload their language; the normal application bootstrap does this before rendering. Language flags and `nextLocale` remain available without loading a catalog.

Edit the authoritative locale definitions rather than the compatibility modules. Add matching German/English keys, retain deliberate overrides/order and compile both catalogs. Dataset-language fields, ontology labels/IRIs, CSV values, reviewer decisions and remote portal metadata remain their own controlled inputs; this feature selects frontend text only.

## Evidence and remaining work

The [implementation record](../research/locale-loading-implementation-2026-11-06.md) retains static source comparisons, compiler output and emitted import-graph observations separately from runtime acceptance. Selected maintainability source metrics now include the moved catalogs and loading modules so that moving definitions does not hide them. No speed, memory, transfer or effectiveness result is inferred from an individual chunk size.

Final-window acceptance must cover initial DE/EN preferences, both old preference keys, unavailable catalogs, slow/late/overlapping choices, choosing the current language while another is pending, authentication/job/account changes, dirty forms, saved drafts, existing standalone translator consumers and native/Docker/gateway asset serving. Local cache scope is public text/code, not authentication or business evidence.
