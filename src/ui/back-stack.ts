/**
 * Story 096 (design/ux/swipe-back.md): going back one step inside the app.
 *
 * While any sub-page or popup is open, the app keeps exactly one extra history step, so Back of
 * the phone (Android), of the browser, or the iPhone edge swipe arrives as a `popstate` and runs
 * the newest handler instead of leaving the app. At a root tab there is no step and Back is left
 * to the system. Pure core with the history injected; the browser wiring is in `use-back.ts`.
 */

/** The part of `window.history` the stack uses. */
export interface HistoryLike {
  pushState(data: unknown, unused: string): void;
  back(): void;
}

/** A way back: the page or popup's close, and the name of where it goes (null for a popup). */
export interface BackEntry {
  /** Returns 'stay' to keep the page open (e.g. "Rời bài?" asked). */
  readonly onBack: () => void | 'stay';
  readonly label: string | null;
}

/** The stack of ways back, newest last. */
export interface BackStack {
  add(entry: BackEntry): number;
  remove(id: number): void;
  /** Call on every `popstate`. */
  onPopState(): void;
  /** Goes back as Back would (the edge swipe). */
  back(): void;
  top(): BackEntry | null;
  size(): number;
}

/** Creates the stack; `defer` runs a check after the current changes (e.g. `setTimeout(fn, 0)`). */
export function createBackStack(history: HistoryLike, defer: (fn: () => void) => void): BackStack {
  const entries: { id: number; entry: BackEntry }[] = [];
  let nextId = 1;
  let step = false;
  let ownBacks = 0;
  const keepStep = () => {
    if (step || entries.length === 0) return;
    history.pushState({ diamondBack: true }, '');
    step = true;
  };
  return {
    add(entry) {
      const id = nextId++;
      entries.push({ id, entry });
      keepStep();
      return id;
    },
    remove(id) {
      const i = entries.findIndex((e) => e.id === id);
      if (i < 0) return;
      entries.splice(i, 1);
      if (entries.length > 0) return;
      // Closed in the app (its own button, a tab): drop the step, unless another page opened.
      defer(() => {
        if (entries.length > 0 || !step) return;
        step = false;
        ownBacks += 1;
        history.back();
      });
    },
    onPopState() {
      if (ownBacks > 0) {
        ownBacks -= 1;
        return;
      }
      step = false;
      const last = entries[entries.length - 1];
      if (last === undefined) return;
      const stay = last.entry.onBack() === 'stay';
      if (!stay) entries.pop();
      keepStep();
    },
    back() {
      if (step) history.back();
    },
    top() {
      return entries[entries.length - 1]?.entry ?? null;
    },
    size() {
      return entries.length;
    },
  };
}

/** Tuning of the iPhone edge swipe (config `swipeBack`). */
export interface SwipeConfig {
  readonly edgePx: number;
  readonly distanceRatio: number;
  /** px per ms that counts as a flick. */
  readonly velocity: number;
}

/** True when a touch starting at `x` may be an edge swipe. Pure. */
export function edgeSwipeStart(x: number, config: SwipeConfig): boolean {
  return x <= config.edgePx;
}

/** After the finger lifts: back past `distanceRatio` of the width or on a flick, else cancel. Pure. */
export function swipeOutcome(dx: number, dy: number, ms: number, width: number, config: SwipeConfig): 'back' | 'cancel' {
  if (dx <= 0 || Math.abs(dy) > Math.abs(dx)) return 'cancel';
  if (dx >= width * config.distanceRatio) return 'back';
  return ms > 0 && dx / ms >= config.velocity && dx >= 30 ? 'back' : 'cancel';
}
