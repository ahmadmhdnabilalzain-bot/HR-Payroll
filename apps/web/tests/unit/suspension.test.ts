import { fils } from "@payroll/engine";
import { afterEach, describe, expect, it } from "vitest";
import { contractProblems } from "../../src/components/explain/types";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { registry } from "../../src/kernel/registry";
import { ALL_AREAS } from "../../src/nav/areas";
import { areasFor } from "../../src/nav/registry";
import { setTenantConfig } from "../../src/tenant/tenant";
import { daysIn, nextMonth, payEffectOf, suspensionPayEffect }
  from "../../src/suspension/effect";
import { explainEffect } from "../../src/suspension/explain";
import { suspNotes, suspTasks, waitingCount }
  from "../../src/suspension/feeds";
import { suspensionItem } from "../../src/suspension/item";
import { mayDecide, maySee, mayRun, profileStatus, shownOn, visibleCases }
  from "../../src/suspension/model";
import { DEFAULT_POLICY, type SuspAction, type SuspDraft }
  from "../../src/suspension/state";
import { sFor, TABLES, type Key } from "../../src/suspension/text";

const d = buildDemoSource().at({});
const TODAY = d.people.asOf;
const P = d.people.personas();
const HR = P.hrId;
const GM = P.gmId;
const EMP = P.employeeId;
afterEach(() => setTenantConfig(null));

const send = (s: DemoState, a: SuspAction): DemoState =>
  reduce(s, a as unknown as Action);
const role = (s: DemoState, r: DemoState["role"]): DemoState =>
  ({ ...s, role: r });
const draft = (over: Partial<SuspDraft> = {}): SuspDraft => ({
  employeeId: EMP, category: "investigation", start: "2026-10-10",
  review: "2026-10-24", note: "A note.", on: "2026-10-09", by: HR, ...over });
const opened = (over: Partial<SuspDraft> = {}): DemoState =>
  send(INITIAL, { type: "susp-open", draft: draft(over) });
const signed = (): DemoState => send(opened(), { type: "susp-signoff",
  id: "susp-1", on: "2026-10-09", by: GM });

describe("the untouched story has nothing", () => {
  it("starts empty, with no policy chosen", () => {
    expect(INITIAL.suspCases).toEqual([]);
    expect(INITIAL.suspPolicy).toEqual(DEFAULT_POLICY);
    expect(INITIAL.suspPolicy.mode).toBe("none");
    expect(suspTasks(d, role(INITIAL, "hr"))).toEqual([]);
    expect(suspNotes(d, INITIAL)).toEqual([]);
    expect(waitingCount(d, role(INITIAL, "gm"))).toBe(0);
  });
});

