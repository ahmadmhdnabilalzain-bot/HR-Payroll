import { signOffRoute } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { INITIAL, type DemoState, type Role } from "../../src/demo/state";
import type { AuditCtx } from "../../src/kernel/define";
import { reqAudit } from "../../src/purchase/audit-req";
import { routeExplain } from "../../src/purchase/explain-req";
import { estimateOf, parseQty, qtyText, type LineInput }
  from "../../src/purchase/lines-req";
import {
  DEFAULT_ROUTES,
  PURCHASE_INITIAL,
  type Order,
  type PurchaseState,
} from "../../src/purchase/model";
import { reqUsed, type ReqAction, type ReqInput }
  from "../../src/purchase/reduce-req";
import { reducePurchase } from "../../src/purchase/state";
import { AR, EN } from "../../src/purchase/words";
import { contractProblems } from "../../src/components/explain/types";

const MAKER = "emp-028";
const HEAD = "emp-001";
const HEAD2 = "emp-002";
const GM = "emp-003";
const DAY = "2026-11-30";

const seat = (role: Role, p: PurchaseState, readOnly = false): DemoState =>
  ({ ...INITIAL, role, seatGrants: [], readOnly, purchase: p });
const step = (p: PurchaseState, a: ReqAction, role: Role = "hr",
  readOnly = false): PurchaseState =>
  reducePurchase(seat(role, p, readOnly), a).purchase;

const line = (over: Partial<LineInput> = {}): LineInput => ({
  description: "Laptops", qtyMilli: 2000, estUnitFils: 100_000,
  account: "6110", itemId: null, ...over });
const input = (over: Partial<ReqInput> = {}): ReqInput => ({ id: "",
  title: "Laptops for new joiners", costCentre: "CC-110",
  neededBy: "2026-12-20", note: "", lines: [line()], ...over });
const save = (p: PurchaseState, over: Partial<ReqInput> = {},
  role: Role = "hr", by = MAKER): PurchaseState =>
  step(p, { type: "pur-req-save", req: input(over), by, on: DAY }, role);

const routes = (steps: ("department-head" | "gm")[]) => ({
  ...PURCHASE_INITIAL, settings: { ...PURCHASE_INITIAL.settings,
    routes: [{ costCentre: "*", tiers: [{ upToFils: null, steps }] }] } });

const sent = (p0: PurchaseState = PURCHASE_INITIAL): PurchaseState => step(
  save(p0), { type: "pur-req-submit", id: "req-1", by: MAKER, on: DAY });
const decide = (p: PurchaseState, by: string, role: Role,
  verdict: "sign-off" | "decline" = "sign-off", reason = "") =>
  step(p, { type: "pur-req-decide", id: "req-1", verdict, reason, by,
    on: DAY }, role);
const req = (p: PurchaseState) => p.requisitions[0]!;

