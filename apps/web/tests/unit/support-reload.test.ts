import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FEATURE_OFF, mirrorFeatures, resetFeatures }
  from "../../src/feature-switch/mirror";
import {
  loadStory,
  restartPersistence,
  saveStory,
} from "../../src/demo/persist";
import { INITIAL, reduce, type DemoState } from "../../src/demo/state";
import { mayOpen } from "../../src/nav/registry";
import { seatOf } from "../../src/nav/seats";
import type { AreaRoute } from "../../src/nav/types";
import { freshStory } from "../helpers/story";

/**
 * A support seat after a reload (security review, E). The tab keeps its
 * story; the sign-in and the demo clock are read again at load, as
 * demo/state.tsx does. A revoked or expired seat must stay refused, and
 * a live seat must still open (the control: it proves the story was kept).
 */
beforeEach(() => {
  freshStory();
  mirrorFeatures({ ...FEATURE_OFF, "support-access": true });
});
afterEach(() => {
  resetFeatures();
  freshStory();
});

const NOW = Date.parse("2026-12-01T09:00:00Z");
const DAY = 86_400_000;
const AUDIT: AreaRoute = { section: "reports", rest: ["audit"] };

const seat = (over: Record<string, unknown> = {}) => ({
  id: "sup-1", scopes: ["reports-read"], fromMs: NOW - DAY, toMs: NOW + DAY,
  grantedBy: "hr", revokedAt: null, status: "active",
  supportName: "Demo Support Engineer",
  supportEmail: "support.demo@example.com", ...over,
});

/** The sign-in a support tab makes (the reducer's sign-in action). */
const signIn = (s: DemoState): DemoState => reduce(s, { type: "sign-in",
  role: "employee", meId: null, supportId: "sup-1", supportNow: NOW } as never);

/** Save the tab with the seats, reload, and read the sign-in again. */
function reload(seats: unknown[]): DemoState {
  const granted = { ...signIn(INITIAL), supportSeats: seats } as DemoState;
  saveStory(granted, INITIAL);
  restartPersistence();
  return signIn(loadStory(INITIAL));
}

describe("support seat: a reload keeps the seat, and judges it again", () => {
  it("control: a live seat is still open after a reload", () => {
    const s = reload([seat()]);
    expect(mayOpen(seatOf(s), AUDIT)).toBe(true);
  });
  it("a revoked seat is refused after a reload", () => {
    const s = reload([seat({ revokedAt: NOW - 1 })]);
    expect(mayOpen(seatOf(s), AUDIT)).toBe(false);
  });
  it("an expired seat is refused after a reload", () => {
    const s = reload([seat({ fromMs: NOW - 3 * DAY, toMs: NOW - DAY })]);
    expect(mayOpen(seatOf(s), AUDIT)).toBe(false);
  });
  it("a reload does not resume a seat that was never granted", () => {
    const s = reload([]);
    expect(mayOpen(seatOf(s), AUDIT)).toBe(false);
  });
});