describe("the reducer", () => {
  it("opens a case with a reference, waiting for sign-off", () => {
    const k = opened().suspCases[0]!;
    expect([k.id, k.reference, k.status]).toEqual(["susp-1",
      "SUS-2026-0001", "open"]);
  });
  it("refuses bad input and a second live case", () => {
    expect(opened({ review: "2026-10-01" }).suspCases).toHaveLength(0);
    expect(opened({ start: "soon" }).suspCases).toHaveLength(0);
    expect(opened({ by: EMP }).suspCases).toHaveLength(0);
    const s = opened();
    expect(send(s, { type: "susp-open", draft: draft() })).toBe(s);
  });
  it("sign off, decline and take back follow their states", () => {
    const o = opened();
    expect(send(o, { type: "susp-decline", id: "susp-1", reason: " ",
      on: TODAY, by: GM })).toBe(o);
    const dec = send(o, { type: "susp-decline", id: "susp-1",
      reason: "Not enough evidence yet", on: TODAY, by: GM });
    expect(dec.suspCases[0]!.status).toBe("declined");
    expect(send(dec, { type: "susp-signoff", id: "susp-1", on: TODAY,
      by: GM })).toBe(dec);
    const sg = signed();
    expect(send(sg, { type: "susp-signoff", id: "susp-1", on: TODAY,
      by: GM })).toBe(sg);
    const back = send(sg, { type: "susp-takeback", id: "susp-1",
      reason: "Mistake", on: "2026-10-12", by: GM });
    expect(back.suspCases[0]).toMatchObject({ status: "taken-back",
      endedOn: "2026-10-12" });
    expect(send(back, { type: "susp-takeback", id: "susp-1",
      reason: "again", on: TODAY, by: GM })).toBe(back);
  });
  it("nobody signs off a case about themselves", () => {
    const o = opened({ employeeId: GM });
    expect(send(o, { type: "susp-signoff", id: "susp-1", on: TODAY,
      by: GM })).toBe(o);
  });
  it("lifts with a date and an outcome, once", () => {
    const sg = signed();
    expect(send(sg, { type: "susp-lift", id: "susp-1", outcome: "",
      on: "2026-10-20", by: HR })).toBe(sg);
    expect(send(sg, { type: "susp-lift", id: "susp-1", outcome: "x",
      on: "2026-10-01", by: HR })).toBe(sg);
    const l = send(sg, { type: "susp-lift", id: "susp-1",
      outcome: "Back at work", on: "2026-10-20", by: HR });
    expect(l.suspCases[0]).toMatchObject({ status: "lifted",
      endedOn: "2026-10-20", outcome: "Back at work" });
    expect(send(l, { type: "susp-lift", id: "susp-1", outcome: "x",
      on: "2026-10-21", by: HR })).toBe(l);
    // A person can be suspended again once it is lifted.
    expect(send(l, { type: "susp-open", draft: draft({
      start: "2026-11-01", review: "2026-11-10" }) }).suspCases)
      .toHaveLength(2);
  });
  it("moves the review date only while in force", () => {
    const sg = signed();
    const r = send(sg, { type: "susp-review", id: "susp-1",
      review: "2026-11-05", on: TODAY, by: HR });
    expect(r.suspCases[0]!.review).toBe("2026-11-05");
    expect(send(opened(), { type: "susp-review", id: "susp-1",
      review: "2026-11-05", on: TODAY, by: HR }).suspCases[0]!.review)
      .toBe("2026-10-24");
  });
  it("the policy is versioned and checked", () => {
    const a = send(INITIAL, { type: "susp-policy", mode: "half",
      divisor: 30, on: TODAY, by: HR });
    expect(a.suspPolicy).toEqual({ mode: "half", divisor: 30, version: 1 });
    expect(send(a, { type: "susp-policy", mode: "half", divisor: 5,
      on: TODAY, by: HR })).toBe(a);
    expect(send(a, { type: "susp-policy", mode: "full", divisor: 31,
      on: TODAY, by: HR }).suspPolicy.version).toBe(2);
  });
});

describe("the pay effect (a figure, never applied)", () => {
  const gross = fils(3000000n); // AED 30,000.00
  const pol = (mode: "none" | "full" | "half" | "unpaid" | "hold") =>
    ({ mode, divisor: 30, version: 3 });
  const eff = (mode: Parameters<typeof pol>[0], days: number) =>
    payEffectOf({ employeeId: EMP, month: "2026-10", gross, days,
      policy: pol(mode) });
  it("counts days of a month, with a lift, a take-back and none", () => {
    const sg = signed().suspCases[0]!;
    expect(daysIn(sg, "2026-10")).toBe(22); // 10 to 31 October
    expect(daysIn(sg, "2026-09")).toBe(0);
    expect(daysIn(sg, "2026-11")).toBe(30);
    const l = send(signed(), { type: "susp-lift", id: "susp-1",
      outcome: "x", on: "2026-10-20", by: HR }).suspCases[0]!;
    expect(daysIn(l, "2026-10")).toBe(10);
    expect(daysIn(l, "2026-11")).toBe(0);
    expect(daysIn(opened().suspCases[0]!, "2026-10")).toBe(0);
    expect(nextMonth("2026-12")).toBe("2027-01");
  });
  it("default policy changes nothing", () => {
    const e = eff("none", 10);
    expect([e.reduction, e.held, e.after]).toEqual([0n, 0n, gross]);
    expect(eff("full", 10).reduction).toBe(0n);
  });
  it("half, unpaid and hold", () => {
    expect(eff("unpaid", 10).reduction).toBe(1000000n);
    expect(eff("half", 10).reduction).toBe(500000n);
    const h = eff("hold", 10);
    expect([h.reduction, h.held]).toEqual([0n, 1000000n]);
    expect(eff("unpaid", 10).daily).toBe(100000n);
    expect(eff("unpaid", 40).days).toBe(30);
    expect(eff("unpaid", 40).after).toBe(0n);
  });
  it("rounds half up, to the fils", () => {
    const e = payEffectOf({ employeeId: EMP, month: "2026-10",
      gross: fils(1000n), days: 1, policy: pol("unpaid") });
    expect(e.reduction).toBe(33n);
    expect(e.daily).toBe(33n);
  });
  it("the port reads the slice and the policy version", () => {
    let s = signed();
    s = send(s, { type: "susp-policy", mode: "half", divisor: 30,
      on: TODAY, by: HR });
    const e = suspensionPayEffect(s, EMP, "2026-10", gross);
    expect([e.days, e.version, e.reduction]).toEqual([22, 1, 1100000n]);
    expect(suspensionPayEffect(s, "emp-001", "2026-10", gross).days)
      .toBe(0);
  });
  it("explains every figure in both languages with a sound contract", () => {
    const e = eff("half", 22);
    for (const lang of ["en", "ar"] as const) {
      for (const w of ["effect", "daily", "gross"] as const) {
        const x = explainEffect(sFor(lang), "Name", e, w);
        expect(contractProblems(x)).toEqual([]);
      }
    }
    const x = explainEffect(sFor("en"), "N", e, "effect");
    expect(x.inputs.map((i) => i.label)).toContain("Days suspended");
    expect(x.rules[0]!.text).toContain("client's policy");
  });
});

