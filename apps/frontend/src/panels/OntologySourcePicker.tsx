import { useEffect, useRef, useState } from 'react';
import { useAuthenticatedIdentity } from '../authentication.js';
import type { TFunction, TranslationKey } from '../i18n.js';
import AuthoringTemplateSourcePicker from './AuthoringTemplateSourcePicker.js';
import { readOntologyChoices, readOntologyInput, readOntologyInputFile, type OntologyInputAcquisition, type OntologySourceChoice, type OntologySourceChoices, type OntologySourceInput } from './ontologySourceClient.js';
import { digestArchivalBytes, saveArchivalBytes } from './archivalDownload.js';

export default function OntologySourcePicker(props: { apiBase: string; headers: Record<string, string>; context: string; disabled: boolean;
  onBusyChange: (value: boolean) => void; onApply: (value: OntologySourceInput, acquisition: OntologyInputAcquisition) => boolean; t: TFunction }) {
  const { apiBase, headers, disabled, t } = props;
  const principal = useAuthenticatedIdentity(), scope = JSON.stringify([apiBase, headers, props.context, principal?.principalId, principal?.roles]);
  const allowed = !principal || principal.roles.some(role => role === 'data-steward' || role === 'admin');
  const text = (key: string) => t(('ontology.source.' + key) as TranslationKey);
  const [list, setList] = useState<{ scope: string; name: string; choices: OntologySourceChoices } | null>(null);
  const [input, setInput] = useState<{ scope: string; value: OntologySourceInput; acquisition: OntologyInputAcquisition } | null>(null);
  const [busy, setBusy] = useState(false), [error, setError] = useState<'source' | 'file' | null>(null);
  const mounted = useRef(false), active = useRef<AbortController | null>(null), callbacks = useRef(props), live = useRef(scope);
  callbacks.current = props; live.current = scope;
  const finish = (controller: AbortController) => { if (active.current !== controller) return; active.current = null; callbacks.current.onBusyChange(false); if (mounted.current) setBusy(false); };
  const cancel = () => { const controller = active.current; if (controller) { controller.abort(); finish(controller); } };
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; cancel(); }; }, []);
  useEffect(() => { cancel(); setList(null); setInput(null); setError(null); }, [scope]);
  const begin = () => {
    if (active.current || disabled || !allowed || live.current !== scope) return null;
    const controller = new AbortController(); active.current = controller; setBusy(true); callbacks.current.onBusyChange(true); setError(null);
    return { controller, signal: AbortSignal.any([controller.signal, AbortSignal.timeout(30000)]) };
  };
  const current = (controller: AbortController, signal: AbortSignal) => mounted.current && active.current === controller && live.current === scope && !signal.aborted;
  const failed = (controller: AbortController, kind: 'source' | 'file' = 'source') => { if (mounted.current && active.current === controller && live.current === scope && !controller.signal.aborted) setError(kind); };
  const chooseJob = async (jobId: string) => {
    const op = begin(); if (!op) return; const { controller, signal } = op; setList(null); setInput(null);
    try { const value = await readOntologyChoices(apiBase, jobId, headers, signal); if (current(controller, signal)) setList({ scope, ...value }); }
    catch { failed(controller); } finally { finish(controller); }
  };
  const selected = list?.scope === scope ? list : null, staged = input?.scope === scope ? input : null, candidate = staged?.value;
  const chooseInput = async (choice: OntologySourceChoice) => {
    if (!selected) return; const op = begin(); if (!op) return; const { controller, signal } = op; setInput(null);
    try { const value = await readOntologyInput(apiBase, selected.choices.jobId, choice, headers, signal); if (current(controller, signal)) setInput({ scope, value, acquisition: { kind: 'saved-job' } }); }
    catch { failed(controller); } finally { finish(controller); }
  };
  const readFile = async (file: File) => {
    const op = begin(); if (!op) return; const { controller, signal } = op; setList(null); setInput(null);
    try { const value = await readOntologyInputFile(file, signal); if (current(controller, signal)) setInput({ scope, ...value }); }
    catch { failed(controller, 'file'); } finally { finish(controller); }
  };
  const download = async () => {
    if (!candidate || !window.confirm(text('private'))) return; const op = begin(); if (!op) return; const { controller, signal } = op;
    try { const bytes = new TextEncoder().encode(JSON.stringify(candidate, null, 2) + '\n'); if (bytes.length > 2 * 1024 * 1024) throw new Error();
      const sha256 = await digestArchivalBytes(bytes); if (current(controller, signal)) saveArchivalBytes(bytes, `sodpub-ontology-input-${candidate.importId}-${sha256}.json`, 'application/json');
    } catch { failed(controller); } finally { finish(controller); }
  };
  const mode = (value: string) => t(value === 'direct' ? 'ontology.modeDirect' : value === 'named-rdfs' ? 'ontology.modeRdfs'
    : value === 'named-equivalence' ? 'ontology.modeEquivalence' : 'ontology.modeDisjointness');
  return <section className="authoringSourcePicker" aria-label={text('heading')}>
    <p>{text('scope')}</p>
    <fieldset disabled={disabled || busy || !allowed}><label>{text('file')}<input type="file" accept=".json,application/json"
      onChange={event => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ''; if (file) void readFile(file); }} /></label><p>{text('fileHelp')}</p></fieldset>
    {!selected && <AuthoringTemplateSourcePicker apiBase={apiBase} headers={headers} selectedId={null} busy={disabled || busy || !allowed}
      onSelect={id => void chooseJob(id)} t={t} help={text('chooseJobHelp')} />}
    {selected && <><p><strong>{selected.name}</strong> · <code>{selected.choices.jobId}</code></p>
      <div className="buttonRow"><button type="button" className="ghostAction" disabled={disabled || busy || !allowed} onClick={() => { setList(null); setInput(null); setError(null); }}>{text('changeJob')}</button>
        <button type="button" className="secondaryAction" disabled={disabled || busy || !allowed} onClick={() => void chooseJob(selected.choices.jobId)}>{text('refresh')}</button></div>
      {selected.choices.bundlesExcluded > 0 && <p>{text('bundles')}: {selected.choices.bundlesExcluded}</p>}
      {selected.choices.unavailable > 0 && <p>{text('unavailable')}: {selected.choices.unavailable}</p>}
      {!selected.choices.sources.length && <p>{text('empty')}</p>}
      <div className="jobList">{selected.choices.sources.map(choice => <button key={choice.importId} type="button" className="jobItem"
        disabled={disabled || busy || !allowed} onClick={() => void chooseInput(choice)} aria-pressed={candidate?.importId === choice.importId}>
        <strong>{choice.sourceName || choice.importId}</strong><span>{mode(choice.hierarchyMode)}</span><small>{choice.baseIRI}</small>
      </button>)}</div></>}
    {busy && <p role="status">{text('loading')} <button type="button" className="ghostAction" onClick={cancel}>{text('cancel')}</button></p>}
    {error && <p role="alert">{text(error === 'file' ? 'fileError' : 'error')}</p>}
    {candidate && staged && <fieldset disabled={disabled || busy || !allowed}><p><strong>{candidate.sourceName}</strong></p>
      <p style={{ overflowWrap: 'anywhere' }}>{text('origin')}: <code>{candidate.jobId}</code></p>
      {staged.acquisition.kind === 'file' && <p style={{ overflowWrap: 'anywhere' }}>{text('fileLoaded')}: {staged.acquisition.name}<br />
        {text('fileHash')}: <code>{staged.acquisition.sha256}</code><br />{text('fileTrust')}</p>}
      <p>{t('ontology.base')}: <code>{candidate.baseIRI}</code> · {mode(candidate.hierarchyMode)}</p>
      <p style={{ overflowWrap: 'anywhere' }}>{text('recordPin')}: <code>{candidate.recordSha256}</code></p>
      <details><summary>{text('turtle')}</summary><pre style={{ maxHeight: '20rem', overflow: 'auto', whiteSpace: 'pre-wrap' }}>{candidate.turtle}</pre></details>
      <div className="buttonRow"><button type="button" className="secondaryAction" onClick={() => { if (!callbacks.current.onApply(candidate, staged.acquisition)) setError('source'); }}>{text('apply')}</button>
        <button type="button" className="ghostAction" onClick={() => void download()}>{text('download')}</button></div>
    </fieldset>}
  </section>;
}
