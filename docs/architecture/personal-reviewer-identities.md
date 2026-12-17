# Personal reviewer identities

SODPUB can optionally authenticate personal accounts and obtain their roles from an operator-managed file. This is source implementation after version **1.144.2**, recorded under **Unreleased**. Functional, browser, filesystem, credential and recovery checks are deferred at the maintainer's request. No account was created and no personal login was performed during implementation.

## Access modes

[Server workbench checkpoints](server-workbench-drafts.md) now complement account-scoped tab recovery for CSV review, publication metadata and curated mapping. Personal endpoints derive the draft owner solely from the authenticated account, including for administrators; local/shared modes use a separately labelled installation copy. Saving/removing a checkpoint retains an account observation without granting a review approval or changing existing shared job access.

| `SODPUB_AUTH_MODE` | Behavior | Identity semantics |
| --- | --- | --- |
| `local` | No user authentication. Existing role checks are bypassed. | Entered actor names remain assertions. |
| `shared-token` | One `SODPUB_AUTH_TOKEN`; existing caller-selected `x-sodpub-role` checks. | Shared access does not authenticate a particular reviewer. |
| `principals` | Separate random personal access keys; roles and account status come from the principal store. | The API binds the request to one configured account. Caller role headers are ignored. |

An unset/empty mode preserves compatibility: a configured shared token selects `shared-token`, otherwise `local`. Personal mode is explicit. An unknown mode, shared mode without its secret or distinct-reviewer enforcement outside personal mode prevents API startup. The distinct-reviewer setting accepts `true`, `false` or an unset/empty value (default false); an invalid value prevents startup instead of silently disabling the policy. Changing modes requires restarting the API.

`GET /api/auth/config` is public and returns the access mode, supported roles and reviewer policy without accounts or credentials. `GET /api/auth/session` is protected according to that mode and returns the current account observation and assigned roles. Both responses are `no-store`. Existing `/health` availability is separate from authentication readiness. The service dashboard now observes the identity configuration/store as well.

The separate `SODPUB_WORKER_TOKEN` continues to protect the internal Zeebe machine endpoints. A personal key is not a worker key, and machine calls do not become personal review decisions.

## Create accounts before enabling personal mode

The offline administration command is part of the built API. It requires explicit filesystem access and a store path; there is no HTTP account/role management endpoint. For a local Node installation, compile the existing core/API workspaces first, then run from the repository root:

```powershell
npm run build -w @sodpub/core
npm run build -w @sodpub/api
node services/api/dist/managePrincipals.js init --store data/.auth/principals.json --name "Florian Hahn"
node services/api/dist/managePrincipals.js add --store data/.auth/principals.json --name "Data steward" --roles data-steward
node services/api/dist/managePrincipals.js add --store data/.auth/principals.json --name "Privacy reviewer" --roles privacy-reviewer
```

`init` creates the first administrator and refuses to overwrite a file. `init`, `add` and `rotate` print the newly issued raw key once, after successful persistence. Give each key to the intended account holder and retain it outside source control. The store contains only key hashes, not recoverable plaintext keys. The default `data/` location is ignored by this repository and sits outside each job's output/archives. A custom store path must receive the same operational treatment.

Set these API environment values. From the repository root in PowerShell, use an absolute store path so that npm's API workspace working directory does not change its meaning:

```powershell
$env:SODPUB_AUTH_MODE = "principals"
$env:SODPUB_PRINCIPALS_FILE = (Resolve-Path -LiteralPath data/.auth/principals.json).Path
$env:SODPUB_REQUIRE_DISTINCT_REVIEWERS = "true"
npm run dev
```

The file path is resolved from the API process working directory. Without `SODPUB_PRINCIPALS_FILE`, personal mode uses `<dataDir>/.auth/principals.json`. The `true` policy is optional; omit it or set `false` to allow the same account to approve multiple required roles for which it is authorized. Personal mode does not consume `SODPUB_AUTH_TOKEN` for user access.

For Docker, use the same project directory, Compose files and volume names as the existing installation. Build the updated images and provision the store through the API image before starting the personal-mode overlay:

