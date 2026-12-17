import type { TFunction, TranslationKey } from '../i18n.js';
import type { EditableWorkbenchArea } from './useWorkbenchAreas.js';

const areas: EditableWorkbenchArea[] = ['metadata', 'semantic', 'publication'];
export default function WorkbenchAreaNavigation({ active, completed, dirty, onOpen, t }: {
  active: EditableWorkbenchArea | null; completed: boolean; dirty: Record<EditableWorkbenchArea, boolean>;
  onOpen: (area: EditableWorkbenchArea) => void; t: TFunction;
}) {
  const label = (suffix: string) => t(('workAreas.' + suffix) as TranslationKey);
  return <nav className="workbenchAreas" aria-label={label('title')}>
    <div className="sectionHeader"><h3>{label('title')}</h3></div>
    <p>{label('scope')}</p>
    {!completed && <p role="status">{label('completionRequired')}</p>}
    <ol>{areas.map(area => <li key={area} data-current={active === area}>
      <button type="button" className="secondaryAction" aria-pressed={active === area} disabled={!completed} onClick={() => onOpen(area)}>
        {label(area + '.title')}
      </button>
      <p>{label(area + '.scope')}</p>
      {dirty[area] && <span className="workbenchAreaDraft" role="status">{label('unsaved')}</span>}
    </li>)}</ol>
    {Object.values(dirty).some(Boolean) && <p className="muted">{label('retained')}</p>}
  </nav>;
}
