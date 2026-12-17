import type { TFunction, TranslationKey } from '../i18n.js';
import type { InsightResourceState } from './insightResources.js';

export type InsightReadRow = { label: string; state: InsightResourceState };
export default function InsightReadStatus({ rows, blocked, onRefresh, t }: { rows: InsightReadRow[]; blocked: boolean; onRefresh: () => void; t: TFunction }) {
  const selected = rows.filter(r => r.state.status !== 'idle'); if (!selected.length) return null;
  const pending = selected.filter(r => r.state.status === 'queued' || r.state.status === 'loading').length;
  const ready = selected.filter(r => r.state.status === 'ready').length;
  const failures = selected.length - ready - pending;
  const label = (key: string) => t(('insightReads.' + key) as TranslationKey);
  return <section className="insightReadStatus" aria-label={label('title')}>
    <div className="sectionHeader"><h3>{label('title')}</h3><button type="button" className="secondaryAction" disabled={blocked || pending > 0} onClick={onRefresh}>{label('refresh')}</button></div>
    <p role="status">{label('loaded')}: {ready} / {selected.length}{pending > 0 && <> · {label('pending')}: {pending}</>}{failures > 0 && <> · {label('unavailable')}: {failures}</>}</p>
    <p className="muted">{label('scope')}</p>
    {blocked && <p>{label('blocked')}</p>}
    <details><summary>{label('details')}</summary><ul>{selected.map(row => <li key={row.label}><strong>{row.label}</strong>: {label('status.' + row.state.status)}
      {row.state.observedAt && <> · <time dateTime={row.state.observedAt}>{new Date(row.state.observedAt).toLocaleString()}</time></>}
    </li>)}</ul></details>
  </section>;
}
