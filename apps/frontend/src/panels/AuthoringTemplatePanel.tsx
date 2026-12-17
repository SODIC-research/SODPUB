import { useEffect, useMemo, useRef, useState } from 'react';
import { AUTHORING_TEMPLATE_LIMITS as limits, AUTHORING_DATATYPE_POLICY, METADATA_TEMPLATE_FIELDS, createAuthoringTemplate, isAuthoringTemplate,
  applyMetadataTemplate, applyMappingTemplate, assertMappingAuthoringContext, mappingTemplateCompatibility, suggestMappingTemplatePairs, isAuthoringAdoption,
  type AuthoringTemplate, type MappingAuthoringContext, type MetadataTemplateField } from '../../../../packages/core/src/authoringTemplates.js';
import { SEMANTIC_MAPPING_VERSION, SEMANTIC_CATALOG_VERSION } from '../../../../packages/core/src/semanticMapping.js';
import { workbenchDraftJson, WORKBENCH_DRAFT_LIMITS, type MetadataDraftData, type MappingDraftData, type WorkbenchDraftObservation } from '../../../../packages/core/src/workbenchDrafts.js';
import { useAuthenticatedIdentity } from '../authentication.js';
import { fetchApiJson } from '../apiJsonRead.js';
import type { TFunction, TranslationKey } from '../i18n.js';
import { digestArchivalBytes, saveArchivalBytes } from './archivalDownload.js';
import AuthoringTemplateSourcePicker from './AuthoringTemplateSourcePicker.js';
import { readSavedAuthoringTemplate } from './authoringTemplateSource.js';
import '../authoring-templates.css';

type Common = { jobBase: string; headers: Record<string, string>; contextRevision: string; disabled: boolean; onBusyChange?: (value: boolean) => void; t: TFunction };
type Props = Common & ({ kind: 'metadata'; data: MetadataDraftData; onRestore: (value: MetadataDraftData) => boolean }
  | { kind: 'mapping'; data: MappingDraftData; mapping: MappingAuthoringContext; onRestore: (value: MappingDraftData) => boolean });
type Candidate = { scope: string; name: string; bytes: number; sha256: string; rawBase64: string; template: AuthoringTemplate; acquiredFrom: 'file' | 'saved-job' };
const base64 = (bytes: Uint8Array) => {
  let binary = ''; for (let i = 0; i < bytes.length; i += 32768) binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return btoa(binary);
};
const project = (kind: 'metadata' | 'mapping', data: MetadataDraftData | MappingDraftData) => {
  if (kind === 'metadata') { const d = data as MetadataDraftData; return { form: d.form, ...(d.languageTexts === undefined ? {} : { languageTexts: d.languageTexts }),
    ...(d.additionalDistributions === undefined ? {} : { additionalDistributions: d.additionalDistributions }) }; }
  const d = data as MappingDraftData; return { decisions: d.decisions, datatypeOverrides: d.datatypeOverrides ?? d.decisions.map(() => null) };
};

