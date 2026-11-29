/**
 * Story 086: a screen made of cards that each load from the server (Cài đặt) is shown once, when
 * every card has loaded or after `maxMs`, instead of growing card by card and jumping.
 */
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

/** True when the screen may be shown: nothing is loading, or the wait reached `maxMs`. Pure. */
export function gateRevealed(pending: number, elapsedMs: number, maxMs: number): boolean {
  return pending === 0 || elapsedMs >= maxMs;
}

interface Gate {
  readonly add: () => () => void;
}

const GateContext = createContext<Gate | null>(null);

/**
 * Wraps the cards. `children` render hidden (laid out, not painted) until {@link gateRevealed};
 * `placeholder` shows meanwhile.
 */
export function ReadyGate({ maxMs, placeholder, children }: { readonly maxMs: number; readonly placeholder: ReactNode; readonly children: ReactNode }) {
  const [pending, setPending] = useState(0);
  const [timedOut, setTimedOut] = useState(false);
  const [shown, setShown] = useState(false);
  // Cards register in their layout effects, after the first render: decide only once they have.
  const [armed, setArmed] = useState(false);
  useEffect(() => setArmed(true), []);
  const add = useCallback(() => {
    setPending((n) => n + 1);
    let done = false;
    return () => {
      if (done) return;
      done = true;
      setPending((n) => n - 1);
    };
  }, []);
  const gate = useRef<Gate>({ add }).current;
  useEffect(() => {
    const t = setTimeout(() => setTimedOut(true), maxMs);
    return () => clearTimeout(t);
  }, [maxMs]);
  // Once shown it stays shown, whatever loads later.
  const revealed = shown || (armed && gateRevealed(pending, timedOut ? maxMs : 0, maxMs));
  useEffect(() => {
    if (revealed && !shown) setShown(true);
  }, [revealed, shown]);
  return (
    <GateContext.Provider value={gate}>
      {!revealed && placeholder}
      <div className={revealed ? 'ready-gate' : 'ready-gate ready-gate--hidden'} aria-hidden={revealed ? undefined : true}>
        {children}
      </div>
    </GateContext.Provider>
  );
}

/** A card inside a {@link ReadyGate} holds it until `ready` is true. Outside a gate it does nothing. */
export function useReadySignal(ready: boolean): void {
  const gate = useContext(GateContext);
  const release = useRef<(() => void) | null>(null);
  useLayoutEffect(() => {
    if (gate === null) return undefined;
    release.current = gate.add();
    return () => release.current?.();
  }, [gate]);
  useEffect(() => {
    if (ready) release.current?.();
  }, [ready]);
}

/** {@link useReadySignal} as an element, for a screen's own loading state. */
export function ReadySignal({ ready }: { readonly ready: boolean }) {
  useReadySignal(ready);
  return null;
}
