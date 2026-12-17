import { useEffect, useRef, useState } from 'react';
import type { readRowColumnProfile } from '../../../../services/api/src/rowSubjectModels.js';
import type { LiteralValuePolicy } from '../../../../packages/core/src/literalConstraints.js';
import type { TFunction } from '../i18n.js';
import { downloadMappingSnapshot } from './downloadMappingSnapshot.js';

type Result = Awaited<ReturnType<typeof readRowColumnProfile>>;
export function ColumnLiteralProfile({ jobBase, headers, revision, columnIndex, policy, canApply, onChoose, t }: {
  jobBase: string; headers: Record<string, string>; revision: string; columnIndex: number;
  policy?: LiteralValuePolicy; canApply: boolean; onChoose: (policy: LiteralValuePolicy) => void; t: TFunction;
}) {
  const [result, setResult] = useState<Result | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState<'error' | 'conflict' | 'download' | null>(null);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => { request.current?.abort(); request.current = null; }, []);
  const load = async () => {
    if (request.current) return;
    const controller = new AbortController(); request.current = controller; setBusy(true); setError(null); setResult(null);
    try {
      const response = await fetch(jobBase + '/row-subject-model/profile-column', { method: 'POST', cache: 'no-store', signal: controller.signal,
        headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ revision, columnIndex }) });
      if (response.status === 409) { if (!controller.signal.aborted) setError('conflict'); return; }
      if (!response.ok) throw new Error();
      const value = await response.json(); if (controller.signal.aborted) return;
      if (value.schemaVersion !== 'sodpub-row-column-profile-1' || value.revision !== revision || value.profile?.methodVersion !== 'sodpub-literal-column-profile-1'
        || value.profile.columnIndex !== columnIndex || !Array.isArray(value.profile.frequentValues) || value.profile.frequentValues.length > 20) throw new Error();
      setResult(value);
    } catch { if (!controller.signal.aborted) setError('error'); }
    finally { if (request.current === controller) { request.current = null; setBusy(false); } }
  };
  const profile = result?.profile;
  return <section aria-label={t('propertyCheck.profileHeading')}>
    <h5>{t('propertyCheck.profileHeading')}</h5><p>{t('propertyCheck.profileScope')}</p>
    <button type="button" disabled={busy} onClick={() => void load()}>{t('propertyCheck.profileLoad')}</button>
    {busy && <p role="status">{t('propertyCheck.profileBusy')}</p>}
    {error && <p role="alert">{t(error === 'download' ? 'propertyCheck.snapshotDownloadError' : error === 'conflict' ? 'propertyCheck.profileConflict' : 'propertyCheck.profileError')}</p>}
    {profile && <>
      <p>{t('propertyCheck.snapshotObserved')}: <time dateTime={result!.observedAt}>{result!.observedAt}</time></p>
      <button type="button" onClick={() => { try { downloadMappingSnapshot(result, `sodpub-column-${columnIndex + 1}-profile.json`); setError(null); } catch { setError('download'); } }}>{t('propertyCheck.profileDownload')}</button>
      <p>{t('propertyCheck.profileRows')}: {profile.rows} · {t('propertyCheck.profileEmpty')}: {profile.empty} · {t('propertyCheck.profileNonempty')}: {profile.nonempty}<br />
        {t('propertyCheck.profileDistinct')}: {profile.distinctNonempty} · {t('propertyCheck.profileRepeated')}: {profile.repeatedRows}</p>
      <p>{t('propertyCheck.profileLengths')}: {profile.minimumLength ?? '—'} … {profile.maximumLength ?? '—'}<br />
        {t('propertyCheck.characterSet.ascii-digits')}: {profile.asciiDigits} · {t('propertyCheck.characterSet.ascii-letters')}: {profile.asciiLetters} · {t('propertyCheck.characterSet.ascii-alphanumeric')}: {profile.asciiAlphanumeric}<br />
        {t('propertyCheck.outerWhitespaceValues')}: {profile.outerWhitespace} · {t('propertyCheck.profileLeadingZeros')}: {profile.leadingZeroDigits}</p>
      <p>{t('propertyCheck.profileDraftScope')}</p>
      {!canApply && <p>{t('propertyCheck.profileChooseProperty')}</p>}
      <button type="button" disabled={!canApply || !profile.nonempty || profile.minimumLength === null || profile.maximumLength === null || profile.maximumLength > 1000000} onClick={() => {
        if (canApply && profile.minimumLength !== null && profile.maximumLength !== null && profile.maximumLength <= 1000000) onChoose({ ...policy, lengthRange: { min: profile.minimumLength, max: profile.maximumLength } });
      }}>{t('propertyCheck.profileUseLengths')}</button>
      {profile.maximumLength !== null && profile.maximumLength > 1000000 && <p>{t('propertyCheck.profileLengthsUnavailable')}</p>}
      <button type="button" disabled={!canApply || !profile.allowedValuesDraft} onClick={() => { if (canApply && profile.allowedValuesDraft) onChoose({ ...policy, allowedValues: [...profile.allowedValuesDraft] }); }}>{t('propertyCheck.profileUseValues')}</button>
      <button type="button" disabled={!canApply || !profile.characterSetDraft} onClick={() => { if (canApply && profile.characterSetDraft) onChoose({ ...policy, lexicalRules: { ...policy?.lexicalRules, characterSet: profile.characterSetDraft } }); }}>{t('propertyCheck.profileUseCharacters')}{profile.characterSetDraft && <>: {t(`propertyCheck.characterSet.${profile.characterSetDraft}`)}</>}</button>
      {profile.allowedValuesUnavailable && <p>{t(`propertyCheck.profileUnavailable.${profile.allowedValuesUnavailable}`)}</p>}
      <details><summary>{t('propertyCheck.profileFrequencies')}</summary>
        <p>{t('propertyCheck.profileTruncation')}</p>
        <table><caption>{t('propertyCheck.profileFrequencies')}</caption><thead><tr><th scope="col">{t('propertyCheck.value')}</th><th scope="col">{t('propertyCheck.profileOccurrences')}</th><th scope="col">{t('propertyCheck.firstRow')}</th></tr></thead>
          <tbody>{profile.frequentValues.map(entry => <tr key={entry.firstRow}><td><code>{JSON.stringify(entry.value)}</code>{entry.truncated && <> … ({t('propertyCheck.profileTruncated')})</>}</td><td>{entry.count}</td><td>{entry.firstRow}</td></tr>)}</tbody>
        </table>
      </details>
    </>}
  </section>;
}
