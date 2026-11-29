import { useEffect, useRef, useState } from 'react';
import type { EventStore } from '../../data/event-store';
import { buildOnboardingRewards, onboardingState } from '../../domain/onboarding';
import type { OnboardingState, OnboardingStepId } from '../../domain/onboarding';
import { derivePeople } from '../../domain/people';
import { otherMemberIds } from '../../domain/progress';
import { hasPushSubscription } from '../../notifications/push';
import { browserInstallEnvironment } from '../install-guide';
import { PEOPLE_CONFIG } from '../people-config';
import { STRINGS } from '../strings';

/** Props for {@link OnboardingCard}. */
export interface OnboardingCardProps {
  readonly eventStore: EventStore;
  readonly memberIds?: ReadonlySet<string>;
  /** Changes when the log changed elsewhere (Hôm nay reload). */
  readonly refreshKey?: number;
  /** Called after step XP was saved, so Hôm nay recounts today's XP. */
  readonly onRewarded?: () => void;
  readonly onOpenSettings?: () => void;
  readonly onOpenWork?: () => void;
  readonly onLearn: () => void;
  /** Tests: the device facts instead of the browser's. */
  readonly device?: () => Promise<{ readonly installed: boolean; readonly pushOn: boolean }>;
}

const NO_MEMBERS: ReadonlySet<string> = new Set();

async function browserDevice(): Promise<{ installed: boolean; pushOn: boolean }> {
  const installed = browserInstallEnvironment().standalone;
  const granted = typeof Notification !== 'undefined' && Notification.permission === 'granted';
  const pushOn = granted && (await hasPushSubscription().catch(() => false));
  return { installed, pushOn };
}

/**
 * Hôm nay "Bắt đầu với Diamond" (story 089): the first steps still to do, each with a button to
 * the place it is done; steps found done give +XP once; collapsible (synced); hidden once all done.
 */
export function OnboardingCard({ eventStore, memberIds = NO_MEMBERS, refreshKey = 0, onRewarded, onOpenSettings, onOpenWork, onLearn, device = browserDevice }: OnboardingCardProps) {
  const [state, setState] = useState<OnboardingState | null>(null);
  const [version, setVersion] = useState(0);
  const rewarding = useRef(new Set<OnboardingStepId>());

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const [events, facts] = await Promise.all([eventStore.list(), device()]);
      const contacts = derivePeople(events, PEOPLE_CONFIG).filter((p) => !p.archived).length;
      const s = onboardingState(events, { ...facts, contacts }, otherMemberIds(events, memberIds));
      if (cancelled) return;
      setState(s);
      const owed = buildOnboardingRewards(s).filter((r) => !rewarding.current.has(r.payload.stepId));
      if (owed.length === 0) return;
      for (const r of owed) rewarding.current.add(r.payload.stepId);
      for (const r of owed) await eventStore.append(r);
      if (!cancelled) setVersion((v) => v + 1);
      onRewarded?.();
    })().catch((error: unknown) => console.error('[onboarding] could not read the first steps', error));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventStore, memberIds, refreshKey, version]);

  if (state === null || state.allDone) return null;

  const setCollapsed = (collapsed: boolean) => {
    setState({ ...state, collapsed });
    void eventStore.append({ type: 'settings_changed', payload: { onboardingCollapsed: collapsed } }).catch((error: unknown) => console.error('[onboarding] could not save the card state', error));
  };
  const go: Record<OnboardingStepId, (() => void) | undefined> = {
    install: onOpenSettings,
    push: onOpenSettings,
    contacts: onOpenWork,
    activity: onOpenWork,
    lesson: onLearn,
  };
  const todo = state.steps.filter((s) => !s.done);
  const done = state.steps.filter((s) => s.done);
  const ratio = state.total === 0 ? 0 : state.done / state.total;

  return (
    <section className="card onboarding" aria-labelledby="onboarding-title">
      <div className="onboarding__head">
        <h2 id="onboarding-title" className="card__title">
          {STRINGS.onboardingTitle}
        </h2>
        <span className="onboarding__count">{STRINGS.onboardingCount(state.done, state.total)}</span>
      </div>
      <div className="xp-bar" role="progressbar" aria-valuemin={0} aria-valuemax={state.total} aria-valuenow={state.done} aria-valuetext={STRINGS.onboardingCount(state.done, state.total)}>
        <div className="xp-bar__fill" style={{ width: `${ratio * 100}%` }} />
      </div>
      {state.collapsed ? (
        todo[0] !== undefined && <p className="onboarding__hint">{STRINGS.onboardingNext(STRINGS.onboardingSteps[todo[0].id].label)}</p>
      ) : (
        <>
          <p className="onboarding__hint">{STRINGS.onboardingIntro(state.total)}</p>
          <ul className="checklist">
            {todo.map((s) => {
              const open = go[s.id];
              return (
                <li key={s.id} className="checklist__item">
                  <span className="checklist__mark" aria-hidden="true" />
                  <span className="checklist__label">{STRINGS.onboardingSteps[s.id].label}</span>
                  {open !== undefined && (
                    <button type="button" className="checklist__action" onClick={open}>
                      {STRINGS.onboardingSteps[s.id].action}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          {done.length > 0 && <p className="onboarding__hint">{STRINGS.onboardingDoneLine(done.map((s) => STRINGS.onboardingSteps[s.id].short), done.length)}</p>}
        </>
      )}
      <button type="button" className="onboarding__toggle" aria-expanded={!state.collapsed} onClick={() => setCollapsed(!state.collapsed)}>
        {state.collapsed ? STRINGS.onboardingExpand : STRINGS.onboardingCollapse}
      </button>
    </section>
  );
}