/** Cross-job authoring input, separate from same-job draft recovery and all server mutations. */
export default function AuthoringTemplatePanel(props: Props) {
  const { t, kind, contextRevision, jobBase, headers, disabled } = props;
  const text = (key: string) => t(('authoringTemplate.' + key) as TranslationKey);
  const principal = useAuthenticatedIdentity(), allowed = !principal || principal.roles.some(role => role === 'data-steward' || role === 'admin');
  const mapping = props.kind === 'mapping' ? props.mapping : null;
  const headersKey = JSON.stringify(headers), inputKey = workbenchDraftJson(props.data);
  const scope = JSON.stringify([jobBase, kind, contextRevision, headersKey, principal?.principalId, principal?.roles]);
  const [storedCandidate, setCandidate] = useState<Candidate | null>(null), [fields, setFields] = useState<MetadataTemplateField[]>([]);
  const [showSources, setShowSources] = useState(false), [sourceId, setSourceId] = useState<string | null>(null);
  const sourceLocation = /^(.*)\/api\/jobs\/([a-f0-9-]{36})$/i.exec(jobBase);
  const candidate = storedCandidate?.scope === scope ? storedCandidate : null;
  const [assignments, setAssignments] = useState<Array<number | null>>([]), [selected, setSelected] = useState<number[]>([]);
  const [sourceSearch, setSourceSearch] = useState(''), [targetSearch, setTargetSearch] = useState(''), [page, setPage] = useState(0);
  const [confirmed, setConfirmed] = useState(false), [busy, setBusy] = useState(false), [notice, setNotice] = useState<string | null>(null);
  const [adoption, setAdoption] = useState<{ scope: string; bytes: Uint8Array; sha256: string } | null>(null);
  const pending = useRef<AbortController | null>(null), mounted = useRef(false), callbacks = useRef(props); callbacks.current = props;
  const live = useRef({ scope, inputKey, selection: '' });
  const selectionKey = JSON.stringify([fields, assignments, selected]); live.current = { scope, inputKey, selection: selectionKey };
  const release = (controller: AbortController) => {
    if (pending.current !== controller) return; pending.current = null; callbacks.current.onBusyChange?.(false);
    if (mounted.current) setBusy(false);
  };
  const cancel = () => { const current = pending.current; if (current) { current.abort(); release(current); } };
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; cancel(); }; }, []);
  useEffect(() => { cancel(); setCandidate(null); setFields([]); setAssignments([]); setSelected([]); setAdoption(null); setConfirmed(false); setNotice(null); setPage(0); setShowSources(false); setSourceId(null); }, [scope]);
  useEffect(() => { setConfirmed(false); }, [inputKey, selectionKey]);
  const begin = () => {
    if (pending.current || disabled || !allowed) return null;
    const controller = new AbortController(); pending.current = controller; setBusy(true); props.onBusyChange?.(true); setNotice(null);
    return { controller, signal: AbortSignal.any([controller.signal, AbortSignal.timeout(limits.readMs)]) };
  };
  const current = (controller: AbortController, signal: AbortSignal, expectedInput?: string, expectedSelection?: string) => mounted.current && pending.current === controller
    && !signal.aborted && live.current.scope === scope && (expectedInput === undefined || live.current.inputKey === expectedInput)
    && (expectedSelection === undefined || live.current.selection === expectedSelection);
  const exportTemplate = () => {
    if (disabled || busy || !allowed || !window.confirm(text('privateConfirm'))) return;
    try {
      const origin = { jobId: jobBase.split('/').at(-1)!, contextRevision };
      const template = props.kind === 'metadata' ? createAuthoringTemplate('metadata', origin, project('metadata', props.data) as MetadataDraftData)
        : (() => {
          assertMappingAuthoringContext(props.mapping);
          if (props.data.decisions.length !== props.mapping.columns.length || props.data.decisions.some((d, i) => d.columnIndex !== i)) throw new Error();
          return createAuthoringTemplate('mapping', origin, { methodVersion: SEMANTIC_MAPPING_VERSION, catalogVersion: SEMANTIC_CATALOG_VERSION, datatypePolicyVersion: AUTHORING_DATATYPE_POLICY,
            columns: props.mapping.columns.map((column, index) => ({ index, label: column.label, key: column.key,
              decision: props.data.decisions[index].decision, termId: props.data.decisions[index].termId, datatype: props.data.datatypeOverrides?.[index] ?? null })) });
        })();
      const bytes = new TextEncoder().encode(JSON.stringify(template, null, 2) + '\n');
      if (bytes.length > limits.bytes) throw new Error();
      saveArchivalBytes(bytes, `sodpub-${kind}-template-${origin.jobId}.json`, 'application/json'); setNotice('exported');
    } catch { setNotice('invalid'); }
  };
  const stageCandidate = async (name: string, bytes: Uint8Array, controller: AbortController, signal: AbortSignal, acquiredFrom: Candidate['acquiredFrom'] = 'file') => {
    if (bytes.length > limits.bytes) throw new Error();
    const template: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    if (!isAuthoringTemplate(template) || template.kind !== kind) throw new Error();
    const sha256 = await digestArchivalBytes(bytes);
    const suggestions = template.kind === 'mapping' && mapping ? suggestMappingTemplatePairs(template, mapping) : [];
    if (!current(controller, signal)) return false;
    const suggested = new Map(suggestions.map(pair => [pair.target, pair.source]));
    setCandidate({ scope, name, bytes: bytes.length, sha256, rawBase64: base64(bytes), template, acquiredFrom });
    setAssignments(mapping ? mapping.columns.map(column => suggested.get(column.index) ?? null) : []);
    setSourceSearch(''); setTargetSearch(''); setPage(0);
    return true;
  };
  const clearSelection = () => {
    setCandidate(null); setFields([]); setSelected([]); setAssignments([]); setConfirmed(false); setAdoption(null); setSourceId(null);
  };
  const loadSource = async (jobId: string) => {
    if (!sourceLocation) return;
    const operation = begin(); if (!operation) return;
    const { controller, signal } = operation;
    clearSelection();
    try {
      const source = await readSavedAuthoringTemplate(sourceLocation[1], jobId, sourceLocation[2], kind, JSON.parse(headersKey), signal);
      if (await stageCandidate(source.name, source.bytes, controller, signal, 'saved-job')) { setSourceId(jobId); setShowSources(false); }
    } catch { if (current(controller, signal) || mounted.current && pending.current === controller && live.current.scope === scope && !controller.signal.aborted) setNotice('savedSourceError'); }
    finally { release(controller); }
  };
  const choose = async (file: File) => {
    const operation = begin(); if (!operation) return;
    const { controller, signal } = operation;
    clearSelection();
    try {
      if (file.size > limits.bytes) throw new Error();
      const bytes = new Uint8Array(await file.arrayBuffer()); signal.throwIfAborted();
      if (bytes.length !== file.size || bytes.length > limits.bytes) throw new Error();
      await stageCandidate(file.name, bytes, controller, signal);
    } catch { if (current(controller, signal)) setNotice('invalid'); else if (mounted.current && live.current.scope === scope && !controller.signal.aborted) setNotice('unavailable'); }
    finally { release(controller); }
  };
  const preview = useMemo(() => {
    if (!candidate) return null;
    try {
      if (props.kind === 'metadata') return fields.length ? { value: applyMetadataTemplate(candidate.template, props.data, fields), error: false } : null;
      return selected.length ? { value: applyMappingTemplate(candidate.template, props.mapping, props.data, selected.map(target => ({ target, source: assignments[target]! }))), error: false } : null;
    } catch { return { value: null, error: true }; }
  }, [candidate, props.data, mapping, fields, assignments, selected]);
  const adopt = async () => {
    if (!candidate || !preview?.value || preview.error || !confirmed) return;
    const operation = begin(); if (!operation) return;
    const { controller, signal } = operation, expectedInput = inputKey, expectedSelection = selectionKey, value = structuredClone(preview.value);
    setConfirmed(false);
    try {
      const latest = await fetchApiJson<WorkbenchDraftObservation>(`${jobBase}/drafts/${kind}`, JSON.parse(headersKey), signal, WORKBENCH_DRAFT_LIMITS.recordBytes);
      if (!latest || latest.schemaVersion !== 'sodpub-workbench-draft-observation-1' || latest.jobId !== jobBase.split('/').at(-1) || latest.kind !== kind
        || !latest.context?.available || !latest.context.editable || latest.context.revision !== contextRevision
        || (principal?.principalId ? latest.owner?.scope !== 'personal-account' || latest.owner.id !== principal.principalId
          : latest.owner?.scope !== 'installation-shared' || latest.owner.id !== 'installation')) throw new Error();
      const note = { schemaVersion: 'sodpub-authoring-adoption-local-copy-1', observedAt: new Date().toISOString(),
        source: { file: { bytes: candidate.bytes, sha256: candidate.sha256, base64: candidate.rawBase64 }, template: candidate.template },
        target: { jobId: latest.jobId, contextRevision, kind, ...(mapping ? { mapping } : {}) },
        selection: kind === 'metadata' ? { fields } : { pairs: selected.map(target => ({ source: assignments[target], target })) },
        before: project(kind, props.data), after: project(kind, value), scope: 'browser-editor-adoption-only-not-save-validation-approval-or-lineage' };
      const bytes = new TextEncoder().encode(JSON.stringify(note, null, 2) + '\n');
      if (!isAuthoringAdoption(note) || bytes.length > limits.adoptionBytes) throw new Error();
      const sha256 = await digestArchivalBytes(bytes);
      if (!current(controller, signal, expectedInput, expectedSelection)) return;
      const restored = props.kind === 'metadata' ? props.onRestore(value as MetadataDraftData) : props.onRestore(value as MappingDraftData);
      if (!restored) throw new Error();
      setAdoption({ scope, bytes, sha256 }); setCandidate(null); setFields([]); setSelected([]); setNotice('adopted');
    } catch { if (mounted.current && pending.current === controller && live.current.scope === scope && !controller.signal.aborted) setNotice('unavailable'); }
    finally { release(controller); }
  };
  const sourceColumns = candidate?.template.kind === 'mapping' ? candidate.template.data.columns : [];
  const sourceQuery = sourceSearch.toLocaleLowerCase(), targetQuery = targetSearch.toLocaleLowerCase();
  const sourceOptions = sourceColumns.filter(c => c.label.toLocaleLowerCase().includes(sourceQuery) || String(c.index + 1) === sourceSearch).slice(0, 50);
  const targets = mapping?.columns.filter(c => c.label.toLocaleLowerCase().includes(targetQuery) || String(c.index + 1) === targetSearch) ?? [];
  const totalPages = Math.max(1, Math.ceil(targets.length / 25)), currentPage = Math.min(page, totalPages - 1);
  const availableFields = candidate?.template.kind === 'metadata' ? METADATA_TEMPLATE_FIELDS.filter(field => field === 'languageTexts' || field === 'additionalDistributions'
    ? candidate.template.kind === 'metadata' && candidate.template.data[field] !== undefined : true) : [];
  const fieldName = (field: MetadataTemplateField) => field === 'languageTexts' || field === 'additionalDistributions' ? text(field) : t(`publication.field.${field}`);
  const fieldValue = (data: MetadataDraftData, field: MetadataTemplateField) => field === 'languageTexts' || field === 'additionalDistributions' ? data[field] : data.form[field];
  const decisionText = (value: { decision: string; termId: string | null; datatype?: string | null }) => `${value.termId ?? value.decision} · ${value.datatype ?? text('automatic')}`;
  return <details className="authoringTemplatePanel"><summary>{text('title.' + kind)}</summary>
    <p>{text('scope')}</p><p className="muted">{text('exportScope')}</p>
    <button type="button" className="secondaryAction" disabled={disabled || busy || !allowed} onClick={exportTemplate}>{text('export')}</button>
    {sourceLocation && <button type="button" className="secondaryAction" disabled={disabled || busy || !allowed}
      aria-expanded={showSources} onClick={() => setShowSources(value => !value)}>{text(showSources ? 'closeSources' : 'chooseSavedSource')}</button>}
    {showSources && sourceLocation && <AuthoringTemplateSourcePicker key={scope} apiBase={sourceLocation[1]} headers={headers} selectedId={sourceId}
      busy={disabled || busy || !allowed} onSelect={id => { void loadSource(id); }} t={t} />}
    <label>{text('choose')}<input type="file" accept="application/json,.json" disabled={disabled || busy || !allowed} onChange={event => {
      const file = event.target.files?.[0]; event.target.value = ''; if (file) void choose(file);
    }} /></label>
    {!allowed && <p>{text('denied')}</p>}{busy && <p role="status">{text('working')} <button type="button" className="ghostAction" onClick={cancel}>{text('cancel')}</button></p>}
    {notice && <p role="status">{text(notice)}</p>}
    {candidate && <><p><strong>{candidate.name}</strong> · {text('sourceJob')}: <code>{candidate.template.origin.jobId}</code></p>
      <p>{text('sourceRevision')}: <code>{candidate.template.origin.contextRevision}</code></p><p className="muted">{text(candidate.acquiredFrom === 'saved-job' ? 'savedSourceScope' : 'sourceScope')}</p>
      <fieldset disabled={busy || disabled || !allowed}>
        {props.kind === 'metadata' && candidate.template.kind === 'metadata' && <div className="authoringMetadataFields">{availableFields.map(field => <section key={field}>
          <label><input type="checkbox" checked={fields.includes(field)} onChange={event => setFields(old => event.target.checked ? [...old, field] : old.filter(f => f !== field))} />{fieldName(field)}</label>
          <details><summary>{text('values')}</summary><p>{text('current')}</p><pre>{JSON.stringify(fieldValue(props.data, field), null, 2) ?? '—'}</pre>
            <p>{text('incoming')}</p><pre>{JSON.stringify(fieldValue(candidate.template.data as MetadataDraftData, field), null, 2) ?? '—'}</pre></details>
        </section>)}</div>}
        {props.kind === 'mapping' && candidate.template.kind === 'mapping' && <>
          <p>{text('mappingScope')}</p><div className="publicationFields"><label>{text('sourceSearch')}<input type="search" value={sourceSearch} onChange={event => setSourceSearch(event.target.value)} /></label>
            <label>{text('targetSearch')}<input type="search" value={targetSearch} onChange={event => { setTargetSearch(event.target.value); setPage(0); }} /></label></div>
          <p>{text('optionLimit')}</p><p>{text('selected')}: {selected.length} / {mapping?.columns.length}</p>
          <div className="buttonRow"><button type="button" className="secondaryAction" onClick={() => setSelected(props.mapping.columns.filter(column => {
            const source = assignments[column.index]; return source !== null && source !== undefined && mappingTemplateCompatibility(sourceColumns[source], column) === 'eligible';
          }).map(column => column.index))}>{text('selectEligible')}</button><button type="button" className="ghostAction" onClick={() => setSelected([])}>{text('selectNone')}</button></div>
          <div className="authoringMappingRows">{targets.slice(currentPage * 25, currentPage * 25 + 25).map(column => {
            const sourceIndex = assignments[column.index], source = sourceIndex === null || sourceIndex === undefined ? null : sourceColumns[sourceIndex];
            const options = source && !sourceOptions.some(c => c.index === source.index) ? [source, ...sourceOptions] : sourceOptions;
            const compatibility = source ? mappingTemplateCompatibility(source, column) : 'unpaired';
            const before = props.data.decisions[column.index];
            return <section key={column.index}><h5>{column.index + 1}: {column.label || text('unnamed')}</h5>
              <p>{text('current')}: {before ? decisionText({ ...before, datatype: props.data.datatypeOverrides?.[column.index] }) : '—'}</p>
              <label>{text('sourceColumn')}<select value={sourceIndex ?? ''} onChange={event => {
                const next = [...assignments]; next[column.index] = event.target.value === '' ? null : Number(event.target.value); setAssignments(next); setSelected(old => old.filter(i => i !== column.index));
              }}><option value="">{text('unpaired')}</option>{options.map(c => <option key={c.index} value={c.index}>{c.index + 1}: {c.label || text('unnamed')}</option>)}</select></label>
              {source && <p>{text('incoming')}: {decisionText(source)}</p>}{compatibility !== 'eligible' && <p>{text(compatibility)}</p>}
              <label><input type="checkbox" checked={selected.includes(column.index)} disabled={compatibility !== 'eligible'} onChange={event => setSelected(old => event.target.checked ? [...old, column.index] : old.filter(i => i !== column.index))} />{text('includeColumn')}</label>
            </section>;
          })}</div><div className="buttonRow"><button type="button" className="ghostAction" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>{text('previous')}</button>
            <span>{currentPage + 1} / {totalPages}</span><button type="button" className="ghostAction" disabled={currentPage >= totalPages - 1} onClick={() => setPage(currentPage + 1)}>{text('next')}</button></div>
        </>}
        {preview?.error && <p role="alert">{text('selectionInvalid')}</p>}
        <label><input type="checkbox" checked={confirmed} disabled={!preview?.value || preview.error} onChange={event => setConfirmed(event.target.checked)} />{text('confirm')}</label>
        <div className="buttonRow"><button type="button" className="primaryAction" disabled={!confirmed || !preview?.value || preview.error} onClick={() => void adopt()}>{text('adopt')}</button>
          <button type="button" className="ghostAction" onClick={clearSelection}>{text('clear')}</button></div>
      </fieldset>
    </>}
    {adoption?.scope === scope && <><p className="muted">{text('noteScope')}</p><button type="button" className="ghostAction" disabled={busy} onClick={() => {
      if (window.confirm(text('privateConfirm'))) saveArchivalBytes(adoption.bytes, `sodpub-authoring-adoption-${adoption.sha256}.json`, 'application/json');
    }}>{text('noteDownload')}</button></>}
  </details>;
}
