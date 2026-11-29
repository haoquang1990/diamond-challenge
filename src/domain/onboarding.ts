/**
 * "Bắt đầu với Diamond" (story 089): the first steps of a new member — app on the home screen,
 * notifications on, 3 people in the list, a first activity, a first lesson. Each is found from the
 * device and my own events, and gives `xp` once through an `onboarding_step` event, which also
 * keeps the step done on other devices.
 */
import gameConfig from '../config/game-config.json';
import type { EventType, LogEvent } from '../data/event-store';

/** One step of the checklist. */
export type OnboardingStepId = 'install' | 'push' | 'contacts' | 'activity' | 'lesson';

/** Validated config `onboarding`. */
export interface OnboardingConfig {
  readonly xp: number;
  readonly contactsNeeded: number;
  readonly steps: readonly OnboardingStepId[];
}

const KNOWN: readonly OnboardingStepId[] = ['install', 'push', 'contacts', 'activity', 'lesson'];

/** The game-config `onboarding`, unknown steps dropped. */
export const ONBOARDING: OnboardingConfig = {
  xp: gameConfig.onboarding.xp,
  contactsNeeded: gameConfig.onboarding.contactsNeeded,
  steps: gameConfig.onboarding.steps.filter((s): s is OnboardingStepId => (KNOWN as readonly string[]).includes(s)),
};

/** What the device and the Danh bạ tell, beyond my events. */
export interface OnboardingFacts {
  /** Running as the home-screen app. */
  readonly installed: boolean;
  /** This device receives notifications. */
  readonly pushOn: boolean;
  /** People in my Danh bạ. */
  readonly contacts: number;
}

/** State of the checklist. */
export interface OnboardingState {
  readonly steps: readonly { readonly id: OnboardingStepId; readonly done: boolean; readonly rewarded: boolean }[];
  readonly done: number;
  readonly total: number;
  readonly allDone: boolean;
  /** Latest `onboardingCollapsed` setting. */
  readonly collapsed: boolean;
}

/** The checklist from my events (`others` = my household's other members) and the facts. Pure. */
export function onboardingState(events: readonly LogEvent[], facts: OnboardingFacts, others: ReadonlySet<string>, config: OnboardingConfig = ONBOARDING): OnboardingState {
  const compensated = new Set<string>();
  for (const e of events) if (typeof e.payload.compensates === 'string') compensated.add(e.payload.compensates);
  const mine = events.filter((e) => !others.has(e.userId) && !compensated.has(e.id) && typeof e.payload.compensates !== 'string');
  const rewarded = new Set(mine.filter((e) => e.type === 'onboarding_step' && typeof e.payload.stepId === 'string').map((e) => e.payload.stepId as string));
  const found: Record<OnboardingStepId, boolean> = {
    install: facts.installed,
    push: facts.pushOn,
    contacts: facts.contacts >= config.contactsNeeded,
    activity: mine.some((e) => e.type === 'activity_logged'),
    lesson: mine.some((e) => e.type === 'lesson_completed'),
  };
  let collapsed = false;
  for (const e of mine) if (e.type === 'settings_changed' && typeof e.payload.onboardingCollapsed === 'boolean') collapsed = e.payload.onboardingCollapsed;
  const steps = config.steps.map((id) => ({ id, done: found[id] || rewarded.has(id), rewarded: rewarded.has(id) }));
  const done = steps.filter((s) => s.done).length;
  return { steps, done, total: steps.length, allDone: done === steps.length, collapsed };
}

/** The `onboarding_step` events still owed: one per step done and not rewarded. Pure. */
export function buildOnboardingRewards(state: OnboardingState, config: OnboardingConfig = ONBOARDING): { readonly type: EventType; readonly payload: { readonly stepId: OnboardingStepId; readonly xp: number } }[] {
  return state.steps.filter((s) => s.done && !s.rewarded).map((s) => ({ type: 'onboarding_step' as const, payload: { stepId: s.id, xp: config.xp } }));
}
