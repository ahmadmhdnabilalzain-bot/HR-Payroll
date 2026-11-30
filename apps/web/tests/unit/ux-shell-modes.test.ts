import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import {
  escLeaves,
  focusKey,
  isChord,
  isTunnelPage,
  readFocus,
  writeFocus,
  type Store,
} from "../../src/ux/shell/focus";
import {
  agoOf,
  batchEntry,
  canRoll,
  historyOf,
  planBatch,
  plain,
} from "../../src/ux/shell/history";
import { pick, RULES } from "../../src/ux/shell/rules";
import { reduceUxShell } from "../../src/ux/shell/state";
import { AR, EN, sayIn } from "../../src/ux/shell/words";

const src = buildDemoSource();
const d = src.at({});
const hr = d.people.personas().hrId;
const hrName = d.employee(hr).name.en;

/** What the provider does: the action, then its trail entry. */
function run(s: DemoState, a: Action): DemoState {
  const next = reduce(s, a);
  const e = next === s ? null : auditFor(a, s, src.at(s.ibans));
  return e === null ? next : reduce(next, { type: "audit-append",
    entry: e });
}

const me = { id: hr, name: hrName };
const any = () => true;

describe("words: English and Arabic match", () => {
  it("has the same keys and the same placeholders", () => {
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
    const holes = (t: string): string[] =>
      [...t.matchAll(/\{(\w+)\}/g)].map((m) => m[1] ?? "").sort();
    for (const k of Object.keys(EN) as (keyof typeof EN)[]) {
      expect(holes(AR[k]), k).toEqual(holes(EN[k]));
    }
  });
  it("never says approved", () => {
    const all = [...Object.values(EN), ...Object.values(AR)].join(" ");
    expect(/approv/i.test(all)).toBe(false);
  });
});

describe("focus tunnel preferences", () => {
  const mem = (): Store & { m: Map<string, string> } => {
    const m = new Map<string, string>();
    return { m, getItem: (k) => m.get(k) ?? null,
      setItem: (k, v) => void m.set(k, v) };
  };
  it("applies only to the pay run and final settlements", () => {
    expect(isTunnelPage({ section: "pay-run", rest: [] })).toBe(true);
    expect(isTunnelPage({ section: "pay-run", rest: ["runs"] })).toBe(true);
    expect(isTunnelPage({ section: "x", rest: ["settlements"] })).toBe(true);
    expect(isTunnelPage({ section: "people", rest: [] })).toBe(false);
    expect(isTunnelPage({ section: "home", rest: [] })).toBe(false);
  });
  it("is kept per person and defaults to off", () => {
    const st = mem();
    const a = focusKey("hr", null);
    const b = focusKey("employee", "emp-9");
    expect(a).not.toBe(b);
    expect(readFocus(a, st)).toBe(false);
    expect(writeFocus(a, true, st)).toBe(true);
    expect(readFocus(a, st)).toBe(true);
    expect(readFocus(b, st)).toBe(false);
    writeFocus(a, false, st);
    expect(readFocus(a, st)).toBe(false);
  });
  it("survives blocked storage", () => {
    const bad: Store = { getItem: () => { throw new Error("no"); },
      setItem: () => { throw new Error("no"); } };
    expect(readFocus("k", bad)).toBe(false);
    expect(writeFocus("k", true, bad)).toBe(false);
    expect(readFocus("k", null)).toBe(false);
    expect(writeFocus("k", true, null)).toBe(false);
  });
  it("Esc leaves unless a dialog, a menu or a field wants it", () => {
    const none = { querySelector: () => null };
    const dlg = { querySelector: (s: string) =>
      s.startsWith("dialog") ? {} : null };
    const esc = { key: "Escape", defaultPrevented: false };
    expect(escLeaves(esc, none, { tagName: "DIV" })).toBe(true);
    expect(escLeaves(esc, dlg, { tagName: "DIV" })).toBe(false);
    expect(escLeaves(esc, none, { tagName: "INPUT" })).toBe(false);
    expect(escLeaves({ ...esc, defaultPrevented: true }, none, null))
      .toBe(false);
    expect(escLeaves({ ...esc, key: "a" }, none, null)).toBe(false);
  });
  it("the shortcut is Alt+Shift+letter, by physical key", () => {
    const e = { altKey: true, shiftKey: true, ctrlKey: false,
      metaKey: false, code: "KeyF" };
    expect(isChord(e, "KeyF")).toBe(true);
    expect(isChord({ ...e, shiftKey: false }, "KeyF")).toBe(false);
    expect(isChord({ ...e, ctrlKey: true }, "KeyF")).toBe(false);
    expect(isChord(e, "KeyU")).toBe(false);
  });
});

