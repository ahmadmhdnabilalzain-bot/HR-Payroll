import { auditCatalogs, type Flat } from "@payroll/glossary";
import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import type { DemoData } from "../../src/demo/data/types";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { hirecost as AR } from "../../src/i18n/ar/hirecost";
import { hirecost as EN } from "../../src/i18n/en/hirecost";
import { flatten } from "../../src/i18n/t";
import { budgetRows } from "../../src/people/hiring/model";
import { reqViews } from "../../src/recruiting/reqs";
import {
  closedOn, costOfHire, decided, deptRows, dueList, monthRows, reqCosts,
  sampleRecords,
} from "../../src/hirecost/calc";
import { project } from "../../src/hirecost/emir";
import { effectLines } from "../../src/hirecost/EmirCard";
import {
  HIRECOST_INITIAL, addMonths, perHire, sum, whyNotCost,
} from "../../src/hirecost/model";
import { retentionLines } from "../../src/hirecost/RetentionPage";
import type { HireCostOp } from "../../src/hirecost/state";
import { sayIn } from "../../src/hirecost/words";

/**
 * Cost of hire, the Emiratisation plan on a requisition and candidate
 * data retention: the records start empty, every amount is typed by the
 * client, nothing is deleted, the budget is only read, and each action
 * writes an audit line without an amount or a name.
 */
const d = buildDemoSource().at({});
const as = (role: Role, s: DemoState = INITIAL): DemoState =>
  ({ ...s, role, meId: null, seatGrants: [] });
const hc = (o: HireCostOp): Action => ({ type: "hc", ...o } as Action);
const stamp = { by: "emp-x", on: "2026-10-27T10:00:00+04:00" };
const go = (s: DemoState, ...ops: HireCostOp[]): DemoState =>
  ops.reduce((n, o) => reduce(n, hc(o)), s);
const reqs = (s: DemoState) => reqViews(d, s);
const hr = as("hr");
const first = reqs(hr)[0]!.key;
const add = (o: Partial<Extract<HireCostOp, { op: "cost-add" }>> = {}):
  HireCostOp => ({ op: "cost-add", reqKey: first, hire: "",
  kind: "agency", fils: 1_800_000, minutes: 0, note: "",
  cdate: "2026-10-20", ...stamp, ...o });

describe("a new company starts empty", () => {
  it("has no record, no hourly cost, no period, no plan", () => {
    const h = HIRECOST_INITIAL.hireCost;
    expect(h.records).toEqual([]);
    expect(h.hourlyFils).toBeNull();
    expect(h.retentionMonths).toBeNull();
    expect(h.plans).toEqual({});
    expect(INITIAL.hireCost).toEqual(h);
  });

  it("leaves the hiring budget exactly as it was", () => {
    const before = JSON.stringify(budgetRows(d, hr), (_k, v) =>
      typeof v === "bigint" ? String(v) : v);
    const s = go(hr, { op: "hourly", fils: 35_000, ...stamp }, add(),
      add({ kind: "interview", fils: 0, minutes: 60 }));
    const after = JSON.stringify(budgetRows(d, s), (_k, v) =>
      typeof v === "bigint" ? String(v) : v);
    expect(after).toBe(before);
    expect(d.hiring.totals(budgetRows(d, s)).left).toBe(
      d.hiring.totals(budgetRows(d, hr)).left);
  });
});

