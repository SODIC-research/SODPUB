import { ActorInput, useActorState } from "../authentication.js";
import { useEffect, useRef, useState } from 'react';
import type { TFunction } from '../i18n.js';
import type { previewOntology, readOntologyImports } from '../../../../services/api/src/ontologyImports.js';
import { useModelingDraftActivity } from './useModelingDraftActivity.js';
import { NAMED_RDFS_VERSION, type OntologyHierarchyMode } from '../../../../packages/core/src/ontologyHierarchy.js';
import { NAMED_EQUIVALENCE_VERSION } from '../../../../packages/core/src/ontologyEquivalence.js';
import { NAMED_DISJOINTNESS_VERSION } from '../../../../packages/core/src/ontologyDisjointness.js';
import OntologyInspection from './OntologyInspection.js';
import OntologyBundleEditor from './OntologyBundleEditor.js';
import OntologySourcePicker from './OntologySourcePicker.js';
import type { OntologyInputAcquisition, OntologySourceInput } from './ontologySourceClient.js';
type Preview = ReturnType<typeof previewOntology>;
type Imports = Awaited<ReturnType<typeof readOntologyImports>>;
type Props = { jobBase: string; headers: Record<string, string>; t: TFunction; disabled?: boolean;
  onBusyChange: (busy: boolean) => void; onDirtyChange: (dirty: boolean) => void; onChanged: () => void };

