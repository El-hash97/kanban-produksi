import {
  describe, it, expect, beforeEach, afterEach, vi,
} from 'vitest';
import { useBoardStore } from './boardStore';
import { DEFAULT_PRODUCTS, DEFAULT_SHIFT } from '../domain/defaults';
import { applyLineStops, effectiveShift, openLineStop } from '../lib/scheduling';

// Local wall-clock time on a Monday (DAY breaks); DEFAULT_SHIFT is 07:00–19:00
// with Dandori 07:00–07:10, so lots sit at 430, 434, ... 478, 482, ...
const at = (hh: number, mm: number) => vi.setSystemTime(new Date(2026, 11, 7, hh, mm, 0));

beforeEach(() => {
  vi.useFakeTimers();
  at(7, 0);
  useBoardStore.setState({
    shiftConfig: DEFAULT_SHIFT,
    shiftPresets: { [DEFAULT_SHIFT.shiftNo]: DEFAULT_SHIFT },
    products: DEFAULT_PRODUCTS,
    planLots: [],
    lineStops: [],
    furnaceOverrides: {},
    shiftData: {},
    activeDay: 'DAY',
    informasiLog: [],
    tappingLocked: false,
    sandPerMixing: 2700,
  });
  useBoardStore.getState().addLots([{ productCode: '2TR', count: 20 }]);
});
afterEach(() => vi.useRealTimers());

const live = () => {
  const s = useBoardStore.getState();
  return applyLineStops(s.planLots, effectiveShift(s.shiftConfig, s.activeDay), s.lineStops);
};

describe('STOP / JALAN', () => {
  it('STOP opens one running stop at the current minute; a second STOP is a no-op', () => {
    at(8, 0);
    useBoardStore.getState().startLineStop();
    useBoardStore.getState().startLineStop();
    const { lineStops } = useBoardStore.getState();
    expect(lineStops).toHaveLength(1);
    expect(lineStops[0]).toMatchObject({ startMin: 480, endMin: null, keterangan: '', category: 'AV' });
  });

  it('while running, later lots slide forward with the clock; earlier lots stay', () => {
    at(8, 0);
    useBoardStore.getState().startLineStop();
    const before = useBoardStore.getState().planLots.map((l) => l.startMin);
    at(8, 10);
    const after = live().map((l) => l.startMin);
    expect(after.filter((m) => m <= 478)).toEqual(before.filter((m) => m <= 478));
    // the next lot after 478 can't start inside the running stop 480–490
    expect(after.find((m) => m > 478)).toBeGreaterThanOrEqual(490);
  });

  it('JALAN closes the stop at the current minute and stores the final reflow', () => {
    at(8, 0);
    useBoardStore.getState().startLineStop();
    at(8, 10);
    const expected = live().map((l) => l.startMin);
    const id = useBoardStore.getState().endLineStop();
    const s = useBoardStore.getState();
    expect(id).toBe(s.lineStops[0].id);
    expect(s.lineStops[0]).toMatchObject({ startMin: 480, endMin: 490, durationMin: 10 });
    expect(openLineStop(s.lineStops)).toBeUndefined();
    expect(s.planLots.map((l) => l.startMin)).toEqual(expected);
  });

  it('JALAN in the same minute as STOP still records at least 1 minute', () => {
    at(8, 0);
    useBoardStore.getState().startLineStop();
    useBoardStore.getState().endLineStop();
    expect(useBoardStore.getState().lineStops[0]).toMatchObject({ startMin: 480, endMin: 481, durationMin: 1 });
  });

  it('JALAN with nothing running returns null', () => {
    expect(useBoardStore.getState().endLineStop()).toBeNull();
  });
});