describe("cost records", () => {
  it("adds a cost and totals it per requisition", () => {
    const s = go(hr, add(), add({ kind: "advert", fils: 240_000 }));
    expect(s.hireCost.records).toHaveLength(2);
    const r = reqCosts(d, s, s.hireCost.records).find((x) =>
      x.req.key === first)!;
    expect(r.total).toBe(2_040_000);
    expect(r.kinds.agency).toBe(1_800_000);
    expect(r.kinds.advert).toBe(240_000);
  });

  it("costs interview time from the company's own hourly cost", () => {
    const refused = go(hr, add({ kind: "interview", fils: 0,
      minutes: 90 }));
    expect(refused.hireCost.records).toEqual([]);
    const s = go(hr, { op: "hourly", fils: 35_000, ...stamp },
      add({ kind: "interview", fils: 0, minutes: 90 }));
    const rec = s.hireCost.records[0]!;
    expect(rec.fils).toBe(52_500);
    expect(rec.rateFils).toBe(35_000);
    // Changing the hourly cost later does not move a record made.
    const later = go(s, { op: "hourly", fils: 70_000, ...stamp });
    expect(later.hireCost.records[0]!.fils).toBe(52_500);
  });

  it("holds no fee amount: a visa fee is only what was typed", () => {
    const s = go(hr, add({ kind: "visa", fils: 123_400 }));
    expect(s.hireCost.records[0]!.fils).toBe(123_400);
    expect(go(hr, add({ kind: "visa", fils: 0 })).hireCost.records)
      .toEqual([]);
    expect(whyNotCost({ reqKey: first, kind: "visa", fils: -5,
      minutes: 0, on: "2026-10-20" }, null)).toBe("bad-amount");
    expect(whyNotCost({ reqKey: first, kind: "visa", fils: 1.5,
      minutes: 0, on: "2026-10-20" }, null)).toBe("bad-amount");
    expect(whyNotCost({ reqKey: first, kind: "nope", fils: 5,
      minutes: 0, on: "2026-10-20" }, null)).toBe("bad-kind");
    expect(whyNotCost({ reqKey: "", kind: "visa", fils: 5,
      minutes: 0, on: "2026-10-20" }, null)).toBe("need-req");
    expect(whyNotCost({ reqKey: first, kind: "visa", fils: 5,
      minutes: 0, on: "20 Oct" }, null)).toBe("bad-date");
  });

  it("voids with a reason and keeps the record", () => {
    const s = go(hr, add());
    const id = s.hireCost.records[0]!.id;
    const bare = go(s, { op: "cost-void", id, reason: " ", ...stamp });
    expect(bare.hireCost.records[0]!.voided).toBeNull();
    const v = go(s, { op: "cost-void", id, reason: "Entered twice",
      ...stamp });
    expect(v.hireCost.records).toHaveLength(1);
    expect(v.hireCost.records[0]!.voided?.reason).toBe("Entered twice");
    expect(sum(v.hireCost.records)).toBe(0);
    expect(go(v, { op: "cost-void", id, reason: "again", ...stamp })
      .hireCost.log).toHaveLength(v.hireCost.log.length);
  });

  it("is for HR and the General manager only, and never read only",
    () => {
      for (const role of ["it", "employee", "manager"] as const) {
        expect(go(as(role), add()).hireCost.records).toEqual([]);
      }
      expect(go(as("gm"), add()).hireCost.records).toHaveLength(1);
      expect(go({ ...hr, readOnly: true }, add()).hireCost.records)
        .toEqual([]);
    });

  it("gives a per-hire figure rounded half up, none without a hire",
    () => {
      expect(perHire(100, 3)).toBe(33);
      expect(perHire(101, 2)).toBe(51);
      expect(perHire(100, 0)).toBeNull();
      const s = go(hr, add());
      const rows = reqCosts(d, s, s.hireCost.records);
      const filled = rows.find((r) => r.hires.length > 0)!;
      expect(filled.perHire).toBe(Math.round(filled.total /
        filled.hires.length));
      expect(rows.find((r) => r.hires.length === 0)!.perHire).toBeNull();
    });

  it("names one hire's costs", () => {
    const filled = reqCosts(d, hr, []).find((r) => r.hires.length > 0)!;
    const who = filled.hires[0]!.id;
    const s = go(hr, add({ reqKey: filled.req.key, hire: who,
      fils: 700_000 }), add({ reqKey: filled.req.key, fils: 100_000 }));
    expect(costOfHire(s.hireCost.records, who)).toBe(700_000);
  });
});

describe("the reports", () => {
  it("sets cost by department beside the budget, and by month", () => {
    const filled = reqCosts(d, hr, []).find((r) => r.hires.length > 0)!;
    const s = go(hr, add({ reqKey: filled.req.key, fils: 1_000_000,
      cdate: "2026-09-10" }), add({ reqKey: filled.req.key,
      kind: "advert", fils: 500_000, cdate: "2026-10-01" }));
    const dept = deptRows(d, s, s.hireCost.records).find((r) =>
      r.departmentId === filled.req.departmentId)!;
    expect(dept.total).toBe(1_500_000);
    expect(dept.hires).toBe(1);
    expect(dept.perHire).toBe(1_500_000);
    expect(dept.budget).toBeGreaterThan(0);
    expect(dept.shareBps).toBe(Math.round(1_500_000 * 10000 /
      dept.budget));
    const months = monthRows(d, s, s.hireCost.records);
    expect(months.map((m) => m.month)).toContain("2026-09");
    expect(months.find((m) => m.month === "2026-09")!.total)
      .toBe(1_000_000);
    expect(months.find((m) => m.month === "2026-09")!.perHire)
      .toBeNull();
    expect(months.find((m) => m.month === "2026-08")!.hires).toBe(1);
  });

  it("keeps the sample set apart from the client's records", () => {
    const sample = sampleRecords(d, hr);
    expect(sample.length).toBeGreaterThan(0);
    expect(sample.every((r) => r.by === "sample" &&
      r.id.startsWith("sample-"))).toBe(true);
    expect(hr.hireCost.records).toEqual([]);
    const sum0 = sum(deptRows(d, hr, []).map((r) => ({ fils: r.total }) as
      never));
    expect(sum0).toBe(0);
  });
});

