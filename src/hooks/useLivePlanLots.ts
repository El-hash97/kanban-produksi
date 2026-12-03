import { useMemo } from 'react';
import { useBoardStore } from '../store/boardStore';
import { applyLineStops, effectiveShift, openLineStop } from '../lib/scheduling';
import { useNowMin } from './useNowMin';

/**
 * planLots as they should look right now. While a line stop is running
 * (STOP pressed, JALAN not yet) its end is "now", so every later lot keeps
 * sliding forward minute by minute. That cascade is derived here at render
 * time instead of being written to the store each minute: a viewer tab
 * pushing its own periodic reflow could overwrite the input device's JALAN
 * on the shared board. Without a running stop this is just the stored lots.
 */
export function useLivePlanLots() {
  const planLots = useBoardStore((s) => s.planLots);
  const lineStops = useBoardStore((s) => s.lineStops);
  const shiftConfig = useBoardStore((s) => s.shiftConfig);
  const activeDay = useBoardStore((s) => s.activeDay);
  const nowMin = useNowMin(shiftConfig);
  const running = !!openLineStop(lineStops);
  // nowMin is only a dependency while a stop runs: it's what advances the cascade.
  const tick = running ? nowMin : -1;
  return useMemo(
    () => (running ? applyLineStops(planLots, effectiveShift(shiftConfig, activeDay), lineStops) : planLots),
    [running, planLots, lineStops, shiftConfig, activeDay, tick],
  );
}
