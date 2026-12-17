import { PUBLICATION_HANDOFF_LIMITS, isPublicationHandoff, publicationHandoffContent, publicationPayloadContent,
  type PublicationHandoff } from '../../../../packages/core/src/publicationHandoff.js';
import type { TFunction, TranslationKey } from '../i18n.js';
import { digestArchivalBytes } from './archivalDownload.js';

export const publicationHandoffReasonKey = (code: string) => ('delivery.reason.' + (
  code.includes('signoff') || code.includes('rationale') || code.includes('reviewer') ? 'approval'
    : code === 'distribution-metadata-url-mismatch' ? 'url' : code.includes('metadata') || code.includes('distribution-rdf-mismatch') ? 'metadata'
    : code.startsWith('piveau-managed-distribution-') ? 'managed' : code.startsWith('ckan-') || code.startsWith('piveau-') ? 'profile'
    : code.startsWith('distribution-') ? 'hosting' : code.startsWith('publisher-') ? 'unavailable' : 'inspect')) as TranslationKey;

const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, character => entities[character]!);
const encode = (value: string) => new TextEncoder().encode(value);

/** Pure artifact construction from an already checked observation: no API, portal, clock or source-file read. */
export async function createPublicationHandoffReport(observation: PublicationHandoff, t: TFunction, language: 'de' | 'en', signal: AbortSignal) {
  signal.throwIfAborted();
  const serialized = JSON.stringify(observation);
  if (encode(serialized).length > PUBLICATION_HANDOFF_LIMITS.responseBytes) throw new Error('handoff-report-too-large');
  const report: unknown = JSON.parse(serialized);
  if (!isPublicationHandoff(report)
    || await digestArchivalBytes(encode(publicationHandoffContent(report))) !== report.revision
    || report.source && await digestArchivalBytes(encode(publicationPayloadContent(report.source))) !== report.source.sha256) throw new Error('handoff-report-invalid');
  const text = (key: string) => t(('delivery.' + key) as TranslationKey);
  const p = (value: string) => '<p>' + escape(value) + '</p>';
  const row = (name: string, value: unknown, code = false) => '<dt>' + escape(name) + '</dt><dd>' + (code ? '<code>' : '')
    + escape(value ?? text('reportNone')) + (code ? '</code>' : '') + '</dd>';
  const reasons = (codes: string[]) => codes.length ? '<ul>' + [...new Set(codes.map(code => t(publicationHandoffReasonKey(code))))]
    .map(value => '<li>' + escape(value) + '</li>').join('') + '</ul><ul class="diagnostics">'
    + codes.map(code => '<li><code>' + escape(code) + '</code></li>').join('') + '</ul>' : '';
  // Match the existing JSON download serialization, without a terminal newline or a second read.
  const json = JSON.stringify(report, null, 2), jsonSha256 = await digestArchivalBytes(encode(json));
  const tracks = report.tracks.map(track => {
    const effectiveState = report.state === 'pending' || track.id !== 'distribution' && report.configuration.state !== 'matched' ? 'unknown' : track.state;
    return '<section><h2>' + escape(text(track.id)) + '</h2>' + p(text('track.' + effectiveState))
      + p(text(track.id === 'distribution' ? 'hostingScope' : track.id === 'ckan' ? 'ckanScope' : 'piveauScope')) + '<dl>'
      + row(text('reportPreviewRevision'), track.previewRevision, true)
      + (track.destination ? row(text('profile'), track.destination.binding?.label ?? text('environment'))
        + (track.destination.binding ? row(text('reportProfileId'), track.destination.binding.profileId, true)
          + row(text('reportProfileHash'), track.destination.binding.configurationSha256, true) : '')
        + row(text('target'), track.destination.target, true) + row(text('catalogue'), track.destination.catalogue) : '')
      + row(text('url'), track.publicUrl, true) + '</dl>' + reasons(track.reasons) + '</section>';
  }).join('');
  const operations = report.operations.items.map(operation => '<article><h3>' + escape(text(operation.target)) + '</h3><dl>'
    + row(t('operations.title'), operation.operationId, true) + row(text('reportCreated'), operation.createdAt)
    + row(text('reportUpdated'), operation.updatedAt) + row(text('reportAttempt'), operation.attemptId, true)
    + row(text('reportEffects'), operation.effects, true) + '</dl>' + p(text('phase.' + operation.phase))
    + p(text('outcome.' + (operation.outcome ?? 'none'))) + p(text('preview.' + operation.previewRelation))
    + (operation.inspectionRequired ? p(text('inspection')) : '')
    + (operation.publicVerification ? p(text('public.' + operation.publicVerification)) : '')
    + (operation.publicCsvSha256 ? '<dl>' + row('CSV SHA-256', operation.publicCsvSha256, true) + row('CSV bytes', operation.publicCsvBytes) + '</dl>' : '')
    + (operation.publicRdf ? '<dl>' + row(t('rdfDistribution.title'), operation.publicRdf.selection.exportRevision, true)
      + row('Turtle SHA-256', operation.publicRdf.sha256, true) + row('Turtle bytes', operation.publicRdf.bytes) + '</dl>' : '') + '</article>').join('');
  const source = report.source;
  const sourceSection = '<section><h2>' + escape(text('source')) + '</h2>' + p(text('sourceScope'))
    + (source ? '<dl>' + row(text('reportPayloadHash'), source.sha256, true) + row('bytes', source.bytes) + '</dl><table><thead><tr><th scope="col">'
      + escape(text('reportFile')) + '</th><th scope="col">bytes</th><th scope="col">SHA-256</th></tr></thead><tbody>'
      + source.files.map(file => '<tr><td><code>' + escape(file.path) + '</code></td><td>' + escape(file.bytes) + '</td><td><code>' + escape(file.sha256) + '</code></td></tr>').join('')
      + '</tbody></table>' + (source.unavailable.length ? '<h3>' + escape(text('unavailable')) + '</h3><ul>' + source.unavailable.map(file => '<li><code>' + escape(file) + '</code></li>').join('') + '</ul>' : '')
      + (source.notRead.length ? '<h3>' + escape(text('notRead')) + '</h3><ul>' + source.notRead.map(file => '<li><code>' + escape(file) + '</code></li>').join('') + '</ul>' : '') : p(text('notRead'))) + '</section>';
  const html = '<!doctype html>\n<html lang="' + (language === 'de' ? 'de' : 'en') + '"><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer">'
    + '<meta http-equiv="Content-Security-Policy" content="default-src &#39;none&#39;; style-src &#39;unsafe-inline&#39;; base-uri &#39;none&#39;; form-action &#39;none&#39;">'
    + '<title>SODPUB — ' + escape(text('reportTitle')) + '</title><style>'
    + 'body{max-width:70rem;margin:2rem auto;padding:0 1rem;color:#172033;background:#fff;font:16px/1.5 system-ui,sans-serif}'
    + 'h1,h2,h3{line-height:1.25}section{margin:2rem 0}article{border-top:1px solid #cbd5e1;padding:1rem 0}'
    + 'dl{display:grid;grid-template-columns:minmax(9rem,1fr) minmax(0,3fr);gap:.4rem 1rem}dt{font-weight:600}dd{margin:0}'
    + 'code,pre{font:13px/1.5 ui-monospace,monospace;overflow-wrap:anywhere;white-space:pre-wrap}table{border-collapse:collapse;width:100%;table-layout:fixed}'
    + 'th,td{text-align:left;vertical-align:top;border:1px solid #cbd5e1;padding:.5rem;overflow-wrap:anywhere}th:nth-child(2){width:5rem}'
    + '.diagnostics{font-size:.85rem}pre{border:1px solid #cbd5e1;padding:1rem}@media(max-width:40rem){dl{display:block}dd{margin:0 0 .7rem}}'
    + '@media print{body{max-width:none;margin:0;padding:0;font-size:10pt}h2,h3{break-after:avoid}tr{break-inside:avoid}pre{font-size:8pt}}@page{margin:15mm}'
    + '</style></head><body><header><h1>SODPUB — ' + escape(text('reportTitle')) + '</h1>' + p(text('reportScope')) + p(text('scope'))
    + '<dl>' + row(text('reportJob'), report.jobId, true) + row(text('observed'), report.observedAt)
    + row(text('reportRevision'), report.revision, true) + '</dl>' + p(text('state.' + report.state)) + p(text('reportPrint')) + '</header>'
    + reasons(report.reasons) + '<section><h2>' + escape(text('configuration')) + '</h2>' + p(text('configuration.' + report.configuration.state))
    + '<dl>' + row(text('reportSelection'), report.configuration.selectionRevision, true) + row(text('reportCatalog'), report.configuration.catalogRevision, true) + '</dl></section>'
    + tracks + '<section><h2>' + escape(text('history')) + '</h2>' + p(text('historyScope')) + '<dl>'
    + row(text('reportQueueState'), report.operations.state, true) + row(text('reportQueueObserved'), report.operations.observedAt)
    + row(text('reportAccepting'), report.operations.accepting === null ? null : text(report.operations.accepting ? 'reportYes' : 'reportNo'))
    + row(text('reportPending'), report.operations.pending) + row(text('reportDependencies'), report.operations.dependencies) + '</dl>'
    + (operations || p(text(report.operations.state === 'available' ? 'noHistory' : 'failed'))) + '</section>' + sourceSection
    + '<section><h2>' + escape(text('reportJson')) + '</h2><dl>' + row(text('reportJsonHash'), jsonSha256, true) + '</dl><pre>' + escape(json) + '</pre></section></body></html>\n';
  const bytes = encode(html); if (bytes.length > 2 * 1024 * 1024) throw new Error('handoff-report-too-large');
  const sha256 = await digestArchivalBytes(bytes); signal.throwIfAborted();
  return { bytes, sha256, jsonSha256, filename: `sodpub-publication-handoff-${report.jobId}-${sha256}.html` };
}
