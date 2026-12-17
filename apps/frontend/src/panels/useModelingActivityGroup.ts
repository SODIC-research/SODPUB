import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
const owners = ['root', 'literals', 'rows', 'targets', 'children', 'childRelations'] as const;
type Owner = typeof owners[number];
/** Aggregate independent editor notifications without feeding a child's own busy state back as disabled. */
export function useModelingActivityGroup(onBusyChange: (busy: boolean) => void) {
  const active = useRef(new Set<Owner>()), alive = useRef(false), notify = useRef(onBusyChange);
  const [busy, setBusy] = useState(false); notify.current = onBusyChange;
  useEffect(() => {
    alive.current = true; const initiallyBusy = active.current.size > 0; setBusy(initiallyBusy); if (initiallyBusy) notify.current(true);
    return () => { alive.current = false; const wasBusy = active.current.size > 0; active.current.clear(); if (wasBusy) notify.current(false); };
  }, []);
  const change = useCallback((owner: Owner, value: boolean) => {
    const before = active.current.size > 0;
    if (value) active.current.add(owner); else active.current.delete(owner);
    const after = active.current.size > 0;
    if (alive.current && before !== after) { setBusy(after); notify.current(after); }
  }, []);
  const channels = useMemo(() => Object.fromEntries(owners.map(owner => [owner, (value: boolean) => change(owner, value)])) as Record<Owner, (value: boolean) => void>, [change]);
  return { busy, ...channels };
}
