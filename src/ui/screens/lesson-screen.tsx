import { useEffect, useRef, useState } from 'react';
import type { EventStore, LogEvent } from '../../data/event-store';
import {
  advanceQueue,
  computeLessonResult,
  firstQueue,
  gradeAnswer,
  isMatchQuestion,
  isOrderQuestion,
  shuffledStepOrder,
  choiceDisplayOrder,
  toggleMatchLink,
  xpForCompletion,
} from '../../domain/lesson';
import type { Lesson, LessonAnswer, LessonResult, ParsedLessons } from '../../domain/lesson';
import { groupLessonsByStage } from '../../domain/lesson-stages';
import type { LessonStage } from '../../domain/lesson-stages';
import { LESSON_STRINGS } from '../lesson-strings';
import { STRINGS, questionProgressLabel, scoreLabel, xpLabel } from '../strings';
import { LOADED_LESSONS, LOADED_STAGES } from '../lesson-content';
import { useBackHandler } from '../use-back';
import { Dialog } from './person-form';
import { LessonPath } from './lesson-path';
import { MatchQuestionView } from './match-question';
import { OrderQuestionView } from './order-question';


/** Props for {@link LessonScreen}. */
export interface LessonScreenProps {
  /** Event log the completion is appended to (injected; no singleton). */
  readonly eventStore: EventStore;
  /** Called from the finished screen to return to Hôm nay. */
  readonly onDone: () => void;
  /** Called with true while a lesson is running (the shell hides the tab bar). */
  readonly onActiveChange?: (active: boolean) => void;
  /** Lessons to offer; defaults to the validated content file. */
  readonly parsed?: ParsedLessons;
  /** Lesson groups in display order; defaults to the content file's. */
  readonly stages?: readonly LessonStage[];
  /** Injected clock; defaults to the real one. */
  readonly now?: () => Date;
  /** IANA time zone defining the local day; defaults to the device's. */
  readonly timeZone?: string;
  /** Random source in [0, 1) for shuffling order steps and match items; defaults to Math.random. */
  readonly random?: () => number;
  /** Lesson to start at once instead of showing the path (Hôm nay "Học ngay", story 039). */
  readonly initialLessonId?: string;
}

type ViewState =
  | { readonly kind: 'list' }
  | {
      readonly kind: 'question';
      readonly lesson: Lesson;
      readonly index: number;
      /** Story 092: first answers by question index (the score and "Hoàn hảo" read these). */
      readonly answers: readonly LessonAnswer[];
      /** Story 092: question indices to ask; a wrong one is added again at the end. */
      readonly queue: readonly number[];
      /** Position in `queue` of the current question. */
      readonly pos: number;
      /** Answer to the current question, or null before answering/checking. */
      readonly selected: LessonAnswer | null;
      /** Order/match questions: display order of the step pool or right items (empty otherwise). */
      readonly shuffled: readonly number[];
      /** Match questions: per left item, the linked right item or null (empty otherwise). */
      readonly links: readonly (number | null)[];
      /** Match questions: left item waiting for a right item, or null. */
      readonly pendingLeft: number | null;
      /** Order questions: step indices placed so far (empty otherwise). */
      readonly placed: readonly number[];
      readonly saving: boolean;
      readonly error: string | null;
    }
  | { readonly kind: 'complete'; readonly lesson: Lesson; readonly xp: number; readonly result: LessonResult };

/**
 * Màn Học (brief MVP feature 2, story 005). List → questions with instant
 * đúng/sai + explanation → complete. Completion appends `lesson_completed`
 * `{ lessonId, xp, score }`; a same-day repeat appends it with xp 0.
 */
