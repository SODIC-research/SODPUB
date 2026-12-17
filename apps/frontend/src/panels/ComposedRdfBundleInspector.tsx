import { useEffect, useRef, useState, type ReactNode } from 'react';
import { COMPOSED_RDF_BUNDLE_LIMITS, isComposedRdfBundleHash, type ComposedRdfBundleInspection } from '../../../../packages/core/src/composedRdfBundleContract.js';
import type { TFunction, TranslationKey } from '../i18n.js';
import { inspectComposedRdfBundleInWorker, inspectPortableRdfCollectionInWorker } from './composedRdfBundleClient.js';
import { RDF_COLLECTION_LIMITS, type PortableRdfCollectionInspection } from '../../../../packages/core/src/rdfCollectionContract.js';
import { saveArchivalBytes } from './archivalDownload.js';
import { useModelingDraftActivity } from './useModelingDraftActivity.js';

export default function ComposedRdfBundleInspector({ disabled, onBusyChange, t, children, retainedCollections }: { disabled: boolean; onBusyChange: (busy: boolean) => void; t: TFunction; children?: ReactNode; retainedCollections?: ReactNode }) {
  const [file, setFile] = useState<File | null>(null), [receiptPin, setReceiptPin] = useState(''), [zipPin, setZipPin] = useState('');
  const [report, setReport] = useState<ComposedRdfBundleInspection | null>(null), [error, setError] = useState<TranslationKey | null>(null);
  const [collectionMode, setCollectionMode] = useState(false), [collectionReport, setCollectionReport] = useState<PortableRdfCollectionInspection | null>(null);
  const request = useRef<AbortController | null>(null), activity = useModelingDraftActivity(onBusyChange);
  useEffect(() => () => { request.current?.abort(); request.current = null; }, []);
  const clear = () => { setReport(null); setCollectionReport(null); setError(null); };
  const inspect = async () => {
    if (!file || disabled || request.current) return;
    const controller = new AbortController(); request.current = controller; activity.onRequestChange(true); clear();
    try {
      if (!file.size || file.size > (collectionMode ? RDF_COLLECTION_LIMITS.bytes : COMPOSED_RDF_BUNDLE_LIMITS.bytes)) throw new Error('bundle-limit');
      const receiptSha256 = collectionMode ? '' : receiptPin.trim().toLowerCase(), bundleSha256 = zipPin.trim().toLowerCase();
      if (receiptSha256 && !isComposedRdfBundleHash(receiptSha256) || bundleSha256 && !isComposedRdfBundleHash(bundleSha256)) throw new Error('bundle-pin');
      const bytes = await file.arrayBuffer();
      if (controller.signal.aborted) return;
      if (bytes.byteLength !== file.size) throw new Error('bundle-unavailable');
      if (collectionMode) {
        const result = await inspectPortableRdfCollectionInWorker(bytes, bundleSha256 || undefined, controller.signal);
        if (!controller.signal.aborted && request.current === controller) setCollectionReport(result);
      } else {
        const result = await inspectComposedRdfBundleInWorker(bytes, { ...(receiptSha256 ? { receiptSha256 } : {}), ...(bundleSha256 ? { bundleSha256 } : {}) }, controller.signal);
        if (!controller.signal.aborted && request.current === controller) setReport(result);
      }
    } catch (failure) {
      if (!controller.signal.aborted && request.current === controller) {
        const code = failure instanceof Error && ['bundle-limit', 'bundle-format', 'bundle-integrity', 'bundle-pin', 'bundle-contract'].includes(failure.message) ? failure.message : 'bundle-unavailable';
        setError(collectionMode && code === 'bundle-limit' ? 'collection.error' : ('bundle.error.' + code) as TranslationKey);
      }
    } finally { if (request.current === controller) { request.current = null; activity.onRequestChange(false); } }
  };
  const cancel = () => { request.current?.abort(); request.current = null; activity.onRequestChange(false); clear(); };
  return <section className="glassPanel" id="rdf-package-inspector" aria-labelledby="rdf-package-title">
    <h2 id="rdf-package-title">{t('bundle.title')}</h2>
    <label><input type="checkbox" checked={collectionMode} disabled={disabled || activity.busy} onChange={event => { setCollectionMode(event.target.checked); clear(); }} />{t('collection.inspectMode')}</label>
    <p>{t(collectionMode ? 'collection.inspectScope' : 'bundle.scope')}</p>
    <label htmlFor="rdf-package-file">{t('bundle.file')}</label>
    <input id="rdf-package-file" type="file" accept=".zip,application/zip" disabled={disabled || activity.busy} onChange={event => { setFile(event.target.files?.[0] ?? null); clear(); }} />
    <details><summary>{t('bundle.pins')}</summary><p id="rdf-package-pin-help">{t('bundle.pinHelp')}</p>
      <label htmlFor="rdf-package-receipt">{t('bundle.receiptPin')}</label>
      <input id="rdf-package-receipt" value={receiptPin} maxLength={64} autoComplete="off" spellCheck={false} aria-describedby="rdf-package-pin-help" disabled={collectionMode || disabled || activity.busy} onChange={event => { setReceiptPin(event.target.value); clear(); }} />
      <label htmlFor="rdf-package-sha">{t('bundle.zipPin')}</label>
      <input id="rdf-package-sha" value={zipPin} maxLength={64} autoComplete="off" spellCheck={false} aria-describedby="rdf-package-pin-help" disabled={disabled || activity.busy} onChange={event => { setZipPin(event.target.value); clear(); }} />
    </details>
    <button type="button" className="secondaryAction" disabled={!file || disabled || activity.busy} onClick={() => void inspect()}>{t('bundle.inspect')}</button>
    {activity.busy && <><button type="button" className="ghostAction" onClick={cancel}>{t('bundle.cancel')}</button><p role="status">{t('bundle.busy')}</p></>}
    {error && <p role="alert">{t(error)}</p>}
    <p>{t('bundle.limits')}</p>
    {collectionReport && <>
      <p role="status">{t('collection.verified')}</p><p>{t('collection.count')}: {collectionReport.members.length}</p>
      <p>{t('bundle.anchor')}: <code>{'jobId' in collectionReport ? collectionReport.jobId : collectionReport.jobIds.join(', ')}</code><br />ZIP SHA-256: <code>{collectionReport.collectionSha256}</code> · {collectionReport.bytes} bytes</p>
      <p>{t('bundle.zipCompared')}: {t(collectionReport.verification.expectedCollection === 'matched' ? 'bundle.matched' : 'bundle.notProvided')}</p>
      <p>{t('collection.alternatives')}</p>
      <ol>{collectionReport.members.map(member => <li key={member.jobId + '/' + member.entry.revision}>{t('bundle.anchor')}: <code>{member.jobId}</code><br /><code>{member.entry.revision}</code><br />
        {member.entry.actor} · {member.entry.createdAt}<br />{member.entry.jobIds.join(', ')}<br />
        {t(member.entry.policy.closedLocalTargets ? 'composed.closureHistorical' : 'composed.closureOptional')}<br />
        {t('composed.receiptChecksum')}: <code>{member.entry.receiptSha256}</code></li>)}</ol>
      <button type="button" className="secondaryAction" disabled={disabled || activity.busy} onClick={() => saveArchivalBytes(new TextEncoder().encode(JSON.stringify(collectionReport, null, 2) + '\n'),
        'sodpub-collection-inspection-' + collectionReport.collectionSha256.slice(0, 12) + '.json', 'application/json')}>{t('bundle.saveReport')}</button>
    </>}
    {report && <>
      <p role="status">{t('bundle.success')}</p>
      <dl>
        <dt>{t('bundle.anchor')}</dt><dd><code>{report.jobId}</code></dd>
        <dt>{t('bundle.jobs')}</dt><dd>{report.entry.jobIds.join(', ')}</dd>
        <dt>{t('bundle.revision')}</dt><dd><code>{report.entry.revision}</code></dd>
        <dt>{t('bundle.producer')}</dt><dd>{report.entry.actor} · <time dateTime={report.entry.createdAt}>{report.entry.createdAt}</time><p>{t(report.entry.identity === 'authenticated' ? 'bundle.identityAuthenticated' : 'bundle.identityAsserted')}</p></dd>
        <dt>{t('composed.closedLocalTargets')}</dt><dd>{t(report.entry.policy.closedLocalTargets ? 'composed.closureHistorical' : 'composed.closureOptional')}</dd>
        <dt>ZIP SHA-256</dt><dd><code>{report.bundleSha256}</code> · {report.bytes} bytes</dd>
        <dt>{t('bundle.receiptCompared')}</dt><dd>{t(report.verification.expectedReceipt === 'matched' ? 'bundle.matched' : 'bundle.notProvided')}</dd>
        <dt>{t('bundle.zipCompared')}</dt><dd>{t(report.verification.expectedBundle === 'matched' ? 'bundle.matched' : 'bundle.notProvided')}</dd>
      </dl>
      <h3>{t('bundle.files')}</h3><ul>{report.files.map(item => <li key={item.path}><code>{item.path}</code> · {item.bytes} bytes · {item.mediaType}<br /><code>{item.sha256}</code></li>)}</ul>
      <button type="button" className="secondaryAction" disabled={disabled || activity.busy} onClick={() => saveArchivalBytes(new TextEncoder().encode(JSON.stringify(report, null, 2) + '\n'), `sodpub-composition-inspection-${report.entry.revision.slice(0, 12)}.json`, 'application/json')}>{t('bundle.saveReport')}</button>
    </>}
    {children && <details className="multiAnchorCollectionTools"><summary>{t('multiCollection.title')}</summary>{children}</details>}
    {retainedCollections && <details className="retainedCollectionTools"><summary>{t('retainedCollection.library')}</summary>{retainedCollections}</details>}
  </section>;
}
