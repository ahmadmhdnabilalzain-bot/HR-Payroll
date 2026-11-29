/**
 * The idle state machine: plain code with an injected clock, so tests
 * drive it with fake timers and the React side stays thin.
 *
 *   active   the person is working; the idle timer runs
 *   warning  "Still there?" is up; the countdown runs
 *   ended    signed out; nothing runs
 *
 * It is driven by one number, the time of the last activity, never by
 * timeouts added up: a throttled background tab or a sleeping laptop
 * wakes up and still lands in the right phase. The sign-out is at
 * `last + idleMs + countdownMs`. A tab that is hidden sets no timer
 * while active (nothing is on screen to remind); when it is shown
 * again it checks the clock: past the idle time it shows the dialog
 * with the time that is left, past the sign-out time it signs out.
 * In the warning phase the countdown runs even when the tab is hidden.
 * Only an explicit answer closes the dialog in its own tab; activity
 * there does not. Another tab's activity or answer does.
 */
export type Phase = "active" | "warning" | "ended";

/** Why it ended: the countdown ran out, the person chose to, or
 * another tab ended the session. */
export type EndReason = "timeout" | "manual" | "remote";

/** What tabs tell each other (channel.ts). */
export type Message =
  | { type: "activity"; at: number }
  | { type: "stay"; at: number }
  | { type: "out" };

/** The page's clock: made in main.tsx, the one place that reads the
 * real time (the boundaries test), and handed down by context. */
export interface Clock {
  now(): number;
  /** Runs `fn` after `ms`; returns the way to cancel it. */
  after(fn: () => void, ms: number): () => void;
}

/** Activity closer together than this is one event. */
export const ACTIVITY_GAP_MS = 1000;
/** Other tabs hear about activity at most this often. */
export const POST_GAP_MS = 5000;

export interface MachineOptions {
  idleMs: number;
  countdownMs: number;
  clock: Clock;
  /** Is the tab shown now? Default yes. */
  visible?: boolean;
  /** Tells the other tabs. */
  post?(m: Message): void;
  onPhase(p: Phase): void;
  onEnd(reason: EndReason): void;
}

export interface Machine {
  phase(): Phase;
  /** Milliseconds until the sign-out; 0 when not warning. */
  remainingMs(): number;
  /** The person did something here (pointer, key, touch, scroll). */
  activity(): void;
  /** "Stay signed in". */
  stay(): void;
  /** "Sign out now". */
  signOutNow(): void;
  /** A message from another tab. */
  remote(m: Message): void;
  setVisible(v: boolean): void;
  /** Look at the clock again (a timer may have been throttled). */
  tick(): void;
  dispose(): void;
}

export function createMachine(o: MachineOptions): Machine {
  const clock = o.clock;
  let last = clock.now();
  let sentAt = Number.NEGATIVE_INFINITY;
  let phase: Phase = "active";
  let visible = o.visible ?? true;
  let cancel: (() => void) | null = null;

  const deadline = (): number => last + o.idleMs + o.countdownMs;
  const clear = (): void => {
    cancel?.();
    cancel = null;
  };
  const enter = (p: Phase): void => {
    if (p === phase) return;
    phase = p;
    o.onPhase(p);
  };
  const end = (reason: EndReason): void => {
    clear();
    enter("ended");
    if (reason !== "remote") o.post?.({ type: "out" });
    o.onEnd(reason);
  };
  const schedule = (): void => {
    clear();
    if (phase === "ended") return;
    if (phase === "active" && !visible) return;
    const at = phase === "active" ? last + o.idleMs : deadline();
    cancel = clock.after(tick, Math.max(0, at - clock.now()));
  };
  function tick(): void {
    cancel = null;
    if (phase === "ended") return;
    if (phase === "active" && !visible) return;
    const t = clock.now();
    if (t >= deadline()) {
      end("timeout");
      return;
    }
    if (t >= last + o.idleMs) enter("warning");
    schedule();
  }
  const back = (): void => {
    enter("active");
    schedule();
  };
  schedule();

  return {
    phase: () => phase,
    remainingMs: () => phase === "warning"
      ? Math.max(0, deadline() - clock.now()) : 0,
    activity() {
      if (phase !== "active") return;
      const t = clock.now();
      // Asleep or throttled past the idle time: that is not activity.
      if (t >= last + o.idleMs) {
        tick();
        return;
      }
      if (t - last < ACTIVITY_GAP_MS) return;
      last = t;
      schedule();
      if (t - sentAt >= POST_GAP_MS) {
        sentAt = t;
        o.post?.({ type: "activity", at: t });
      }
    },
    stay() {
      if (phase !== "warning") return;
      if (clock.now() >= deadline()) {
        end("timeout");
        return;
      }
      last = clock.now();
      o.post?.({ type: "stay", at: last });
      back();
    },
    signOutNow() {
      if (phase !== "ended") end("manual");
    },
    remote(m) {
      if (phase === "ended") return;
      if (m.type === "out") {
        clear();
        enter("ended");
        o.onEnd("remote");
        return;
      }
      last = Math.max(last, Math.min(m.at, clock.now()));
      if (phase === "warning" && clock.now() < last + o.idleMs) back();
      else schedule();
    },
    setVisible(v) {
      visible = v;
      if (v) tick();
      else schedule();
    },
    tick,
    dispose() {
      clear();
      phase = "ended";
    },
  };
}
