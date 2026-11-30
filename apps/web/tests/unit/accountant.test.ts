import { describe, expect, it } from "vitest";
import {
  ACCT_ACTIONS,
  ACCT_INITIAL,
  reduceAcct,
  type AcctAction,
  type AcctSlice,
} from "../../src/accountant/state";
import {
  alreadyShared,
  commentWhy,
  openCount,
  statusOf,
  visibleShares,
  windowWhy,
  type Grant,
} from "../../src/accountant/model";
import { AREAS } from "../../src/accountant/areas";
import { REPORT_CHOICES } from "../../src/accountant/choices";
import { maySee } from "../../src/accountant/useWork";
import { WORDS, say, type WordKey } from "../../src/accountant/words";
import { registry } from "../../src/kernel/registry";
import { readWeb } from "../helpers/files";

const stamp = { by: "Sara", role: "Finance officer", on: "27 Oct 2026" };
const grant: Grant = { name: "Rana", firm: "Firm", email: "r@f.example",
  fromIso: "2026-10-27", toIso: "2026-12-26", stamp };
const run = (s: AcctSlice, ...a: AcctAction[]): AcctSlice =>
  a.reduce((x, y) => reduceAcct(x, y), s);

describe("the time box", () => {
  it("is active inside the window and over after the end date", () => {
    expect(statusOf(null, null, "2026-10-27")).toBe("none");
    expect(statusOf(grant, null, "2026-10-26")).toBe("upcoming");
    expect(statusOf(grant, null, "2026-12-26")).toBe("active");
    expect(statusOf(grant, null, "2026-12-27")).toBe("ended");
    expect(statusOf(grant, stamp, "2026-11-01")).toBe("revoked");
  });

  it("refuses a window with no end, backwards, past or too long", () => {
    const t = "2026-10-27";
    expect(windowWhy(t, "", t)).toBe("no-end");
    expect(windowWhy("", t, t)).toBe("no-start");
    expect(windowWhy(t, "2026-10-01", t)).toBe("backwards");
    expect(windowWhy("2026-09-01", "2026-10-01", t)).toBe("in-past");
    expect(windowWhy(t, "2027-06-01", t)).toBe("too-long");
    expect(windowWhy(t, "2026-12-26", t)).toBeNull();
    expect(windowWhy(t, "2026-12-01", t, "2026-12-26")).toBe("not-later");
    expect(windowWhy(t, "2027-01-05", t, "2026-12-26")).toBeNull();
  });

  it("shows the accountant nothing once the window is not active", () => {
    const s = run(ACCT_INITIAL, { type: "acct-grant", grant },
      { type: "acct-share", draft: { kind: "period", ref: "2026-09",
        note: "", stamp } });
    expect(visibleShares(s.acctShares, "active")).toHaveLength(1);
    for (const st of ["ended", "revoked", "upcoming", "none"] as const) {
      expect(visibleShares(s.acctShares, st)).toEqual([]);
    }
  });
});

describe("the reducer", () => {
  it("grants, extends, revokes and undoes each", () => {
    let s = run(ACCT_INITIAL, { type: "acct-grant", grant });
    expect(s.acctChanges.map((c) => c.what)).toEqual(["given"]);
    const id = `acct-chg-${s.nextAcct}`;
    s = run(s, { type: "acct-extend", toIso: "2027-01-10", stamp });
    expect(s.acctGrant?.toIso).toBe("2027-01-10");
    s = run(s, { type: "acct-extend-undo", toIso: grant.toIso, id });
    expect(s.acctGrant?.toIso).toBe(grant.toIso);
    expect(s.acctChanges).toHaveLength(1);
    s = run(s, { type: "acct-revoke", stamp });
    expect(s.acctRevoked).toEqual(stamp);
    s = run(s, { type: "acct-reinstate" });
    expect(s.acctRevoked).toBeNull();
    expect(run(s, { type: "acct-ungrant" }).acctGrant).toBeNull();
  });

  it("shares once, withdraws and keeps the record", () => {
    let s = run(ACCT_INITIAL, { type: "acct-share", draft: {
      kind: "journal", ref: "PR-1", note: "n", stamp } });
    expect(alreadyShared(s.acctShares, "journal", "PR-1")).toBe(true);
    const id = s.acctShares[0]!.id;
    s = run(s, { type: "acct-withdraw", id, stamp });
    expect(s.acctShares).toHaveLength(1);
    expect(alreadyShared(s.acctShares, "journal", "PR-1")).toBe(false);
    s = run(s, { type: "acct-rewind", id });
    expect(s.acctShares[0]!.withdrawn).toBeNull();
  });

  it("counts open comments, resolves, and reopens on a new one", () => {
    let s = run(ACCT_INITIAL, { type: "acct-comment", shareId: "x",
      side: "accountant", by: "Rana", on: "d", text: " Why? " });
    s = run(s, { type: "acct-comment", shareId: "x", side: "finance",
      by: "Sara", on: "d", text: "Because." });
    expect(s.acctComments[0]!.text).toBe("Why?");
    expect(openCount(s.acctComments, s.acctResolved, "x")).toBe(1);
    s = run(s, { type: "acct-resolve", shareId: "x" });
    expect(openCount(s.acctComments, s.acctResolved, "x")).toBe(0);
    s = run(s, { type: "acct-comment", shareId: "x", side: "accountant",
      by: "Rana", on: "d", text: "Again" });
    expect(s.acctResolved).toEqual([]);
    expect(openCount(s.acctComments, s.acctResolved, "x")).toBe(2);
    expect(commentWhy("  ")).toBe("empty");
    expect(commentWhy("x".repeat(601))).toBe("long");
    expect(commentWhy("ok")).toBeNull();
  });

  it("logs each view in order", () => {
    const s = run(ACCT_INITIAL, { type: "acct-view", shareId: "a",
      by: "Rana", on: "d" }, { type: "acct-view", shareId: "b",
      by: "Rana", on: "d" });
    expect(s.acctViews.map((v) => v.n)).toEqual([1, 2]);
  });
});

