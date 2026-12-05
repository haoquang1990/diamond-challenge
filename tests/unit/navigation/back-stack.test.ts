/** Story 096: Back of the phone / browser and the edge swipe go back one step inside the app. */
import { describe, expect, it } from 'vitest';
import { createBackStack, edgeSwipeStart, swipeOutcome } from '../../../src/ui/back-stack';

function fakeHistory() {
  const log: string[] = [];
  return { log, h: { pushState: () => void log.push('push'), back: () => void log.push('back') } };
}
const now = (fns: (() => void)[]) => (fn: () => void) => void fns.push(fn);

describe('createBackStack', () => {
  it('keeps one history step while any page or popup can go back, and none at a root tab', () => {
    const { log, h } = fakeHistory();
    const later: (() => void)[] = [];
    const s = createBackStack(h, now(later));
    const a = s.add({ onBack: () => {}, label: 'Hôm nay' });
    const b = s.add({ onBack: () => {}, label: null });
    expect(log).toEqual(['push']);
    s.remove(b);
    s.remove(a);
    later.forEach((f) => f());
    expect(log).toEqual(['push', 'back']);
    // The back we asked for comes as a popstate and is not a user Back.
    s.onPopState();
    expect(s.size()).toBe(0);
  });

  it('a Back runs the newest handler only and keeps a step for the ones left', () => {
    const { log, h } = fakeHistory();
    const calls: string[] = [];
    const s = createBackStack(h, now([]));
    s.add({ onBack: () => void calls.push('page'), label: 'Hôm nay' });
    s.add({ onBack: () => void calls.push('popup'), label: null });
    s.onPopState();
    expect(calls).toEqual(['popup']);
    expect(log).toEqual(['push', 'push']);
    expect(s.top()?.label).toBe('Hôm nay');
  });

  it('a handler may stay (Rời bài? → Ở lại): the step comes back', () => {
    const { log, h } = fakeHistory();
    const s = createBackStack(h, now([]));
    s.add({ onBack: () => 'stay', label: 'Học' });
    s.onPopState();
    expect(s.size()).toBe(1);
    expect(log).toEqual(['push', 'push']);
  });

  it('closing one page and opening another in the same moment keeps the step', () => {
    const { log, h } = fakeHistory();
    const later: (() => void)[] = [];
    const s = createBackStack(h, now(later));
    const a = s.add({ onBack: () => {}, label: 'Làm' });
    s.remove(a);
    s.add({ onBack: () => {}, label: 'Liên hệ' });
    later.forEach((f) => f());
    expect(log).toEqual(['push']);
  });

  it('a Back at a root tab is left to the system (the app closes on Android)', () => {
    const { log, h } = fakeHistory();
    const s = createBackStack(h, now([]));
    s.onPopState();
    expect(log).toEqual([]);
  });
});

describe('edge swipe', () => {
  const CFG = { edgePx: 24, distanceRatio: 1 / 3, velocity: 0.5 };
  it('starts only at the left edge', () => {
    expect(edgeSwipeStart(10, CFG)).toBe(true);
    expect(edgeSwipeStart(40, CFG)).toBe(false);
  });
  it('goes back past a third of the width or on a quick flick, else springs back', () => {
    expect(swipeOutcome(140, 10, 600, 390, CFG)).toBe('back');
    expect(swipeOutcome(80, 5, 100, 390, CFG)).toBe('back');
    expect(swipeOutcome(80, 5, 600, 390, CFG)).toBe('cancel');
    expect(swipeOutcome(200, 260, 300, 390, CFG)).toBe('cancel');
  });
});