describe("seats and status", () => {
  it("IT sees nothing; the person sees their own; others see none", () => {
    const s = signed();
    expect(visibleCases(d, role(s, "it"))).toEqual([]);
    expect(maySee(role(s, "it"))).toBe(false);
    expect(visibleCases(d, role(s, "hr"))).toHaveLength(1);
    expect(visibleCases(d, role(s, "gm"))).toHaveLength(1);
    expect(visibleCases(d, role(s, "employee"))).toHaveLength(1);
    expect(visibleCases(d, role(s, "manager"))).toHaveLength(0);
    const dec = send(opened(), { type: "susp-decline", id: "susp-1",
      reason: "Not enough evidence yet", on: TODAY, by: GM });
    expect(visibleCases(d, role(dec, "employee"))).toHaveLength(0);
  });
  it("who acts", () => {
    const hr = role(INITIAL, "hr");
    const gm = role(INITIAL, "gm");
    expect(mayRun(d, hr, EMP)).toBe(true);
    expect(mayRun(d, gm, EMP)).toBe(false);
    expect(mayDecide(d, gm, EMP)).toBe(true);
    expect(mayDecide(d, gm, GM)).toBe(false);
    expect(mayDecide(d, hr, EMP)).toBe(false);
    expect(mayRun(d, { ...hr, readOnly: true }, EMP)).toBe(false);
    expect(mayRun(d, role(INITIAL, "it"), EMP)).toBe(false);
  });
  it("shows Suspended from the first day, and on a file", () => {
    const k = signed().suspCases[0]!;
    expect(shownOn(k, "2026-10-09")).toBe("starts");
    expect(shownOn(k, "2026-10-10")).toBe("suspended");
    const s = role(signed(), "hr");
    expect(profileStatus(d, s, EMP, "2026-10-12")).toBe("suspended");
    expect(profileStatus(d, s, "emp-001", TODAY)).toBe("none");
    expect(profileStatus(d, role(s, "it"), EMP, TODAY)).toBeNull();
    expect(profileStatus(d, role(s, "manager"), EMP, TODAY)).toBeNull();
  });
});

describe("feeds: the review date reminds HR", () => {
  it("a task for the General manager while open, for HR at the review",
    () => {
      const o = role(opened(), "gm");
      expect(suspTasks(d, o).map((t) => t.id)).toEqual(["susp:susp-1:sign"]);
      expect(suspTasks(d, role(opened(), "hr"))).toEqual([]);
      const s = role(signed(), "hr");
      // The demo day is the review date's side of 2026-10-24 or later.
      const due = TODAY >= "2026-10-24";
      expect(suspTasks(d, s).map((t) => t.id)).toEqual(due
        ? ["susp:susp-1:review"] : []);
      const early = send(s, { type: "susp-review", id: "susp-1",
        review: "2099-01-01", on: TODAY, by: HR });
      expect(suspTasks(d, early)).toEqual([]);
      const lifted = send(s, { type: "susp-lift", id: "susp-1",
        outcome: "x", on: "2026-10-20", by: HR });
      expect(suspTasks(d, lifted)).toEqual([]);
      expect(suspTasks(d, role(s, "it"))).toEqual([]);
    });
  it("the person is told, with no reason or amount", () => {
    const n = suspNotes(d, role(signed(), "employee"));
    expect(n).toHaveLength(1);
    expect(JSON.stringify(n)).not.toMatch(/AED|A note/);
    expect(n[0]!.ar?.title).not.toBe("");
  });
});

