# Metadata-bound signoff verification

Implementation and executable checks: 2026-09-19. Results and documentation reviewed on 2026-09-26. Scope: the local working tree, not a public release, remote CI run or live portal publication. See the [workflow contract](../architecture/metadata-publication-workflow.md).

## Corrected behavior

Previously, editing metadata correctly blocked publication until revalidation, but successful revalidation could revive approvals recorded before the edit. The expanded regression suite reproduced that behavior against the previous build (`revalidation must not revive approvals of old metadata`, actual `true`). It also reproduced a caller recording a signoff for a different role.

API signoffs now bind approved decisions to the exact saved metadata draft, both RDF files and the official profile lock. Changed metadata requires each required role to approve again after successful validation. Approvals without a binding, including legacy records and decisions submitted before validation, remain ineffective until renewed. Rejections remain blocking. The ledger preserves replaced decisions in `history`, and live reads expose `validation.staleRoles` without rewriting historical records.

When role enforcement is enabled, signoffs must use a role in the caller's role header, with an explicit admin exception. Malformed fields fail before mutation. A supplied stale `draftRevision` returns HTTP 409. The existing shared-token/header scheme does not independently authenticate reviewer identities; revision protection is optional for legacy clients.

Testing also found that N3's default blank-node counter changed generated RDF bytes between otherwise identical materializations. DCAT generation now uses stable labels derived from the job ID and node role. This preserves byte equality for identical inputs under the locked serializer and keeps nodes from different jobs distinct. It is not general RDF canonicalization. Existing snapshots are not rewritten; rematerializing older RDF can change its bytes and require renewed approval.

## Completed checks

| Check | Result |
|---|---|
| Monorepo build | Core, API, worker and frontend passed; the final generated API-contract change was included in a subsequent successful core build |
| Core suite | 1,104 tests passed, including two new RDF reproducibility/isolation cases |
| Official DCAT profile suite | 15 tests passed |
| Metadata publication API suite | 15 tests passed: 14 scenario subtests and their enclosing test |
| Existing API integration harness | 26 checks passed |
| Browser/API suite | All 11 tests passed: seven review/metadata and four dashboard cases |

The API scenarios cover edit/revalidation/renewal, unchanged revalidation, two required roles, a concurrent edit and signoff, role substitution, malformed input, stale revisions, legacy records, pre-validation decisions, retained rejections/history and existing evidence-corruption handling. Release-freeze and CKAN publication checks reject stale approvals before any external publication. Fixtures use isolated local jobs, a locally installed locked validation profile and disabled external connectors/databases. The two-role scenario explicitly adds the second required role to its synthetic fixture.

No Docker or live connector test was rerun for this stage. Earlier container evidence remains in the [monitoring verification record](monitoring-persistence-verification.md). CI and release definitions already run the expanded metadata publication and core suites; no remote execution is claimed.

## Reproduction and retained evidence

After dependencies, the official profile and Playwright Chromium are installed:

```bash
npm run build
npm test
npm run test:dcat-profile
npm run test:metadata-publication
node services/api/dist/apiIntegrationHarness.js data/signoff-binding-api-integration
npm run test:review -w @sodpub/frontend
```

Local logs: `data/signoff-binding-build.log`, `data/signoff-binding-core-build.log`, `data/signoff-binding-core-tests.log`, `data/signoff-binding-tests.log` (combined official-profile and metadata suite: 30 passed), `data/signoff-binding-api-integration.log` and `data/signoff-binding-browser-tests.log`. The API's structured report is under `data/signoff-binding-api-integration/`. The original regression failure is retained in `data/signoff-binding-regression-before.log`; unchanged originals of edited files are in `data/signoff-binding-baseline/`.

This change binds metadata approvals, not every downstream artifact or remote payload. Public-release bundle regeneration, CKAN payload preparation, independent identity management and coordination across multiple API processes remain separate work. Checksums and local history are not digital signatures or an immutable audit archive.