describe("the module", () => {
  it("writes an audit line for every action, never the comment", () => {
    const def = registry().audit();
    const make = (action: string, area: string, subject: object,
      summary: string) => ({ action, area, summary, subject });
    const state = run(ACCT_INITIAL, { type: "acct-share", draft: {
      kind: "period", ref: "2026-09", note: "", stamp } });
    const ctx = { s: state, d: {}, make, who: "Sara" } as never;
    for (const type of ACCT_ACTIONS) {
      const h = def.get(type);
      expect([type, h !== undefined]).toEqual([type, true]);
      const id = state.acctShares[0]!.id;
      const line = h!.handle({ type, grant, toIso: "2026-12-26", stamp,
        draft: { kind: "report", ref: "reports.summary", note: "", stamp },
        id, shareId: id, side: "accountant", by: "Rana", on: "d",
        text: "secret words" } as never, ctx) as unknown as
        { summary: string } | null;
      expect([type, line !== null]).toEqual([type, true]);
      expect(line!.summary).not.toMatch(/secret words/);
    }
  });

  it("puts the workspace in Reports for HR and the GM, not IT", () => {
    expect(AREAS).toHaveLength(1);
    expect([AREAS[0]!.roles, AREAS[0]!.noIt])
      .toEqual([["hr", "gm"], true]);
    const base = { readOnly: false, seatGrants: [] as string[] };
    expect(maySee({ ...base, role: "hr" })).toBe(true);
    expect(maySee({ ...base, role: "it" })).toBe(false);
    expect(maySee({ ...base, role: "employee" })).toBe(false);
    expect(maySee({ ...base, role: "employee",
      seatGrants: ["finance_officer"] })).toBe(true);
    expect(maySee({ ...base, role: "employee",
      seatGrants: ["auditor_readonly"] })).toBe(false);
    expect(maySee({ ...base, role: "gm", readOnly: true })).toBe(false);
  });

  it("offers only company-level reports", () => {
    expect(REPORT_CHOICES.map((r) => r.ref)).toEqual(["reports.summary",
      "reports.variance", "reports.departments", "reports.cost-budget"]);
  });
});

describe("the words", () => {
  const pairs = Object.entries(WORDS) as [WordKey, readonly [string,
    string]][];
  const holes = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1] ?? "").sort();

  it("has English and Arabic for every key, with the same holes", () => {
    for (const [k, [en, ar]] of pairs) {
      expect([k, en.trim() === "", ar.trim() === ""])
        .toEqual([k, false, false]);
      expect([k, holes(ar)]).toEqual([k, holes(en)]);
      expect([k, /[؀-ۿ]/.test(ar)]).toEqual([k, true]);
    }
  });

  it("never says approved and makes no claim", () => {
    const all = pairs.map(([, [en]]) => en).join("\n");
    expect(all).not.toMatch(/approv|keka|compliant|certified|\bAI\b/i);
    expect(readWeb("src/accountant/words.ts"))
      .toMatch(/NEEDS NATIVE REVIEW/);
  });

  it("has the ended message in both languages and fills holes", () => {
    expect(say("en", "r.ended")).toBe("This workspace has ended");
    expect(say("ar", "g.done", { name: "N", date: "D" }))
      .not.toMatch(/\{/);
  });
});