describe("the Emiratisation plan on a requisition", () => {
  it("needs a reason to mark a post, and can take it back", () => {
    expect(go(hr, { op: "emir-plan", reqKey: first, planned: true,
      reason: " ", ...stamp }).hireCost.plans).toEqual({});
    const s = go(hr, { op: "emir-plan", reqKey: first, planned: true,
      reason: "Backfill with a graduate", ...stamp });
    expect(s.hireCost.plans[first]?.planned).toBe(true);
    const off = go(s, { op: "emir-plan", reqKey: first, planned: false,
      reason: "", ...stamp });
    expect(off.hireCost.plans[first]?.planned).toBe(false);
  });

  const asMoHRE = (s: DemoState): DemoState => ({ ...s,
    intel: { ...s.intel, settings: { ...s.intel.settings,
      regime: "MOHRE_50" } } });
  const r0 = reqs(hr)[0]!;
  const pay = { templateId: "", title: "", pkg: { basic: 800_000,
    housing: 300_000, transport: 100_000, other: 0 }, yearsMin: 0,
  nationality: "any", reasonNote: "", chain: "hr-gm" as const };
  const withPay = { ...r0, request: { ...r0.request, extras: pay } };

  it("shows 'Not computed' for a sector the pack does not confirm", () => {
    const p = project(d, hr, r0);
    expect(p.whyNot).toBe("sector");
    expect(p.after.have).toBeNull();
    const lines = effectLines(sayIn("en"), p).join("|");
    expect(lines).toContain("Not computed");
    expect(lines).not.toMatch(/fine|penalt/i);
  });

  it("needs the pay package for the count, and says so", () => {
    const p = project(d, asMoHRE(hr), r0);
    expect(p.noPay).toBe(true);
    expect(p.after.have).toBeNull();
    const q = project(d, asMoHRE(hr), withPay);
    expect(q.noPay).toBe(false);
    expect(q.after.headcount).toBe(q.before.headcount + 1);
    expect(q.after.skilled).toBe(q.before.skilled + 1);
  });

  it("needs HR to record the notification in the 20 to 49 band", () => {
    const p = project(d, asMoHRE(hr), withPay);
    expect(p.before.band).toBe("mid");
    expect(p.whyNot).toBe("mid-input");
    const s = asMoHRE({ ...hr, emirati: { ...hr.emirati, company:
      { ...hr.emirati.company, notified: "yes" } } });
    const q = project(d, s, withPay);
    expect(q.whyNot).toBeNull();
    expect(q.after.mid!.made).toBe(q.before.mid!.made + 1);
  });

  it("reads the target for a large company on a day the pack states",
    () => {
      const people = d.workforce.seed.people;
      const more = Array.from({ length: 24 }, (_, i) => ({ ...people[0]!,
        id: `x-${String(i)}`, nationality: "IN", uaeNational: false,
        skilled: true }));
      const big = { ...d, workforce: { ...d.workforce, seed: {
        ...d.workforce.seed, people: [...people, ...more] } } } as
        DemoData;
      const p = project(big, asMoHRE(hr), withPay);
      expect(p.before.band).toBe("large");
      expect(p.whyNot).toBeNull();
      expect(p.after.view?.required).not.toBeNull();
      expect(p.after.have!).toBeGreaterThanOrEqual(p.before.have!);
      const text = effectLines(sayIn("en"), p).join("|");
      expect(text).toContain("as we read the target");
    });
});

