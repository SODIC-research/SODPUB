import { normalizeSharedChildIdentity, SHARED_CHILD_IDENTITY_VERSION, type SharedChildIdentity } from '../../../../packages/core/src/sharedChildIdentityProtocol.js';
import type { SharedNestedResourceDefinition } from '../../../../packages/core/src/sharedChildDefinition.js';
import type { planSharedChildIdentity } from '../../../../packages/core/src/sharedChildIdentity.js';
import type { TFunction } from '../i18n.js';

export function ChildIdentitySummary({ definition, t }: { definition: SharedNestedResourceDefinition; t: TFunction }) {
  return <p>{t('nested.own.mode')}: <strong>{t(definition.identity ? 'nested.own.explicit' : 'nested.own.inherit')}</strong>
    {definition.identity && <> · {t('nested.own.columns')}: {definition.identity.columnIndices.map(index => index < 0 ? '—' : index + 1).join(' / ')}</>}</p>;
}
export function ChildIdentityRule({ identity, columns, onChange, t }: { identity?: SharedChildIdentity; columns: { columnIndex: number; name: string }[];
  onChange: (value?: SharedChildIdentity) => void; t: TFunction }) {
  let valid = true;
  if (identity) try { normalizeSharedChildIdentity(identity, columns.length); } catch { valid = false; }
  return <fieldset><legend>{t('nested.own.mode')}</legend>
    <label>{t('nested.own.mode')}<select value={identity ? 'own' : 'inherit'} onChange={event => onChange(event.target.value === 'own'
      ? { schemaVersion: SHARED_CHILD_IDENTITY_VERSION, columnIndices: [-1], literalConflict: 'reject' } : undefined)}>
      <option value="inherit">{t('nested.own.inherit')}</option><option value="own">{t('nested.own.explicit')}</option>
    </select></label>
    <p>{t(identity ? 'nested.own.help' : 'nested.own.inheritHelp')}</p>
    {identity && <>
      {identity.columnIndices.map((column, index) => <div key={index}>
        <label>{t('nested.own.component')} {index + 1}<select value={column < 0 ? '' : column} onChange={event => onChange({ ...identity,
          columnIndices: identity.columnIndices.map((value, position) => position === index ? event.target.value === '' ? -1 : Number(event.target.value) : value) })}>
          <option value="">—</option>{column >= 0 && !columns.some(entry => entry.columnIndex === column) && <option value={column}>{column + 1} ({t('nested.notAvailable')})</option>}
          {columns.map(entry => <option key={entry.columnIndex} value={entry.columnIndex}>{entry.columnIndex + 1}: {entry.name}</option>)}
        </select></label>
        <button type="button" disabled={identity.columnIndices.length === 1} onClick={() => onChange({ ...identity, columnIndices: identity.columnIndices.filter((_, position) => position !== index) })}>{t('nested.own.remove')}</button>
      </div>)}
      <button type="button" disabled={identity.columnIndices.length >= 4} onClick={() => onChange({ ...identity, columnIndices: [...identity.columnIndices, -1] })}>{t('nested.own.add')}</button>
      {!valid && <p role="alert">{t('nested.own.invalid')}</p>}
      <p>{t('nested.own.consistency')}</p>
    </>}
  </fieldset>;
}
export function ChildIdentityAssessment({ report, t }: { report?: ReturnType<typeof planSharedChildIdentity>['report']; t: TFunction }) {
  if (!report) return null;
  return <section aria-label={t('nested.own.assessment')}>
    <h6>{t('nested.own.assessment')}</h6>
    <dl><dt>{t('nested.own.occurrences')}</dt><dd>{report.occurrences}</dd><dt>{t('nested.own.entities')}</dt><dd>{report.candidateEntities}</dd>
      <dt>{t('nested.own.shared')}</dt><dd>{report.sharedEntities}</dd><dt>{t('nested.own.repeated')}</dt><dd>{report.repeatedOccurrences}</dd></dl>
    <p>{t('nested.own.literalUnit')}</p>
    {!report.valuesConsistent && <p role="alert">{t('nested.own.conflict')} · {t('nested.own.conflictingEntities')}: {report.conflictingEntities} · {t('nested.own.conflictingOccurrences')}: {report.conflictingOccurrences}</p>}
    {!!report.conflictFindings.length && <ul>{report.conflictFindings.map(entry => <li key={entry.row}>{t('rowModel.row')} {entry.row} · {t('propertyCheck.firstRow')}: {entry.firstRow}
      {' · '}{t('nested.own.columns')}: {entry.columnIndices.map(index => index + 1).join(', ')}</li>)}</ul>}
  </section>;
}
