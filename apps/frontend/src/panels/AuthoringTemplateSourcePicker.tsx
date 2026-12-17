import { useJobInventory } from '../useJobInventory.js';
import type { TFunction, TranslationKey } from '../i18n.js';
import JobInventoryBrowser from './JobInventoryBrowser.js';
import '../authoring-source-picker.css';

export default function AuthoringTemplateSourcePicker({ apiBase, headers, selectedId, busy, onSelect, t, help }: {
  apiBase: string; headers: Record<string, string>; selectedId: string | null; busy: boolean; onSelect: (id: string) => void; t: TFunction; help?: string;
}) {
  const inventory = useJobInventory(apiBase, headers, 'completed');
  const statuses = ['queued', 'preparing', 'awaiting_review', 'running', 'completed', 'failed', 'paused', 'cancelled'];
  return <div className="authoringSourcePicker">
    <p>{help ?? t('authoringTemplate.savedSourceHelp')}</p>
    <JobInventoryBrowser state={inventory} selectedId={selectedId} busy={busy} onSelect={onSelect} embedded
      statusLabel={status => statuses.includes(status) ? t(('runtime.state.' + status) as TranslationKey) : status} t={t} />
  </div>;
}
