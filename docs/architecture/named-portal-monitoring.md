# Named portal availability and configuration-bound incidents

Unreleased implementation, based on [named CKAN/piveau profiles](named-portal-targets.md). This is a separate opt-in part of the existing service dashboard. The environment-default cards and the [independent monitor](independent-status-monitor.md) keep their own scopes and histories. No new monitor, HTTP route, guard, provider request or browser behavior was executed by the agent. Builds/types/static output observations are recorded separately in the [implementation record](../research/portal-monitor-implementation-2026-10-27.md).

## Enable deliberately

Set `SODPUB_PORTAL_MONITOR_ENABLED=true` in the API process environment and restart through the normal coordinated shutdown/startup. Configure the operator profile file and private key environment using the [profile guide](named-portal-targets.md). Default is false. Other flag values are refused during API startup.

For Docker, the existing [portal-target override](../../infra/docker/compose.portal-targets.yml) now passes this flag, defaulting to false. Set the host environment value before the later operator startup, alongside the required catalog and credential file paths. Original Compose 2.30+, raw credential-file, read-only bind and project/volume requirements remain. No Compose/container/native check was run for this increment.

When disabled, the new monitor is not constructed: no profile-file parsing, named history reading, named history writing or named remote request occurs. The endpoint reports `enabled:false` and `catalog/persistence.status:not-read`; it does not imply that a retained history is empty, a profile is healthy or historical incidents are resolved. Existing default service probes continue under their original configuration.

Enabling monitors **all named operator-file profiles**, whether or not selected by a dataset. Environment-derived `legacy-*` profiles stay in the default cards. Selecting a dataset profile itself still performs no portal request and grants no approval. A profile's `complete` flag describes configuration presence only.

## What a check establishes

| Kind | Actual intended read | Meaning of an up observation | Not established |
|---|---|---|---|
| CKAN | Unauthenticated `GET <base>/api/3/action/status_show`, JSON body capped at 64 KiB | HTTP 200, JSON media type, parsed object with `success:true` and object result | API-key validity, organization access, package contents, upload/write permission |
| piveau | `HEAD <base>/catalogues/<catalogue>` with server-side `X-API-Key`, `Accept:text/turtle` | HTTP 200 with Turtle media type | Dataset ingestion, indexing, dataset equality, public CSV availability, write permission |

Fixed codes distinguish access denial, missing resource, invalid response, HTTP error, timeout and connection failure. No raw provider body, error text, endpoint, key or secret-value digest is returned by this monitor. It follows no redirects, makes no automatic request retry and never publishes. A later monitoring cycle is a new observation, not an execution retry. The existing explicit [CKAN comparison](ckan-state-observation.md) and [piveau inspection](piveau-publication-connector.md) remain the paths for selected dataset state.

Each cycle captures the operator catalog once. Up to four probes run concurrently; each has a four-second abort deadline. Real transport/body cancellation must settle before that slot can be reused and before the cycle/shutdown completes. The four seconds are not a hard process-kill or guaranteed shutdown duration. Background sampling waits 30 seconds **after completion**. Manual checks join a running cycle and have a minimum five-second admission gap. An incomplete current profile produces an unknown observation without a remote request.

## Preserve configuration identity

The private API-owned `.monitoring/portal-target-identities.json` records at most 64 original nonsecret profile versions / 1 MiB. Its entries retain the full public profile, registration time and an identity:

```text
SHA-256(JSON.stringify([
  "sodpub-portal-status-1", profile.id, profile.kind, profile.configurationSha256
]))
```

The public profile fingerprint already binds destination, label, organization/catalogue, licence/origin policies, credential-reference-name digest, key-presence flag and kind/source. Actual credential values/hashes are excluded. Rotating a key under the same reference with unchanged presence does not create a new version. Identity is a local content binding, not a provider signature or external authenticity proof.

Before any event can refer to a new identity, the complete new identity batch is atomically retained. Exceeding identity count/byte capacity admits **none** of that new batch. Already registered current versions can continue; unregistered current profiles remain visible without a sample. There is no automatic pruning, migration to another profile, reset or incident deletion. Operators must plan any later retention migration explicitly; the current implementation provides no purge control.

