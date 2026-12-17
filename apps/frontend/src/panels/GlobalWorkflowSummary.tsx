import type { PublicationWorkflowDestination, PublicationWorkflowObservation } from '../../../../packages/core/src/publicationWorkflow.js';
import type { TFunction, TranslationKey } from '../i18n.js';
import WorkflowIssues from './WorkflowIssues.js';

/** Local evidence only. Opening a step never applies inputs, records approval or contacts a portal. */
export default function GlobalWorkflowSummary({ data, busy, onOpen, t }: {
  data: PublicationWorkflowObservation; busy: boolean; onOpen: (destination: PublicationWorkflowDestination) => void; t: TFunction;
}) {
  const label = (key: string) => t(key as TranslationKey);
  const canOpen = (destination: PublicationWorkflowDestination) => !busy
    && (data.jobStatus === 'completed' || destination === 'execution' || destination === 'review');
  return <section className="globalWorkflowSummary" aria-label={t('draftSearch.workflow.title')}>
    <p className="globalWorkflowNext">
      {data.next ? <button type="button" className="secondaryAction" disabled={!canOpen(data.next)} onClick={() => onOpen(data.next!)}>
        {t('workflow.next')}: {label('workflow.destination.' + data.next)}
      </button> : <span>{t('draftSearch.workflow.noNext')}</span>}
      <small>{t('workflow.observed')}: <time dateTime={data.observedAt}>{new Date(data.observedAt).toLocaleString()}</time></small>
    </p>
    <details className="globalWorkflowSteps">
      <summary>{t('draftSearch.workflow.steps')}</summary>
      <ol>{data.stages.map(stage => <li key={stage.id} data-state={stage.status}>
        <div><strong>{label('workflow.' + stage.id)}</strong><span>{label('workflow.status.' + stage.status)}</span></div>
        <button type="button" className="ghostAction" disabled={!canOpen(stage.destination)} onClick={() => onOpen(stage.destination)}>
          {t('workflow.open')}: {label('workflow.destination.' + stage.destination)}
        </button>
        <WorkflowIssues reasons={stage.reasons} destination={stage.destination} t={t} onNavigate={onOpen} disabled={busy} canNavigate={canOpen} />
        {stage.evidence.length > 0 && <details className="globalWorkflowEvidence">
          <summary>{t('workflow.evidence')}</summary>
          <ul>{stage.evidence.map((file, index) => <li key={index}><code>{file}</code></li>)}</ul>
        </details>}
      </li>)}</ol>
      <p className="muted">{t('draftSearch.workflow.portalScope')}</p>
      <div className="globalWorkflowTargets">{data.targets.map(target => <article key={target.id} data-state={target.status}>
        <strong>{target.id === 'ckan' ? 'CKAN' : 'piveau'}</strong>
        <span>{label('workflow.target.' + target.status)}</span>
        {target.operation?.inspectionRequired && <p role="status">{t('draftSearch.workflow.inspect')}</p>}
        <button type="button" className="ghostAction" disabled={!canOpen(target.id)} onClick={() => onOpen(target.id)}>
          {label('workflow.destination.' + target.id)}
        </button>
        <WorkflowIssues reasons={target.reasons} destination={target.id} t={t} onNavigate={onOpen} disabled={busy} canNavigate={canOpen} />
      </article>)}</div>
    </details>
  </section>;
}
