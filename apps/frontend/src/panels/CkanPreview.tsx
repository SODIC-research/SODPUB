import { useEffect, useId, useState } from 'react';
import { dataThemeCode } from '../../../../packages/core/src/dataThemes.js';
import type { TFunction } from '../i18n.js';
import CkanHistory from './CkanHistory.js';
import CkanPublication from './CkanPublication.js';
import CkanStatus from './CkanStatus.js';
import { isPortalTargetBinding, type PortalTargetBinding } from '../../../../packages/core/src/portalTargets.js';
import { isMetadataDistributionLinks, type MetadataDistributionLink } from '../../../../packages/core/src/metadataDistributions.js';
import type { PublicationWorkflowDestination } from '../../../../packages/core/src/publicationWorkflow.js';
import WorkflowIssues from './WorkflowIssues.js';

export type Preview = {
  schemaVersion: 'sodpub-ckan-preview-3'; revision: string; sourceDraftSha256: string;
  target: string | null; configured: boolean; readyForPublication: boolean; blockingReasons: string[];
  portalTarget?: PortalTargetBinding;
  package: {
    name: string; title: string; notes: string; owner_org: string | null; license_id: string;
    url: string; maintainer: string; maintainer_email: string;
    tags: Array<{ name: string }>; extras: Array<{ key: string; value: string }>;
  };
  resources: Array<{ name: string; localPath: string; format: string; bytes: number; sha256: string }>;
  linkResources: MetadataDistributionLink[];
};
type Props = { jobBase: string; headers: Record<string, string>; revision: number; hasUnsavedChanges: boolean; t: TFunction; busy: boolean; onBusyChange: (value: boolean) => void; onChanged: () => void; onDirtyChange: (value: boolean) => void; onNavigate?: (destination: PublicationWorkflowDestination) => void };
type TextKey = Parameters<TFunction>[0];

const fileLabels: Record<string, TextKey> = {
  'improved/dataset_improved.csv': 'ckan.file.csv', 'metadata/csvw-metadata.json': 'ckan.file.csvw',
  'metadata/dcat.ttl': 'ckan.file.dcat', 'metadata/dcat-ap-de.ttl': 'ckan.file.dcatde',
  'provenance/prov-o.ttl': 'ckan.file.prov', 'report/report.html': 'ckan.file.report'
};
const stringList = (value: string) => {
  try { const parsed: unknown = JSON.parse(value); return Array.isArray(parsed) && parsed.every((item) => typeof item === 'string') ? parsed as string[] : [value]; }
  catch { return value ? [value] : []; }
};
// Do not render an approval from an incompatible or incomplete API response.
function isPreview(value: unknown): value is Preview {
  if (!value || typeof value !== 'object') return false;
  const p = value as Preview;
  return p.schemaVersion === 'sodpub-ckan-preview-3' && isMetadataDistributionLinks(p.linkResources) && (p.portalTarget === undefined || isPortalTargetBinding(p.portalTarget)) && typeof p.revision === 'string' && typeof p.sourceDraftSha256 === 'string'
    && (p.target === null || typeof p.target === 'string') && typeof p.configured === 'boolean' && typeof p.readyForPublication === 'boolean'
    && Array.isArray(p.blockingReasons) && p.blockingReasons.every((item) => typeof item === 'string')
    && !!p.package && ['name', 'title', 'notes', 'license_id', 'url', 'maintainer', 'maintainer_email'].every((key) => typeof p.package[key as keyof Preview['package']] === 'string')
    && (p.package.owner_org === null || typeof p.package.owner_org === 'string')
    && Array.isArray(p.package.tags) && p.package.tags.every((item) => item && typeof item.name === 'string')
    && Array.isArray(p.package.extras) && p.package.extras.every((item) => item && typeof item.key === 'string' && typeof item.value === 'string')
    && Array.isArray(p.resources) && p.resources.length > 0 && p.resources.every((item) => item && typeof item.name === 'string'
      && typeof item.localPath === 'string' && typeof item.format === 'string' && typeof item.sha256 === 'string' && Number.isSafeInteger(item.bytes) && item.bytes >= 0);
}