describe("route by amount (DEFAULT_ROUTES)", () => {
  it("picks the band at each boundary", () => {
    const r = (n: number) => signOffRoute(n, "CC-110", DEFAULT_ROUTES);
    expect(r(0)).toEqual(["department-head"]);
    expect(r(500_000)).toEqual(["department-head"]);
    expect(r(500_001)).toEqual(["department-head", "finance-officer"]);
    expect(r(5_000_000)).toEqual(["department-head", "finance-officer"]);
    expect(r(5_000_001)).toEqual(["department-head", "finance-officer",
      "gm"]);
  });
  it("fixes the route at send time from the estimate", () => {
    // 2 units at 2,500.00 = 5,000.00: the first band exactly.
    const small = step(save(PURCHASE_INITIAL, { lines: [line({
      estUnitFils: 250_000 })] }), { type: "pur-req-submit", id: "req-1",
      by: MAKER, on: DAY });
    expect(req(small).route).toEqual(["department-head"]);
    const big = step(save(PURCHASE_INITIAL, { lines: [line({
      estUnitFils: 250_001 })] }), { type: "pur-req-submit", id: "req-1",
      by: MAKER, on: DAY });
    expect(req(big).route).toEqual(["department-head", "finance-officer"]);
    const top = step(save(PURCHASE_INITIAL, { lines: [line({
      qtyMilli: 10_000, estUnitFils: 600_000 })] }), { type:
      "pur-req-submit", id: "req-1", by: MAKER, on: DAY });
    expect(req(top).route).toEqual(["department-head", "finance-officer",
      "gm"]);
  });
  it("refuses to send when no route covers the amount", () => {
    const none = { ...PURCHASE_INITIAL, settings: {
      ...PURCHASE_INITIAL.settings, routes: [{ costCentre: "CC-999",
        tiers: [{ upToFils: null, steps: ["gm" as const] }] }] } };
    const p = step(save(none), { type: "pur-req-submit", id: "req-1",
      by: MAKER, on: DAY });
    expect(req(p).state).toBe("draft");
    expect(EN["req.noRoute"]).toBe("No sign-off route covers this " +
      "amount and cost centre; ask the General manager to set one in " +
      "Purchase settings");
  });
  it("estimates half up per line and explains the route", () => {
    const p = save(PURCHASE_INITIAL, { lines: [line({ qtyMilli: 1500,
      estUnitFils: 333 }), line({ qtyMilli: 1, estUnitFils: 500 })] });
    expect(estimateOf(req(p).lines)).toBe(500 + 1);
    const say = (k: keyof typeof EN, v: Record<string, string | number>
      = {}) => EN[k].replace(/\{(\w+)\}/g, (_m, x: string) =>
      String(v[x] ?? ""));
    const e = routeExplain(req(p), DEFAULT_ROUTES, say, "Finance");
    expect(contractProblems(e)).toEqual([]);
    expect(e.result.value).toEqual({ kind: "text",
      text: "Department head" });
  });
});