```powershell
docker compose build api frontend
docker compose run --rm --no-deps api node services/api/dist/managePrincipals.js init --store /app/data/.auth/principals.json --name "Florian Hahn"
docker compose run --rm --no-deps api node services/api/dist/managePrincipals.js add --store /app/data/.auth/principals.json --name "Data steward" --roles data-steward
docker compose run --rm --no-deps api node services/api/dist/managePrincipals.js add --store /app/data/.auth/principals.json --name "Privacy reviewer" --roles privacy-reviewer
docker compose -f docker-compose.yml -f infra/docker/compose.principals.yml up -d
```

Set `SODPUB_REQUIRE_DISTINCT_REVIEWERS=true` in the Compose interpolation environment/`.env` to enable that policy in the overlay. Base Compose remains in local mode. Existing audit/Zeebe overlays and profiles can be combined with the personal overlay; their machine/database credentials remain separate. Provisioning an existing store uses `add` or another administration command instead of `init`. These commands are operational instructions, not commands executed during this implementation.

## Administration and revocation

```powershell
node services/api/dist/managePrincipals.js list --store data/.auth/principals.json
node services/api/dist/managePrincipals.js roles --store data/.auth/principals.json --id "ACCOUNT_UUID_FROM_LIST" --roles data-steward,auditor
node services/api/dist/managePrincipals.js rotate --store data/.auth/principals.json --id "ACCOUNT_UUID_FROM_LIST"
node services/api/dist/managePrincipals.js disable --store data/.auth/principals.json --id "ACCOUNT_UUID_FROM_LIST"
node services/api/dist/managePrincipals.js enable --store data/.auth/principals.json --id "ACCOUNT_UUID_FROM_LIST"
```

`list` returns account/credential IDs, names, roles, status and dates without hashes or keys. `roles` replaces an account's roles. `rotate` preserves its principal ID and replaces all previous credentials with one new key. A disabled account cannot authenticate. The CLI prevents removing the last enabled administrator with a current credential. It does not delete historical identities or decisions.

Supported roles remain `operator`, `data-steward`, `privacy-reviewer`, `auditor` and `admin`. Existing minimum-role hierarchy and route-specific exact-role checks remain in force; administrators retain the existing role override. This implementation changes where those roles come from, not the installation's complete authorization model.

Keys use 32 cryptographically random bytes, encoded with a fixed prefix, and SHA-256 digests for matching. They are high-entropy access keys, not passwords. The file schema supports credential expiry; the issuing CLI currently creates nonexpiring credentials. Operators can rotate/disable keys explicitly. Expired credentials are rejected on request authentication.

The API validates the store at startup. Missing, invalid or unreadable personal configuration stops startup without falling back to local/shared access. It rereads the bounded file on requests or monitor probes after a two-second cache interval. A failed refresh discards the cache and denies access with HTTP 503 until a successful refresh. A changed/disabled account or rotated key therefore applies after the existing cache interval on subsequent requests, not to work already authorized and running. A missing/invalid/disabled/expired personal key receives HTTP 401; insufficient roles receive HTTP 403.

Administration uses an exclusive `<store>.lock` file and complete temporary-file replacement for updates. An existing lock is never stolen automatically. After an abrupt CLI interruption, inspect the store and lock before an operator removes a leftover lock; use rotation if a committed key was not received. File creation requests owner-only POSIX modes (`0700` directory, `0600` files); Windows ACLs and mounted-volume permissions remain an operator responsibility. The JSON store is limited to 1 MiB, 100 accounts and three credentials per account. The CLI currently retains one credential per issuing operation.

## Server-bound decisions

For authenticated personal requests, the API constructs `sodpub-verified-actor-1` with principal ID, display name, current assigned roles, credential ID and authentication time. This contains no key or digest. It replaces a root mutation `actor` with the stable value `principal:<UUID>`. JSON-supplied roles/identity objects do not establish authority. Nested imported historical actors remain historical input; they are not relabeled as authenticated. An actor string by itself, especially in older files, is not proof that authentication occurred.

