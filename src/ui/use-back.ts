/**
 * Story 096: the browser wiring of {@link createBackStack} — one stack for the app, `popstate`,
 * the {@link useBackHandler} hook, and the iPhone (home-screen app) edge swipe.
 */
import { useEffect, useRef } from 'react';
import gameConfig from '../config/game-config.json';
import { createBackStack, edgeSwipeStart, swipeOutcome } from './back-stack';
import type { BackStack, SwipeConfig } from './back-stack';
import { browserInstallEnvironment } from './install-guide';

const SWIPE: SwipeConfig = gameConfig.swipeBack;

let stack: BackStack | null = null;

/** The app's stack (created on first use in the browser). */
export function backStack(): BackStack {
  if (stack === null) {
    stack = createBackStack(window.history, (fn) => setTimeout(fn, 0));
    window.addEventListener('popstate', () => stack?.onPopState());
  }
  return stack;
}

/**
 * While `active`, Back (phone, browser, edge swipe) runs `onBack` instead of leaving the app.
 * `label` names where it goes ("Hôm nay"), shown under the page while swiping; null for a popup.
 */
export function useBackHandler(active: boolean, onBack: () => void | 'stay', label: string | null = null): void {
  const latest = useRef(onBack);
  latest.current = onBack;
  useEffect(() => {
    if (!active) return undefined;
    const s = backStack();
    const id = s.add({ onBack: () => latest.current(), label });
    return () => s.remove(id);
  }, [active, label]);
}

/** iPhone / iPad running as the home-screen app: iOS gives web apps no back swipe of its own. */
function iosHomeScreenApp(): boolean {
  const env = browserInstallEnvironment();
  return env.standalone && (/iPhone|iPad|iPod/.test(env.userAgent) || (/Macintosh/.test(env.userAgent) && env.maxTouchPoints > 1));
}

function reducedMotion(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * The edge swipe (iPhone home-screen app only; elsewhere the system's own Back gesture already
 * goes through history): from the left 24px, the page follows the finger with "‹ [where]"
 * underneath; past a third of the width or a flick goes back, else it springs back.
 */
export function useEdgeSwipeBack(enabled: boolean = typeof window !== 'undefined' && iosHomeScreenApp()): void {
  useEffect(() => {
    if (!enabled) return undefined;
    let start: { x: number; y: number; t: number } | null = null;
    let page: HTMLElement | null = null;
    let under: HTMLElement | null = null;
    let horizontal: boolean | null = null;
    let dx = 0;
    let dy = 0;
    const reset = () => {
      start = null;
      horizontal = null;
      page = null;
      under = null;
    };
    const onStart = (e: TouchEvent) => {
      const t = e.touches[0];
      const s = backStack();
      if (e.touches.length !== 1 || t === undefined || s.size() === 0 || !edgeSwipeStart(t.clientX, SWIPE)) return;
      start = { x: t.clientX, y: t.clientY, t: Date.now() };
      dx = 0;
      dy = 0;
    };
    const onMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (start === null || t === undefined) return;
      dx = t.clientX - start.x;
      dy = t.clientY - start.y;
      if (horizontal === null && Math.abs(dx) + Math.abs(dy) > 10) {
        horizontal = Math.abs(dx) > Math.abs(dy);
        if (!horizontal) {
          reset();
          return;
        }
        const label = backStack().top()?.label ?? null;
        // A popup closes without the page moving.
        if (label !== null) {
          page = document.querySelector<HTMLElement>('.app-shell main.screen');
          under = document.createElement('div');
          under.className = 'swipe-back__under';
          under.textContent = `‹ ${label}`;
          document.body.prepend(under);
        }
      }
      if (horizontal !== true) return;
      e.preventDefault();
      if (page !== null) {
        page.classList.add('swipe-back__page');
        page.style.transform = `translateX(${Math.max(0, dx)}px)`;
      }
    };
    const onEnd = () => {
      if (start === null || horizontal !== true) {
        reset();
        return;
      }
      const go = swipeOutcome(dx, dy, Date.now() - start.t, window.innerWidth, SWIPE) === 'back';
      const p = page;
      const u = under;
      const finish = () => {
        u?.remove();
        if (p !== null) {
          p.style.transition = '';
          p.style.transform = '';
          p.classList.remove('swipe-back__page');
        }
      };
      if (p === null || reducedMotion()) {
        finish();
        if (go) backStack().back();
      } else {
        p.style.transition = 'transform 200ms ease-out';
        p.style.transform = go ? `translateX(${window.innerWidth}px)` : 'translateX(0)';
        setTimeout(() => {
          if (go) backStack().back();
          // Let the next page render before the moved one is reset.
          setTimeout(finish, go ? 50 : 0);
        }, 200);
      }
      reset();
    };
    document.addEventListener('touchstart', onStart, { passive: true });
    document.addEventListener('touchmove', onMove, { passive: false });
    document.addEventListener('touchend', onEnd);
    document.addEventListener('touchcancel', onEnd);
    return () => {
      document.removeEventListener('touchstart', onStart);
      document.removeEventListener('touchmove', onMove);
      document.removeEventListener('touchend', onEnd);
      document.removeEventListener('touchcancel', onEnd);
    };
  }, [enabled]);
}