describe("candidate data retention", () => {
  const set = (n: number | null) => go(hr, { op: "retention", months: n,
    ...stamp });
  it("has no built-in period and nothing is due while it is unset",
    () => {
      expect(hr.hireCost.retentionMonths).toBeNull();
      expect(dueList(d, hr, null, {})).toEqual([]);
      expect(retentionLines(sayIn("en"), null, "27 October 2026")
        .join(" ")).toContain("No period is set");
    });

  it("accepts a whole number of months only", () => {
    expect(set(6).hireCost.retentionMonths).toBe(6);
    for (const bad of [0, -1, 1.5, 121]) {
      expect(set(bad).hireCost.retentionMonths).toBeNull();
    }
    expect(go(set(6), { op: "retention", months: null, ...stamp })
      .hireCost.retentionMonths).toBeNull();
  });

  it("lists candidates past the client's own date, from the later of " +
    "the close and the last activity", () => {
    const s = set(1);
    const due = dueList(d, s, 1, s.hireCost.reviews);
    expect(due.length).toBeGreaterThan(0);
    for (const r of due) {
      expect(r.dueOn).toBe(addMonths(r.lastOn > r.closedOn ? r.lastOn
        : r.closedOn, 1));
      expect(r.dueOn <= d.hiring.asOf).toBe(true);
      expect(closedOn(r.req)).toBe(r.closedOn);
      expect(r.cand.stageNow).not.toBe("hired");
      expect(r.cand.poolNow).toBe(false);
    }
    // A longer period moves everyone out of the list.
    expect(dueList(d, s, 12, {})).toEqual([]);
  });

  it("records each decision, never deletes, and takes the row off",
    () => {
      const s = set(1);
      const row = dueList(d, s, 1, {})[0]!;
      const act = (decision: "reviewed" | "erase-request" | "keep",
        reason = ""): DemoState => go(s, { op: "review",
        candId: row.cand.id, decision, reason, dueOn: row.dueOn,
        ...stamp });
      expect(act("keep").hireCost.reviews).toEqual({});
      for (const k of ["reviewed", "erase-request"] as const) {
        const n = act(k);
        expect(n.hireCost.reviews[row.cand.id]?.decision).toBe(k);
        expect(dueList(d, n, 1, n.hireCost.reviews)
          .some((x) => x.cand.id === row.cand.id)).toBe(false);
        expect(decided(d, n, n.hireCost.reviews)).toHaveLength(1);
      }
      const kept = act("keep", "Open dispute");
      expect(kept.hireCost.reviews[row.cand.id]?.reason)
        .toBe("Open dispute");
      // Nothing was removed from the recruiting log.
      expect(kept.recLog).toEqual(s.recLog);
    });
});

describe("every action writes an audit line without amounts or names", () => {
  const filled = reqCosts(d, hr, []).find((r) => r.hires.length > 0)!;
  const ops: HireCostOp[] = [
    { op: "hourly", fils: 35_000, ...stamp },
    add({ fils: 987_654 }),
    { op: "cost-void", id: "hc-2", reason: "Mistyped", ...stamp },
    { op: "emir-plan", reqKey: first, planned: true,
      reason: "Graduate scheme", ...stamp },
    { op: "retention", months: 9, ...stamp },
    { op: "review", candId: "cand-003", decision: "erase-request",
      reason: "Asked", dueOn: "2026-09-28", ...stamp },
    { op: "export", sample: false, ...stamp }];
  it("covers every op", () => {
    const lines = ops.map((o) => auditFor(hc(o), hr, d));
    for (const l of lines) {
      expect(l).not.toBeNull();
      expect(l!.summary).not.toMatch(/\d{4,}|Mistyped|Graduate|Asked/);
      expect(l!.summary).not.toMatch(/cand-003/);
    }
    expect(new Set(lines.map((l) => l!.action)).size).toBe(ops.length);
    expect(filled.req.key).toBeTruthy();
  });

  it("keeps a trail row on the slice for each accepted step", () => {
    const s = go(hr, ...ops.slice(0, 5));
    expect(s.hireCost.log.map((l) => l.what)).toEqual(["hourly",
      "cost-add", "cost-void", "emir-plan", "retention"]);
  });
});

describe("words and Arabic parity", () => {
  const en = flatten({ hirecost: EN }) as Flat;
  const ar = flatten({ hirecost: AR }) as Flat;
  it("has the same keys and the same placeholders in both languages",
    () => {
      expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort());
      const ph = (t: unknown): string[] => String(t)
        .match(/\{\w+\}/g)?.sort() ?? [];
      for (const k of Object.keys(en)) {
        expect(ph(ar[k]), k).toEqual(ph(en[k]));
        expect(String(ar[k]).trim(), k).not.toBe("");
      }
    });

  it("passes the glossary audit: no 'approved', no compliance claim",
    () => {
      const r = auditCatalogs({ en, ar, wpsOnlyKeys: new Set(),
        allow: [] });
      expect(r.open).toEqual([]);
    });

  it("states no fee number, no retention number, no fine", () => {
    for (const k of Object.keys(en)) {
      const t = String(en[k]);
      expect(t, k).not.toMatch(/\bAED\s*\d|\d+\s*(AED|dirhams?)/i);
      if (!k.endsWith(".pjNote")) {
        expect(t, k).not.toMatch(/\bfined?\b|penalt|comply|complian/i);
      }
    }
    expect(String(en["hirecost.retHelp"])).toContain("no number");
    expect(String(en["hirecost.retHelp"])).toContain("45 of 2021");
    expect(String(en["hirecost.pjNote"])).toContain("nothing about a fine");
  });

  it("fills every placeholder the screens pass", () => {
    const say = sayIn("ar");
    expect(say("retEx1", { n: 6 })).toContain("6");
    expect(say("exTotal", { amount: "AED 1.00", n: 2 })).not.toMatch(
      /\{/);
    expect(sayIn("en")("retEx2", { today: "27 October 2026" }))
      .toContain("27 October 2026");
  });
});