export default function OntologyImports({ jobBase, headers, t, disabled, onBusyChange, onDirtyChange, onChanged }: Props) {
  const [open, setOpen] = useState(false), [reload, setReload] = useState(0);
  const [turtle, setTurtle] = useState(''), [sourceName, setSourceName] = useState(''), [baseIRI, setBaseIRI] = useState('');
  const [hierarchyMode, setHierarchyMode] = useState<OntologyHierarchyMode>('direct');
  const [actor, setActor, actorDirty] = useActorState(), [confirmed, setConfirmed] = useState(false);
  const [preview, setPreview] = useState<Preview | null>(null), [saved, setSaved] = useState<Imports | null>(null);
  const [busy, setBusy] = useState(false), [reading, setReading] = useState(false), [error, setError] = useState(false);
  const [savedMessage, setSavedMessage] = useState(false), [listError, setListError] = useState(false);
  const [bundleDirty, setBundleDirty] = useState(false), [bundleBusy, setBundleBusy] = useState(false);
  const [showSources, setShowSources] = useState(false), [sourceBusy, setSourceBusy] = useState(false);
  const [sourceOrigin, setSourceOrigin] = useState<(Pick<OntologySourceInput, 'jobId' | 'importId' | 'recordSha256'> & { acquisition: OntologyInputAcquisition }) | null>(null);
  const fileRequest = useRef(0), alive = useRef(true), sending = useRef(false);
  const request = useRef<AbortController | null>(null), scope = JSON.stringify([jobBase, headers]), live = useRef(scope); live.current = scope;
  const activity = useModelingDraftActivity(onBusyChange);
  const apiBase = /^(.*)\/api\/jobs\/[a-f0-9-]{36}$/i.exec(jobBase)?.[1];
  const sourceDirty = busy || reading || sourceBusy || !savedMessage && Boolean(turtle || baseIRI || actorDirty || confirmed || hierarchyMode !== 'direct');
  const dirty = sourceDirty || bundleDirty || bundleBusy;
  useEffect(() => { alive.current = true; return () => { alive.current = false; fileRequest.current++; }; }, []);
  useEffect(() => { activity.onRequestChange(busy || bundleBusy); activity.onTemplateChange(reading || sourceBusy); }, [busy, bundleBusy, reading, sourceBusy, activity.onRequestChange, activity.onTemplateChange]);
  useEffect(() => {
    onDirtyChange(dirty);
    const leave = (event: BeforeUnloadEvent) => { if (dirty) { event.preventDefault(); event.returnValue = ''; } };
    window.addEventListener('beforeunload', leave);
    return () => { onDirtyChange(false); window.removeEventListener('beforeunload', leave); };
  }, [dirty, onDirtyChange]);
  useEffect(() => {
    request.current?.abort(); request.current = null; sending.current = false; fileRequest.current++;
    setTurtle(''); setSourceName(''); setBaseIRI(''); setHierarchyMode('direct'); setActor(''); setPreview(null); setConfirmed(false); setSavedMessage(false); setBusy(false); setReading(false);
    setShowSources(false); setSourceBusy(false); setSourceOrigin(null);
    return () => { request.current?.abort(); };
  }, [scope]);
  const headersKey = JSON.stringify(headers);
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController(); setSaved(null); setListError(false);
    void fetch(jobBase + '/ontologies', { headers: JSON.parse(headersKey), signal: controller.signal, cache: 'no-store' })
      .then(async response => {
        if (!response.ok) throw new Error();
        const value = await response.json();
        if (value.schemaVersion !== 'sodpub-ontology-imports-1' || !Array.isArray(value.imports)) throw new Error();
        if (!controller.signal.aborted) setSaved(value);
      }).catch(() => { if (!controller.signal.aborted) setListError(true); });
    return () => controller.abort();
  }, [open, jobBase, headersKey, reload]);
  const selectFile = async (file?: File) => {
    if (disabled || sending.current || sourceBusy || bundleDirty || bundleBusy) return;
    const sequence = ++fileRequest.current;
    setSourceOrigin(null);
    setPreview(null); setConfirmed(false); setTurtle(''); setSourceName(''); setError(false); setSavedMessage(false);
    setReading(false);
    if (!file) return;
    setReading(true);
    try {
      if (file.size > 256 * 1024 || !file.size) throw new Error();
      const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(await file.arrayBuffer());
      if (sequence !== fileRequest.current) return;
      setTurtle(text); setSourceName(file.name.slice(0, 200));
    } catch { if (sequence === fileRequest.current) setError(true); }
    finally { if (sequence === fileRequest.current) setReading(false); }
  };
  const applySource = (input: OntologySourceInput, acquisition: OntologyInputAcquisition) => {
    if (disabled || sending.current || reading || sourceBusy || bundleDirty || bundleBusy) return false;
    fileRequest.current++;
    setTurtle(input.turtle); setSourceName(input.sourceName); setBaseIRI(input.baseIRI); setHierarchyMode(input.hierarchyMode);
    setPreview(null); setConfirmed(false); setSavedMessage(false); setError(false);
    setSourceOrigin({ jobId: input.jobId, importId: input.importId, recordSha256: input.recordSha256, acquisition });
    setShowSources(false);
    return true;
  };
  const submit = async (save: boolean) => {
    if (disabled || sending.current || reading || sourceBusy || bundleDirty || bundleBusy || !turtle || !baseIRI || (save && (!preview || !confirmed || !actor.trim()))) return;
    sending.current = true; setBusy(true); setError(false); setSavedMessage(false);
    const controller = new AbortController(), sourceScope = scope; request.current = controller;
    try {
      const response = await fetch(jobBase + '/ontologies/' + (save ? 'import' : 'preview'), {
        method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' },
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(180000)]), cache: 'no-store', redirect: 'error',
        body: JSON.stringify({ turtle, baseIRI, sourceName, hierarchyMode, ...(save ? { actor: actor.trim(), confirmed: true, importId: preview!.importId } : {}) })
      });
      if (!response.ok) throw new Error();
      const value = await response.json();
      if (!validPreview(value)) throw new Error();
      if (sourceOrigin && value.importId !== sourceOrigin.importId) throw new Error('Ontology input changed its expected import identity');
      const expectedVersion = hierarchyMode === 'direct' ? undefined : hierarchyMode === 'named-disjointness' ? NAMED_DISJOINTNESS_VERSION : hierarchyMode === 'named-equivalence' ? NAMED_EQUIVALENCE_VERSION : NAMED_RDFS_VERSION;
      if (value.inspection.hierarchy?.methodVersion !== expectedVersion
        || hierarchyMode === 'named-equivalence' && (!value.inspection.hierarchy || !('equivalences' in value.inspection.hierarchy))
        || hierarchyMode === 'named-disjointness' && (!value.inspection.hierarchy || !('disjointness' in value.inspection.hierarchy))) throw new Error();
      if (!alive.current || controller.signal.aborted || live.current !== sourceScope) return;
      setPreview(value); setConfirmed(false);
      if (save) { setSavedMessage(true); setReload(v => v + 1); onChanged(); }
    } catch { if (alive.current && !controller.signal.aborted && live.current === sourceScope) { setError(true); setPreview(null); setConfirmed(false); } }
    finally { if (request.current === controller) { request.current = null; sending.current = false; if (alive.current) setBusy(false); } }
  };
  return <article className="insightCard publicationEditor" aria-label={t('ontology.heading')}>
    <h3>{t('ontology.heading')}</h3><p>{t('ontology.scope')}</p>
    <button type="button" className="secondaryAction" disabled={busy || reading || sourceBusy || disabled || bundleDirty || bundleBusy} onClick={() => { setOpen(true); setReload(v => v + 1); }}>{t('ontology.open')}</button>
    {sourceDirty && <button type="button" className="ghostAction" disabled={busy || reading || sourceBusy || disabled || bundleDirty || bundleBusy} onClick={() => {
      if (!window.confirm(t('ontology.discardConfirm'))) return;
      fileRequest.current++; setTurtle(''); setSourceName(''); setBaseIRI(''); setHierarchyMode('direct'); setActor(''); setPreview(null); setConfirmed(false); setSavedMessage(false);
      setSourceOrigin(null); setShowSources(false);
    }}>{t('ontology.discard')}</button>}
    {open && <>
      {apiBase !== undefined && <><button type="button" className="secondaryAction" disabled={busy || reading || disabled || bundleDirty || bundleBusy}
        onClick={() => setShowSources(value => !value)}>{t(showSources ? 'ontology.source.close' : 'ontology.source.open')}</button>
        {showSources && <OntologySourcePicker key={scope} apiBase={apiBase} headers={headers} context={scope}
          disabled={Boolean(disabled || busy || reading || bundleDirty || bundleBusy)} onBusyChange={setSourceBusy} onApply={applySource} t={t} />}</>}
      {sourceOrigin && <div style={{ overflowWrap: 'anywhere' }}><p><strong>{sourceName}</strong><br />{t('ontology.source.origin')}: <code>{sourceOrigin.jobId}</code><br />
        {t('ontology.source.recordPin')}: <code>{sourceOrigin.recordSha256}</code><br />{!savedMessage && t('ontology.source.previewRequired')}</p>
        {sourceOrigin.acquisition.kind === 'file' && <p>{t('ontology.source.fileLoaded')}: {sourceOrigin.acquisition.name}<br />
          {t('ontology.source.fileHash')}: <code>{sourceOrigin.acquisition.sha256}</code><br />{t('ontology.source.fileTrust')}</p>}
        <details><summary>{t('ontology.source.turtle')}</summary><pre style={{ maxHeight: '20rem', overflow: 'auto', whiteSpace: 'pre-wrap' }}>{turtle}</pre></details></div>}
      <fieldset disabled={busy || reading || sourceBusy || disabled || bundleDirty || bundleBusy}>
        <label>{t('ontology.file')}<input key={sourceOrigin?.recordSha256 ?? 'local'} type="file" accept=".ttl,text/turtle" onChange={e => void selectFile(e.target.files?.[0])} /></label>
        <label>{t('ontology.base')}<input type="url" value={baseIRI} onChange={e => { setBaseIRI(e.target.value); setPreview(null); setConfirmed(false); setSavedMessage(false); setSourceOrigin(null); }} /></label>
        <label>{t('ontology.hierarchyMode')}<select value={hierarchyMode} onChange={event => { setHierarchyMode(event.target.value as OntologyHierarchyMode); setPreview(null); setConfirmed(false); setSavedMessage(false); setSourceOrigin(null); }}>
          <option value="direct">{t('ontology.modeDirect')}</option><option value="named-rdfs">{t('ontology.modeRdfs')}</option><option value="named-equivalence">{t('ontology.modeEquivalence')}</option>
          <option value="named-disjointness">{t('ontology.modeDisjointness')}</option>
        </select></label><p>{t(hierarchyMode === 'direct' ? 'ontology.directScope' : hierarchyMode === 'named-disjointness' ? 'ontology.disjointnessScope' : hierarchyMode === 'named-equivalence' ? 'ontology.equivalenceScope' : 'ontology.hierarchyScope')}</p>
        {hierarchyMode !== 'direct' && <p>{t(hierarchyMode === 'named-disjointness' ? 'ontology.disjointnessLimits' : hierarchyMode === 'named-equivalence' ? 'ontology.equivalenceLimits' : 'ontology.hierarchyLimits')}</p>}
        <button type="button" className="secondaryAction" disabled={reading || !turtle || !baseIRI} onClick={() => void submit(false)}>{t('ontology.preview')}</button>
        {preview && <>
          <OntologyInspection value={preview.inspection} t={t} />
          <label>{t('ontology.actor')}<ActorInput maxLength={200} value={actor} onChange={e => { setActor(e.target.value); setConfirmed(false); setSavedMessage(false); }} /></label>
          <label><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />{t('ontology.confirm')}</label>
          <button type="button" disabled={!confirmed || !actor.trim()} onClick={() => void submit(true)}>{t('ontology.save')}</button>
        </>}
      </fieldset>
      {(busy || reading) && <p role="status">{t('ontology.busy')}</p>}
      {(error || listError) && <p role="alert">{t('ontology.error')}</p>}
      {savedMessage && <p role="status">{t('ontology.saved')}</p>}
      {saved && <OntologyBundleEditor jobBase={jobBase} headers={headers} imports={saved} t={t} disabled={disabled || sourceDirty}
        onBusyChange={setBundleBusy} onDirtyChange={setBundleDirty} onChanged={() => { setSavedMessage(true); setReload(value => value + 1); onChanged(); }} />}
      <h4>{t('ontology.imports')}</h4>
      {saved?.imports.length === 0 && <p>{t('ontology.empty')}</p>}
      {saved?.imports.map(entry => <details key={entry.importId}><summary>{entry.status === 'available' ? (entry.sourceName || entry.importId) : t('ontology.unavailable')}</summary>
        <p><code>{entry.importId}</code></p>
        {entry.status === 'available' && <><p>{t('ontology.actor')}: {entry.actor || '—'} · {entry.timestamp || '—'}</p><OntologyInspection value={entry.inspection} t={t} /></>}
      </details>)}
    </>}
  </article>;
}
function validPreview(value: any): value is Preview {
  return value && typeof value.importId === 'string' && value.inspection?.schemaVersion === 'sodpub-ontology-inspection-1'
    && Array.isArray(value.inspection.properties) && Array.isArray(value.inspection.classes) && Array.isArray(value.inspection.imports);
}
