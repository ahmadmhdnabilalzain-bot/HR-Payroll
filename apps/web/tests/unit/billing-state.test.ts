import { describe, expect, it } from "vitest";
import { contractProblems } from "../../src/components/explain";
import { billable, buildDraft, sheetKey } from "../../src/billing/calc";
import {
  budgetExplain,
  draftExplain,
  hoursExplain,
  lineExplain,
  rollupExplain,
  valueExplain,
} from "../../src/billing/explain";
import { handedOver, type InvoiceDraftHandoff }
  from "../../src/billing/handoff";
import { PROJECTS, SEED_ENTRIES } from "../../src/billing/seed";
import { maySign, mayDraft, seesAll, seesBilling }
  from "../../src/billing/select";
import {
  BILLING_INITIAL,
  type BillingSlice,
  draftId,
  isSigned,
  reduceBilling,
  standing,
} from "../../src/billing/state";
import { createT } from "../../src/i18n/t";
import { ar } from "../../src/i18n/ar";
import { en } from "../../src/i18n/en";
import { ALL_AREAS } from "../../src/nav/areas";

const stamp = { by: "emp-028", on: "2026-10-27" };
const draftOf = (over: Partial<InvoiceDraftHandoff> = {}):
  InvoiceDraftHandoff => ({ id: "", client: { id: "cl-al-noor",
  name: "Al Noor Logistics" }, project: { id: "prj-payments-recon",
  name: "Payments reconciliation support" }, period: "2026-10",
currency: "AED", rounding: "half-up", lines: [{ person: "emp-016",
  minutes: 90, hours: 1.5, rateFils: 30000, amountFils: 45000,
  entryIds: ["a"] }], totalFils: 45000, tax: null, status: "draft",
signedOffOnly: true, createdBy: "emp-028", createdOn: "2026-10-27",
handedBy: null, handedOn: null, withdrawnBy: null, withdrawnOn: null,
...over });

describe("the billing reducer", () => {
  it("logs an hour, and takes it back while the month is open", () => {
    const entry = { employeeId: "emp-017", projectId: "prj-payments-recon",
      date: "2026-10-26", minutes: 90, billable: true };
    const a = reduceBilling(BILLING_INITIAL, { type: "bill-log", entry });
    expect(a.billLogs).toHaveLength(1);
    expect(a.billLogs[0]?.id).toBe("L-1");
    const b = reduceBilling(a, { type: "bill-unlog", id: "L-1" });
    expect(b.billLogs).toHaveLength(0);
  });

  it("refuses an hour in a signed-off month or of no length", () => {
    const entry = { employeeId: "emp-022", projectId: "prj-credit-review",
      date: "2026-09-10", minutes: 60, billable: true };
    expect(reduceBilling(BILLING_INITIAL, { type: "bill-log", entry }))
      .toBe(BILLING_INITIAL);
    expect(reduceBilling(BILLING_INITIAL, { type: "bill-log",
      entry: { ...entry, date: "2026-10-26", employeeId: "emp-017",
        minutes: 0 } })).toBe(BILLING_INITIAL);
  });

  it("signs a sheet off and takes the sign-off back", () => {
    const key = sheetKey("emp-017", "2026-10");
    expect(isSigned(BILLING_INITIAL, key)).toBe(false);
    const a = reduceBilling(BILLING_INITIAL, { type: "bill-sign", key,
      stamp });
    expect(isSigned(a, key)).toBe(true);
    // A sheet signed at the start cannot be taken back here.
    const seeded = sheetKey("emp-022", "2026-10");
    expect(reduceBilling(a, { type: "bill-unsign", key: seeded })).toBe(a);
    expect(isSigned(reduceBilling(a, { type: "bill-unsign", key }), key))
      .toBe(false);
    // A log into a month signed in the demo is refused.
    const entry = { employeeId: "emp-017", projectId: "prj-payments-recon",
      date: "2026-10-26", minutes: 60, billable: true };
    expect(reduceBilling(a, { type: "bill-log", entry })).toBe(a);
  });

  it("keeps one standing draft for a project and month", () => {
    const a = reduceBilling(BILLING_INITIAL, { type: "bill-draft",
      draft: draftOf() });
    expect(a.billDrafts[0]?.id).toBe(draftId(1));
    expect(a.billSeq).toBe(2);
    expect(standing(a, "prj-payments-recon", "2026-10")).toBeDefined();
    expect(reduceBilling(a, { type: "bill-draft", draft: draftOf() }))
      .toBe(a);
    const w = reduceBilling(a, { type: "bill-withdraw", id: draftId(1),
      stamp });
    expect(w.billDrafts[0]).toMatchObject({ status: "withdrawn",
      withdrawnBy: "emp-028" });
    expect(standing(w, "prj-payments-recon", "2026-10")).toBeUndefined();
    // A withdrawn month can be drafted again.
    const again = reduceBilling(w, { type: "bill-draft",
      draft: draftOf() });
    expect(again.billDrafts).toHaveLength(2);
  });

  it("hand to finance only marks the record and posts nothing", () => {
    const a = reduceBilling(BILLING_INITIAL, { type: "bill-draft",
      draft: draftOf() });
    const h = reduceBilling(a, { type: "bill-hand", id: draftId(1),
      stamp });
    expect(h.billDrafts[0]).toMatchObject({ status: "handed-over",
      handedBy: "emp-028", handedOn: "2026-10-27" });
    // Only the record changed: same lines, same total, nothing else.
    expect({ ...h, billDrafts: [] }).toEqual({ ...a, billDrafts: [] });
    expect(h.billDrafts[0]?.lines).toEqual(a.billDrafts[0]?.lines);
    expect(h.billDrafts[0]?.totalFils).toBe(45000);
    expect(handedOver(h.billDrafts)).toHaveLength(1);
    // A second hand-over, or one of an unknown record, changes nothing.
    expect(reduceBilling(h, { type: "bill-hand", id: draftId(1), stamp }))
      .toBe(h);
    expect(reduceBilling(h, { type: "bill-hand", id: "nope", stamp }))
      .toBe(h);
  });
});