New role signoffs and archival release receipts retain the structured `verifiedActor` observation from the request. Their audit records include it as well. Initial CSV upload/review submission adds a separate authenticated-submission audit event; that event is not a measurement of who performed every decision or how long they worked. Other editor mutations retain the canonical principal actor under their existing contracts without gaining a structured signed identity record automatically. Existing RDF PROV-O artifacts still describe run/software provenance; personal identity is not retroactively inserted into those graphs.

In personal mode, approved role records without valid account-bound evidence cannot authorize publication. Existing asserted approvals remain in history and need a fresh personal confirmation against current metadata. Approval validation and `reviewRevision` include the configured identity policy, so policy changes invalidate old preview tokens. Metadata hashes, rationale requirements and current official validation remain required.

With `SODPUB_REQUIRE_DISTINCT_REVIEWERS=true`, different **required** roles must be approved by different principal IDs. Conflicting approvals are rejected with HTTP 409 and code `distinct-reviewer-required`; validation also blocks already retained conflicting approvals. Key rotation keeps the same principal and cannot evade this rule. Administrators cannot override the distinct-account check by changing the role selected for the same account.

This policy uses the existing risk-dependent required-role list: it does not introduce a second required role for jobs whose policy only requires one. Operators must assign accounts to actual people appropriately; different account IDs do not independently establish that different humans reviewed the dataset. Revocation/role changes control subsequent access; they do not retroactively cancel historical decisions authorized when recorded. Account deletion is not an approval withdrawal mechanism. Rejections/requests for changes remain explicit ledger operations.

Archive creation records whether the request used an authenticated principal or an asserted actor. Earlier archive receipts keep their original semantics. An exact interrupted request can be reconciled after key rotation by the same principal; another principal cannot take ownership by reusing an actor name. Archive hashes still do not constitute an external identity signature or certification.

## Workbench behavior and scope

The browser discovers the configured mode and, when needed, checks the entered key through the session endpoint. Personal credentials stay in the current page's memory, are never read from `VITE` variables and are not written to cookies/local/session storage. Reloading requires a new login. Existing optional `VITE_API_TOKEN` compatibility applies only to shared-token builds and provides no personal identity.

Actor inputs display the authenticated account instead of accepting a substitute name. Switching accounts/signing out respects current workbench pending-operation and unsaved-edit guards; a successful switch remounts the workbench. Review/editor recovery drafts and pending archive requests are namespaced by principal ID so that switching accounts does not offer another account's draft automatically. This namespace is not encrypted browser storage or a server tenancy boundary.

Protected artifact, HTML-report and API-documentation actions use authenticated fetches and explicit file downloads. Native navigation would omit the bearer header; keys are never added to link URLs. These resource downloads are streamed into a bounded 64 MiB browser buffer, reject redirects and stop on component/account-context changes. Larger resources remain available through the API; archive ZIP downloads keep their separate 128 MiB checksum-verification contract. Reports download as HTML files rather than opening inside the authenticated application. In protected mode, the Swagger action downloads its OpenAPI JSON for explicit import instead of opening a page whose subsequent spec fetch would lack authentication. Local mode retains native links. Swagger's own authorization persistence is disabled; the workbench does not prefill it with personal credentials.

The account banner shows the observation made at login. It does not continuously revalidate roles/account status; protected API requests authenticate again using the server's current cache. A revoked key can leave the old banner visible until another login, while subsequent API actions fail. Already accepted [post-processing operations](local-post-processing.md) retain their authorization in the current API lifetime; revocation does not withdraw them. An authorized operator can cancel queued work, and restart interrupts pending work without automatic replay. There is no automatic retry of a failed mutation or automatic approval.

Personal mode is optional local account authentication, with trust in the filesystem operator and account assignment. It does not add per-job ownership: authorized accounts continue to share the installation's existing job access. Beyond localhost, bearer credentials require an appropriately configured HTTPS transport. OIDC/SSO, MFA, password/recovery flows, independently verified real-world identities, per-tenant isolation, multi-API ownership and external signed audit/retention remain separate work. Source compilation does not establish the deferred runtime/security/recovery behavior. See the [implementation record](../research/personal-reviewer-identities-implementation-2026-10-19.md).
