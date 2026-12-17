import type { TFunction } from '../i18n.js';

export default function EditorDraftRecovery({ available, incompatible, storageError, disabled, onRestore, onDelete, t }: {
  available: boolean; incompatible: boolean; storageError: boolean; disabled: boolean;
  onRestore: () => void; onDelete: () => void; t: TFunction;
}) {
  return <div className="editorDraftRecovery">
    <p>{t('editorDraft.info')}</p>
    {storageError && <p role="alert">{t('review.localDraftError')}</p>}
    {incompatible && <p role="alert">{t('editorDraft.incompatible')}</p>}
    {available && <p role="status">{t('editorDraft.available')}</p>}
    {available && <button type="button" disabled={disabled} onClick={onRestore}>{t('editorDraft.restore')}</button>}
    <button type="button" disabled={disabled} onClick={() => { if (window.confirm(t('editorDraft.deleteConfirm'))) onDelete(); }}>{t('editorDraft.delete')}</button>
  </div>;
}
