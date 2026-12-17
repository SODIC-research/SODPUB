import { useEffect, useRef, useState } from 'react';
import { RDF_COLLECTION_LIMITS, normalizeRdfCollectionSelection } from '../../../../packages/core/src/rdfCollectionContract.js';
import type { ComposedRdfRetainedEntry } from '../../../../packages/core/src/composedRdfRetention.js';
import type { TFunction } from '../i18n.js';
import { digestArchivalBytes, saveArchivalBytes } from './archivalDownload.js';
import { readWorkbenchDraftBytes } from './workbenchDraftClient.js';
import { inspectRdfCollectionInWorker } from './composedRdfBundleClient.js';
import { useModelingDraftActivity } from './useModelingDraftActivity.js';

export default function RdfCollectionDownload({ jobBase, headers, scopeKey, entries, disabled, onBusyChange, t }: {
  jobBase: string; headers: Record<string, string>; scopeKey: string; entries: ComposedRdfRetainedEntry[];
  disabled: boolean; onBusyChange: (busy: boolean) => void; t: TFunction;
}) {
  const scope = JSON.stringify([jobBase, headers, scopeKey, entries.map(entry => [entry.revision, entry.receiptSha256])]);
  const live = useRef(scope); live.current = scope;
  const [choices, setChoices] = useState<{ scope: string; revisions: string[]; confirmed: boolean } | null>(null);
  const [feedback, setFeedback] = useState<{ scope: string; error: boolean } | null>(null);
  const request = useRef<AbortController | null>(null), activity = useModelingDraftActivity(onBusyChange);
  const selected = choices?.scope === scope ? choices.revisions : [], confirmed = choices?.scope === scope && choices.confirmed;
  useEffect(() => {
    request.current?.abort(); request.current = null; activity.onRequestChange(false);
    return () => { request.current?.abort(); request.current = null; activity.onRequestChange(false); };
  }, [scope]);
  const download = async () => {
    if (disabled || request.current || !confirmed || selected.length < 2 || selected.length > RDF_COLLECTION_LIMITS.members) return;
    const controller = new AbortController(), sourceScope = scope; request.current = controller; activity.onRequestChange(true); setFeedback(null);
    try {
      const selection = normalizeRdfCollectionSelection(selected.map(revision => { const entry = entries.find(entry => entry.revision === revision)!; return { revision, receiptSha256: entry.receiptSha256 }; }));
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(180_000)]);
      const response = await fetch(jobBase + '/composed-rdf/collection', { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ entries: selection, confirmed: true }), cache: 'no-store', redirect: 'error', signal });
      const length = response.headers.get('Content-Length') ?? '', hash = response.headers.get('X-SODPUB-Collection-SHA256') ?? '';
      if (!response.ok || !/^[1-9]\d*$/.test(length) || Number(length) > RDF_COLLECTION_LIMITS.bytes || !/^[a-f0-9]{64}$/.test(hash)
        || response.headers.get('Content-Type')?.split(';')[0].trim() !== 'application/zip'
        || response.headers.get('X-SODPUB-Composition-Source-Status') !== 'historical-not-revalidated') {
        await response.body?.cancel().catch(() => undefined); throw new Error();
      }
      const bytes = await readWorkbenchDraftBytes(response, Number(length), signal);
      if (bytes.length !== Number(length) || await digestArchivalBytes(bytes) !== hash) throw new Error();
      const report = await inspectRdfCollectionInWorker(Uint8Array.from(bytes).buffer, hash, signal);
      if (report.jobId !== jobBase.split('/').pop() || report.manifestSha256 !== response.headers.get('X-SODPUB-Collection-Manifest-SHA256')
        || JSON.stringify(report.manifest.members.map(item => ({ revision: item.revision, receiptSha256: item.receiptSha256 }))) !== JSON.stringify(selection)) throw new Error();
      if (signal.aborted || live.current !== sourceScope) return;
      saveArchivalBytes(bytes, 'sodpub-rdf-collection-' + hash.slice(0, 12) + '.zip', 'application/zip');
      setFeedback({ scope: sourceScope, error: false }); setChoices({ scope: sourceScope, revisions: selected, confirmed: false });
    } catch { if (!controller.signal.aborted && live.current === sourceScope) setFeedback({ scope: sourceScope, error: true }); }
    finally { if (request.current === controller) { request.current = null; activity.onRequestChange(false); } }
  };
  return <section aria-label={t('collection.title')}>
    <h5>{t('collection.title')}</h5><p>{t('collection.scope')}</p>
    <fieldset disabled={disabled || activity.busy}>
      <legend>{t('collection.select')}</legend>
      {entries.map(entry => <label key={entry.revision}><input type="checkbox" checked={selected.includes(entry.revision)}
        disabled={!selected.includes(entry.revision) && selected.length >= RDF_COLLECTION_LIMITS.members}
        onChange={event => { setChoices({ scope, revisions: event.target.checked ? [...selected, entry.revision] : selected.filter(revision => revision !== entry.revision), confirmed: false }); setFeedback(null); }} />
        <code>{entry.revision}</code> · {entry.actor} · {entry.createdAt}</label>)}
      <p>{t('collection.count')}: {selected.length} / {RDF_COLLECTION_LIMITS.members}</p>
      <label><input type="checkbox" checked={!!confirmed} disabled={selected.length < 2}
        onChange={event => setChoices({ scope, revisions: selected, confirmed: event.target.checked })} />{t('collection.confirm')}</label>
      <button type="button" disabled={selected.length < 2 || !confirmed} onClick={() => void download()}>{t('collection.download')}</button>
    </fieldset>
    {activity.busy && <p role="status">{t('collection.busy')}</p>}
    {feedback?.scope === scope && <p role={feedback.error ? 'alert' : 'status'}>{t(feedback.error ? 'collection.error' : 'collection.started')}</p>}
  </section>;
}
