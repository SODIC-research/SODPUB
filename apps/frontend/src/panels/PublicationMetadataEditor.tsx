import { METADATA_DISTRIBUTIONS_VERSION, normalizeAdditionalDistributions, isMetadataDistributionForm, type MetadataDistributionForm, type MetadataDistributionOptions } from '../../../../packages/core/src/metadataDistributions.js';
import MetadataDistributionsEditor from './MetadataDistributionsEditor.js';
import { ActorInput, useActorState, useAuthenticatedIdentity } from "../authentication.js";
import { enqueueLocalOperation } from './localOperationsClient.js';
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { DATA_THEMES, DATA_THEME_BASE, dataThemeCode } from "../../../../packages/core/src/dataThemes.js";
import type { TFunction } from "../i18n.js";
import { useLocalEditorDraft } from '../useLocalEditorDraft.js';
import EditorDraftRecovery from './EditorDraftRecovery.js';
import ServerDraftPanel from './ServerDraftPanel.js';
import AuthoringTemplatePanel from './AuthoringTemplatePanel.js';
import { METADATA_DRAFT_FIELDS } from '../../../../packages/core/src/workbenchDrafts.js';
import { METADATA_LANGUAGES_VERSION, normalizeMetadataLanguageOptions, emptyMetadataLanguageForm, metadataLanguagesToForm, metadataLanguagesFromForm, isMetadataLanguageForm, type MetadataLanguageForm, type MetadataLanguageOptions } from '../../../../packages/core/src/metadataLanguages.js';
import MetadataLanguagesEditor from './MetadataLanguagesEditor.js';
import WorkingRevisionHistory from './WorkingRevisionHistory.js';

const fields = METADATA_DRAFT_FIELDS;
const licenses = [
  { uri: "http://dcat-ap.de/def/licenses/cc-by/4.0", label: "CC BY 4.0" },
  { uri: "http://dcat-ap.de/def/licenses/cc-zero/1.0", label: "CC0 1.0" },
  { uri: "http://dcat-ap.de/def/licenses/dl-by-de/2.0", label: "Datenlizenz Deutschland – Namensnennung 2.0" },
  { uri: "http://dcat-ap.de/def/licenses/dl-zero-de/2.0", label: "Datenlizenz Deutschland – Zero 2.0" }
];

type Field = typeof fields[number];
type Form = Record<Field, string>;
type DraftCopy = { form: Form; actor: string; rationale: string; languageTexts?: MetadataLanguageForm; additionalDistributions?: MetadataDistributionForm[] };
const validCopy = (value: unknown): value is DraftCopy => {
  const item = value as DraftCopy | null;
  return Boolean(item && typeof item.actor === 'string' && typeof item.rationale === 'string'
    && Object.keys(item).every(key => ['form', 'actor', 'rationale', 'languageTexts', 'additionalDistributions'].includes(key))
    && (item.languageTexts === undefined || isMetadataLanguageForm(item.languageTexts))
    && (item.additionalDistributions === undefined || isMetadataDistributionForm(item.additionalDistributions))
    && item.form && !Array.isArray(item.form) && Object.keys(item.form).length === fields.length
    && fields.every(field => Object.hasOwn(item.form, field) && typeof item.form[field] === 'string'));
};
export type PublicationMetadataResponse = {
  draft: Record<Field, string | string[] | null> & { jobId: string; reviewed: boolean } & MetadataLanguageOptions & MetadataDistributionOptions;
  draftRevision: string;
  metadataLanguagePolicy?: { methodVersion: string };
  metadataDistributionPolicy?: { methodVersion: string };
  completenessReport: { readyForMaterialization: boolean };
  approvalState: { readyForHarvesting: boolean };
  semanticMappingIntegrity?: { current: boolean; error: string | null };
  officialValidation: {
    status: "not-run" | "completed" | "stale" | "error";
    conforms: boolean; current: boolean; error?: string; assessmentPath?: string;
    assessment?: {
      profile: string; generatedAt: string;
      counts: { violations: number; warnings: number; info: number };
      results: Array<{ severity: string; focusNode: { value: string } | null; path: { value: string } | null; messages: Array<{ value: string; language?: string } | null> }>;
    };
  };
};

export type MetadataDistributionProposal = { proposalId: string; jobBase: string; headersKey: string; draftRevision: string; entry: MetadataDistributionForm };
type Props = {
  disabled?: boolean;
  jobBase: string; state: PublicationMetadataResponse | null; loading: boolean;
  headers: Record<string, string>; onRefresh: () => void; onDirtyChange: (dirty: boolean) => void; t: TFunction;
  onBusyChange?: (busy: boolean) => void;
  distributionProposal?: MetadataDistributionProposal | null;
};

