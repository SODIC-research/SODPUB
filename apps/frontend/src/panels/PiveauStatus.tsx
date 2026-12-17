import { useEffect, useRef, useState } from 'react';
import type { TFunction } from '../i18n.js';
import type { checkPiveauStatus } from '../../../../services/api/src/piveauStatus.js';
import { isPortalTargetBinding } from '../../../../packages/core/src/portalTargets.js';

type Result = Awaited<ReturnType<typeof checkPiveauStatus>>;
function valid(value: unknown): value is Result {
  if (!value || typeof value !== 'object') return false;
  const r = value as Result;
  return r.schemaVersion === 'sodpub-piveau-status-1' && (r.portalTarget === undefined || isPortalTargetBinding(r.portalTarget)) && r.indexing === 'not-checked'
    && ['available', 'not-found', 'unauthorized', 'unavailable', 'invalid-response'].includes(r.status)
    && [r.target, r.catalogue, r.originalId, r.checkedAt].every(v => typeof v === 'string')
    && (r.comparison == null || (typeof r.comparison.localSha256 === 'string' && Array.isArray(r.comparison.fields)
      && r.comparison.fields.length === 6 && r.comparison.fields.every(f => f && ['title', 'description', 'license', 'accessURL', 'downloadURL', 'distributions'].includes(f.field)
        && typeof f.equal === 'boolean' && [f.local, f.remote].every(values => Array.isArray(values) && values.length <= 100 && values.every(v => typeof v === 'string')))))
    && Number.isFinite(Date.parse(r.checkedAt))
    && (r.httpStatus === null || (Number.isInteger(r.httpStatus) && r.httpStatus >= 100 && r.httpStatus <= 599));
}
export default function PiveauStatus({ jobBase, headers, revision, dirty, t }: { jobBase: string; headers: Record<string, string>; revision: number; dirty: boolean; t: TFunction }) {
  const [state, setState] = useState<{ key: string; result?: Result; error?: boolean; busy?: boolean } | null>(null);
  const controller = useRef<AbortController | null>(null);
  const key = JSON.stringify([jobBase, headers, revision, dirty]);
  useEffect(() => () => { controller.current?.abort(); controller.current = null; }, [key]);
  const check = async () => {
    if (controller.current) return;
    const request = new AbortController(); controller.current = request;
    setState({ key, busy: true });
    try {
      const response = await fetch(jobBase + '/piveau/status', { headers, signal: request.signal, cache: 'no-store' });
      if (!response.ok) throw new Error();
      const result: unknown = await response.json(); if (!valid(result)) throw new Error();
      if (!request.signal.aborted) setState({ key, result });
    } catch { if (!request.signal.aborted) setState({ key, error: true }); }
    finally { if (controller.current === request) controller.current = null; }
  };
  const current = state?.key === key ? state : null;
  return <section aria-label={t('piveau.status.heading')}>
    <h4>{t('piveau.status.heading')}</h4><p>{t('piveau.status.scope')}</p>
    <button type="button" className="secondaryAction" disabled={current?.busy} onClick={() => void check()}>{t(current?.busy ? 'piveau.status.loading' : 'piveau.status.check')}</button>
    {current?.error && <p role="alert">{t('piveau.error')}</p>}
    {current?.result && <>
      {current.result.portalTarget && <p>{t('portalTargets.binding')}: {current.result.portalTarget.label} · <code>{current.result.portalTarget.profileId}</code></p>}
      <p>{t('piveau.compare.scope')}</p>
      {dirty && <p>{t('ckan.dirty')}</p>}
      {current.result.comparison ? <>
        <p>SHA-256: <code>{current.result.comparison.localSha256}</code></p>
        <table><thead><tr><th>{t('piveau.compare.field')}</th><th>{t('piveau.compare.local')}</th><th>{t('piveau.compare.remote')}</th><th>{t('piveau.compare.result')}</th></tr></thead>
          <tbody>{current.result.comparison.fields.map(f => <tr key={f.field}><th scope="row">{fieldLabel(f.field, t)}</th>
            {[f.local, f.remote].map((values, i) => <td key={i}>{values.length ? values.map((v, index) => f.field === 'distributions'
              ? <DistributionValue key={index} value={v} number={index + 1} t={t} /> : <p key={index}>{display(v)}</p>) : t('piveau.compare.empty')}</td>)}
            <td>{t(f.equal ? 'piveau.compare.equal' : !f.local.length ? 'piveau.compare.onlyRemote' : !f.remote.length ? 'piveau.compare.onlyLocal' : 'piveau.compare.changed')}</td></tr>)}</tbody></table>
      </> : <p>{t('piveau.compare.unavailable')}</p>}
      <p role="status">{t(`piveau.status.${current.result.status}`)}</p>
      <p>{t('piveau.status.checked')}: <time dateTime={current.result.checkedAt}>{new Date(current.result.checkedAt).toLocaleString()}</time></p>
      <dl><dt>{t('piveau.target')}</dt><dd>{current.result.target}</dd><dt>{t('piveau.catalogue')}</dt><dd>{current.result.catalogue}</dd>
        <dt>{t('piveau.identity')}</dt><dd>{current.result.originalId}</dd><dt>HTTP</dt><dd>{current.result.httpStatus ?? '—'}</dd></dl>
    </>}
  </section>;
}

function display(value: string): string {
  try { const parts = JSON.parse(value); if (!Array.isArray(parts)) return Object.entries(parts).map(([field, values]) => field + ': ' + (values as string[]).map(display).join(', ')).join(' | '); return parts[1] + (parts[2] ? ' @' + parts[2] : '') + (parts[3] ? ' (' + parts[3] + ')' : ''); } catch { return value; }
}

const labels = {
  title: 'piveau.compare.title', description: 'piveau.compare.description', license: 'piveau.compare.license',
  format: 'piveau.compare.format', mediaType: 'piveau.compare.mediaType', accessURL: 'piveau.compare.accessURL',
  downloadURL: 'piveau.compare.downloadURL', distributions: 'piveau.compare.distributions'
} as const;
function fieldLabel(field: string, t: TFunction) {
  return Object.hasOwn(labels, field) ? t(labels[field as keyof typeof labels]) : field;
}
function DistributionValue({ value, number, t }: { value: string; number: number; t: TFunction }) {
  try {
    const properties: unknown = JSON.parse(value);
    if (!properties || typeof properties !== 'object' || Array.isArray(properties)) throw new Error();
    const entries = Object.entries(properties);
    if (!entries.every(([key, values]) => Object.hasOwn(labels, key) && Array.isArray(values) && values.every(v => typeof v === 'string'))) throw new Error();
    return <details><summary>{t('piveau.compare.distribution')} {number}</summary>
      <p>{t('piveau.compare.order')}</p>
      <dl>{entries.map(([key, values]) => <div key={key}><dt>{fieldLabel(key, t)}</dt>
        <dd>{values.length ? values.map((v: string, i: number) => <p key={i}>{display(v)}</p>) : t('piveau.compare.empty')}</dd></div>)}</dl>
    </details>;
  } catch { return <p>{t('piveau.compare.unavailable')}</p>; }
}
