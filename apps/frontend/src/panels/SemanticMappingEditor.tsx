import { ActorInput, useActorState } from "../authentication.js";
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { TFunction } from '../i18n.js';
import { useLocalEditorDraft } from '../useLocalEditorDraft.js';
import EditorDraftRecovery from './EditorDraftRecovery.js';
import ServerDraftPanel from './ServerDraftPanel.js';
import AuthoringTemplatePanel from './AuthoringTemplatePanel.js';
import type { SemanticMappingDecision, SemanticTerm, createSemanticMappingSuggestions } from '../../../../packages/core/src/semanticMapping.js';

type DatatypeChoice = 'string' | null;
type ColumnMapping = ReturnType<typeof createSemanticMappingSuggestions>['mappings'][number];
type State = {
  importedMappingCount?: number;
  datatypePolicyVersion?: string;
  datatypeOverrides?: DatatypeChoice[]; datatypeOptions?: Array<{ automatic: ColumnMapping; text: ColumnMapping }>;
  revision: string; suggestions: ReturnType<typeof createSemanticMappingSuggestions>; terms: SemanticTerm[];
  decisions: SemanticMappingDecision[]; stale: boolean; appliedProperties: Array<string | null>; history: unknown[];
  columnEvidence?: Array<{ columnIndex: number; examples: string[]; missingCount: number; nonEmptyCount: number; distinctCount: number }>;
};
type Props = { jobBase: string; headers: Record<string, string>; revision: number; metadataDirty: boolean; onRefresh: () => void; onDirtyChange: (dirty: boolean) => void; onBusyChange?: (busy: boolean) => void; t: TFunction };
type DraftCopy = { datatypeOverrides?: DatatypeChoice[]; decisions: SemanticMappingDecision[]; actor: string; rationale: string };