export default function PublicationMetadataEditor({ jobBase, state, loading, headers, onRefresh, onDirtyChange, onBusyChange, t, disabled, distributionProposal }: Props) {
  const principal = useAuthenticatedIdentity();
  const [accepted, setAccepted] = useState(false);
  const [form, setForm] = useState<Form>(() => Object.fromEntries(fields.map((field) => [field, ""])) as Form);
  const [distributions, setDistributions] = useState<MetadataDistributionForm[]>([]);
  const distributionCheck = useMemo(() => {
    try { const entries = normalizeAdditionalDistributions(distributions, form.distributionUrl);
      if ((entries.length || state?.draft.additionalDistributions?.length) && state?.metadataDistributionPolicy?.methodVersion !== METADATA_DISTRIBUTIONS_VERSION) throw new Error('metadataDistributions.unsupportedApi');
      return { entries, error: null };
    } catch (e) { return { entries: null, error: e instanceof Error ? e.message : 'metadataDistributions.invalid' }; }
  }, [distributions, form.distributionUrl, state?.metadataDistributionPolicy?.methodVersion, state?.draft.additionalDistributions?.length]);
  const [languageTexts, setLanguageTexts] = useState<MetadataLanguageForm>(emptyMetadataLanguageForm);
  const languageCheck = useMemo(() => {
    try {
      const options = metadataLanguagesFromForm(languageTexts);
      if ((options.metadataLanguage || options.translations?.length) && state?.metadataLanguagePolicy?.methodVersion !== METADATA_LANGUAGES_VERSION) return { options: null, error: 'metadataLanguages.unsupportedApi' };
      return { options, error: null };
    }
    catch (failure) { return { options: null, error: failure instanceof Error ? failure.message : 'metadataLanguages.invalidTranslations' }; }
  }, [languageTexts, state?.metadataLanguagePolicy?.methodVersion]);
  const themeId = useId();
  const licenseId = useId();
  const [reviewed, setReviewed] = useState(false);
  const [actor, setActor] = useActorState();
  const [rationale, setRationale] = useState("");
  const [dirty, setDirty] = useState(false);
  const [savingBusy, setBusy] = useState(false), [templateBusy, setTemplateBusy] = useState(false);
  const busy = savingBusy || templateBusy;
  const [error, setError] = useState<string | null>(null);
  const handledProposal = useRef<string | null>(null);
  const [proposalApplied, setProposalApplied] = useState(false);
  useEffect(() => { setProposalApplied(false); }, [jobBase, state?.draftRevision]);
  const local = useLocalEditorDraft('metadata', jobBase, state?.draftRevision, validCopy);
  const reset = () => {
    if (!state) return;
    setForm(Object.fromEntries(fields.map(field => [field, Array.isArray(state.draft[field]) ? (state.draft[field] as string[]).join(', ') : state.draft[field] ?? ''])) as Form);
    setLanguageTexts(metadataLanguagesToForm(state.draft));
    setDistributions(state.draft.additionalDistributions ?? []);
    setReviewed(state.draft.reviewed); setActor(''); setRationale(''); setDirty(false); onDirtyChange(false);
  };
  useEffect(() => {
    if (!state) return;
    setForm(Object.fromEntries(fields.map((field) => [field, Array.isArray(state.draft[field]) ? (state.draft[field] as string[]).join(", ") : state.draft[field] ?? ""])) as Form);
    setLanguageTexts(metadataLanguagesToForm(state.draft));
    setDistributions(state.draft.additionalDistributions ?? []);
    setReviewed(state.draft.reviewed);
    setDirty(false);
    onDirtyChange(false);
  }, [state?.draftRevision]);

  const change = (field: Field, value: string) => {
    const next = { ...form, [field]: value };
    setForm(next); local.save({ form: next, actor, rationale, languageTexts, additionalDistributions: distributions });
    setReviewed(false);
    setDirty(true);
    onDirtyChange(true);
  };
  const changeLanguages = (next: MetadataLanguageForm) => {
    setLanguageTexts(next); local.save({ form, actor, rationale, languageTexts: next, additionalDistributions: distributions });
    setReviewed(false); setDirty(true); onDirtyChange(true);
  };
  const changeDistributions = (next: MetadataDistributionForm[]) => { setDistributions(next); local.save({ form, actor, rationale, languageTexts, additionalDistributions: next }); setReviewed(false); setDirty(true); onDirtyChange(true); };
  useEffect(() => {
    const proposal = distributionProposal;
    if (!proposal || proposal.jobBase !== jobBase || handledProposal.current === proposal.proposalId) return;
    handledProposal.current = proposal.proposalId; setProposalApplied(false);
    try {
      if (proposal.headersKey !== JSON.stringify(headers) || !state || state.draft.jobId !== jobBase.split('/').at(-1)
        || state.draftRevision !== proposal.draftRevision || busy || disabled || dirty || loading || local.blocked
        || state.metadataDistributionPolicy?.methodVersion !== METADATA_DISTRIBUTIONS_VERSION) throw new Error();
      const exists = distributions.some(d => d.id === proposal.entry.id);
      const next = exists ? distributions.map(d => d.id === proposal.entry.id ? { ...d, url: proposal.entry.url, format: proposal.entry.format } : d) : [...distributions, proposal.entry];
      normalizeAdditionalDistributions(next, form.distributionUrl);
      changeDistributions(next); setError(null); setProposalApplied(true);
    } catch { setError(t('rdfDistribution.proposalConflict')); }
  }, [distributionProposal, jobBase, state?.draftRevision, headers, busy, disabled, dirty, loading, local.blocked]);
  const post = async (endpoint: string, body: unknown) => {
    const response = await fetch(jobBase + endpoint, { method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error ?? `HTTP ${response.status}`);
    return result;
  };
  const run = async (save: boolean) => {
    if (!state || busy || disabled || local.blocked || languageCheck.error || distributionCheck.error) return;
    setBusy(true);
    onBusyChange?.(true); setAccepted(false);
    setError(null);
    try {
      if (save) {
        const saved = await post("/publication-metadata/update", {
          ...form, keywords: form.keywords.split(",").map((value) => value.trim()).filter(Boolean),
          themes: selectedThemes,
          metadataLanguage: languageCheck.options?.metadataLanguage ?? null, translations: languageCheck.options?.translations ?? [],
          additionalDistributions: distributionCheck.entries ?? [], metadataDistributionsVersion: METADATA_DISTRIBUTIONS_VERSION, actor: actor.trim(), rationale: rationale.trim(), reviewed, draftRevision: state.draftRevision
        });
        try {
          if (saved?.draft?.jobId !== state.draft.jobId || typeof saved.draftRevision !== 'string' || !/^[a-f0-9]{64}$/.test(saved.draftRevision)
            || JSON.stringify(normalizeMetadataLanguageOptions(saved.draft)) !== JSON.stringify(languageCheck.options)
            || JSON.stringify(normalizeAdditionalDistributions(saved.draft.additionalDistributions, saved.draft.distributionUrl)) !== JSON.stringify(distributionCheck.entries)) throw new Error();
        } catch { throw new Error('metadataLanguages.saveUnconfirmed'); }
        setRationale("");
        local.clear();
        setDirty(false);
        onDirtyChange(false);
      } else {
        await enqueueLocalOperation(jobBase, headers, { kind: 'metadata-validation', actor: actor.trim(),
          rationale: rationale.trim() || 'Requested validation of saved reviewed metadata', expectedDraftRevision: state.draftRevision }, principal?.principalId);
        setAccepted(true);
      }
      onRefresh();
    } catch (failure) {
      const message = failure instanceof Error ? failure.message : String(failure);
      setError(message.startsWith('operations.') || message.startsWith('metadataLanguages.') || message.startsWith('metadataDistributions.') ? t(message as Parameters<TFunction>[0]) : message);
    }
    finally { setBusy(false); onBusyChange?.(false); }
  };
  const selectedThemes = [...new Set(form.themes.split(",").map((value) => value.trim()).filter(Boolean).map((value) => dataThemeCode(value) ?? value))];
  const invalidThemes = selectedThemes.some((value) => !dataThemeCode(value));
  const validation = state?.officialValidation;
  const status = dirty ? "unsaved" : validation?.status === "completed" ? validation.conforms ? "passed" : "failed" : validation?.status ?? "not-run";
  const assessment = validation?.assessment;
  const themeFinding = assessment?.results.some((result) => result.path?.value === "http://www.w3.org/ns/dcat#theme" ||
    (result.path?.value === "http://www.w3.org/2004/02/skos/core#inScheme" && result.focusNode?.value.startsWith(DATA_THEME_BASE)));
  return <article className="insightCard publicationEditor" aria-label={t("publication.heading")}>
    <h3>{t("publication.heading")}</h3>
    <p className="muted">{t("publication.scope")}</p>
    <ServerDraftPanel jobBase={jobBase} headers={headers} kind="metadata" contextRevision={state?.draftRevision} data={{ form, actor, rationale, languageTexts, additionalDistributions: distributions }} validate={validCopy}
      disabled={busy || loading || Boolean(disabled)} onBusyChange={onBusyChange} t={t} onRestore={copy => {
        if (!local.adopt(copy)) return false;
        setForm(copy.form); setLanguageTexts(copy.languageTexts ?? metadataLanguagesToForm(state?.draft ?? {})); setDistributions(copy.additionalDistributions ?? state?.draft.additionalDistributions ?? []); setActor(copy.actor); setRationale(copy.rationale); setReviewed(false); setDirty(true); onDirtyChange(true);
      }} />
    {state && <AuthoringTemplatePanel kind="metadata" jobBase={jobBase} headers={headers} contextRevision={state.draftRevision}
      data={{ form, actor, rationale, languageTexts, additionalDistributions: distributions }} disabled={savingBusy || loading || Boolean(disabled) || local.blocked}
      onBusyChange={value => { setTemplateBusy(value); onBusyChange?.(value); }} t={t} onRestore={copy => {
        if (!validCopy(copy) || !local.adopt(copy)) return false;
        setForm(copy.form); setLanguageTexts(copy.languageTexts ?? metadataLanguagesToForm(state.draft)); setDistributions(copy.additionalDistributions ?? state.draft.additionalDistributions ?? []);
        setActor(''); setRationale(''); setReviewed(false); setDirty(true); setProposalApplied(false); onDirtyChange(true); return true;
      }} />}
    {state && local.ready && <EditorDraftRecovery available={Boolean(local.copy)} incompatible={local.incompatible}
      storageError={local.storageError} disabled={busy || loading || Boolean(disabled)} t={t}
      onRestore={() => { const copy = local.take(); if (!copy) return; setForm(copy.form); setLanguageTexts(copy.languageTexts ?? metadataLanguagesToForm(state?.draft ?? {})); setDistributions(copy.additionalDistributions ?? state?.draft.additionalDistributions ?? []); setActor(copy.actor); setRationale(copy.rationale); setReviewed(false); setDirty(true); onDirtyChange(true); }}
      onDelete={() => { local.clear(); reset(); }} />}
    {disabled && <p role="status">{t('mapping.metadataBlocked')}</p>}
    {!state ? <><p role="status">{loading ? t("publication.loading") : t("publication.unavailable")}</p><button type="button" onClick={onRefresh} disabled={loading}>{t("publication.reload")}</button></> : <>
      <p role="status" data-testid="official-dcat-status" className={`statusPill ${status === "passed" ? "success" : "warning"}`}>{t(`publication.status.${status}`)}</p>
      {validation?.error && <p role="alert">{validation.error}</p>}
      {state.semanticMappingIntegrity?.error && <p role="alert">{state.semanticMappingIntegrity.error}</p>}
      <form onSubmit={(event) => { event.preventDefault(); void run(true); }}>
        <fieldset disabled={busy || loading || disabled || local.blocked}>
          <div className="publicationFields">
            {fields.map((field) => field === "themes" ? <div key={field} className="publicationThemes">
              <label htmlFor={themeId}>{t("publication.field.themes")}</label>
              <select id={themeId} value="" aria-describedby={themeId + "-hint"} onChange={(event) => {
                if (event.target.value) change("themes", [...selectedThemes, event.target.value].join(", "));
              }}>
                <option value="">{t("publication.themes.placeholder")}</option>
                {DATA_THEMES.filter((theme) => !selectedThemes.includes(theme.code)).map((theme) => <option key={theme.code} value={theme.code}>{t(`publication.theme.${theme.code}`)}</option>)}
              </select>
              <p id={themeId + "-hint"} className="muted">{t("publication.themes.hint")}</p>
              {selectedThemes.length ? <ul className="publicationThemeSelection" aria-label={t("publication.themes.selected")}>
                {selectedThemes.map((value) => {
                  const code = dataThemeCode(value);
                  const label = code ? t(`publication.theme.${code}`) : value;
                  return <li key={value} className={code ? undefined : "invalidTheme"}>
                    <span>{label}</span>
                    <button type="button" className="ghostAction" aria-label={t("publication.themes.remove") + " " + label}
                      onClick={() => change("themes", selectedThemes.filter((entry) => entry !== value).join(", "))}>×</button>
                  </li>;
                })}
              </ul> : <p className="muted">{t("publication.themes.empty")}</p>}
              {invalidThemes && <p role="alert">{t("publication.themes.invalid")}</p>}
            </div> : field === "license" ? <div key={field} className="publicationLicense">
              <label htmlFor={licenseId}>{t("publication.license.choose")}</label>
                <select id={licenseId} value={form.license} onChange={(event) => change("license", event.target.value)}>
                  <option value="">{t("publication.license.none")}</option>
                  {licenses.map((license) => <option key={license.uri} value={license.uri}>{license.label}</option>)}
                  {form.license && !licenses.some((license) => license.uri === form.license) && <option value={form.license}>{t("publication.license.custom")}</option>}
                </select>
              <label><span>{t("publication.field.license")}</span><input value={form.license} onChange={(event) => change("license", event.target.value)} /></label>
              <p className="muted">{t("publication.license.hint")}</p>
            </div> : <label key={field}>
              <span>{t(`publication.field.${field}`)}</span>
              {field === "description" ? <textarea value={form[field]} onChange={(event) => change(field, event.target.value)} rows={3} /> :
                <input type={field === "temporalStart" || field === "temporalEnd" ? "date" : field === "contactEmail" ? "email" : "text"}
                  value={form[field]} onChange={(event) => change(field, event.target.value)} />}
            </label>)}
          </div>
          <MetadataDistributionsEditor value={distributions} onChange={changeDistributions} error={distributionCheck.error} t={t} />
          <MetadataLanguagesEditor value={languageTexts} onChange={changeLanguages} error={languageCheck.error} t={t} />
          <p className="muted">{t("publication.fieldHint")}</p>
          <label className="publicationReview"><input type="checkbox" checked={reviewed} onChange={(event) => { setReviewed(event.target.checked); setDirty(true); onDirtyChange(true); local.save({ form, actor, rationale, languageTexts, additionalDistributions: distributions }); }} />{t("publication.reviewed")}</label>
          <div className="publicationFields">
            <label>{t("publication.actor")}<ActorInput value={actor} onChange={(event) => { setActor(event.target.value); local.save({ form, actor: event.target.value, rationale, languageTexts, additionalDistributions: distributions }); }} required /></label>
            <label>{t("publication.rationale")}<input value={rationale} onChange={(event) => { setRationale(event.target.value); local.save({ form, actor, rationale: event.target.value, languageTexts, additionalDistributions: distributions }); }} required /></label>
          </div>
          <div className="publicationActions">
            <button type="submit" className="primaryAction" disabled={!actor.trim() || !rationale.trim() || invalidThemes || (Boolean(languageCheck.error) || Boolean(distributionCheck.error))}>{t("publication.save")}</button>
            <button type="button" className="secondaryAction" disabled={dirty || invalidThemes || (Boolean(languageCheck.error) || Boolean(distributionCheck.error)) || !actor.trim() || !state.completenessReport.readyForMaterialization} onClick={() => void run(false)}>{t("publication.validate")}</button>
            <button type="button" className="ghostAction" onClick={onRefresh}>{t("publication.reload")}</button>
          </div>
        </fieldset>
      </form>
      {busy && <p role="status">{t("publication.working")}</p>}
      {accepted && <p role="status">{t('operations.accepted')}</p>}
      {proposalApplied && <p role="status">{t("rdfDistribution.proposalApplied")}</p>}
      {error && <p role="alert">{error}</p>}
      <WorkingRevisionHistory jobBase={jobBase} headers={headers} disabled={busy||disabled} t={t} />
      {assessment && <section aria-label={t("publication.findings")}>
        <h4>{t("publication.findings")}</h4>
        {themeFinding && <aside className="publicationFindingHelp" role="note">
          <strong>{t("publication.themes.findingTitle")}</strong>
          <p>{t("publication.themes.findingHelp")}</p>
          <button type="button" className="secondaryAction" onClick={() => document.getElementById(themeId)?.focus()}>{t("publication.themes.goToField")}</button>
        </aside>}
        <p>{assessment.profile} · {assessment.generatedAt}</p>
        <p>{t("publication.violations")}: {assessment.counts.violations} · {t("publication.warnings")}: {assessment.counts.warnings} · Info: {assessment.counts.info}</p>
        <ul>{assessment.results.map((result, index) => <li key={index}>
          <strong>{result.severity.split("#").pop()}</strong>
          {result.messages.map((message, messageIndex) => message && <p key={messageIndex}>{message.value}</p>)}
          {result.path && <p>{t("semantic.path")}: <code>{result.path.value}</code></p>}
          {result.focusNode && <p>{t("semantic.focus")}: <code>{result.focusNode.value}</code></p>}
        </li>)}</ul>
        <details><summary>{t("publication.evidence")}</summary><pre className="jsonPreview">{JSON.stringify(validation, null, 2)}</pre></details>
      </section>}
    </>}
  </article>;
}
