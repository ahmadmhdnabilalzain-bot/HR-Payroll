import type { SupportScope, SupportSeat } from "@payroll/contract";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FEATURE_OFF, mirrorFeatures, resetFeatures }
  from "../../src/feature-switch/mirror";
import { buildDemoData } from "../../src/demo/data/adapter";
import {
  otherStaff,
  parseSignedIn,
  storedWord,
  supportNowMs,
} from "../../src/demo/sign-in";
import type { AreaRoute } from "../../src/nav/types";
import { mayOpen } from "../../src/nav/registry";
import { seatOf } from "../../src/nav/seats";
import { INITIAL, reduce } from "../../src/demo/state";

/**
 * A support sign-in ("support:<seatId>") read from the stored word, then
 * judged by the shell's guard exactly as the shell calls it: seatOf of
 * the state, then mayOpen (nav/registry.ts). The clock is the demo's.
 */

// The support feature is switched on for this file (feature-switch).
beforeEach(() => mirrorFeatures({ ...FEATURE_OFF, "support-access": true }));
afterEach(() => resetFeatures());

const base = buildDemoData();
const NOW = supportNowMs(base);
const DAY = 24 * 60 * 60 * 1000;

const seat = (over: Partial<SupportSeat> = {}): SupportSeat => ({
  id: "sup-1", scopes: ["reports-read"] as SupportScope[],
  fromMs: NOW - DAY, toMs: NOW + DAY, grantedBy: "hr", revokedAt: null,
  status: "active", supportName: "Demo Support Engineer",
  supportEmail: "support.demo@example.com", ...over,
});

/** The state a stored sign-in word leaves behind (as demo/state.tsx). */
function stateFor(word: string, seats: SupportSeat[] = [seat()]) {
  const who = parseSignedIn(word, otherStaff(base))!;
  return { role: who.role, seatGrants: who.grants ?? [],
    readOnly: who.readOnly === true,
    ...(who.supportId === undefined ? {} : { supportId: who.supportId }),
    supportSeats: seats, supportNow: NOW };
}

/** "#/reports" -> the route the shell parses. */
const at = (hash: string): AreaRoute => {
  const [section, ...rest] = hash.replace(/^#\//, "").split("/");
  return { section, rest } as AreaRoute;
};

const opens = (word: string, hash: string, seats?: SupportSeat[]) =>
  mayOpen(seatOf(stateFor(word, seats)), at(hash));

describe("support sign-in: the stored word", () => {
  it("reads support:<seatId> as the least-privileged seat, never HR",
    () => {
      expect(parseSignedIn("support:sup-1", otherStaff(base)))
        .toEqual({ role: "employee", meId: null, supportId: "sup-1" });
    });
  it("reads an empty seat id as no sign-in", () => {
    expect(parseSignedIn("support:", otherStaff(base))).toBeNull();
  });
  it("writes the word back as it was read", () => {
    expect(storedWord({ role: "hr", meId: null, supportId: "sup-1" }))
      .toBe("support:sup-1");
  });
});

describe("support sign-in: the registry guard", () => {
  it("opens reports for an active seat with reports-read", () => {
    expect(opens("support:sup-1", "#/reports")).toBe(true);
  });
  it("refuses pay-run and payments for the same seat", () => {
    expect(opens("support:sup-1", "#/pay-run")).toBe(false);
    expect(opens("support:sup-1", "#/payments")).toBe(false);
  });
  it("refuses an unknown seat id, without throwing", () => {
    expect(() => opens("support:sup-404", "#/reports")).not.toThrow();
    expect(opens("support:sup-404", "#/reports")).toBe(false);
  });
});

describe("sign-in words that are not support", () => {
  it("leaves hr as the HR persona, opening pay-run", () => {
    expect(parseSignedIn("hr", otherStaff(base)))
      .toEqual({ role: "hr", meId: null });
    expect(opens("hr", "#/pay-run")).toBe(true);
  });
});

describe("support sign-in: the demo store", () => {
  it("the sign-in action carries the seat to the guard, and role clears it",
    () => {
      const s0 = reduce(INITIAL, { type: "sign-in", role: "hr", meId: null,
        supportId: "sup-1", supportNow: NOW });
      expect(s0.supportId).toBe("sup-1");
      const st = { ...s0, supportSeats: [seat()] };
      expect(mayOpen(seatOf(st), at("#/reports"))).toBe(true);
      expect(mayOpen(seatOf(st), at("#/payments"))).toBe(false);
      expect(reduce(s0, { type: "role", role: "hr" }).supportId).toBeNull();
    });
});
