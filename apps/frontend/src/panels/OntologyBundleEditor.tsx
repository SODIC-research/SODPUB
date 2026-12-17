import { useEffect, useRef, useState } from 'react';
import { ActorInput, useActorState } from '../authentication.js';
import type { TFunction } from '../i18n.js';
import type { readOntologyImports } from '../../../../services/api/src/ontologyImports.js';
import type { previewOntologyBundle } from '../../../../services/api/src/ontologyBundles.js';
import type { OntologyHierarchyMode } from '../../../../packages/core/src/ontologyHierarchy.js';
import { isOntologyBundleManifest, ONTOLOGY_BUNDLE_BASE, ONTOLOGY_BUNDLE_VERSION, ONTOLOGY_BUNDLE_LIMITS as limits, type OntologySourcePin } from '../../../../packages/core/src/ontologyBundleProtocol.js';
import { readWorkbenchDraftBytes } from './workbenchDraftClient.js';
import { digestArchivalBytes } from './archivalDownload.js';
import OntologyInspection from './OntologyInspection.js';

type Preview = Awaited<ReturnType<typeof previewOntologyBundle>>;
type Imports = Awaited<ReturnType<typeof readOntologyImports>>;
export default function OntologyBundleEditor({ jobBase, headers, imports, disabled, onBusyChange, onDirtyChange, onChanged, t }: {
  jobBase: string; headers: Record<string, string>; imports: Imports; disabled?: boolean; t: TFunction;
  onBusyChange: (busy: boolean) => void; onDirtyChange: (dirty: boolean) => void; onChanged: () => void;
}) {
  const sources = imports.imports.filter(entry => entry.status === 'available' && !('bundle' in entry.inspection));
  const sourceKey = JSON.stringify(sources.map(entry => entry.status === 'available' ? [entry.importId, entry.recordSha256] : null));
  const scope = JSON.stringify([jobBase, headers, sourceKey]), live = useRef(scope); live.current = scope;
  const [selected, setSelected] = useState<OntologySourcePin[]>([]), [mode, setMode] = useState<OntologyHierarchyMode>('direct');
  const [name, setName] = useState(''), [actor, setActor, actorDirty] = useActorState();
  const [preview, setPreview] = useState<Preview | null>(null), [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false), [saved, setSaved] = useState(false), [error, setError] = useState(false);
  const request = useRef<AbortController | null>(null), sending = useRef(false), alive = useRef(true);
  const dirty = busy || !saved && Boolean(selected.length || name || actorDirty || confirmed || mode !== 'direct');
  useEffect(() => { alive.current = true; return () => { alive.current = false; request.current?.abort(); }; }, []);
  useEffect(() => { onBusyChange(busy); return () => onBusyChange(false); }, [busy, onBusyChange]);
  useEffect(() => { onDirtyChange(dirty); return () => onDirtyChange(false); }, [dirty, onDirtyChange]);
  const reset = () => { setSelected([]); setMode('direct'); setName(''); setActor(''); setPreview(null); setConfirmed(false); setSaved(false); setError(false); };
  useEffect(() => {
    request.current?.abort(); request.current = null; sending.current = false; setBusy(false); reset();
    return () => request.current?.abort();
  }, [scope]);
  const changed = (clear = true) => { if (clear) setPreview(null); setConfirmed(false); setSaved(false); setError(false); };
  const submit = async (save: boolean) => {
    if (disabled || sending.current || selected.length < 2 || selected.length > limits.sources || save && (!preview || !confirmed || !name.trim() || !actor.trim())) return;
    const controller = new AbortController(), sourceScope = scope;
    request.current = controller; sending.current = true; setBusy(true); setError(false); setSaved(false);
    try {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(180000)]);
      const response = await fetch(jobBase + '/ontologies/bundles/' + (save ? 'import' : 'preview'), {
        method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, signal, cache: 'no-store', redirect: 'error',
        body: JSON.stringify({ sources: selected, hierarchyMode: mode, ...(save ? { importId: preview!.importId, sourceName: name.trim(), actor: actor.trim(), confirmed: true } : {}) })
      });
      const bytes = await readWorkbenchDraftBytes(response, limits.inspectionBytes + 512, signal);
      const value: Preview = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
      const manifest = value?.inspection?.bundle, policy = { direct: 'sodpub-ontology-inspection-1', 'named-rdfs': 'sodpub-named-rdfs-1', 'named-equivalence': 'sodpub-named-equivalence-1', 'named-disjointness': 'sodpub-named-disjointness-1' }[mode];
      const pins = [...selected].sort((a, b) => a.importId < b.importId ? -1 : a.importId > b.importId ? 1 : 0).map(pin => [pin.importId, pin.recordSha256]);
      if (!isOntologyBundleManifest(manifest) || manifest.hierarchyMode !== mode || manifest.policyVersion !== policy
        || value.inspection.schemaVersion !== 'sodpub-ontology-inspection-1' || value.inspection.baseIRI !== ONTOLOGY_BUNDLE_BASE
        || manifest.derivedSha256 !== value.inspection.sourceSha256 || value.inspection.assignmentsApplied !== false || value.inspection.importsResolved !== false
        || !Array.isArray(value.inspection.classes) || !Array.isArray(value.inspection.properties)
        || JSON.stringify(manifest.sources.map(source => [source.importId, source.recordSha256])) !== JSON.stringify(pins)
        || manifest.sourceSetSha256 !== await digestArchivalBytes(new TextEncoder().encode(JSON.stringify(pins)))
        || (mode === 'direct' ? !!value.inspection.hierarchy : value.inspection.hierarchy?.methodVersion !== policy)
        || value.importId !== await digestArchivalBytes(new TextEncoder().encode(JSON.stringify([ONTOLOGY_BUNDLE_VERSION, manifest.sourceSetSha256, ONTOLOGY_BUNDLE_BASE, policy, manifest.derivedSha256])))) throw new Error();
      if (!alive.current || signal.aborted || live.current !== sourceScope) return;
      setPreview(value); setConfirmed(false);
      if (save) { setSaved(true); onChanged(); }
    } catch { if (alive.current && !controller.signal.aborted && live.current === sourceScope) { setError(true); setPreview(null); setConfirmed(false); } }
    finally { if (request.current === controller) { request.current = null; sending.current = false; if (alive.current) setBusy(false); } }
  };
  return <section className="publicationEditor" aria-label={t('ontology.bundleHeading')}>
    <h4>{t('ontology.bundleHeading')}</h4><p>{t('ontology.bundleScope')}</p><p className="muted">{t('ontology.bundleLimits')}</p>
    {sources.length < 2 && <p>{t('ontology.bundleNeedSources')}</p>}
    <fieldset disabled={disabled || busy || sources.length < 2}>
      <legend>{t('ontology.bundleChoose')}</legend>
      {sources.map(entry => entry.status === 'available' && <label key={entry.importId}><input type="checkbox" checked={selected.some(pin => pin.importId === entry.importId)}
        disabled={!selected.some(pin => pin.importId === entry.importId) && selected.length >= limits.sources}
        onChange={event => { setSelected(items => event.target.checked ? [...items, { importId: entry.importId, recordSha256: entry.recordSha256 }] : items.filter(pin => pin.importId !== entry.importId)); changed(); }} />
        {entry.sourceName || entry.importId} · {entry.inspection.classes.length} / {entry.inspection.properties.length}
      </label>)}
      <label>{t('ontology.hierarchyMode')}<select value={mode} onChange={event => { setMode(event.target.value as OntologyHierarchyMode); changed(); }}>
        <option value="direct">{t('ontology.modeDirect')}</option><option value="named-rdfs">{t('ontology.modeRdfs')}</option><option value="named-equivalence">{t('ontology.modeEquivalence')}</option><option value="named-disjointness">{t('ontology.modeDisjointness')}</option>
      </select></label>
      <p>{t(mode === 'direct' ? 'ontology.directScope' : mode === 'named-rdfs' ? 'ontology.hierarchyScope' : mode === 'named-equivalence' ? 'ontology.equivalenceScope' : 'ontology.disjointnessScope')}</p>
      <button type="button" className="secondaryAction" disabled={selected.length < 2} onClick={() => void submit(false)}>{t('ontology.bundlePreview')}</button>
      {preview && <><OntologyInspection value={preview.inspection} t={t} />
        <label>{t('ontology.bundleName')}<input maxLength={200} value={name} onChange={event => { setName(event.target.value); changed(false); }} /></label>
        <label>{t('ontology.actor')}<ActorInput maxLength={200} value={actor} onChange={event => { setActor(event.target.value); changed(false); }} /></label>
        <label><input type="checkbox" checked={confirmed} onChange={event => { setConfirmed(event.target.checked); setSaved(false); }} />{t('ontology.bundleConfirm')}</label>
        <button type="button" disabled={!confirmed || !name.trim() || !actor.trim()} onClick={() => void submit(true)}>{t('ontology.bundleSave')}</button>
      </>}
    </fieldset>
    {dirty && <button type="button" className="ghostAction" disabled={busy} onClick={() => { if (window.confirm(t('ontology.bundleDiscardConfirm'))) reset(); }}>{t('ontology.discard')}</button>}
    {busy && <p role="status">{t('ontology.busy')}</p>}{saved && <p role="status">{t('ontology.bundleSaved')}</p>}{error && <p role="alert">{t('ontology.bundleError')}</p>}
  </section>;
}