export default function CkanPreview({ jobBase, headers, revision, hasUnsavedChanges, t, busy, onBusyChange, onChanged, onDirtyChange, onNavigate }: Props) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [reload, setReload] = useState(0);
  const [result, setResult] = useState<{ key: string; preview?: Preview; loadedAt?: string; error?: TextKey } | null>(null);
  const headersKey = JSON.stringify(headers);
  const key = JSON.stringify([jobBase, headersKey, revision, reload]);
  useEffect(() => {
    setResult(null);
    if (!open || hasUnsavedChanges) return;
    const controller = new AbortController();
    const load = async () => {
      try {
        const response = await fetch(jobBase + '/ckan/preview', { headers: JSON.parse(headersKey), signal: controller.signal, cache: 'no-store' });
        if (!response.ok) {
          if (!controller.signal.aborted) setResult({ key, error: response.status === 401 || response.status === 403 ? 'ckan.forbidden' : 'ckan.error' });
          return;
        }
        const preview: unknown = await response.json();
        if (!isPreview(preview)) throw new Error('Invalid CKAN preview');
        if (!controller.signal.aborted) setResult({ key, preview, loadedAt: new Date().toISOString() });
      } catch { if (!controller.signal.aborted) setResult({ key, error: 'ckan.error' }); }
    };
    void load();
    return () => controller.abort();
  }, [jobBase, headersKey, key, open, hasUnsavedChanges]);
  const current = open && !hasUnsavedChanges && result?.key === key ? result : null;
  const preview = current?.preview;
  const ready = preview?.configured && preview.readyForPublication && preview.blockingReasons.length === 0;
  const extra = (name: string) => preview?.package.extras.find((item) => item.key === 'sodpub_' + name)?.value ?? '';
  const field = (label: TextKey, value: string | null) => <div key={label}><dt>{t(label)}</dt><dd>{value || t('ckan.empty')}</dd></div>;
  return <article className="insightCard publicationEditor ckanPreview" aria-label={t('ckan.heading')}>
    <h3>{t('ckan.heading')}</h3><p className="muted">{t('ckan.scope')}</p>
    {hasUnsavedChanges && <p role="status">{t('ckan.dirty')}</p>}
    <div className="publicationActions">
      <button type="button" className="secondaryAction" disabled={hasUnsavedChanges} aria-expanded={open} aria-controls={id}
        onClick={() => { setOpen(true); setReload((value) => value + 1); }}>{t(open ? 'ckan.reload' : 'ckan.load')}</button>
      {open && <button type="button" className="ghostAction" onClick={() => setOpen(false)}>{t('ckan.close')}</button>}
    </div>
    <CkanHistory key={jobBase} jobBase={jobBase} headers={headers} refresh={revision} t={t} />
    <CkanStatus key={'status-' + jobBase} jobBase={jobBase} headers={headers} revision={revision} dirty={hasUnsavedChanges} busy={busy} t={t} />
    <div id={id} hidden={!open}>
      {open && !hasUnsavedChanges && !current && <p role="status">{t('ckan.loading')}</p>}
      {current?.error && <p role="alert">{t(current.error)}</p>}
      {preview && <>
        <p role="status" className={`statusPill ${ready ? 'success' : 'warning'}`}>{t(ready ? 'ckan.ready' : 'ckan.blocked')}</p>
        <p className="muted">{t('ckan.snapshot')}</p>
        {preview.portalTarget && <p>{t('portalTargets.binding')}: {preview.portalTarget.label} · <code>{preview.portalTarget.profileId}</code></p>}
        <p className="muted">{t('ckan.loaded')}: <time dateTime={current.loadedAt}>{new Date(current.loadedAt!).toLocaleString()}</time></p>
        {preview.blockingReasons.length > 0 && <section aria-label={t('ckan.blockers')}>
          <h4>{t('ckan.blockers')}</h4><WorkflowIssues reasons={preview.blockingReasons} destination="ckan" t={t} onNavigate={onNavigate} disabled={busy} />
        </section>}
        <section aria-label={t('ckan.fields')}><h4>{t('ckan.fields')}</h4><dl className="ckanPreviewFields">
          {field('ckan.target', preview.target)}{field('ckan.organization', preview.package.owner_org)}
          {field('publication.field.title', preview.package.title)}{field('publication.field.description', preview.package.notes)}
          {field('publication.field.publisher', extra('publisher'))}{field('publication.field.license', extra('license_uri'))}
          {field('ckan.licenseId', preview.package.license_id)}{field('ckan.keywords', stringList(extra('keywords')).join(', '))}
          {field('ckan.tags', preview.package.tags.map((tag) => tag.name).join(', '))}
          {field('publication.field.themes', stringList(extra('themes')).map((theme) => { const code = dataThemeCode(theme); return code ? t(`publication.theme.${code}`) : theme; }).join(', '))}
          {field('publication.field.landingPage', preview.package.url)}{field('publication.field.distributionUrl', extra('distribution_url'))}
          {field('publication.field.contactPoint', preview.package.maintainer)}{field('publication.field.contactEmail', preview.package.maintainer_email)}
          {field('publication.field.contactUrl', extra('contact_url'))}{field('publication.field.contactTelephone', extra('contact_telephone'))}
          {field('publication.field.temporalStart', extra('temporal_start'))}{field('publication.field.temporalEnd', extra('temporal_end'))}
          {field('publication.field.temporalCoverage', extra('temporal_coverage'))}{field('publication.field.spatialCoverage', extra('spatial_coverage'))}
        </dl></section>
        <section aria-label={t('ckan.resources')}><h4>{t('ckan.resources')}</h4><ul className="ckanPreviewFiles">
          {preview.resources.map((resource) => <li key={resource.localPath}>
            <strong>{Object.hasOwn(fileLabels, resource.localPath) ? t(fileLabels[resource.localPath]) : resource.name}</strong>
            <span>{resource.format} · {resource.bytes.toLocaleString()} {t('ckan.bytes')}</span><code>{resource.localPath}</code>
          </li>)}
        </ul></section>
        {preview.linkResources.length > 0 && <section><h4>{t('metadataDistributions.links')}</h4><p>{t('metadataDistributions.scope')}</p><ul>
          {preview.linkResources.map(link => <li key={link.distributionId}><strong>{link.name}</strong> · {link.mimetype}<p><code>{link.url}</code></p></li>)}
        </ul><p>{t('metadataDistributions.retention')}</p></section>}
        <details><summary>{t('ckan.evidence')}</summary><pre className="jsonPreview">{JSON.stringify(preview, null, 2)}</pre></details>
      </>}
      <CkanPublication jobBase={jobBase} preview={preview ?? null} headers={headers} disabled={busy || hasUnsavedChanges || !ready} t={t}
        onBusyChange={onBusyChange} onChanged={onChanged} onDirtyChange={onDirtyChange} />
    </div>
  </article>;
}
