/** Story 089: "Bắt đầu với Diamond" — 5 first steps, found from the log, +10 XP each once. Fixed data only. */
import { describe, expect, it } from 'vitest';
import type { LogEvent } from '../../../src/data/event-store';
import gameConfig from '../../../src/config/game-config.json';
import { buildOnboardingRewards, ONBOARDING, onboardingState } from '../../../src/domain/onboarding';

let n = 0;
const ev = (type: LogEvent['type'], payload: LogEvent['payload'], userId = 'me'): LogEvent => ({ id: `e${++n}`, type, timestamp: '2026-11-29T05:00:00.000Z', userId, schemaVersion: 1, payload, syncedAt: null });
const NONE = { installed: false, pushOn: false, contacts: 0 };
const OTHERS = new Set(['minh']);

describe('onboarding config', () => {
  it('has the 5 approved steps, +10 XP each, 3 contacts', () => {
    expect(ONBOARDING).toEqual({ xp: 10, contactsNeeded: 3, steps: ['install', 'push', 'contacts', 'activity', 'lesson'] });
    expect(gameConfig.onboarding.steps).toHaveLength(5);
  });
});

describe('onboardingState', () => {
  it('is all to do for a new account', () => {
    const s = onboardingState([], NONE, OTHERS);
    expect(s.steps.map((x) => x.done)).toEqual([false, false, false, false, false]);
    expect(s.done).toBe(0);
    expect(s.allDone).toBe(false);
    expect(s.collapsed).toBe(false);
  });

  it('finds each step from the device and my own events, not my spouse', () => {
    const events = [ev('activity_logged', { personId: 'p', taskId: 'contact', xp: 5 }), ev('lesson_completed', { lessonId: 'l', xp: 20 }, 'minh')];
    const s = onboardingState(events, { installed: true, pushOn: true, contacts: 3 }, OTHERS);
    expect(s.steps.map((x) => [x.id, x.done])).toEqual([['install', true], ['push', true], ['contacts', true], ['activity', true], ['lesson', false]]);
    expect(s.done).toBe(4);
  });

  it('keeps a rewarded step done on another device, and reads the collapsed setting', () => {
    const events = [ev('onboarding_step', { stepId: 'install', xp: 10 }), ev('settings_changed', { onboardingCollapsed: true })];
    const s = onboardingState(events, NONE, OTHERS);
    expect(s.steps[0]).toMatchObject({ id: 'install', done: true, rewarded: true });
    expect(s.collapsed).toBe(true);
  });

  it('is all done when every step is', () => {
    const events = [ev('activity_logged', { personId: 'p', xp: 5 }), ev('lesson_completed', { lessonId: 'l', xp: 20 })];
    expect(onboardingState(events, { installed: true, pushOn: true, contacts: 5 }, OTHERS).allDone).toBe(true);
  });
});

describe('buildOnboardingRewards', () => {
  it('gives +10 XP once for each step done and not yet rewarded', () => {
    const events = [ev('onboarding_step', { stepId: 'install', xp: 10 })];
    const s = onboardingState(events, { installed: true, pushOn: true, contacts: 0 }, OTHERS);
    expect(buildOnboardingRewards(s)).toEqual([{ type: 'onboarding_step', payload: { stepId: 'push', xp: 10 } }]);
  });

  it('gives nothing again once rewarded', () => {
    const events = [ev('onboarding_step', { stepId: 'install', xp: 10 })];
    expect(buildOnboardingRewards(onboardingState(events, { installed: true, pushOn: false, contacts: 0 }, OTHERS))).toEqual([]);
  });
});