describe("requisition lifecycle", () => {
  it("saves a draft with a number and counters", () => {
    const p = save(PURCHASE_INITIAL);
    expect(req(p)).toMatchObject({ id: "req-1", number: "REQ-0001",
      state: "draft", by: MAKER, route: [] });
    expect(req(p).lines[0]!.id).toBe("ln-1");
    expect(p.next.req).toBe(2);
    expect(p.next.line).toBe(2);
  });
  it("a manager (department head) may raise one", () => {
    expect(save(PURCHASE_INITIAL, {}, "manager", HEAD).requisitions)
      .toHaveLength(1);
  });
  it("edits and deletes only the owner's draft", () => {
    const p = save(PURCHASE_INITIAL);
    const edited = save(p, { id: "req-1", title: "Monitors" });
    expect(req(edited).title).toBe("Monitors");
    expect(save(p, { id: "req-1", title: "X" }, "gm", GM)).toBe(p);
    const del = { type: "pur-req-delete" as const, id: "req-1" };
    expect(step(p, { ...del, by: GM }, "gm")).toBe(p);
    expect(step(p, { ...del, by: MAKER }).requisitions).toHaveLength(0);
    const s = sent();
    expect(step(s, { ...del, by: MAKER })).toBe(s);
    expect(save(s, { id: "req-1", title: "Late" })).toBe(s);
  });
  it("signs off in order by the right seats, then shows ordered", () => {
    const p0 = sent(routes(["department-head", "gm"]));
    expect(req(p0)).toMatchObject({ state: "waiting", submittedBy: MAKER,
      route: ["department-head", "gm"] });
    // Wrong order: the GM cannot sign the first step.
    expect(decide(p0, GM, "gm")).toBe(p0);
    const p1 = decide(p0, HEAD, "manager");
    expect(req(p1).state).toBe("waiting");
    expect(req(p1).signs).toHaveLength(1);
    // The same head cannot sign the next step, nor a second head.
    expect(decide(p1, HEAD2, "manager")).toBe(p1);
    const p2 = decide(p1, GM, "gm");
    expect(req(p2).state).toBe("signed-off");
    expect(req(p2).signs.map((x) => x.role)).toEqual(["department-head",
      "gm"]);
    expect(reqUsed(p2, "req-1")).toBe(false);
    const order = { id: "po-1", reqId: "req-1", state: "draft" } as Order;
    expect(reqUsed({ ...p2, orders: [order] }, "req-1")).toBe(true);
  });
  it("refuses the maker's own signature and an earlier signer", () => {
    const p0 = sent(routes(["department-head", "gm"]));
    expect(decide(p0, MAKER, "manager")).toBe(p0);
    const p1 = decide(p0, GM, "manager");
    // GM's id signed step one as a head; it may not sign step two.
    expect(decide(p1, GM, "gm")).toBe(p1);
  });
  it("refuses a seat with no signing role (HR) and a read-only seat", () => {
    const p0 = sent();
    expect(decide(p0, HEAD, "hr")).toBe(p0);
    expect(step(p0, { type: "pur-req-decide", id: "req-1",
      verdict: "sign-off", reason: "", by: HEAD, on: DAY }, "manager",
    true)).toBe(p0);
    expect(decide(p0, HEAD, "it")).toBe(p0);
  });
  it("declines only with a reason", () => {
    const p0 = sent();
    expect(decide(p0, HEAD, "manager", "decline", "no")).toBe(p0);
    const p1 = decide(p0, HEAD, "manager", "decline", "Not in budget");
    expect(req(p1).state).toBe("declined");
    expect(req(p1).signs[0]!.reason).toBe("Not in budget");
    expect(decide(p1, HEAD2, "manager")).toBe(p1);
  });
  it("takes back: the maker before any step, a signer their own", () => {
    const p0 = sent(routes(["department-head", "gm"]));
    const tb = { type: "pur-req-takeback" as const, id: "req-1" };
    expect(step(p0, { ...tb, by: HEAD })).toBe(p0);
    expect(req(step(p0, { ...tb, by: MAKER })).state).toBe("draft");
    const p1 = decide(p0, HEAD, "manager");
    expect(step(p1, { ...tb, by: MAKER })).toBe(p1);
    const undo = { type: "pur-req-undo" as const, id: "req-1" };
    expect(step(p1, { ...undo, by: GM })).toBe(p1);
    const back = step(p1, { ...undo, by: HEAD });
    expect(req(back).signs).toHaveLength(0);
    expect(req(back).state).toBe("waiting");
    const p2 = decide(p1, GM, "gm");
    // The head's step has a later one signed: no take-back for them.
    expect(step(p2, { ...undo, by: HEAD })).toBe(p2);
    const p3 = step(p2, { ...undo, by: GM });
    expect(req(p3).state).toBe("waiting");
    // A decline is taken back the same way.
    const d = decide(sent(), HEAD, "manager", "decline", "Too dear");
    expect(req(step(d, { ...undo, by: HEAD })).state).toBe("waiting");
  });
  it("keeps a decision once a quote or an order stands on it", () => {
    const p = decide(sent(), HEAD, "manager");
    const withRfq = step(p, { type: "pur-rfq-save", rfq: { id: "",
      reqId: "req-1", title: "", costCentre: "", lines: [],
      supplierIds: ["sup-s1"] }, by: MAKER, on: DAY });
    expect(withRfq.rfqs).toHaveLength(1);
    expect(step(withRfq, { type: "pur-req-undo", id: "req-1", by: HEAD }))
      .toBe(withRfq);
  });
});

