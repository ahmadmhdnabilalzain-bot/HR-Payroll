import { reducedMotion } from "../demo/motion";
import { SECTIONS } from "../demo/route";
import { safeAnimate } from "./safeAnimate";
import { hasViewTransitions, safeTransition } from "./viewTransition";

/**
 * Route motion between sections: the page slides 24 to 32 px the
 * reading way and cross-fades (old out over --dur-base, new in over
 * --dur-slow; theme/shell-motion.css), while the top bar, the group
 * tabs and the phone tabs stay put and stay live, so the tab
 * indicator glides inside them (ui/glide.ts).
 *
 * - Which changes: a new section, or a sibling area in the group tabs.
 *   A record's own tabs, a record under its list (ui/templates/
 *   listMotion.ts owns that), the opening and anything a script sends
 *   (the role switch's own crossfade) just render.
 * - Direction: forward when the target sits later in the group tabs,
 *   or later in the bar's section order; back the other way. Mirrored
 *   in Arabic (RTL). Unknown: a plain cross-fade.
 * - No View Transitions API, WebKit, or reduced motion: it just
 *   renders (ui/viewTransition.ts, which also caps every transition).
 * - Interruptible: a new navigation skips the running one to its end
 *   (the browser's rule) and starts from the page as it now is.
 */

/**
 * Snapshot motion (the View Transitions API) is off for route changes.
 * While a view transition runs, its callback pending or its layers
 * animating, Chromium sends every click to the root element whatever
 * the layers' pointer-events say, so a click in the first 0.25 to
 * 1.5 s after a change was swallowed (dead-click audit, 27 Nov). The
 * page now changes at once, pressable from the first frame (no fade
 * either: a page held part-transparent reads as low contrast and is
 * still "arriving"). Turn this on only with a way to keep clicks live.
 */
export const SNAPSHOT_MOTION = false;

/** The transition in flight, so only its own end clears the flags. */
let running = 0;