Separate `.monitoring/portal-target-status.json` reuses the existing bounded incident engine, retaining the last 100 transitions and up to one unresolved incident per registered version. Two consecutive down/degraded observations in the current process confirm an incident. Failure streak counters are in memory and restart after API restart; retained incident IDs/times remain. Success of **the same identity** closes its incident. Unknown/incomplete/retired states do not establish recovery. Returning to the exact earlier version can resume its own monitoring and eventually establish its own recovery.

A changed/removed version makes no further remote requests. Its open incident keeps its original label/configuration identity and last confirmation, with explicit unconfirmed earlier-configuration wording. A healthy replacement cannot clear it. The dashboard folds earlier versions separately; a profile ID reused with a different configuration cannot borrow its predecessor's green observation.

Unreadable/invalid identity or status history blocks new checks and preserves original files, without the legacy monitor's quarantine/reset behavior. A status history without its identity registry also blocks. A new empty namespace is allowed; an absent history file cannot establish any state before this process. Write failure blocks later checks in that process. Ordinary GET does not retry a failed write or repair anything. An unreadable current catalog skips all remote checks for that cycle and marks current assignment unknown, retaining earlier observations/incidents with their own timestamps. A later cycle may read a corrected operator catalog; blocked incident/identity storage requires operator inspection and regular restart after correction.

These files belong to [API data ownership](api-data-ownership.md) and whole-data preservation. Operator profile/credential files remain separate private installation inputs, not job evidence. Preserve the entire chosen data namespace and configuration inputs together; copying or deleting individual monitoring files is not a supported recovery workflow. Keep one API writer. Shutdown stops new named cycles, waits actual active readers and persistence, then releases ownership through the existing coordinator.

Atomic replacement/file synchronization does not establish power-loss durability across every filesystem or host. Abrupt interruption and real deployment storage behavior still require direct verification; this increment did not perform restoration or failure injection.

## HTTP and workbench

```text
GET  /api/ops/portal-status
POST /api/ops/portal-status/check
```

GET requires auditor or higher when authentication is enabled. It reads the latest in-memory snapshot of loaded history and observations; it does not reread the profile file, contact a provider, change a dataset or write history. POST requires operator, data-steward or admin and an enabled monitor. It accepts no query parameters, target/credential fields or body fields; an absent body or empty JSON object is allowed. Disconnecting does not end an admitted server check's transport/persistence lifetime. The result remains available to later GETs. No response indicates publication acceptance.

The bounded 256 KiB response includes original descriptors, full configuration/identity digests, current-at-catalog-read assignment, per-sample timestamp, retained events/alerts and explicit scope. It omits private target addresses, organization/catalogue values, runtime settings and credentials. Retired versions have no current sample. `observedAt` is response assembly time; `sampledAt` describes cycle completion and `checkedAt` the individual sample. `catalog.readAt` is when configuration was captured, not proof it remains unchanged later. A sample older than 60 seconds is stale. An API restart supplies no new samples until a check actually runs. Do not infer portal uptime between samples or across API downtime.

Open **Service-Status** and find **Benannte Portalziele / Named portal targets**. Dashboard refresh/polling reads GET; the distinct **Portalziele jetzt prüfen / Check portal targets now** button requests a cycle. Closing the dashboard stops browser reading, while enabled server sampling continues. Automatic browser refresh does not itself probe named targets. The panel checks the complete shared shape, report SHA-256 and every descriptor's identity before displaying/downloading it, fences context changes and cancels browser readers on close. Older snapshots remain marked as earlier observations on a read error or expiry. The JSON download preserves exactly the checked response; it does not independently prove the truth of a provider response or preserve original private catalog bytes.

Functional, authorization, slow/hanging transport, concurrent-cycle, capacity/corruption/restart, browser accessibility and real-provider/Compose behavior remain to be checked in **23–30 November 2026**. These checks are separate from the survey ranking of SODPUB against other tools. No success, recovery, availability measurement or survey result is inferred from code compilation.
