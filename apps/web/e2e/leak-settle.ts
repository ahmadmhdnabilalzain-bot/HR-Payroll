import type { Page } from "@playwright/test";

/**
 * Settling a route before the leak walk's first scan. A lazily loaded
 * route can show its "Loading" skeleton for a moment after the hash
 * changes, so a scan taken then would read the placeholder and miss a
 * figure that arrives later. The walk waits here until the route has
 * no loading state, has its h1 and has no request in flight. The
 * predicate is pure so tests/unit/leak-settle.test.ts can check it.
 */

/** One overall budget for a route to settle before it is scanned. */
export const SETTLE_TIMEOUT_MS = 15_000;

/** How long the network must stay quiet within one check. */
const QUIET_MS = 1_000;
/** Pause between checks. */
const POLL_MS = 100;
/** Settled checks in a row before the route counts as settled. */
const STABLE_CHECKS = 2;

/** What the walk can read about a route at one moment. */
export type SettleSnapshot = {
  /** A loading skeleton or a bare "Loading" state is on screen. */
  loadingVisible: boolean;
  /** The route's h1 is on screen. */
  hasHeading: boolean;
  /** No request is in flight, so the lazy chunks have arrived. */
  networkIdle: boolean;
};

/** The reasons a snapshot is not yet settled (none when it is). */
export function settleGaps(s: SettleSnapshot): string[] {
  const gaps: string[] = [];
  if (s.loadingVisible) gaps.push("a loading skeleton or Loading state");
  if (!s.hasHeading) gaps.push("no h1 heading");
  if (!s.networkIdle) gaps.push("network still busy (lazy chunks)");
  return gaps;
}

/** True when the route may be scanned. */
export function isSettled(s: SettleSnapshot): boolean {
  return settleGaps(s).length === 0;
}

/**
 * Reads the DOM half of a snapshot from the global `document`. It is
 * self-contained (no outer names, no spread) so Playwright can run it
 * in the page, and the unit test calls it on jsdom's document.
 */
export function readDomSnapshot(): Omit<SettleSnapshot, "networkIdle"> {
  const shown = (el: Element): boolean => {
    for (let n: Element | null = el; n !== null; n = n.parentElement) {
      if (n.hasAttribute("hidden")) return false;
      const cs = getComputedStyle(n);
      if (cs.display === "none" || cs.visibility === "hidden") return false;
    }
    return true;
  };
  const root: ParentNode = document.querySelector("main") ?? document.body;
  const busy = Array.from(
    root.querySelectorAll('[role="status"][aria-busy="true"]'),
  ).some(shown);
  const bare = /^Loading(?:\.{1,3}|…)?$/;
  const bareLoading = Array.from(root.querySelectorAll("*")).some((el) =>
    el.children.length === 0 && bare.test((el.textContent ?? "").trim())
    && shown(el));
  const heading = Array.from(document.querySelectorAll("h1")).some(shown);
  return { loadingVisible: busy || bareLoading, hasHeading: heading };
}

/**
 * Waits until the route at `hash` has settled, then returns. The
 * snapshot must read settled on STABLE_CHECKS checks in a row. If the
 * whole budget passes first, the test fails here, naming the route and
 * what was still loading: the scan is never skipped or run anyway.
 */
export async function settleRoute(page: Page, hash: string): Promise<void> {
  const deadline = Date.now() + SETTLE_TIMEOUT_MS;
  let stable = 0;
  let last: string[] = ["no check ran"];
  while (Date.now() < deadline) {
    const dom = await page.evaluate(readDomSnapshot);
    const networkIdle = await page.waitForLoadState("networkidle",
      { timeout: QUIET_MS }).then(() => true, () => false);
    const gaps = settleGaps({ ...dom, networkIdle });
    if (gaps.length === 0) {
      stable += 1;
      if (stable >= STABLE_CHECKS) return;
    } else {
      stable = 0;
      last = gaps;
    }
    await page.waitForTimeout(POLL_MS);
  }
  throw new Error(`route ${hash} did not settle within ` +
    `${SETTLE_TIMEOUT_MS} ms: still ${last.join("; ")}`);
}