const sectionOf = (hash: string): string =>
  hash.replace(/^#\/?/, "").split("/")[0] ?? "";

/** The index of `hash` among the group tabs on screen, or -1. */
function tabIndex(hash: string): number {
  const links = [...document.querySelectorAll<HTMLAnchorElement>(
    "[data-vt='tabs'] a[href]")];
  return links.findIndex((a) => a.getAttribute("href") === hash);
}

function currentTab(): number {
  const links = [...document.querySelectorAll<HTMLAnchorElement>(
    "[data-vt='tabs'] a[href]")];
  return links.findIndex((a) => a.getAttribute("aria-current") === "page");
}

/** +1 forward, -1 back, 0 for no slide; null: do not animate. */
export function directionOf(from: string, to: string): number | null {
  const a = sectionOf(from);
  const b = sectionOf(to);
  const sibling = tabIndex(to);
  if (sibling >= 0) {
    const here = currentTab();
    if (here === sibling) return null;
    return here < 0 ? 0 : sibling > here ? 1 : -1;
  }
  if (a === b || a === "welcome" || b === "welcome") return null;
  const order = (s: string): number => {
    const i = (SECTIONS as readonly string[]).indexOf(s === "" ? "home" : s);
    return i;
  };
  const i = order(a);
  const j = order(b);
  return i < 0 || j < 0 || i === j ? 0 : j > i ? 1 : -1;
}

/** Waits (a few frames at most) for the new page's heading. */
function settled(): Promise<void> {
  return until(() => document.querySelector("main h1") !== null, 240);
}

/**
 * Pace: "page" slides 24 to 32 px, out over --dur-base, in over
 * --dur-slow. "quick" (the role switch) fades out over 120 ms, then
 * in over 200 ms: no frame holds both pages, and the faint stretch
 * between them is a frame or two.
 */
type Pace = "page" | "quick";

/** Runs `change` inside the route transition, in direction `dir`. */
function run(dir: number, pace: Pace,
  change: () => Promise<void> | void): void {
  const html = document.documentElement;
  const rtl = getComputedStyle(html).direction === "rtl";
  html.style.setProperty("--route-dir", String(rtl ? -dir : dir));
  html.dataset["routeMotion"] = dir > 0 ? "forward" : dir < 0 ? "back"
    : "fade";
  html.dataset["routePace"] = pace;
  const id = ++running;
  safeTransition(change, () => {
    if (running !== id) return;
    delete html.dataset["routeMotion"];
    delete html.dataset["routePace"];
    html.style.removeProperty("--route-dir");
  });
}

/** Whether a route transition can play now. */
export function canMove(): boolean {
  return SNAPSHOT_MOTION && !reducedMotion() && hasViewTransitions()
    && document.querySelector("main")?.closest("[inert]") == null;
}

/**
 * A quick move inside one place (the role switch): the top bar holds
 * still and the page fades through, 8 px the way of travel (`dir` 1,
 * -1, or 0 for none, in place). `change` makes the
 * change; `ready` resolves once the new page is on screen (the old
 * one stays until then, so no blank frame shows). Without the View
 * Transitions API, or with reduced motion, it just changes.
 */
export function moveWithin(dir: number, change: () => void,
  ready: () => boolean = () => true): void {
  if (!canMove()) {
    change();
    return;
  }
  run(dir, "quick", () => {
    change();
    return until(ready);
  });
}

/**
 * Resolves once `ready()` holds, or after `ms` at most. Polled on a
 * timer, not on animation frames: while a view transition waits for
 * its update, the browser runs no frames, so a frame loop would stall
 * until the browser gives up on the transition (about 4 s).
 */
function until(ready: () => boolean, ms = 400): Promise<void> {
  const end = performance.now() + ms;
  return new Promise((done) => {
    const tick = (): void => {
      if (ready() || performance.now() > end) done();
      else setTimeout(tick, 16);
    };
    tick();
  });
}

/** A motion token in ms ("160ms" on <html>), or `fallback`. */
function tokenMs(name: string, fallback: number): number {
  const v = parseFloat(getComputedStyle(document.documentElement)
    .getPropertyValue(name));
  return Number.isFinite(v) ? v : fallback;
}

/**
 * The page under the shell's own rows: <main>'s children, stepping
 * into a single wrapper that holds the group tabs, which stay put.
 */
function pageParts(): Element[] {
  let at: Element | null = document.querySelector("main");
  while (at !== null && at.children.length === 1 &&
    at.firstElementChild?.querySelector("[data-vt]") != null) {
    at = at.firstElementChild;
  }
  return at === null ? [] : [...at.children]
    .filter((el) => !el.matches("[data-vt]"));
}

/**
 * The route cross-fade without snapshots (SNAPSHOT_MOTION is off): the
 * new page is already in place, live and pressable, and fades in over
 * --dur-route-in. Opacity only, through safeAnimate and with no fill,
 * so pointer events never stop, nothing stays part-faded if the
 * animation is dropped, and a browser without Web Animations simply
 * shows the page. The old page's 90 ms fade-out needs its picture
 * (a snapshot), so it is left out: no frame holds a page that is gone.
 * Reduced motion: nothing moves.
 */
function crossFadeIn(): void {
  if (reducedMotion() || typeof requestAnimationFrame !== "function") {
    return;
  }
  // After React has drawn the new page (it renders on the next task).
  requestAnimationFrame(() => {
    const ms = tokenMs("--dur-route-in", 160);
    if (ms < 1) return;
    for (const el of pageParts()) {
      safeAnimate(el, [{ opacity: 0 }, { opacity: 1 }], { duration: ms,
        easing: "cubic-bezier(0.2, 0.7, 0.2, 1)" });
    }
  });
}

/**
 * Renders the change from `from` to `to` with the section slide when
 * it is one; returns false (and renders nothing) when it is not, so
 * the caller renders as before.
 */
export function slideRoute(from: string, to: string, render: () => void,
  trusted: boolean): boolean {
  // Script-sent changes and the opening (an inert product) just render.
  if (!trusted) return false;
  const dir = directionOf(from, to);
  if (dir === null) return false;
  if (!canMove()) {
    // No snapshot: the page changes at once, live. Numbers, not
    // { behavior: "instant" } (Safari before 16.4 throws on it).
    render();
    scrollTo(scrollX, 0);
    crossFadeIn();
    return true;
  }
  run(dir, "page", () => {
    render();
    // Safari before 16.4 throws on behavior "instant"; this is instant.
    scrollTo(scrollX, 0);
    return settled();
  });
  return true;
}