describe("context pill rules", () => {
  it("gives at most three, from the page and the role", () => {
    for (const r of RULES) {
      const p = pick({ section: "pay-run", rest: [] }, "hr", any);
      expect(p.actions.length).toBeLessThanOrEqual(3);
      expect(r.actions.length).toBeGreaterThan(0);
    }
  });
  it("the pay run offers past runs, settlements and the audit trail", () => {
    const p = pick({ section: "pay-run", rest: [] }, "hr", any);
    expect(p.rule.id).toBe("pay-run");
    expect(p.actions.map((a) => a.label)).toEqual(["act.runs",
      "act.settlements", "act.audit"]);
  });
  it("settlements differ from the pay run", () => {
    const p = pick({ section: "pay-run", rest: ["settlements"] }, "gm", any);
    expect(p.rule.id).toBe("settlements");
  });
  it("is the same for the same page and role, and differs by role", () => {
    const w = { section: "home", rest: [] as string[] };
    expect(pick(w, "hr", any)).toEqual(pick(w, "hr", any));
    expect(pick(w, "hr", any).rule.id).toBe("home-company");
    expect(pick(w, "employee", any).rule.id).toBe("home-staff");
  });
  it("IT is offered no pay page", () => {
    const p = pick({ section: "pay-run", rest: [] }, "it", any);
    expect(p.rule.id).toBe("it");
    expect(p.actions.some((a) => a.route.section === "pay-run")).toBe(false);
  });
  it("leaves out what the seat may not open and the page itself", () => {
    const p = pick({ section: "home", rest: [] }, "hr",
      (r) => r.section !== "people");
    expect(p.actions.some((a) => a.route.section === "people")).toBe(false);
    const q = pick({ section: "time-off", rest: [] }, "employee", any);
    expect(q.actions.some((a) => a.route.section === "time-off")).toBe(false);
  });
  it("every rule has an explain line in both languages", () => {
    for (const r of RULES) {
      expect(`rule.${r.id}` in EN, r.id).toBe(true);
      expect(`rule.${r.id}` in AR, r.id).toBe(true);
      expect(`page.${r.page.slice(5)}` in EN).toBe(true);
      for (const a of r.actions) expect(a.label in EN, a.label).toBe(true);
    }
  });
});