describe("the audit line of every action", () => {
  it("is written, without names, notes, outcomes or amounts", () => {
    let s = INITIAL;
    const lines: string[] = [];
    const run = (a: SuspAction): void => {
      const line = auditFor(a as unknown as Action, s, d);
      expect(line).not.toBeNull();
      lines.push(`${line?.summary} ${line?.subject.label}`);
      s = send(s, a);
    };
    run({ type: "susp-open", draft: draft({ note: "Secret words" }) });
    run({ type: "susp-signoff", id: "susp-1", on: TODAY, by: GM });
    run({ type: "susp-review", id: "susp-1", review: "2026-11-30",
      on: TODAY, by: HR });
    run({ type: "susp-lift", id: "susp-1", outcome: "Private outcome",
      on: "2026-10-20", by: HR });
    run({ type: "susp-open", draft: draft({ start: "2026-11-01",
      review: "2026-11-09" }) });
    run({ type: "susp-decline", id: "susp-2", reason: "Private reason",
      on: TODAY, by: GM });
    run({ type: "susp-open", draft: draft({ start: "2026-11-02",
      review: "2026-11-09" }) });
    run({ type: "susp-signoff", id: "susp-3", on: TODAY, by: GM });
    run({ type: "susp-takeback", id: "susp-3", reason: "Private",
      on: TODAY, by: GM });
    run({ type: "susp-policy", mode: "unpaid", divisor: 30, on: TODAY,
      by: HR });
    const all = lines.join("\n");
    expect(lines).toHaveLength(10);
    expect(all).not.toMatch(/Secret|Private|AED|unpaid/);
    expect(all).toContain("SUS-2026-0001");
    expect(all).not.toContain(d.employee(EMP).name.en);
  });
});

describe("the module in the registry", () => {
  it("registers once, on by default, with its seven action types", () => {
    const m = registry().modules.filter((x) => x.id === "suspension");
    expect(m).toHaveLength(1);
    expect(m[0]?.sectors).toBeUndefined();
    const types = registry().slices().list.find((x) =>
      x.id === "suspension")?.types ?? [];
    expect([...types].sort()).toEqual(["susp-decline", "susp-lift",
      "susp-open", "susp-policy", "susp-review", "susp-signoff",
      "susp-takeback"]);
    expect(registry().ownerOf("section", "suspension")).toBe("suspension");
  });
  it("lists its areas by seat; IT has none", () => {
    const own = ALL_AREAS.filter((a) => /suspension/.test(a.id))
      .map((a) => a.id).sort();
    expect(own).toEqual(["me.suspension", "people.suspension",
      "setup.suspension"]);
    const ids = (r: "hr" | "gm" | "it" | "employee" | "manager") =>
      areasFor(r).map((a) => a.id).filter((a) => /suspension/.test(a));
    expect(ids("hr").sort()).toEqual(["people.suspension",
      "setup.suspension"]);
    expect(ids("employee")).toEqual(["me.suspension"]);
    expect(ids("it")).toEqual([]);
  });
  it("the item page is the General manager's and HR's, no pay", () => {
    const ctx = (s: DemoState) => ({ d, s, time: null });
    const hr = role(signed(), "hr");
    const m = suspensionItem(ctx(hr), "susp-1");
    expect(m?.pay).toBe(false);
    expect(m?.title).toContain("SUS-2026-0001");
    expect(suspensionItem(ctx(role(hr, "it")), "susp-1")).toBeNull();
    expect(suspensionItem(ctx(role(hr, "employee")), "susp-1")).toBeNull();
    expect(suspensionItem(ctx(hr), "nope")).toBeNull();
  });
});

describe("Arabic parity", () => {
  const holes = (t: string): string[] =>
    [...t.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!).sort();
  it("every key has Arabic with the same placeholders", () => {
    const keys = Object.keys(TABLES.en) as Key[];
    expect(Object.keys(TABLES.ar).sort()).toEqual([...keys].sort());
    for (const k of keys) {
      expect([k, holes(TABLES.ar[k])]).toEqual([k, holes(TABLES.en[k])]);
      expect(TABLES.ar[k].trim()).not.toBe("");
    }
  });
  it("never says approved, and claims no rule", () => {
    const all = Object.values(TABLES.en).join(" ");
    expect(all).not.toMatch(/approv|complian|certif|required by law/i);
    expect(Object.values(TABLES.ar).join(" ")).not.toContain("معتمد");
  });
});
