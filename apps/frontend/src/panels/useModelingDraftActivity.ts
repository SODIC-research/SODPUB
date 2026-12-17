import { useCallback, useEffect, useRef, useState } from 'react';

type Activity = 'checkpoint' | 'request' | 'template' | 'explanation' | 'assistance';
/** Combine editor activities so one completed read cannot release another pending action. */
export function useModelingDraftActivity(onBusyChange: (busy: boolean) => void) {
  const [busy, setBusy] = useState(false), pending = useRef(false), alive = useRef(false), notify = useRef(onBusyChange);
  const activities = useRef(new Set<Activity>());
  notify.current = onBusyChange;
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false; pending.current = false;
      const wasBusy = activities.current.size > 0; activities.current.clear();
      if (wasBusy) notify.current(false);
    };
  }, []);
  const change = useCallback((activity: Activity, value: boolean) => {
    const before = activities.current.size > 0;
    if (activity === 'checkpoint') pending.current = value;
    if (value) activities.current.add(activity); else activities.current.delete(activity);
    const after = activities.current.size > 0;
    if (alive.current) setBusy(after);
    if (before !== after) notify.current(after);
  }, []);
  const onChange = useCallback((value: boolean) => change('checkpoint', value), [change]);
  const onRequestChange = useCallback((value: boolean) => change('request', value), [change]);
  const onTemplateChange = useCallback((value: boolean) => change('template', value), [change]);
  const onExplanationChange = useCallback((value: boolean) => change('explanation', value), [change]);
  const onAssistanceChange = useCallback((value: boolean) => change('assistance', value), [change]);
  return { busy, pending, onChange, onRequestChange, onTemplateChange, onExplanationChange, onAssistanceChange };
}
