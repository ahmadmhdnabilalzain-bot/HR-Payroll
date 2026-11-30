/**
 * The motion foundation (LEDGER 24cr): the few moves the interface
 * makes, in one place, with one reduced-motion rule.
 *
 * - 80 to 240 ms, ease-out, no bounce. The same values are the CSS
 *   tokens --d-press, --d-hover, --d-settle and --ease (theme/).
 * - Transform and opacity only; nothing hides a figure or delays an
 *   action (every move starts at once and ends on the final state).
 * - Under prefers-reduced-motion nothing travels: `play` returns a
 *   finished animation, so the end state is simply there.
 * - Everything runs through safeAnimate (Web Animations; a browser
 *   without them just shows the end state). CSS handles the pointer
 *   states (button.module.css, the row hairline); this module is for
 *   what only code knows: a save landed, a list arrived.
 * - GSAP stays for the welcome film and charts; a hover, a press or a
 *   settle never needs a timeline.
 */
import { useLayoutEffect, useRef, type RefObject } from "react";
import { reducedMotion } from "../demo/motion";
import { doneAnimation, safeAnimate } from "./safeAnimate";

export { reducedMotion };

/** Milliseconds; theme/tokens.css carries the same numbers. */
export const MS = { press: 80, hover: 120, fast: 160, base: 200,
  settle: 240 } as const;

export const EASE = "cubic-bezier(0.2, 0, 0, 1)";

/**
 * el.animate under the one reduced-motion rule: with reduced motion,
 * or no element, nothing runs and the end state shows at once.
 */
export function play(el: Element | null | undefined,
  keyframes: Keyframe[], ms: number = MS.base): Animation {
  if (el === null || el === undefined || reducedMotion()) {
    return doneAnimation();
  }
  return safeAnimate(el, keyframes, { duration: ms, easing: EASE });
}

/** A save or a sign-off landed: a short settle into place, not a show. */
export function settle(el: Element | null | undefined): Animation {
  return play(el, [{ transform: "translateY(3px)", opacity: 0.7 },
    { transform: "translateY(0)", opacity: 1 }], MS.settle);
}

/** Content arriving: a short rise and fade, from a few pixels down. */
export function reveal(el: Element | null | undefined): Animation {
  return play(el, [{ transform: "translateY(6px)", opacity: 0 },
    { transform: "translateY(0)", opacity: 1 }], MS.base);
}

/** A press on something that is not a button: dips and returns. */
export function press(el: Element | null | undefined): Animation {
  return play(el, [{ transform: "scale(1)" },
    { transform: "scale(0.985)", offset: 0.5 },
    { transform: "scale(1)" }], MS.fast);
}

/**
 * A list arriving: each child reveals a beat after the one before
 * (24 ms apart, at most eight, so a long list is never slow).
 */
export function revealEach(items: Iterable<Element>): Animation[] {
  const out: Animation[] = [];
  let i = 0;
  for (const el of items) {
    if (i >= 8) break;
    out.push(safeAnimateLater(el, i * 24));
    i += 1;
  }
  return out;
}

function safeAnimateLater(el: Element, delay: number): Animation {
  if (reducedMotion()) return doneAnimation();
  return safeAnimate(el, [{ transform: "translateY(6px)", opacity: 0 },
    { transform: "translateY(0)", opacity: 1 }],
  { duration: MS.base, delay, easing: EASE, fill: "backwards" });
}

/**
 * Settles the element each time `key` changes (never on the first
 * render): a row that was saved, a figure that was corrected.
 */
export function useSettle(ref: RefObject<Element | null>, key: unknown)
  : void {
  const first = useRef(true);
  useLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    settle(ref.current);
  }, [ref, key]);
}
