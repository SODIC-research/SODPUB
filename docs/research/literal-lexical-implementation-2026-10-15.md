# Lexical rules and reusable drafts — implementation note

Date: 2026-10-15. Scope: local working-tree additions after source version 1.144.2. **The maintainer explicitly requested programming without executing tests. No core, service, browser, integration or container tests were executed for these additions.** Earlier verification records do not validate this new code.

Implemented source changes:

- Canonical full-cell ASCII character sets, literal prefix/suffix and outer-whitespace rules, combined with existing literal constraints and independently enforced by RDF generation.
- German/English criterion editors, failure counts/row reasons, restored saved rules and read-only summaries in assignment history and RDF preview.
- Three explicitly selected draft templates: five ASCII digits, required unique ASCII-alphanumeric identifier and text without outer whitespace.
- Portable canonical JSON rule drafts, strict schema/policy validation, bounded file loading, assessment/confirmation reset and prevention of concurrent property check/save while loading. Pending results are discarded on policy/context changes or unmount.
- Updated API schema, examples, README and changelog. The two existing generator-version expectations were aligned with version 24; no new test scenarios were added or run.

Compilation/document generation performed separately from tests:

| Command | Result |
| --- | --- |
| `npm.cmd run api:openapi` | Core/API TypeScript builds passed; OpenAPI regenerated. This command executes documentation generation, not test suites. |
| `npm.cmd run typecheck -w @sodpub/frontend` | Frontend TypeScript check passed. |
| `npm.cmd run build -w @sodpub/frontend` | TypeScript and Vite production build passed. |

Behavioral verification remains pending, particularly full-cell matching with trailing line breaks and Unicode digits; exact affix case/normalization; Unicode outer whitespace; combined rule violations and finding limits; confirmation binding; restored/removal evidence; independent RDF rejection; template round trips and malformed/oversized imports; and async import cancellation during context changes. Existing literal and export regressions must also be rerun before treating the new workflows as verified.

Current RDF generator: `sodpub-instance-rdf-24`. Lexical-selected applicability/policy evidence: `sodpub-ontology-applicability-12` / `sodpub-literal-constraints-5`. Portable draft schema: `sodpub-literal-rule-template-1`. Earlier policy combinations retain their own assessment versions when lexical criteria are absent.

See [workflow, examples and API scope](../architecture/literal-lexical.md). No public release, external publication, live portal verification or empirical validation is claimed.
