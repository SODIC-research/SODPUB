import { createContext, useContext, useEffect, useRef, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { isVerifiedActor, principalActor, type VerifiedActor } from "../../../packages/core/src/identity.js";

type Session = { schemaVersion: string; mode: "local" | "shared-token" | "principals"; principal: VerifiedActor | null; roles: string[]; reviewerPolicy: { requireVerified: boolean; distinctReviewers: boolean } };
type AccessFailure = 'configuration' | 'unavailable' | 'credentials' | 'switch';
const accessFailure = (error: unknown): AccessFailure => error instanceof Error && error.message === 'access-denied' ? 'credentials' : 'unavailable';
const Identity = createContext<Session | null>(null);
let activeHeaders: Record<string, string> = {};
export const authenticationHeaders = () => ({ ...activeHeaders });
const transition = { guard: null as (() => boolean) | null };
export const registerAuthenticationGuard = (guard: () => boolean) => { transition.guard = guard; return () => { if (transition.guard === guard) transition.guard = null; }; };
export const useAuthenticatedIdentity = () => useContext(Identity)?.principal ?? null;
/** UI capability from the authenticated session; source-form dirtiness must not erase role information. */
export function useStewardAccess() { const session = useContext(Identity); return !!session && (session.mode === 'local' || session.roles.includes('admin') || session.roles.includes('data-steward')); }
export function useOperatorAccess() { const session = useContext(Identity); return !!session && (session.mode === 'local' || session.roles.some(role => ['operator', 'data-steward', 'admin'].includes(role))); }
export function useActorState(): [string, (value: string) => void, boolean] {
  const principal = useAuthenticatedIdentity(); const [value, setValue] = useState("");
  return [principal ? principalActor(principal) : value, setValue, !principal && Boolean(value)];
}
export function ActorInput(props: InputHTMLAttributes<HTMLInputElement>) {
  const principal = useAuthenticatedIdentity();
  return principal ? <><input {...props} value={principal.displayName} readOnly aria-readonly="true" /><small>{principalActor(principal)}</small></> : <input {...props} />;
}

export function AuthenticationGate({ apiBase, children }: { apiBase: string; children: ReactNode }) {
  const [config, setConfig] = useState<{ mode: Session["mode"] } | null>(null), [session, setSession] = useState<Session | null>(null);
  const [secret, setSecret] = useState(""), [busy, setBusy] = useState(false), [failure, setFailure] = useState<AccessFailure | null>(null), [epoch, setEpoch] = useState(0), [reload, setReload] = useState(0);
  const alive = useRef(false);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const verify = async (token: string, mode: Session["mode"]) => {
    const headers: Record<string, string> = token ? { Authorization: "Bearer " + token } : {};
    if (mode === "shared-token") headers["x-sodpub-role"] = "admin,data-steward,operator,auditor";
    const response = await fetch(apiBase + "/api/auth/session", { headers, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(15_000) });
    if (!response.ok) throw new Error(response.status === 401 || response.status === 403 ? 'access-denied' : 'api-unavailable');
    const value = await response.json() as Session;
    if (value.schemaVersion !== "sodpub-auth-session-1" || value.mode !== mode || !Array.isArray(value.roles) || (mode === "principals" && !isVerifiedActor(value.principal))) throw new Error();
    return { value, headers };
  };
  useEffect(() => {
    let cancelled = false;
    setFailure(null); setConfig(null); setBusy(true);
    void (async () => {
      let discovered: Session['mode'] | null = null;
      try {
        const response = await fetch(apiBase + "/api/auth/config", { cache: "no-store", signal: AbortSignal.timeout(15_000) });
        if (!response.ok) throw new Error();
        const next = await response.json() as { mode: Session["mode"] };
        if (!["local", "shared-token", "principals"].includes(next.mode)) throw new Error();
        if (cancelled) return; setConfig(next); discovered = next.mode;
        // Shared-token builds keep their existing opt-in credential. Personal keys are never read from VITE variables.
        const legacy = next.mode === "shared-token" ? import.meta.env.VITE_API_TOKEN ?? "" : "";
        if (next.mode === "local" || legacy) {
          const verified = await verify(legacy, next.mode);
          if (!cancelled) { activeHeaders = verified.headers; setSession(verified.value); setEpoch(value => value + 1); }
        }
      } catch (error) { if (!cancelled) setFailure(discovered ? discovered === 'local' ? 'unavailable' : accessFailure(error) : 'configuration'); }
      finally { if (!cancelled) setBusy(false); }
    })();
    return () => { cancelled = true; };
  }, [apiBase, reload]);
  const login = async () => {
    if (!config || busy || !secret.trim()) return;
    setBusy(true); setFailure(null);
    try {
      const verified = await verify(secret.trim(), config.mode);
      if (!alive.current) return;
      if (transition.guard && !transition.guard()) { setFailure('switch'); return; }
      activeHeaders = verified.headers; setSession(verified.value); setSecret(""); setEpoch(value => value + 1);
    } catch (error) { if (alive.current) setFailure(accessFailure(error)); }
    finally { if (alive.current) setBusy(false); }
  };
  const mode = session?.mode ?? config?.mode;
  const canSignIn = config?.mode === 'shared-token' || config?.mode === 'principals';
  const connectionFailure = failure === 'configuration' || failure === 'unavailable';
  return <>
    <section className="glassPanel identityPanel" aria-label="Zugang / Access">
      <details open={!session || undefined}>
      <summary className="identitySummary"><strong>Zugang / Access</strong>
        <span className="identityMode">{session?.principal?.displayName ?? (mode === 'local' ? 'Lokal / Local' : mode === 'shared-token' ? 'Gemeinsamer Zugang / Shared access' : mode === 'principals' ? 'Anmeldung / Sign in' : busy ? 'Verbindung wird geprüft / Checking connection' : 'API-Verbindung fehlt / API unavailable')}</span>
        <span className="identityDetailsLabel">Details / Konto</span>
      </summary>
      <div className="identityBody">
      {session?.principal && <p>{session.principal.displayName} · {session.roles.join(", ")}</p>}
      {session?.mode === "local" && <p>Lokaler Modus ohne Anmeldung / Local mode without authentication</p>}
      {session?.mode === "shared-token" && <p>Gemeinsamer Zugang, keine persönliche Identität / Shared access, no personal identity</p>}
      {session?.reviewerPolicy.distinctReviewers && <p>Erforderliche Freigaben brauchen unterschiedliche persönliche Konten. / Required approvals need different personal accounts.</p>}
      {canSignIn && <form onSubmit={event => { event.preventDefault(); void login(); }} className="identityForm">
        <label>Persönlicher Schlüssel / Access key<input type="password" value={secret} autoComplete="off" spellCheck={false} maxLength={512} disabled={busy} onChange={event => setSecret(event.target.value)} /></label>
        <button type="submit" className="secondaryAction" disabled={busy || !config || !secret.trim()}>Anmelden / Sign in</button>
        {session && <button type="button" className="ghostAction" disabled={busy} onClick={() => { if (transition.guard && !transition.guard()) return; activeHeaders = {}; setSession(null); setSecret(""); setEpoch(value => value + 1); }}>Abmelden / Sign out</button>}
      </form>}
      {busy && <p role="status">Zugang wird geprüft / Checking access …</p>}
      {connectionFailure && <p role="alert">Die SODPUB-API ist nicht erreichbar oder liefert keine gültige Antwort. Prüfe, ob die API läuft, und wähle „Erneut laden“. / The SODPUB API is unavailable or returned an invalid response. Check that the API is running and retry.</p>}
      {failure === 'credentials' && <p role="alert">Zugang nicht bestätigt. Prüfe den für diese SODPUB-Installation eingerichteten Zugangsschlüssel. / Access unconfirmed. Check the access key configured for this SODPUB installation.</p>}
      {failure === 'switch' && <p role="alert">Kontowechsel wegen laufender Arbeit oder ungesicherter Eingaben abgebrochen. / Account switching blocked by ongoing work or unsaved inputs.</p>}
      {connectionFailure && !busy && <button type="button" className="secondaryAction" onClick={() => setReload(value => value + 1)}>Erneut laden / Reload</button>}
      </div></details>
    </section>
    {session && <Identity.Provider value={session}><div key={epoch}>{children}</div></Identity.Provider>}
  </>;
}
