import { useEffect, useState } from 'react';
export type EditableWorkbenchArea = 'metadata' | 'semantic' | 'publication';

/** Mount optional editors on first entry; retain their React state until dataset/access context changes. No draft persistence. */
export function useWorkbenchAreas(context: string, active: EditableWorkbenchArea | null) {
  const [visited, setVisited] = useState<{ context: string; areas: EditableWorkbenchArea[] }>({ context, areas: [] });
  useEffect(() => {
    setVisited(previous => {
      const areas = previous.context === context ? previous.areas : [];
      if (previous.context === context && (!active || areas.includes(active))) return previous;
      return { context, areas: active && !areas.includes(active) ? [...areas, active] : areas };
    });
  }, [context, active]);
  const areas = visited.context === context ? visited.areas : [];
  return { semantic: active === 'semantic' || areas.includes('semantic'), publication: active === 'publication' || areas.includes('publication') };
}
