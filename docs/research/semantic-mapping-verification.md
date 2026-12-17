# Reviewed column-to-vocabulary mapping verification

Verified locally on 2026-09-28 as an unreleased working-tree change after source version 1.143.0. Environment: Windows, Node.js 24.14.0, npm 11.19.1 and Playwright Chromium with isolated API/browser fixtures.

The implemented subset contains ten curated DCTerms/Schema.org properties. It proposes properties from complete label tokens, checks compatible datatypes and all retained coordinate/date values, exposes ambiguity and leaves unknown columns unassigned. Every applied property requires an explicit decision and confirmation. These are deterministic implementation rules, not calibrated confidence scores or independent measurements of semantic correctness.

## Executed checks

| Check | Result and scope |
|---|---|
| Monorepo build | Passed for core, API, worker and frontend. The final frontend display changes were also built separately. |
| `npm test` | 1,119 tests passed, including six new mapping regressions and the existing research-command tests. |
| Package refresh policy | Five existing focused tests passed again after adding the mapping-review event to the mutation policy. |
| `npm run check` | All four workspace type checks passed. |
| `npm run test:metadata-publication` | 23 tests passed (21 child cases and two parent tests). Includes actual locked-profile validation before and after mapping edits. |
| Browser review | The full run passed twelve existing cases and exposed an accessible-label problem in the new mapping case. After correcting the label, the new case passed separately. Its final rerun also checked the metadata-editor notice, conflict recovery and the mobile layout. The twelve unrelated cases were not repeated for those local display changes. |
| OpenAPI | Regenerated `docs/api/openapi.json`; compared it with the current generated contract, including GET/POST mapping routes and required request fields. |
| Release consistency | Version 1.143.0, four workspace manifests, lockfile, root README, citation and Apache-2.0/branding notices remain consistent. No new release or public CI execution is claimed. |

Core fixtures cover false substring matches, English/German labels, camel case, ambiguous labels, missing/empty values, incompatible datatypes, coordinates beyond the profile's example window, invalid/regional date values, duplicate labels and invalid review submissions.

API fixtures verify completed-review and role requirements; reads without artifact mutation; rejected malformed/stale writes; accepted-only CSVW assignments; removal of an earlier assignment; retained history; concurrent writes producing one success and one conflict; ZIP content and checksum verification; revoked publication approval; refusal to revive earlier signoffs after revalidation; and changed source bytes invalidating mapping evidence and publication gates. The two concurrent submissions use the same intended removal with different reviewers, so the test does not depend on request arrival order.

The browser fixture verifies no automatic selection, visible ambiguity/abstention, required confirmation, saving and reloading accepted/rejected decisions, exported CSVW, preservation of unsaved choices after HTTP 409 and explicit discard/reload. Desktop (1440 pixels) and mobile (390 pixels) views were inspected; the editor fits its mobile container. Tests use synthetic datasets and do not modify user jobs or grant publication approvals to user data.

## Local evidence and limits

Logs and images are retained locally under `data/`:

- `semantic-mapping-build.log`, `semantic-mapping-frontend-final-build.log` and `semantic-mapping-typecheck.log`.
- `semantic-mapping-core-tests.log` and `semantic-mapping-api-tests.log`.
- `semantic-mapping-policy-build.log` and `semantic-mapping-policy-test.log`.
- `semantic-mapping-browser-tests.log` (initial full run), `semantic-mapping-browser-verified.log` and `semantic-mapping-browser-final.log` (targeted reruns).
- `semantic-mapping-mobile.png` and `semantic-mapping-desktop.png`.

Initial sandbox builds encountered Windows file-permission errors. The authorized local build passed outside that sandbox. Later frontend builds intermittently failed while Vite removed fresh TypeScript outputs. The frontend now uses TypeScript only for type checking (`noEmit`); Vite owns the browser output directory. One additional test assertion used an incorrect existing heading; correcting that test locator yielded a passing final browser run.

Docker Desktop's Linux engine was unavailable during this verification. Container images were not rebuilt or restarted for this feature. After starting Docker Desktop, rebuild the API/frontend with the same Compose files used by the local installation. The existing prepared 1.143.0 source archive also predates this change.

This work does not establish general ontology alignment, full CSVW conformance, instance RDF generation, domain/range correctness, complete downstream portal/public-release propagation or independent reviewer identity. External multi-process coordination and a frozen independently assessed evaluation corpus remain future work. See the [implementation and workflow guide](../architecture/semantic-mapping-review.md) for the supported catalog, evidence binding and precise boundaries.