export function LessonScreen({
  eventStore,
  onDone,
  onActiveChange,
  parsed = LOADED_LESSONS,
  stages = LOADED_STAGES,
  now = () => new Date(),
  timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone,
  random = Math.random,
  initialLessonId,
}: LessonScreenProps) {
  const [view, setView] = useState<ViewState>({ kind: 'list' });
  // null until the log is read, so the path opens once at the real "Học tiếp" lesson (2026-11-27).
  const [events, setEvents] = useState<readonly LogEvent[] | null>(null);

  const running = view.kind === 'question';
  // Story 096: Back / edge swipe during a lesson asks "Rời bài?" (the page does not slide away).
  const [confirmLeave, setConfirmLeave] = useState(false);
  useBackHandler(running, () => {
    setConfirmLeave(true);
    return 'stay';
  });
  useEffect(() => {
    onActiveChange?.(running);
  }, [running, onActiveChange]);
  useEffect(() => () => onActiveChange?.(false), [onActiveChange]);

  useEffect(() => {
    if (view.kind !== 'list') return undefined;
    let cancelled = false;
    eventStore
      .list()
      .then((list) => {
        if (!cancelled) setEvents(list);
      })
      .catch((error: unknown) => console.error('[lesson] could not read the event log', error));
    return () => {
      cancelled = true;
      setEvents(null);
    };
  }, [eventStore, view.kind]);

  // Hôm nay "Học ngay": start the suggested lesson once, on mount (story 039).
  const startedInitial = useRef(false);
  useEffect(() => {
    if (startedInitial.current || initialLessonId === undefined) return;
    startedInitial.current = true;
    const lesson = parsed.lessons.find((l) => l.id === initialLessonId);
    if (lesson !== undefined) setView(questionView(lesson, 0, []));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once for the initial lesson only
  }, []);

  if (parsed.lessons.length === 0) {
    return (
      <main className="screen">
        <header className="screen__header">
          <h1 className="screen__title">{STRINGS.lessonListTitle}</h1>
        </header>
        <div className="card" role="alert">
          <h2 className="card__title">{STRINGS.lessonErrorTitle}</h2>
          <p className="card__body">{STRINGS.lessonErrorBody}</p>
        </div>
      </main>
    );
  }

  /** Fresh view state for question `index` of `lesson` (shuffles order steps and match items). */
  function questionView(lesson: Lesson, index: number, answers: readonly LessonAnswer[], queue: readonly number[] = firstQueue(lesson.questions.length), pos = index): ViewState {
    const question = lesson.questions[index];
    let shuffled: number[] = [];
    let links: (number | null)[] = [];
    if (question !== undefined && isOrderQuestion(question)) shuffled = shuffledStepOrder(question.steps.length, random);
    else if (question !== undefined && !isMatchQuestion(question) && 'options' in question) shuffled = choiceDisplayOrder(question.options.length, random);
    if (question !== undefined && isMatchQuestion(question)) {
      shuffled = shuffledStepOrder(question.pairs.length, random);
      links = question.pairs.map(() => null);
    }
    return { kind: 'question', lesson, index, answers, queue, pos, selected: null, shuffled, placed: [], links, pendingLeft: null, saving: false, error: null };
  }

  async function advance(): Promise<void> {
    if (view.kind !== 'question' || view.selected === null || view.saving) return;
    const { lesson, index, queue, pos } = view;
    const question = lesson.questions[index];
    // Story 092 (cách A): the first answer counts for the score; a wrong question comes back at the
    // end until it is answered right, and only then is the lesson done.
    const answers = [...view.answers];
    if (answers[index] === undefined) answers[index] = view.selected;
    const step = advanceQueue(queue, pos, question !== undefined && gradeAnswer(question, view.selected));
    if (step.next !== null) {
      setView(questionView(lesson, step.queue[step.next] as number, answers, step.queue, step.next));
      return;
    }
    setView({ ...view, saving: true, error: null });
    try {
      const history = await eventStore.list();
      const at = now();
      const xp = xpForCompletion(lesson, history, at, timeZone);
      const result = computeLessonResult(lesson, answers);
      await eventStore.append({
        type: 'lesson_completed',
        timestamp: at.toISOString(),
        payload: { lessonId: lesson.id, xp, score: result.correct },
      });
      setView({ kind: 'complete', lesson, xp, result });
    } catch (error) {
      console.error('[lesson] save failed', error);
      setView({ ...view, saving: false, error: STRINGS.lessonSaveError });
    }
  }

  if (view.kind === 'question') {
    const { lesson, index, selected, saving, error } = view;
    const question = lesson.questions[index];
    if (question === undefined) return null;
    const answered = selected !== null;
    const correct = answered && gradeAnswer(question, selected);
    // The last question only when answered right: a wrong answer is asked again.
    const last = view.pos + 1 === view.queue.length && correct;
    const retry = view.pos >= lesson.questions.length;
    const order = isOrderQuestion(question);
    const match = isMatchQuestion(question);
    const readyToCheck =
      !answered &&
      ((order && view.placed.length === question.steps.length) || (match && view.links.every((r) => r !== null)));
    let buttonLabel: string = !answered ? STRINGS.lessonCheckAnswer : last ? STRINGS.lessonFinish : STRINGS.lessonNext;
    if (order && !answered) buttonLabel = readyToCheck ? LESSON_STRINGS.orderCheck : LESSON_STRINGS.orderPlaceAll;
    if (match && !answered) buttonLabel = readyToCheck ? LESSON_STRINGS.orderCheck : LESSON_STRINGS.matchLinkAll;
    const answerToCheck: LessonAnswer = order ? view.placed : view.links.map((r) => r ?? -1);
    if (saving) buttonLabel = STRINGS.lessonFinishing;
    return (
      <main className="screen">
        <header className="screen__header">
          <button type="button" className="back-button" onClick={() => setView({ kind: 'list' })} disabled={saving}>
            ‹ {STRINGS.lessonLeave}
          </button>
          <p className="lesson-progress">
            {retry ? LESSON_STRINGS.retryLabel : questionProgressLabel(index + 1, lesson.questions.length)}
          </p>
          <h1 className="screen__prompt">{question.prompt}</h1>
        </header>
        {match ? (
          <MatchQuestionView
            question={question}
            shuffled={view.shuffled}
            links={view.links}
            pendingLeft={view.pendingLeft}
            checked={answered}
            onTapLeft={(left) => setView({ ...view, pendingLeft: view.pendingLeft === left ? null : left })}
            onTapRight={(right) => {
              if (view.pendingLeft !== null) {
                setView({ ...view, links: toggleMatchLink(view.links, view.pendingLeft, right), pendingLeft: null });
              } else if (view.links.includes(right)) {
                setView({ ...view, links: view.links.map((r) => (r === right ? null : r)) });
              }
            }}
          />
        ) : order ? (
          <OrderQuestionView
            question={question}
            shuffled={view.shuffled}
            placed={view.placed}
            checked={answered}
            onPlace={(stepIndex) => setView({ ...view, placed: [...view.placed, stepIndex] })}
            onRemove={(slot) => setView({ ...view, placed: view.placed.filter((_, i) => i !== slot) })}
          />
        ) : (
          <div className="lesson-options">
            {(view.shuffled.length === question.options.length ? view.shuffled : question.options.map((_, i) => i)).map((optionIndex) => {
              const option = question.options[optionIndex] ?? '';
              let modifier = '';
              if (answered && optionIndex === question.correctIndex) modifier = ' lesson-option--correct';
              else if (answered && optionIndex === selected) modifier = ' lesson-option--wrong';
              return (
                <button
                  key={option}
                  type="button"
                  className={`lesson-option${modifier}`}
                  disabled={answered}
                  onClick={() => setView({ ...view, selected: optionIndex })}
                >
                  {option}
                </button>
              );
            })}
          </div>
        )}
        {answered && (
          <div className={correct ? 'lesson-feedback lesson-feedback--correct' : 'lesson-feedback lesson-feedback--wrong'} role="status" aria-live="polite">
            <p className="lesson-feedback__title">{correct ? STRINGS.lessonCorrect : STRINGS.lessonWrong}</p>
            <p className="lesson-feedback__body">{question.explanation}</p>
            {!correct && <p className="lesson-feedback__body lesson-feedback__retry">{LESSON_STRINGS.retryNote}</p>}
          </div>
        )}
        {error !== null && (
          <p className="message message--error" role="alert">
            {error}
          </p>
        )}
        <div className="action-bar">
          <button
            type="button"
            className="button button--primary"
            disabled={(!answered && !readyToCheck) || saving}
            onClick={() => (readyToCheck ? setView({ ...view, selected: answerToCheck }) : void advance())}
          >
            {buttonLabel}
          </button>
        </div>
        {confirmLeave && (
          <Dialog title={STRINGS.leaveLessonTitle} onClose={() => setConfirmLeave(false)}>
            <p className="popup__body">{STRINGS.leaveLessonBody}</p>
            <div className="button-row popup__actions">
              <button
                type="button"
                className="button button--secondary"
                onClick={() => {
                  setConfirmLeave(false);
                  setView({ kind: 'list' });
                }}
              >
                {STRINGS.leaveLessonGo}
              </button>
              <button type="button" className="button button--primary" onClick={() => setConfirmLeave(false)}>
                {STRINGS.leaveLessonStay}
              </button>
            </div>
          </Dialog>
        )}
      </main>
    );
  }

  if (view.kind === 'complete') {
    return (
      <main className="screen screen--saved">
        <div className="saved-feedback" role="status" aria-live="polite">
          <div className="saved-feedback__gem" aria-hidden="true">
            ◆
          </div>
          <p className="saved-feedback__title">{STRINGS.lessonCompleteTitle}</p>
          <p className="lesson-complete__lesson">{view.lesson.title}</p>
          <p className="saved-feedback__xp">{view.xp > 0 ? xpLabel(view.xp) : STRINGS.lessonRepeatNote}</p>
          <p className="message">{scoreLabel(view.result.correct, view.result.total)}</p>
        </div>
        <div className="action-bar">
          <button type="button" className="button button--secondary" onClick={() => setView({ kind: 'list' })}>
            {STRINGS.lessonBackToList}
          </button>
          <button type="button" className="button button--primary" onClick={onDone}>
            {STRINGS.lessonFinish}
          </button>
        </div>
      </main>
    );
  }

  const at = now();
  return (
    <main className="screen">
      {/* Tab root: no back button, the tab bar navigates (2026-11-23). */}
      <header className="screen__header">
        <h1 className="screen__title">{STRINGS.lessonListTitle}</h1>
      </header>
      {parsed.problems.length > 0 && <p className="message">{STRINGS.lessonSkippedNote}</p>}
      {events !== null && (
        <LessonPath
          groups={groupLessonsByStage(parsed.lessons, stages)}
          events={events}
          at={at}
          timeZone={timeZone}
          onStart={(lesson) => setView(questionView(lesson, 0, []))}
        />
      )}
    </main>
  );
}
