import { useEffect, useRef, useState } from "react";
import { openBus } from "./channel";
import { nextAnnounce, secondsOf } from "./announce";
import {
  createMachine,
  type Clock,
  type EndReason,
  type Machine,
  type Phase,
} from "./machine";

/** What counts as the person being there. */
const EVENTS = ["pointerdown", "pointermove", "keydown", "touchstart",
  "wheel", "scroll"] as const;

export interface Idle {
  phase: Phase;
  /** Whole seconds left in the warning phase. */
  secs: number;
  /** The seconds the screen reader was last told; null: not yet. */
  said: number | null;
  stay(): void;
  signOutNow(): void;
}

const shown = (): boolean => document.visibilityState !== "hidden";

/**
 * The machine (machine.ts) on the page: while `clock` is given it
 * listens for the person's activity, the tab's visibility and the other
 * tabs, and hands the React side the phase, the seconds left and what
 * to say. With no clock it is off. `onEnd` runs once when the session
 * is to end (the caller signs out).
 */
export function useIdle(cfg: { idleMs: number; countdownMs: number },
  clock: Clock | null, onEnd: (r: EndReason) => void): Idle {
  const [phase, setPhase] = useState<Phase>("active");
  const [secs, setSecs] = useState(0);
  const [said, setSaid] = useState<number | null>(null);
  const machine = useRef<Machine | null>(null);
  const end = useRef(onEnd);
  end.current = onEnd;

  useEffect(() => {
    if (clock === null) return undefined;
    setPhase("active");
    const bus = openBus((m) => machine.current?.remote(m));
    const m = createMachine({ clock, idleMs: cfg.idleMs,
      countdownMs: cfg.countdownMs, visible: shown(), post: bus.post,
      onPhase: setPhase, onEnd: (r) => end.current(r) });
    machine.current = m;
    const act = (): void => m.activity();
    const look = (): void => m.setVisible(shown());
    const wake = (): void => m.tick();
    const opts = { capture: true, passive: true } as const;
    for (const e of EVENTS) addEventListener(e, act, opts);
    document.addEventListener("visibilitychange", look);
    addEventListener("focus", wake);
    return () => {
      for (const e of EVENTS) removeEventListener(e, act, opts);
      document.removeEventListener("visibilitychange", look);
      removeEventListener("focus", wake);
      m.dispose();
      bus.close();
      machine.current = null;
    };
  }, [clock, cfg.idleMs, cfg.countdownMs]);

  useEffect(() => {
    if (phase !== "warning") {
      setSaid(null);
      return undefined;
    }
    let last: number | null = null;
    const look = (): void => {
      const s = secondsOf(machine.current?.remainingMs() ?? 0);
      setSecs(s);
      const mark = nextAnnounce(last, s);
      if (mark !== null) {
        last = mark;
        setSaid(s);
      }
    };
    look();
    // Four looks a second keep the number on its second without drift.
    const h = setInterval(look, 250);
    return () => clearInterval(h);
  }, [phase]);

  return {
    phase, secs, said,
    stay: () => machine.current?.stay(),
    signOutNow: () => machine.current?.signOutNow(),
  };
}