export default function SemanticMappingEditor({ jobBase, headers, revision, metadataDirty, onRefresh, onDirtyChange, onBusyChange, t }: Props) {
  const fieldId = useId();
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [state, setState] = useState<State | null>(null);
  const [decisions, setDecisions] = useState<SemanticMappingDecision[]>([]);
  const [datatypeOverrides, setDatatypeOverrides] = useState<DatatypeChoice[]>([]);
  const [actor, setActor] = useActorState();
  const [rationale, setRationale] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [savingBusy, setBusy] = useState(false), [templateBusy, setTemplateBusy] = useState(false);
  const busy = savingBusy || templateBusy;
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const validCopy = (value: unknown): value is DraftCopy => {
    const copy = value as DraftCopy | null;
    if (!copy || typeof copy.actor !== 'string' || typeof copy.rationale !== 'string' || !Array.isArray(copy.decisions)
      || copy.decisions.length !== state?.suggestions.mappings.length) return false;
    const types = copy.datatypeOverrides ?? state.datatypeOverrides ?? state.decisions.map(() => null);
    if (!Array.isArray(types) || types.length !== state.decisions.length || types.some(value => value !== null && value !== 'string')) return false;
    return state.suggestions.mappings.every(original => {
      const column = state.datatypeOptions?.[original.columnIndex]?.[types[original.columnIndex] === 'string' ? 'text' : 'automatic'] ?? original;
      const matches = copy.decisions.filter(item => item && item.columnIndex === column.columnIndex);
      if (matches.length !== 1) return false;
      const item = matches[0];
      return item.decision === 'accepted' ? typeof item.termId === 'string' && column.eligibleTermIds.some(id => id === item.termId)
        : (item.decision === 'pending' || item.decision === 'rejected') && item.termId === null;
    });
  };
  const local = useLocalEditorDraft<DraftCopy>('mapping', jobBase, state?.revision, validCopy);
  const alive = useRef(true);
  const lastReload = useRef(reload);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const headersKey = JSON.stringify(headers);
  useEffect(() => {
    // A metadata refresh from another editor must not overwrite unsaved choices.
    if (dirty && lastReload.current === reload) { setError(t('mapping.conflict')); return; }
    lastReload.current = reload;
    const controller = new AbortController();
    setLoading(true);
    fetch(jobBase + '/semantic-mappings', { headers, signal: controller.signal }).then(async (response) => {
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? `HTTP ${response.status}`);
      if (controller.signal.aborted) return;
      setState(result); setDecisions(result.decisions); setDatatypeOverrides(result.datatypeOverrides ?? result.decisions.map(() => null)); setDirty(false); onDirtyChange(false); setConfirmed(false); setError('');
    }).catch((failure) => { if (!controller.signal.aborted) setError(String(failure.message ?? failure)); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [jobBase, revision, reload, headersKey]);
  const change = (columnIndex: number, value: string) => {
    const next: SemanticMappingDecision[] = decisions.map((item) => item.columnIndex !== columnIndex ? item : {
      columnIndex, decision: value === 'pending' || value === 'rejected' ? value : 'accepted', termId: value === 'pending' || value === 'rejected' ? null : value
    });
    setDecisions(next); local.save({ decisions: next, actor, rationale, datatypeOverrides });
    setDirty(true); onDirtyChange(true); setConfirmed(false); setSaved(false);
  };
  const save = async () => {
    if (!state || busy || !confirmed || metadataDirty || local.blocked) return;
    setBusy(true); setError(''); onDirtyChange(true);
    onBusyChange?.(true);
    try {
      const response = await fetch(jobBase + '/semantic-mappings', { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ revision: state.revision, decisions, datatypeOverrides, confirmed, actor, rationale }) });
      const result = await response.json();
      if (!response.ok) throw new Error(response.status === 409 ? t('mapping.conflict') : result.error ?? `HTTP ${response.status}`);
      if (!alive.current) return;
      local.clear();
      setState(result); setDecisions(result.decisions); setDatatypeOverrides(result.datatypeOverrides ?? result.decisions.map(() => null)); setDirty(false); setConfirmed(false); setRationale(''); setSaved(true); onDirtyChange(false); onRefresh();
    } catch (failure) { if (alive.current) setError(failure instanceof Error ? failure.message : String(failure)); }
    finally { onBusyChange?.(false); if (alive.current) setBusy(false); }
  };
  const templateContext = useMemo(() => state ? {
    methodVersion: state.suggestions.schemaVersion, catalogVersion: state.suggestions.catalogVersion,
    datatypePolicyVersion: state.datatypeOptions ? state.datatypePolicyVersion ?? '' : '',
    columns: state.suggestions.mappings.map((column, index) => ({ index, label: column.sourceName, key: column.column,
      automaticEligible: state.datatypeOptions?.[index]?.automatic.eligibleTermIds ?? column.eligibleTermIds,
      textEligible: state.datatypeOptions?.[index]?.text.eligibleTermIds ?? null }))
  } : null, [state]);
  const effectiveColumns = state?.suggestions.mappings.map(column => state.datatypeOptions?.[column.columnIndex]?.[datatypeOverrides[column.columnIndex] === 'string' ? 'text' : 'automatic'] ?? column);
  const changeDatatype = (columnIndex: number, value: string) => {
    const types = datatypeOverrides.map((old, index) => index === columnIndex ? (value === 'string' ? 'string' as const : null) : old);
    const next = decisions.map(item => item.columnIndex === columnIndex ? { ...item, decision: 'pending' as const, termId: null } : item);
    setDatatypeOverrides(types); setDecisions(next); local.save({ decisions: next, actor, rationale, datatypeOverrides: types });
    setDirty(true); onDirtyChange(true); setConfirmed(false); setSaved(false);
  };
  const visibleColumns = effectiveColumns?.filter(column => {
    const choice = decisions.find(item => item.columnIndex === column.columnIndex);
    return (!search.trim() || column.sourceName.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))
      && (filter === 'all' || (filter === 'ambiguous' ? column.status === 'ambiguous' && choice?.decision === 'pending' : choice?.decision === filter));
  }) ?? [];
  return <article className="insightCard publicationEditor semanticMappingEditor" aria-label={t('mapping.heading')}>
    <h3>{t('mapping.heading')}</h3><p>{t('mapping.scope')}</p>
    <ServerDraftPanel jobBase={jobBase} headers={headers} kind="mapping" contextRevision={state?.revision}
      data={{ decisions, datatypeOverrides, actor, rationale }} validate={validCopy} disabled={busy || loading || metadataDirty} onBusyChange={onBusyChange} t={t}
      onRestore={copy => {
        if (!state || !local.adopt(copy)) return false;
        setDecisions(copy.decisions); setDatatypeOverrides(copy.datatypeOverrides ?? state.datatypeOverrides ?? state.decisions.map(() => null));
        setActor(copy.actor); setRationale(copy.rationale); setConfirmed(false); setDirty(true); setSaved(false); onDirtyChange(true);
      }} />
    {state && templateContext && <AuthoringTemplatePanel kind="mapping" jobBase={jobBase} headers={headers} contextRevision={state.revision}
      mapping={templateContext} data={{ decisions, datatypeOverrides, actor, rationale }} disabled={savingBusy || loading || metadataDirty || local.blocked || !!state.importedMappingCount}
      onBusyChange={value => { setTemplateBusy(value); onBusyChange?.(value); }} t={t} onRestore={copy => {
        if (!validCopy(copy) || !local.adopt(copy)) return false;
        setDecisions(copy.decisions); setDatatypeOverrides(copy.datatypeOverrides ?? state.datatypeOverrides ?? state.decisions.map(() => null));
        setActor(''); setRationale(''); setConfirmed(false); setDirty(true); setSaved(false); onDirtyChange(true); return true;
      }} />}
    {state && local.ready && <EditorDraftRecovery available={Boolean(local.copy)} incompatible={local.incompatible}
      storageError={local.storageError} disabled={busy || loading || metadataDirty} t={t}
      onRestore={() => { const copy = local.take(); if (!copy) return; setDecisions(copy.decisions); setDatatypeOverrides(copy.datatypeOverrides ?? state.datatypeOverrides ?? state.decisions.map(() => null)); setActor(copy.actor); setRationale(copy.rationale); setConfirmed(false); setDirty(true); setSaved(false); onDirtyChange(true); }}
      onDelete={() => { local.clear(); setDecisions(state.decisions); setDatatypeOverrides(state.datatypeOverrides ?? state.decisions.map(() => null)); setActor(''); setRationale(''); setConfirmed(false); setDirty(false); setSaved(false); onDirtyChange(false); }} />}
    {metadataDirty && <p role="status">{t('mapping.metadataDirty')}</p>}
    {loading && <p role="status">{t('mapping.loading')}</p>}
    {state?.stale && <p role="alert">{t('mapping.stale')}</p>}
    {!!state?.importedMappingCount && <p role="status">{t('propertyReview.curatedLocked')}</p>}
    {error && <p role="alert">{error}</p>}
    {saved && <p role="status">{t('mapping.saved')}</p>}
    {state && <form onSubmit={(event) => { event.preventDefault(); void save(); }}>
      <fieldset disabled={loading || busy || metadataDirty || local.blocked || !!state.importedMappingCount}>
        <div className="publicationFields">
          <label>{t('mapping.search')}<input type="search" value={search} onChange={event => setSearch(event.target.value)} /></label>
          <label>{t('mapping.filter')}<select value={filter} onChange={event => setFilter(event.target.value)}>
            {(['all', 'pending', 'ambiguous', 'accepted', 'rejected'] as const).map(value => <option key={value} value={value}>{t(`mapping.filter.${value}`)}</option>)}
          </select></label>
        </div>
        <p role="status">{t('mapping.progress')}: {decisions.filter(item => item.decision !== 'pending').length} / {decisions.length}. {t('mapping.filterNote')}</p>
        {!visibleColumns.length && <p>{t('mapping.noResults')}</p>}
        <div className="semanticMappingColumns">{visibleColumns.map((column) => {
          const decision = decisions.find((item) => item.columnIndex === column.columnIndex);
          const term = state.terms.find((item) => item.id === decision?.termId);
          const evidence = state.columnEvidence?.find(item => item.columnIndex === column.columnIndex);
          return <section className="semanticMappingColumn" key={column.columnIndex}>
            <h4>{t('mapping.column')} {column.columnIndex + 1}: {column.sourceName || '—'} <small>({column.inferredDatatype})</small></h4>
            {state.datatypeOptions && <label>{t('mapping.datatype')} {column.columnIndex + 1}
              <select value={datatypeOverrides[column.columnIndex] ?? 'automatic'} onChange={event => changeDatatype(column.columnIndex, event.target.value)}>
                <option value="automatic">{t('mapping.datatype.auto')} ({state.datatypeOptions[column.columnIndex].automatic.inferredDatatype})</option>
                <option value="string">{t('mapping.datatype.text')}</option>
              </select>
              <span className="muted">{t('mapping.datatype.help')}</span>
            </label>}
            {evidence && <div><p>{t('mapping.counts')}: {evidence.nonEmptyCount} / {evidence.missingCount} / {evidence.distinctCount}</p>
              <details><summary>{t('mapping.examples')}</summary><ul>{evidence.examples.map((value, index) => <li key={index}><code style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{value}</code></li>)}</ul><p className="muted">{t('mapping.examplesNote')}</p></details></div>}
            {!column.candidates.length ? <p>{t('mapping.noCandidate')}</p> : <>
              <p>{t('mapping.suggested')}{column.status === 'ambiguous' ? ': ' + t('mapping.ambiguous') : ''}</p>
              <ul>{column.candidates.map((candidate) => <li key={candidate.termId}><strong>{t(`mapping.term.${candidate.termId}`)}</strong> · {t(`mapping.${candidate.match}`)}</li>)}</ul>
            </>}
            <label htmlFor={fieldId + '-' + column.columnIndex}>{t('mapping.choose')} {column.columnIndex + 1}</label>
              <select id={fieldId + '-' + column.columnIndex} value={decision?.termId ?? decision?.decision ?? 'pending'} onChange={(event) => change(column.columnIndex, event.target.value)}>
                <option value="pending">{t('mapping.pending')}</option><option value="rejected">{t('mapping.rejected')}</option>
                {state.terms.filter((item) => column.eligibleTermIds.includes(item.id)).map((item) => <option key={item.id} value={item.id}>{t(`mapping.term.${item.id}`)} ({item.id})</option>)}
              </select>
            {term && <p>{t(`mapping.context.${term.id}`)}<br /><a href={term.iri} target="_blank" rel="noreferrer">{term.iri}</a></p>}
            {state.appliedProperties[column.columnIndex] && <p>{t('mapping.current')}: <code>{state.appliedProperties[column.columnIndex]}</code></p>}
          </section>;
        })}</div>
        <div className="publicationFields">
          <label>{t('mapping.actor')}<ActorInput required maxLength={200} value={actor} onChange={(event) => { setActor(event.target.value); local.save({ decisions, actor: event.target.value, rationale, datatypeOverrides }); }} /></label>
          <label>{t('mapping.rationale')}<input required maxLength={2000} value={rationale} onChange={(event) => { setRationale(event.target.value); local.save({ decisions, actor, rationale: event.target.value, datatypeOverrides }); }} /></label>
        </div>
        <label className="publicationReview"><input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} />{t('mapping.confirm')}</label>
        <p className="muted">{t('mapping.impact')}</p>
        <div className="publicationActions">
          <button type="submit" className="primaryAction" disabled={!confirmed || !actor.trim() || !rationale.trim() || !dirty}>{t('mapping.save')}</button>
          <button type="button" className="ghostAction" onClick={() => { local.clear(); setSaved(false); setReload((value) => value + 1); }}>{t(dirty ? 'mapping.discard' : 'mapping.reload')}</button>
        </div>
      </fieldset>
    </form>}
    {!state && !loading && <button type="button" onClick={() => setReload((value) => value + 1)}>{t('mapping.reload')}</button>}
    {busy && <p role="status">{t('mapping.working')}</p>}
    {state && state.history.length > 0 && <details><summary>{t('mapping.history')}</summary><pre className="jsonPreview">{JSON.stringify(state.history, null, 2)}</pre></details>}
  </article>;
}