describe("refusals on the fields", () => {
  const p0 = PURCHASE_INITIAL;
  const refused = (over: Partial<ReqInput>) =>
    expect(save(p0, over)).toBe(p0);
  it("refuses fractional, negative, zero and oversized numbers", () => {
    refused({ lines: [line({ qtyMilli: 1.5 })] });
    refused({ lines: [line({ qtyMilli: -1000 })] });
    refused({ lines: [line({ qtyMilli: 0 })] });
    refused({ lines: [line({ qtyMilli: 100_000_001 })] });
    refused({ lines: [line({ estUnitFils: -1 })] });
    refused({ lines: [line({ estUnitFils: 0.5 })] });
    refused({ lines: [line({ estUnitFils: 1_000_000_001 })] });
    refused({ lines: [line({ qtyMilli: Number.NaN })] });
  });
  it("refuses an unknown account, a stock item while stock is off", () => {
    refused({ lines: [line({ account: "9999" })] });
    refused({ lines: [line({ account: "" })] });
    refused({ lines: [line({ itemId: "item-1" })] });
  });
  it("refuses bad dates, a blank title or centre, no or too many lines",
    () => {
      refused({ neededBy: "2026-02-30" });
      refused({ neededBy: "30/11/2026" });
      refused({ title: "   " });
      refused({ title: "\u0000‮" });
      refused({ costCentre: "" });
      refused({ costCentre: "CC 110; drop" });
      refused({ lines: [] });
      refused({ lines: Array.from({ length: 101 }, () => line()) });
      expect(save(p0, { lines: Array.from({ length: 100 }, () => line()) })
        .requisitions).toHaveLength(1);
      expect(step(p0, { type: "pur-req-save", req: input(), by: MAKER,
        on: "2026-13-01" })).toBe(p0);
    });
  it("cleans text and holds it to its limits", () => {
    const p = save(p0, { title: `  ${"a".repeat(300)}‮ `,
      note: "n".repeat(900), lines: [line({ description:
        `x\u0007${"d".repeat(300)}` })] });
    expect(req(p).title).toHaveLength(200);
    expect(req(p).note).toHaveLength(500);
    expect(req(p).lines[0]!.description).toHaveLength(200);
    expect(req(p).lines[0]!.description.startsWith("x d")).toBe(true);
  });
  it("refuses the IT seat and a read-only seat outright", () => {
    expect(save(p0, {}, "it")).toBe(p0);
    expect(save(p0, {}, "employee")).toBe(p0);
    expect(step(p0, { type: "pur-req-save", req: input(), by: MAKER,
      on: DAY }, "gm", true)).toBe(p0);
  });
});

describe("quantity text", () => {
  it("reads up to three decimals as milli", () => {
    expect(parseQty("2.5")).toBe(2500);
    expect(parseQty("0.001")).toBe(1);
    expect(parseQty("٣٫٢٥")).toBe(3250);
    for (const t of ["", "0", "-1", "1.2345", "1e3", "abc", "100001"]) {
      expect(parseQty(t)).toBeNull();
    }
    expect(qtyText(2500)).toBe("2.5");
    expect(qtyText(3000)).toBe("3");
    expect(qtyText(1)).toBe("0.001");
  });
});

describe("audit lines and words", () => {
  const ctx = (s: DemoState): AuditCtx => ({ s, d: {} as AuditCtx["d"],
    who: "Sara", make: (action, area, subject, summary) => ({ action,
      area, actorId: "x", on: DAY, subject, summary }) });
  it("names the number, never an amount", () => {
    const p = sent();
    const all: ReqAction[] = [
      { type: "pur-req-save", req: input(), by: MAKER, on: DAY },
      { type: "pur-req-submit", id: "req-1", by: MAKER, on: DAY },
      { type: "pur-req-decide", id: "req-1", verdict: "decline",
        reason: "Too dear", by: HEAD, on: DAY },
      { type: "pur-req-undo", id: "req-1", by: HEAD },
      { type: "pur-req-takeback", id: "req-1", by: MAKER },
      { type: "pur-req-delete", id: "req-1", by: MAKER }];
    for (const a of all) {
      const line = reqAudit(a, ctx(seat("hr", p)))!;
      expect(line.summary).toMatch(/REQ-000[12]/);
      expect(line.summary).not.toMatch(/\d[\d,]*\.\d{2}|AED/);
    }
  });
  it("has Arabic for every key, with the same placeholders", () => {
    const ph = (t: string) => [...t.matchAll(/\{(\w+)\}/g)].map((m) => m[1])
      .sort();
    for (const k of Object.keys(EN) as (keyof typeof EN)[]) {
      if (!k.startsWith("req.") && !k.startsWith("rfq.")) continue;
      expect(AR[k], k).toBeTruthy();
      expect(ph(AR[k]), k).toEqual(ph(EN[k]));
      expect(EN[k], k).not.toMatch(/approved|\bbank\b/i);
    }
  });
});
