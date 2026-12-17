# Personal reviewer identity implementation, 2026-10-19

Source scope: optional named local accounts, server-assigned roles, request-bound actors, personal role approvals and archive receipts, distinct-reviewer policy, workbench login and offline account administration. Software version remains **1.144.2 / Unreleased**. No account/store/key was created, no login was performed and no API/worker/Docker service was started during this implementation. There was no software release, commit or push.

Implemented:

- Three explicit access modes with backward-compatible local/shared-token selection. Personal mode ignores caller role headers and uses a bounded operator-managed account file with random 256-bit keys stored only as SHA-256 digests. Missing/corrupt personal configuration prevents startup; failed refreshes deny access instead of retaining stale authorization indefinitely.
- Offline account initialization, creation, listing, role replacement, enable/disable and full key rotation. Preserve principal IDs, refuse initialization overwrite, coordinate CLI writes by exclusive file lock and preserve a current administrator. Keys are printed once after persistence; no account-management HTTP endpoint or new root npm script.
- Public nonsecret mode discovery and protected session observation. Bind root mutation actors to server-derived principal IDs, preserve imported historical assertions and retain structured identity in new signoffs/archive receipts and their audit observations. Add separate authenticated CSV upload/review submission observations.
- Current approval validation requires personal evidence in personal mode. Include identity policy in review revisions and optionally require distinct accounts across existing required roles, with explicit conflict responses. Preserve old records as assertions; metadata binding, risk-dependent required roles and rationale remain required.
- Workbench access gate, memory-only personal credentials, account/role display and protected account transitions. Migrate actor inputs throughout workflow, metadata, mapping, model, relationship, publication, execution, audit and archive panels. Namespace recoverable review/editor drafts and pending archive intent by principal ID.
- Route protected artifact/report/documentation actions through bounded authenticated file downloads rather than native links without credentials. Abort changed contexts, reject redirects and never place keys in URLs. Protected Swagger actions offer the OpenAPI file for explicit import; Swagger authorization persistence is disabled.
- Identity service observations, explicit personal-mode Compose overlay, environment documentation, shared identity contracts and generated OpenAPI authentication/session descriptions. No new dependency, package version or software release.

Completed verification:

| Command | Result |
| --- | --- |
| `npm.cmd run build -w @sodpub/core` | Passed with shared identity and archive contracts. |
| `npm.cmd run build -w @sodpub/api` | Passed, including personal authentication, administration and approval/receipt binding. |
| `npm.cmd run build -w @sodpub/worker` | Passed; separate worker authentication remains intact. |
| `npm.cmd run typecheck -w @sodpub/frontend` | Passed with account transitions and migrated actor/draft controls. |
| `npm.cmd run api:openapi` | Passed; core/API compilation and generated public config/protected session contracts. |
| `npm.cmd run build -w @sodpub/frontend` | Passed; 175 modules, entry chunk approximately 517 kB. The existing Vite 500 kB chunk warning remains. |

Verification consists of compilation, production builds, OpenAPI generation and source/schema inspection. Functional, browser, account/credential, concurrency, recovery, filesystem, Docker, database and broker tests were neither added nor run, as requested. No empirical results or measured reviewer effectiveness are claimed. Build success does not establish authorization correctness, separation of actual people, power-loss recovery or deployment security.

Remaining scope: local operator-assigned accounts rather than externally established human identities; two-second store cache and no interruption of already authorized work; historical decisions are not withdrawn by credential revocation; shared installation access rather than per-job tenancy; filesystem trust and one API owner; no federation, SSO/MFA or external signatures. Login banners are session observations, not a continuous account-status subscription. See [setup, semantics and limits](../architecture/personal-reviewer-identities.md).
