# Native Node frontend serving and API forwarding

Unreleased after finalized **1.145.0**. A dependency-free Node HTTP server now supplies compiled public frontend serving, a fixed API proxy and a small same-origin runtime hook for a [native candidate](native-installation.md). **Source/type/build observations are separate from actual operation.** The agent has not started this server, run its new handlers or exercised a browser/HTTP fixture as verification. See the [implementation record](../research/native-frontend-implementation-2026-10-28.md).

Docker continues to use Nginx; ordinary development continues to use Vite. No dependency or npm alias is added. Existing frontend build/typecheck commands now check the runtime JavaScript through a separate strict TypeScript configuration. This does not execute the server.

## Build and explicit start

The [native runtime renderer](native-runtime.md) can additionally bind this server's preserved entry/interpreter and fixed API origin to the same candidate's actual API/data/profile/environment inputs. It produces private structured configuration, not a running process or a compatibility verdict. Its new bind/parser/verification paths remain unexecuted.

Build the current trusted source with `npm run build`. Stop coordinated development before reusing its ports. Start the compiled API separately using the existing `npm start`, respecting [ownership and shutdown](api-data-ownership.md). A restored candidate requires explicit data/profile/configuration paths; the frontend does not select or activate them.

In another terminal, from the project root:

```sh
node apps/frontend/server.mjs --host 127.0.0.1 --port 5173 --api-origin http://127.0.0.1:8080
```

This is an intended operator command, not an executed test. Those are the defaults; all flags are optional strict pairs. Duplicate/unknown flags, missing values and invalid configuration refuse startup. Ports are 1–65535; host is an IP or `localhost`. The API origin must be HTTP/HTTPS without credentials, a path prefix, query or fragment. Requests cannot choose another upstream.

The public root is fixed to `dist` beside the server module, independent of working directory. Startup requires the compiled index's runtime hook before listening. It does not verify the complete build or loaded software: use the independent build/candidate checks. No arbitrary-directory argument, package install, asset rebuild or API startup is provided.

In a prepared Node tree the module is `node/project/apps/frontend/server.mjs`; the preserved interpreter is `node/runtime/node` or `node/runtime/node.exe`. Select **both API and frontend** records when preserving software for the full native UI/API candidate. API-only selection does not attest frontend output.

The listener is plain HTTP. Actual TLS/reverse-proxy and API authentication configuration remain operator inputs. The server does not provision accounts/roles, store keys or configure certificates.

## Same-origin runtime configuration

`index.html` loads `/sodpub-runtime.js` as a classic script before the deferred module entry executes. Vite/builds ship a public known-schema placeholder with `apiBaseUrl: null`, retaining `VITE_API_BASE_URL` and its existing fallback, including Docker's empty same-origin base.

The native server serves a no-store script with `apiBaseUrl: ""`. The browser helper accepts only that empty same-origin override with schema `sodpub-frontend-runtime-1`; credentials/arbitrary remote destinations are not supported. Authentication and existing panels receive the resulting base through existing wiring. The backend's private address is not inserted into the browser script. Missing/invalid/nonempty overrides retain the build default. The hook is not a signature or protection against someone controlling the web origin's JavaScript.

## Requests and files

| Surface | Intended behavior and scope |
|---|---|
| `/healthz` | GET/HEAD `ok`: frontend preflight/listener availability, not API/build/ownership readiness |
| `/sodpub-runtime.js` | Fixed same-origin configuration, no keys, no-store |
| `/api`, `/api/...` | One upstream, original method/path/query and application authentication headers, streamed request/response, no retry/server-side redirect following |
| Compiled public files | GET/HEAD, regular files under the fixed root; no dot/traversal/linked paths or directory listing |
| Missing navigation | Extensionless HTML navigation may use `index.html`; missing assets/brand files do not become HTML |
| Cache | `assets/` immutable; other static/configuration/health/errors no-store; content types and `nosniff` explicit |

Paths decode once and reject hidden/traversal/control/slash/colon/backslash segments. Canonical directories and held regular-file identity/size are checked before streaming; file closure is awaited. This is not an atomic snapshot of a concurrently rewritten filesystem. Keep the served tree stable.

API traffic uses stream backpressure. The upload bound is **100 MiB**, matching existing Nginx configuration. Oversized declared bodies refuse before forwarding; a chunked overflow interrupts an already forwarded prefix and is not a rollback guarantee. Disconnects/timeouts do not prove API-owned work stopped.

Hop-by-hop/connection-nominated/proxy-authentication/expectation/supplied-forwarded headers are removed. Upstream `Host` is fixed; forwarded address/protocol describe this HTTP connection. Application headers/content pass through. Cookie/redirect-domain rewriting, WebSockets, CONNECT/tunnels, ranges/conditional responses and dynamic compression are not implemented. Client upgrades/tunnels close; unsolicited upstream protocol switches are closed and their socket completion tracked. Browser redirect behavior is separate.

## Limits and stop

The [native foreground supervisor](native-start.md) adds private session/PID ready/stop messages around this server, with contract declarations in both retained packages. Supervised signal handling lets the owner order frontend then API drain; parent disconnect/broken output requests local stop. SIGINT/SIGTERM/SIGHUP remain handled through supervised drain. Standalone serving continues to use local signals. No new IPC/server path has been exercised as verification.

Limits: **128 active tasks**, **256 connections**, **100 / 16 KiB request headers**, **8,192-character targets**, **32 static path segments**, **32 MiB/static file**, **256 KiB startup index**. Header time is **30 seconds**, complete request reception **300 seconds**, socket/upstream inactivity **300 seconds**, keep-alive idle **5 seconds**. Download bodies stream without an aggregate byte cap.

SIGINT/SIGTERM closes admission/idle connections and waits for HTTP completion, tracked file/proxy tasks and upstream request/response/raw-socket closure. Repeated signals remain handled until that drain completes, beyond listener close. It does not force-exit, kill/control the API or recover ownership. Existing requests retain normal limits/timeouts. Interrupted host processes/errors are not confirmed graceful outcomes; API drain evidence remains separate.

Logs contain a readiness port and fixed errors, not request bodies/URLs/keys or private API origin. Normal modes do not configure ACLs. Public asset selection and existing external font references remain operator/environment inputs. Actual startup/authentication/upload/download/backpressure/Node/Docker/browser/recovery behavior is deferred to **23–30 November 2026** in the [delivery plan](../technical-delivery-2026-11-30.md).