describe("roles", () => {
  it("shows IT nothing and a person only their own", () => {
    expect(seesBilling("it")).toBe(false);
    expect(seesBilling("employee")).toBe(true);
    expect(seesAll("employee")).toBe(false);
    for (const r of ["hr", "gm", "manager"] as const) {
      expect(seesAll(r)).toBe(true);
    }
  });

  it("lets a manager sign off but only HR and the GM make drafts", () => {
    expect(maySign({ role: "manager", readOnly: false })).toBe(true);
    expect(maySign({ role: "employee", readOnly: false })).toBe(false);
    expect(mayDraft({ role: "manager", readOnly: false })).toBe(false);
    expect(mayDraft({ role: "hr", readOnly: false })).toBe(true);
    expect(mayDraft({ role: "gm", readOnly: true })).toBe(false);
  });
});

describe("the working behind each figure", () => {
  const t = createT("en");
  const name = (id: string): string => id;
  const pj = PROJECTS.find((p) => p.id === "prj-credit-review")!;
  const entries = SEED_ENTRIES;
  const basis = (signedOnly: boolean) => ({ period: "2026-10", signedOnly,
    signed: (id: string, m: string) => id !== "emp-023" && m.length > 0,
    person: (id: string) => ({ id, jobKey: id === "emp-021"
      ? "credit-risk-manager" : "credit-analyst" }) });
  const c = { t, name, project: pj.name.en, period: "2026-10",
    signedOnly: true };

  it("adds up exactly, in both languages", () => {
    for (const lang of ["en", "ar"] as const) {
      const tt = createT(lang);
      const cc = { ...c, t: tt };
      const b = billable(pj, entries, basis(true));
      expect(b.totalFils).toBeGreaterThan(0);
      const all = [hoursExplain(pj, b, cc), valueExplain(pj, b, cc),
        ...b.lines.map((l) => lineExplain(pj, l, cc)),
        budgetExplain(pj, b.lines.map((l) => ({ employeeId: l.employeeId,
          minutes: l.minutes })), cc),
        rollupExplain("hours", "2026-10", [{ project: "A", minutes: 60,
          fils: 1 }, { project: "B", minutes: 30, fils: 2 }], cc),
        rollupExplain("value", "2026-10", [{ project: "A", minutes: 60,
          fils: 1 }, { project: "B", minutes: 30, fils: 2 }], cc)];
      for (const e of all) expect(contractProblems(e)).toEqual([]);
    }
  });

  it("explains a draft record's total from its lines", () => {
    const d = buildDraft(pj, entries, basis(true), { id: "INV-D-001",
      client: { id: "c", name: "Gulf Harbour Trading" }, projectName: "P",
      by: "emp-028", on: "2026-10-27" });
    expect(d).not.toBeNull();
    expect(contractProblems(draftExplain(d!, c))).toEqual([]);
  });

  it("names what it leaves out", () => {
    const b = billable(pj, entries, basis(true));
    expect(b.waitingMinutes).toBeGreaterThan(0);
    const e = hoursExplain(pj, b, c);
    expect(e.notComputed.join(" ")).toMatch(/waiting for sign-off/);
    expect(valueExplain(pj, b, c).notComputed.join(" "))
      .toMatch(/no rate is set up/);
  });
});

describe("the module is wired", () => {
  it("registers its three areas and none for IT", () => {
    const mine = ALL_AREAS.filter((a) => a.id === "time.billing" ||
      a.id === "time.billing-drafts" || a.id === "me.project-hours");
    expect(mine).toHaveLength(3);
    for (const a of mine) expect(a.roles?.includes("it")).toBe(false);
  });

  it("has every string in both languages with the same placeholders",
    () => {
      const keys = Object.keys(en.billing);
      expect(Object.keys(ar.billing).sort()).toEqual([...keys].sort());
      const holes = (s: string): string[] =>
        [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1] ?? "").sort();
      for (const k of keys) {
        const a = en.billing[k as keyof typeof en.billing];
        const b = ar.billing[k as keyof typeof ar.billing];
        expect([k, holes(String(b))]).toEqual([k, holes(String(a))]);
      }
    });

  it("starts with an empty slice that the store can keep", () => {
    const s: BillingSlice = BILLING_INITIAL;
    expect(JSON.parse(JSON.stringify(s))).toEqual(s);
  });
});
