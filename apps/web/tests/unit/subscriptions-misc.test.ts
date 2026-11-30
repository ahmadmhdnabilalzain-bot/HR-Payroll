// @vitest-environment node
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import { reduce, INITIAL, type Action, type DemoState }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import type { Contract, SubsState } from "../../src/subscriptions/model";
import { SUBS_TYPES, type SubsAction }
  from "../../src/subscriptions/state";
import { TEMPLATES, TEMPLATE_PLANS, validateTemplate, type SubsTemplate }
  from "../../src/subscriptions/templates";
import { AR, EN } from "../../src/subscriptions/words";
import { insight, yearBefore } from "../../src/subscriptions/world";

const d = buildDemoData();
const hr = personFor(d, "hr");
const DAY = d.payCalendar().asOf;
const start: DemoState = { ...INITIAL, role: "hr", signedIn: true,
  seatGrants: [], readOnly: false };

describe("industry templates are data", () => {
  it("ships four, each valid, with unique plan ids", () => {
    expect(TEMPLATES.map((t) => t.id).sort()).toEqual(["facilities", "gym",
      "insurance-renewal", "software"]);
    for (const t of TEMPLATES) expect(validateTemplate(t)).toBeNull();
    const ids = TEMPLATE_PLANS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("the schema check names why it refuses", () => {
    const t = TEMPLATES[0]!;
    const plan = t.plans[0]!;
    const w = (x: Partial<SubsTemplate>) => validateTemplate({ ...t, ...x });
    expect(w({ id: "Bad Id" })).toBe("id");
    expect(w({ name: " " })).toBe("name");
    expect(w({ plans: [] })).toBe("plans");
    expect(w({ remindDays: -1 })).toBe("remind");
    expect(w({ plans: [plan, plan] })).toBe("dupe");
    expect(w({ plans: [{ ...plan, price: 0 }] })).toBe("price");
    expect(w({ plans: [{ ...plan, termMonths: 121 }] })).toBe("term");
  });
});

const seed = INITIAL.subs;
const mk = (c: Partial<Contract> & { id: string }): Contract =>
  ({ ...seed.contracts[0]!, ...c });

describe("MRR, ARR and churn", () => {
  it("the seeded book, by hand, in whole fils", () => {
    const t = insight(seed, DAY);
    // live (8): gold 180,000/month, business 2,400,000/year, fleet
    // 1,850,000/year, cleaning 4,500,000/quarter, medical 3,200,000/
    // quarter, maintenance 850,000/month, gold annual 1,800,000/year,
    // enterprise 7,200,000/year. Paused and cancelled are out.
    expect(t.live).toBe(8);
    expect(t.paused).toBe(1);
    expect(t.arr).toBe(2_160_000 + 2_400_000 + 1_850_000 + 18_000_000 +
      12_800_000 + 10_200_000 + 1_800_000 + 7_200_000);
    expect(t.arr).toBe(56_410_000);
    expect(t.mrr).toBe(180_000 + 200_000 + 154_167 + 1_500_000 +
      1_066_667 + 850_000 + 150_000 + 600_000);
    expect(t.mrr).toBe(4_700_834);
    expect(t.lines.map((l) => l.ref)).toEqual(["SUB-0001", "SUB-0002",
      "SUB-0003", "SUB-0004", "SUB-0007", "SUB-0008", "SUB-0009",
      "SUB-0010"]);
    // Began before 27 Oct 2025: SUB-0010 and SUB-0011; SUB-0011 left.
    expect(t.atStart).toBe(2);
    expect(t.lostInYear).toBe(1);
    expect(t.churn).toBe(5_000);
  });

  it("churn: lost in the year over those who began before it", () => {
    const s: SubsState = { ...seed, contracts: [
      mk({ id: "a", start: "2025-01-01", state: "active", cancel: null }),
      mk({ id: "b", start: "2025-01-01", state: "cancelled",
        cancel: { date: "2026-08-12", reason: "x", by: "u" } }),
      mk({ id: "c", start: "2025-01-01", state: "cancelled",
        cancel: { date: "2025-03-01", reason: "x", by: "u" } }),
      mk({ id: "d", start: "2026-05-01", state: "cancelled",
        cancel: { date: "2026-09-01", reason: "x", by: "u" } })] };
    const t = insight(s, DAY);
    expect(t.atStart).toBe(2); // c left before the window, d began after
    expect(t.lostInYear).toBe(1);
    expect(t.churn).toBe(5_000);
  });

  it("an ended or paused contract is not recurring revenue", () => {
    const s: SubsState = { ...seed, contracts: [
      mk({ id: "p", state: "paused" }),
      mk({ id: "e", endDate: "2026-01-01", k: 99, state: "active" })] };
    expect(insight(s, DAY).live).toBe(0);
    expect(yearBefore("2028-02-29")).toBe("2027-02-28");
  });
});

describe("audit lines", () => {
  const f = { party: { id: null, name: "Zed Co" }, planId: "tpl-gym-gold-m",
    start: DAY, termMonths: 12, note: "" };
  const acts: SubsAction[] = [
    { type: "subs-contract-add", f, by: hr, on: DAY },
    { type: "subs-bill-run", through: DAY, by: hr, on: DAY },
    { type: "subs-pause", id: "sub-1", date: DAY, by: hr, on: DAY },
    { type: "subs-resume", id: "sub-6", date: DAY, by: hr, on: DAY },
    { type: "subs-cancel", id: "sub-1", date: DAY, reason: "Left",
      by: hr, on: DAY },
    { type: "subs-change", id: "sub-1", toPlanId: "tpl-gym-silver-m",
      date: DAY, by: hr, on: DAY },
    { type: "subs-renew", id: "sub-1", termMonths: 6, by: hr, on: DAY },
    { type: "subs-recognise", through: DAY, by: hr, on: DAY },
    { type: "subs-recognise-undo", run: "RR-0001", by: hr },
    { type: "subs-plan-add", f: { name: "P", nameAr: "ب", cycle: "monthly",
      price: 1_000_000, termMonths: 12, taxCode: "SR" }, by: hr, on: DAY },
  ];

  it("every step but the system link writes a line with no amount", () => {
    const kinds = new Set(acts.map((a) => a.type));
    for (const t of SUBS_TYPES) {
      if (t !== "subs-invoice-link") expect(kinds.has(t), t).toBe(true);
    }
    for (const a of acts) {
      const e = auditFor(a as Action, start, d);
      expect(e, a.type).not.toBeNull();
      expect(e!.action).toMatch(/^subscriptions\./);
      expect(e!.summary).not.toMatch(/AED|\d,\d{3}|\d{15}/);
      expect(e!.subject.kind).toBe("subscription");
    }
    expect(auditFor({ type: "subs-invoice-link", billId: "BL-1",
      invoiceId: "i", partyId: null } as Action, start, d)).toBeNull();
  });
});

describe("access", () => {
  it("IT, employee, manager and a read-only seat are refused", () => {
    const a: SubsAction = { type: "subs-bill-run", through: DAY, by: hr,
      on: DAY };
    for (const role of ["it", "employee", "manager"] as const) {
      const s = { ...start, role };
      expect(reduce(s, a as Action).subs).toBe(s.subs);
    }
    const ro = { ...start, readOnly: true };
    expect(reduce(ro, a as Action).subs).toBe(ro.subs);
    expect(reduce(start, a as Action).subs).not.toBe(start.subs);
  });
});

describe("words in English and Arabic", () => {
  const holes = (t: string): string[] =>
    (t.match(/\{\w+\}/g) ?? []).sort();
  it("have the same keys and the same placeholders, key for key", () => {
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
    for (const k of Object.keys(EN) as (keyof typeof EN)[]) {
      expect(AR[k], k).not.toBe("");
      expect(holes(AR[k]), k).toEqual(holes(EN[k]));
    }
  });
  it("never use the word approved, in either language", () => {
    for (const v of Object.values(EN)) expect(v).not.toMatch(/approv/i);
  });
});

describe("one-way dependency", () => {
  const root = join(__dirname, "../../src");
  const files = (dir: string): string[] => readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? files(p)
      : /\.tsx?$/.test(n) ? [p] : [];
  });
  it("finance and sales import nothing from subscriptions but the hook", () => {
    const bad: string[] = [];
    for (const dir of ["ledger", "payables", "recon", "reports", "shell",
      "sales"]) {
      for (const f of files(join(root, dir))) {
        if (f.endsWith("ledger/books.ts")) continue;
        if (/from\s+["'][./]*\/subscriptions\//.test(readFileSync(f, "utf8"))) {
          bad.push(f);
        }
      }
    }
    expect(bad).toEqual([]);
  });
  it("books.ts takes only the postings file", () => {
    const t = readFileSync(join(root, "ledger/books.ts"), "utf8");
    const from = t.match(/from "\.\.\/subscriptions\/[^"]+"/g) ?? [];
    expect(from).toEqual(['from "../subscriptions/postings"']);
  });
  it("subscriptions never imports sales, stock or crm directly", () => {
    const bad = files(join(root, "subscriptions")).filter((f) =>
      /from\s+["']\.\.\/(sales|stock|crm|purchase)\//.test(
        readFileSync(f, "utf8")));
    expect(bad).toEqual([]);
  });
});