describe("undo history", () => {
  const sign = (s: DemoState, id: string): DemoState =>
    run(s, { type: "decide", id, verdict: "approve" });
  const first = d.approvalsInbox().find((x) => x.kind === "leave") ??
    d.approvalsInbox()[0]!;

  it("reads plain sentences from the trail", () => {
    const s = sign(INITIAL, first.id);
    const items = historyOf(s.auditAdded, s, me, "You");
    expect(items).toHaveLength(1);
    expect(items[0]!.sentence.startsWith("You ")).toBe(true);
    expect(items[0]!.undo).toEqual({ type: "undecide", id: first.id });
    expect(canRoll(items[0]!)).toBe(true);
  });
  it("plain() only replaces the person's own name", () => {
    expect(plain("Ana signed off X.", "Ana", "You")).toBe("You signed off X.");
    expect(plain("Bo signed off X.", "Ana", "You")).toBe("Bo signed off X.");
  });
  it("lists only this person's steps, newest first", () => {
    let s = sign(INITIAL, first.id);
    s = { ...s, auditAdded: [{ ...s.auditAdded[0]!, actorId: "other",
      summary: "Other did a thing." }, ...s.auditAdded] };
    const items = historyOf(s.auditAdded, s, me, "You");
    expect(items).toHaveLength(1);
    expect(items[0]!.index).toBe(1);
  });
  it("a step taken back is marked and not listed twice", () => {
    let s = sign(INITIAL, first.id);
    s = run(s, { type: "undecide", id: first.id });
    const items = historyOf(s.auditAdded, s, me, "You");
    expect(items).toHaveLength(1);
    expect(items[0]!.undone).toBe(true);
    expect(canRoll(items[0]!)).toBe(false);
  });
  it("a step with no undo says why", () => {
    const s = run(INITIAL, { type: "plan-signoff" } as Action);
    const items = historyOf(s.auditAdded, s, me, "You");
    expect(items[0]!.undo).toBeNull();
    expect(items[0]!.why).toBe("why.noway");
    expect(items[0]!.why! in EN).toBe(true);
  });
  it("a cleared account number cannot come back", () => {
    let s = run(INITIAL, { type: "iban", employeeId: hr,
      value: "AE070331234567890123456" });
    s = run(s, { type: "unset-iban", employeeId: hr });
    const items = historyOf(s.auditAdded, s, me, "You");
    expect(items.find((x) => x.why === "why.value")).toBeDefined();
  });
  it("rolls back a batch newest first and audits each and the batch", () => {
    let s = run(INITIAL, { type: "iban", employeeId: hr,
      value: "AE070331234567890123456" });
    s = sign(s, first.id);
    const items = historyOf(s.auditAdded, s, me, "You");
    const picked = new Set(items.filter(canRoll).map((x) => x.key));
    const plan = planBatch(s, items, picked, reduce);
    expect(plan.skipped).toBe(0);
    expect(plan.run.map((a) => a.type)).toEqual(["undecide", "unset-iban"]);
    let t = s;
    for (const a of plan.run) t = run(t, a);
    t = reduce(t, { type: "audit-append", entry: batchEntry(hrName, hr,
      "2026-11-30", plan.run.length) });
    expect(t.decided[first.id]).toBeUndefined();
    expect(t.ibans[hr]).toBeUndefined();
    const codes = t.auditAdded.map((e) => e.action);
    expect(codes).toContain("pay.iban-cleared");
    expect(codes.at(-1)).toBe("setup.batch-rollback");
    expect(t.auditAdded.at(-1)!.summary).toContain("2 steps");
    // After the roll back there is nothing left to roll back.
    const after = historyOf(t.auditAdded, t, me, "You");
    expect(after.some((x) => x.sentence.includes("batch"))).toBe(false);
    expect(after.filter(canRoll)).toHaveLength(0);
  });
  it("skips a step the store refuses and leaves it as it was", () => {
    const s = sign(INITIAL, first.id);
    const items = historyOf(s.auditAdded, s, me, "You");
    const refuse = (st: DemoState, a: Action): DemoState => st;
    const plan = planBatch(s, items, new Set(items.map((x) => x.key)),
      refuse);
    expect(plan.run).toHaveLength(0);
    expect(plan.skipped).toBe(1);
  });
  it("ignores steps that were not selected or cannot roll", () => {
    const s = sign(INITIAL, first.id);
    const items = historyOf(s.auditAdded, s, me, "You");
    expect(planBatch(s, items, new Set(), reduce).run).toHaveLength(0);
  });
  it("says how long ago, from when the step was first seen", () => {
    expect(agoOf(null).key).toBe("undo.agoEarlier");
    expect(agoOf(20_000).key).toBe("undo.agoNow");
    expect(agoOf(4 * 60_000)).toEqual({ key: "undo.agoMin", n: 4 });
    expect(agoOf(125 * 60_000)).toEqual({ key: "undo.agoHour", n: 2 });
    expect(sayIn("en")("undo.agoMin", { n: 4 })).toBe("4 min ago");
  });
});

describe("the pill's slice", () => {
  const s0 = { uxShell: { pillOff: false } };
  it("turns off and on, and keeps the same object when unchanged", () => {
    const off = reduceUxShell(s0, { type: "ux-pill", off: true });
    expect(off.uxShell.pillOff).toBe(true);
    expect(reduceUxShell(off, { type: "ux-pill", off: true })).toBe(off);
    expect(reduceUxShell(off, { type: "ux-pill", off: false }).uxShell
      .pillOff).toBe(false);
  });
  it("is part of the demo state from the start", () => {
    expect(INITIAL.uxShell.pillOff).toBe(false);
  });
});
