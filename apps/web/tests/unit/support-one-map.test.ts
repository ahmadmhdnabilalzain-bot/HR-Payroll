import { describe, expect, it } from "vitest";
import {
  SUPPORT_ROUTE_MAP,
  supportPathDecision,
} from "../../src/nav/support-route-guard";
import {
  reduceSupportLog,
  supportOn,
  type SupportVisitAction,
} from "../../src/setup/security/support-state";
import type { SupportSeat } from "../../src/api/contract";

/**
 * Support finding C: one route map. The guard and the visit log read the
 * same map, so every route the guard opens is logged as opened, and
 * every route it refuses is logged as refused.
 */

const NOW = 1_800_000_000_000;
const seat: SupportSeat = {
  id: "sup-1", scopes: ["reports-read", "helpdesk-read", "setup-read"],
  fromMs: NOW - 1000, toMs: NOW + 1_000_000, grantedBy: "HR",
  supportName: "Demo Support", supportEmail: "support.demo@example.com",
  revokedAt: null, status: "active",
};

const PATHS = [
  { section: "reports", rest: ["audit"] },
  { section: "reports" },
  { section: "helpdesk", rest: ["tickets"] },
  { section: "helpdesk" },
  { section: "setup", rest: ["company"] },
  { section: "hr" },
  { section: "pay-run", rest: ["review"] },
];

describe("one support route map", () => {
  it("is the only map the visit log reads: no second copy", async () => {
    const state = await import("../../src/setup/security/support-state");
    expect(Object.keys(state)).not.toContain("SUPPORT_ROUTES");
  });

  it("logs every route the guard opens as opened, and the reverse", () => {
    for (const path of PATHS) {
      const id = [path.section, ...(path.rest ?? [])].join(".");
      const guard = supportPathDecision({ seatId: "sup-1", seats: [seat],
        path: path as never, now: NOW });
      const action: SupportVisitAction = { type: "support-visit",
        seatId: "sup-1", scope: Object.hasOwn(SUPPORT_ROUTE_MAP, id)
          ? SUPPORT_ROUTE_MAP[id]! : "reports-read",
        route: id, now: NOW };
      const start = { supportSeats: [seat], supportReasons: {},
        supportLog: [], featureOn: { "support-access": true } } as unknown as
        Parameters<typeof reduceSupportLog>[0];
      const next = reduceSupportLog(start, action);
      const entry = next.supportLog.at(-1)!;
      expect(entry.outcome === "opened").toBe(guard.allowed);
    }
    expect(supportOn({ featureOn: { "support-access": true } as never }))
      .toBe(true);
  });
});

describe("ledger reports under reports-read (web)", () => {
  it("refuses every ledger path to a live reports-read seat", () => {
    const reportsSeat = { ...seat, scopes: ["reports-read" as const] };
    const paths = [
      { section: "ledger", rest: ["profit-and-loss"] },
      { section: "ledger", rest: ["balance-sheet"] },
      { section: "ledger", rest: ["by-dimension"] },
      { section: "ledger", rest: ["trial-balance"] },
      { section: "ledger", rest: ["general-ledger"] },
    ];
    for (const path of paths) {
      const d = supportPathDecision({ seatId: "sup-1",
        seats: [reportsSeat], path: path as never, now: NOW });
      expect(d.allowed).toBe(false);
    }
  });
});
