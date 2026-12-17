import { ActorInput, useActorState } from "../authentication.js";
import { useEffect, useRef, useState } from "react";
import type { TFunction, TranslationKey } from "../i18n.js";
import type { readDataDictionaryState } from "../../../../services/api/src/dataDictionary.js";

type Dictionary = Awaited<ReturnType<typeof readDataDictionaryState>> & { access: { canEdit: boolean } };
type Form = { description: string; datatype: string; unit: string; controlledVocabulary: string; stewardNote: string; reviewed: boolean };
const formFor = (column: Dictionary["draft"]["dictionary"][number]): Form => ({ description: column.description ?? "", datatype: column.datatype ?? "",
  unit: column.unit ?? "", controlledVocabulary: column.controlledVocabulary ?? "", stewardNote: column.stewardNote ?? "", reviewed: column.reviewed === true });
type Props = { jobBase: string; headers: Record<string, string>; disabled: boolean; revision: string; t: TFunction; onDirtyChange: (value: boolean) => void; onBusyChange: (value: boolean) => void; onChanged: () => void };

export default function DataDictionaryEditor({ jobBase, headers, disabled, revision, t, onDirtyChange, onBusyChange, onChanged }: Props) {
  const [data, setData] = useState<Dictionary | null>(null), [selected, setSelected] = useState(0), [form, setForm] = useState<Form | null>(null);
  const [actor, setActor] = useActorState(), [rationale, setRationale] = useState(""), [busy, setBusy] = useState(false), [notice, setNotice] = useState<TranslationKey | null>(null);
  const [loadedRevision, setLoadedRevision] = useState("");
  const pending = useRef(false), alive = useRef(false);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const original = data?.draft.dictionary[selected];
  const dirty = Boolean(rationale || (form && original && JSON.stringify(form) !== JSON.stringify(formFor(original))));
  useEffect(() => { onDirtyChange(dirty); return () => onDirtyChange(false); }, [dirty, onDirtyChange]);
  const load = async () => {
    if (pending.current || (dirty && !window.confirm(t("review.discardWarning")))) return;
    pending.current = true; setBusy(true); setNotice(null);
    try {
      const response = await fetch(jobBase + "/data-dictionary", { headers, cache: "no-store", signal: AbortSignal.timeout(60_000) });
      if (!response.ok) throw new Error();
      const value = await response.json() as Dictionary;
      if (!/^[a-f0-9]{64}$/.test(value.draftRevision) || !Array.isArray(value.draft?.dictionary) || value.draft.dictionary.length === 0
        || typeof value.access?.canEdit !== "boolean" || !value.draft.dictionary.every(item => typeof item.column === "string" && typeof item.description === "string" && typeof item.datatype === "string")) throw new Error();
      if (alive.current) { setData(value); setSelected(0); setForm(formFor(value.draft.dictionary[0])); setRationale(""); setLoadedRevision(revision); }
    } catch { if (alive.current) setNotice("archive.error"); }
    finally { pending.current = false; if (alive.current) setBusy(false); }
  };
  const save = async () => {
    if (!data || !original || !form || pending.current || disabled || !data.access.canEdit || !actor.trim() || !rationale.trim() || !form.description.trim() || !form.datatype.trim() || revision !== loadedRevision) return;
    pending.current = true; setBusy(true); setNotice(null); onBusyChange(true);
    try {
      const response = await fetch(jobBase + "/data-dictionary/update", { method: "POST", headers: { ...headers, "Content-Type": "application/json" }, signal: AbortSignal.timeout(120_000),
        body: JSON.stringify({ ...form, column: original.column, columnIndex: selected, draftRevision: data.draftRevision,
          unit: form.unit || null, controlledVocabulary: form.controlledVocabulary || null, actor: actor.trim(), rationale: rationale.trim() }) });
      if (!response.ok) { if (alive.current) setNotice(response.status === 409 ? "dictionary.conflict" : "workflow.failed"); return; }
      if (alive.current) { setData(null); setForm(null); setRationale(""); setNotice("dictionary.saved"); onChanged(); }
    } catch { if (alive.current) setNotice("workflow.failed"); }
    finally { pending.current = false; onBusyChange(false); if (alive.current) setBusy(false); }
  };
  const edit = <K extends keyof Form>(key: K, value: Form[K]) => setForm(current => current && ({ ...current, [key]: value, ...(key !== "reviewed" ? { reviewed: false } : {}) }));
  const locked = disabled || busy || !data?.access.canEdit;
  return <details className="workflowActionSection" id="workflow-dictionary"><summary>{t("dictionary.editor")}</summary>
    <p>{t("dictionary.scope")}</p><button type="button" className="secondaryAction" disabled={disabled || busy} onClick={() => void load()}>{t("dictionary.load")}</button>
    {notice && <p role="status">{t(notice)}</p>}
    {data && <>
      <p>{data.completenessReport.readyForPublicationMetadata ? t("dictionary.ready") : `${t("dictionary.outstanding")}: ${data.approvalState.blockingColumns.length}`}</p>
      {loadedRevision !== revision && <p role="status">{t("dictionary.conflict")}</p>}
      <label>{t("dictionary.column")}<select value={selected} disabled={busy} onChange={event => {
        if (dirty && !window.confirm(t("review.discardWarning"))) return;
        const index = Number(event.target.value); setSelected(index); setForm(formFor(data.draft.dictionary[index])); setRationale(""); setNotice(null);
      }}>{data.draft.dictionary.map((item, index) => <option key={index} value={index}>{index + 1}. {item.column} {item.reviewed ? "✓" : ""}</option>)}</select></label>
      {form && <div className="workflowForm">
        <label>{t("dictionary.description")}<textarea value={form.description} maxLength={4000} disabled={locked} onChange={event => edit("description", event.target.value)} /></label>
        <label>{t("dictionary.datatype")}<input value={form.datatype} maxLength={200} disabled={locked} onChange={event => edit("datatype", event.target.value)} /></label>
        <label>{t("dictionary.unit")}<input value={form.unit} maxLength={500} disabled={locked} onChange={event => edit("unit", event.target.value)} /></label>
        <label>{t("dictionary.vocabulary")}<input value={form.controlledVocabulary} maxLength={2000} disabled={locked} onChange={event => edit("controlledVocabulary", event.target.value)} /></label>
        <label>{t("dictionary.note")}<textarea value={form.stewardNote} maxLength={2000} disabled={locked} onChange={event => edit("stewardNote", event.target.value)} /></label>
        <label className="workflowConfirmation"><input type="checkbox" checked={form.reviewed} disabled={locked} onChange={event => edit("reviewed", event.target.checked)} />{t("dictionary.reviewed")}</label>
        <label>{t("workflow.actor")}<ActorInput value={actor} maxLength={200} disabled={locked} onChange={event => setActor(event.target.value)} /></label>
        <label>{t("workflow.rationale")}<textarea value={rationale} maxLength={2000} disabled={locked} onChange={event => setRationale(event.target.value)} /></label>
        <button type="button" className="primaryAction" disabled={locked || revision !== loadedRevision || !dirty || !actor.trim() || !rationale.trim() || !form.description.trim() || !form.datatype.trim()} onClick={() => void save()}>{t("dictionary.save")}</button>
      </div>}
    </>}
  </details>;
}
