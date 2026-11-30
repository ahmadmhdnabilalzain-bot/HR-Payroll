// @vitest-environment node
import { demoFeed } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { waitingCount } from "../../src/demo/approvals";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, type DemoState, type Role } from "../../src/demo/state";
import { inboxNotes, inboxTasks } from "../../src/home/inbox/model";
import { ACCT_SEED } from "../../src/accountant/seed";
import { ACCT_INITIAL } from "../../src/accountant/state";
import { reportOf } from "../../src/accountant/choices";
import {
  openCount,
  statusOf,
  threadOf,
  visibleShares,
} from "../../src/accountant/model";
import { feedLinesOf } from "../../src/bankfeed/feed";
import { figuresOf, refsOf } from "../../src/bankfeed/model";
import { feedLog, feedMatched } from "../../src/bankfeed/useFeed";
import { reduceFeed } from "../../src/bankfeed/state";

/**
 * G10: screens that read "empty" until an action is taken now open
 * filled in the default story, from seeds that add no figure, task or
 * decision anywhere else. Books integrity, Recurring journals and the
 * Journal export log belong to the books and ledger seeds (not here).
 */
const d = buildDemoData();
const DAY = d.payCalendar().asOf;
const ROLES: Role[] = ["hr", "gm", "it", "manager", "employee"];

/** The start state as it was before the seeds. */
const BARE: DemoState = { ...INITIAL, ...ACCT_INITIAL,
  bankFeed: { pulls: [], refs: {}, seed: null } };

describe("Accountant workspace opens with an accountant", () => {
  it("the start state is the seed", () => {
    expect(INITIAL.acctGrant).toEqual(ACCT_SEED.acctGrant);
    expect(INITIAL.acctShares).toHaveLength(1);
  });
  it("the window is open on the demo day, one item shared", () => {
    const g = INITIAL.acctGrant!;
    expect(statusOf(g, INITIAL.acctRevoked, DAY)).toBe("active");
    const shares = visibleShares(INITIAL.acctShares, "active");
    expect(shares).toHaveLength(1);
    expect(reportOf(shares[0]!.ref)).toBeDefined();
    expect(INITIAL.acctChanges.map((c) => c.what)).toEqual(["given"]);
    expect(INITIAL.acctViews).toHaveLength(1);
  });
  it("the thread is answered and resolved: nothing open", () => {
    const id = INITIAL.acctShares[0]!.id;
    expect(threadOf(INITIAL.acctComments, id).map((c) => c.side))
      .toEqual(["accountant", "finance"]);
    expect(openCount(INITIAL.acctComments, INITIAL.acctResolved, id))
      .toBe(0);
  });
  it("names real demo people by id, so every tenant words them", () => {
    expect(INITIAL.acctGrant!.stamp.by).toBe("emp-001");
    expect(d.employee("emp-001").name.en.length).toBeGreaterThan(0);
  });
});

describe("Bank feeds opens with September's read", () => {
  const log = feedLog(d, INITIAL);
  const sep = d.recon.statement("2026-09").lines;
  it("read 1 is September, from its own statement lines", () => {
    expect(INITIAL.bankFeed.pulls).toEqual([]);
    expect(log.pulls).toHaveLength(1);
    const p = log.pulls[0]!;
    expect(p).toMatchObject({ seq: 1, feed: "demo", period: "2026-09",
      by: "emp-028", on: "2026-09-30", error: "" });
    expect(p.received).toBe(sep.length);
    expect(p.added + p.duplicates).toBe(p.received);
    expect(refsOf(log, "2026-09").size).toBe(p.added);
  });
  it("its figures are not zero", () => {
    const f = figuresOf(log, "demo");
    expect(f.lastGood?.on).toBe("2026-09-30");
    expect(f.received).toBeGreaterThan(0);
    expect(f.errors).toBe(0);
    expect(feedMatched(d, INITIAL, log)).toBeGreaterThan(0);
    expect(figuresOf(log, "live").pulls).toEqual([]);
  });
  it("October's read still brings all 37 lines", async () => {
    const f = figuresOf(log, "demo");
    const got = await demoFeed(feedLinesOf(d.recon.statement("2026-10")))
      .pull(f.lastGood?.through ?? null);
    expect(got.lines).toHaveLength(37);
  });
  it("a read keeps the seed", () => {
    const s = reduceFeed(INITIAL, { type: "feed-pull", fresh: ["R1"],
      pull: { feed: "demo", period: "2026-10", by: "emp-028", on: DAY,
        received: 1, added: 1, duplicates: 0, through: "2026-10-31",
        error: "" } });
    expect(s.bankFeed.seed).toEqual(INITIAL.bankFeed.seed);
    expect(feedLog(d, s).pulls).toHaveLength(2);
  });
  it("a read during the demo is read 2", () => {
    const s: DemoState = { ...INITIAL, bankFeed: { ...INITIAL.bankFeed,
      pulls: [{ seq: 1, feed: "demo", period: "2026-10", by: "emp-028",
        on: DAY, received: 37, added: 36, duplicates: 1,
        through: "2026-10-31", error: "" }] } };
    expect(feedLog(d, s).pulls.map((p) => [p.seq, p.period]))
      .toEqual([[1, "2026-09"], [2, "2026-10"]]);
  });
});

describe("Bank reconciliation shows Payroll expected before loading", () => {
  it("October waits for the statement, with the parts set out", () => {
    expect(INITIAL.recon.loaded["2026-10"]).toBeUndefined();
    const t = d.recon.tie("2026-10");
    expect(String(t.expected)).toBe("110055821");
    expect(String(t.net)).toBe("93373094");
  });
});

describe("Home counts do not move for any role", () => {
  for (const role of ROLES) {
    it(`${role}: tasks, notes and decisions as before`, () => {
      const a = { ...INITIAL, role };
      const b = { ...BARE, role };
      expect(inboxTasks(d, a).length).toBe(inboxTasks(d, b).length);
      expect(inboxTasks(d, a).filter((t) => t.status === "open").length)
        .toBe(inboxTasks(d, b).filter((t) => t.status === "open").length);
      expect(inboxNotes(d, a).length).toBe(inboxNotes(d, b).length);
      expect(waitingCount(d, a)).toBe(waitingCount(d, b));
    });
  }
  it("HR still has 4 waiting for a decision", () => {
    expect(waitingCount(d, { ...INITIAL, role: "hr" })).toBe(4);
  });
  it("the General manager still has 9 open To-dos", () => {
    expect(inboxTasks(d, { ...INITIAL, role: "gm" }).filter((t) =>
      t.status === "open")).toHaveLength(9);
  });
});
