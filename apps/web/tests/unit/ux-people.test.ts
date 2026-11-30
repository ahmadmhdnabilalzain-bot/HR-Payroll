import { ROUTE_SAMPLES, type SignRole } from "@payroll/demo-data";
import { describe, expect, it } from "vitest";
import { contractProblems } from "../../src/components/explain";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { ctxFor, parseKey, stepKey, trayOf } from "../../src/ux/people/board";
import { standInExplain } from "../../src/ux/people/explain";
import {
  QUIET_DAYS,
  UXPEOPLE_INITIAL,
  checkDelegation,
  holderNow,
  isQuiet,
  quietKudos,
  quietList,
  quietPeople,
  quietUntil,
  type DelegateCtx,
} from "../../src/ux/people/model";
import { PICK_START, pickStep, stepAt } from "../../src/ux/people/pick";
import type { UxPeopleAction } from "../../src/ux/people/state";
import { quietMoments } from "../../src/ux/people/support";
import { AR, EN, sayIn } from "../../src/ux/people/words";

/**
 * 24n: drag-to-delegate inside who-signs authority, onion profiles and
 * empathetic mode. The rules are pure; the reducer refuses what the
 * seat may not do; every change writes an audit line; the keyboard path
 * is the same state machine a drag ends in.
 */
const d = buildDemoData();
const hr = personFor(d, "hr");
const ASOF = d.people.asOf;
const asHr = (s: DemoState = INITIAL): DemoState => ({ ...s, role: "hr",
  meId: null, seatGrants: [] });
const asIt = (s: DemoState = INITIAL): DemoState => ({ ...s, role: "it",
  meId: null, seatGrants: [] });
const go = (s: DemoState, a: UxPeopleAction): DemoState =>
  reduce(s, a as Action);

const ctx = (holders: Partial<Record<SignRole, string>>,
  away: string[] = [], gone: string[] = []): DelegateCtx => ({
  holderOf: (r) => holders[r] ?? null, away: new Set(away),
  gone: new Set(gone) });
const step = { id: "s1", title: "Letter", makerId: "maker",
  chain: ["hr", "gm"] as SignRole[] };
const table = { hr: "hrm", "hr-officer": "off", gm: "gmm", it: "itm" };

describe("delegation stays inside the signing table", () => {
  it("allows only the stand-in the table names", () => {
    expect(checkDelegation(step, "hr", "off", ctx(table), "hrm").ok)
      .toBe(true);
    const r = checkDelegation(step, "hr", "someone", ctx(table), "hrm");
    expect(r).toMatchObject({ ok: false, why: "wrong-authority",
      holder: "off" });
  });

  it("refuses the person who asked, the holder, and a merge", () => {
    const why = (p: string, s = step, t = table, cur: string | null =
      "hrm"): string | undefined => {
      const r = checkDelegation(s, "hr", p, ctx(t), cur);
      return r.ok ? undefined : r.why;
    };
    expect(why("maker")).toBe("is-maker");
    expect(why("hrm")).toBe("already-holder");
    expect(why("off", { ...step, chain: ["hr", "hr-officer"] }))
      .toBe("role-elsewhere");
  });

  it("refuses someone away, gone, or a seat nobody holds", () => {
    const w = (c: DelegateCtx, role: SignRole = "hr"): string | undefined => {
      const r = checkDelegation(step, role, "off", c, null);
      return r.ok ? undefined : r.why;
    };
    expect(w(ctx(table, ["off"]))).toBe("away");
    expect(w(ctx(table, [], ["off"]))).toBe("gone");
    expect(w(ctx({ hr: "hrm" }))).toBe("no-stand-in");
    expect(w(ctx(table), "it")).toBe("not-in-chain");
  });

  it("works on the real sample queue and the real people", () => {
    const sample = ROUTE_SAMPLES[0]!;
    const c = ctxFor(d, INITIAL, sample.aboutId);
    const stand = c.holderOf("hr-officer");
    expect(stand).not.toBeNull();
    const r = checkDelegation(sample, "hr", stand ?? "", c,
      c.holderOf("hr"));
    expect(r.ok || r.why === "away" || r.why === "gone" ||
      r.why === "is-maker").toBe(true);
    expect(trayOf(d, INITIAL).length).toBeGreaterThan(2);
    expect(parseKey(stepKey("rs-1", "hr"))).toEqual({ id: "rs-1",
      role: "hr" });
  });
});

describe("the reducer", () => {
  const delegate = (to: string, from: string | null = hr): UxPeopleAction =>
    ({ type: "ux-delegate", stepId: "rs-1", role: "hr", to, from, by: hr,
      on: ASOF });

  it("delegates, replaces, and an undo puts the old one back", () => {
    let s = go(asHr(), delegate("p1"));
    s = go(s, delegate("p2", "p1"));
    expect(s.uxPeople.delegations).toHaveLength(1);
    expect(holderNow(s.uxPeople, { ...step, id: "rs-1" }, "hr",
      ctx(table))).toBe("p2");
    const seq = s.uxPeople.delegations[0]!.seq;
    s = go(s, { type: "ux-undelegate", seq });
    expect(holderNow(s.uxPeople, { ...step, id: "rs-1" }, "hr",
      ctx(table))).toBe("p1");
  });

  it("refuses IT, a read-only seat and anyone but HR or the GM", () => {
    expect(go(asIt(), delegate("p1")).uxPeople)
      .toBe(INITIAL.uxPeople);
    expect(go({ ...asHr(), readOnly: true }, delegate("p1")).uxPeople)
      .toBe(INITIAL.uxPeople);
    const emp: DemoState = { ...INITIAL, role: "employee" };
    expect(go(emp, { type: "ux-empathy-set", on: false, by: hr })
      .uxPeople.empathy).toBe(true);
  });

  it("audits who delegated what to whom, old to new", () => {
    const a = delegate(personFor(d, "gm"), hr);
    const e = auditFor(a as Action, asHr(), d)!;
    expect(e.action).toBe("people.step-delegated");
    expect(e.summary).toMatch(/Before: .+\. After: /);
    const s = go(asHr(), a);
    const u = auditFor({ type: "ux-undelegate", seq: 1 } as Action, s, d)!;
    expect(u.action).toBe("people.step-delegation-undone");
  });
});

describe("the keyboard path is the drag's path", () => {
  it("pick, then drop on a step, asks for that delegation", () => {
    const a = pickStep(PICK_START, { kind: "pick", person: "p1" });
    expect(a.state.picked).toBe("p1");
    const b = pickStep(a.state, { kind: "drop", step: "rs-1:hr" });
    expect(b.ask).toEqual({ person: "p1", step: "rs-1:hr" });
    expect(b.state).toEqual(PICK_START);
  });

  it("a drop with no one picked does nothing; Escape and a second Enter "
    + "put the pick down", () => {
    expect(pickStep(PICK_START, { kind: "drop", step: "x" }).ask)
      .toBeNull();
    const a = pickStep(PICK_START, { kind: "pick", person: "p1" }).state;
    expect(pickStep(a, { kind: "cancel" }).state).toEqual(PICK_START);
    expect(pickStep(a, { kind: "pick", person: "p1" }).state)
      .toEqual(PICK_START);
  });

  it("finds the step under a touch or pointer", () => {
    const el = { closest: (q: string) => q === "[data-drop-step]"
      ? { getAttribute: () => "rs-2:gm" } : null };
    const doc = { elementFromPoint: () => el } as unknown as Document;
    expect(stepAt(doc, 1, 1)).toBe("rs-2:gm");
    expect(stepAt({ elementFromPoint: () => null } as unknown as Document,
      1, 1)).toBeNull();
  });
});

describe("empathetic mode", () => {
  const care = (kind: "bereavement" | "hospital" | "redundancy" =
    "bereavement", on = ASOF) => ({ seq: 1, personId: "p1", kind, on,
    by: hr });
  const on = { ...UXPEOPLE_INITIAL.uxPeople, care: [care()] };

  it("is on by default", () => {
    expect(UXPEOPLE_INITIAL.uxPeople.empathy).toBe(true);
  });

  it("holds back celebrations for the person, not other people", () => {
    const m = [{ employeeId: "p1", kind: "birthday" },
      { employeeId: "p1", kind: "anniversary" },
      { employeeId: "p1", kind: "joined" },
      { employeeId: "p1", kind: "probation-end" },
      { employeeId: "p2", kind: "birthday" }];
    expect(quietList(on, ASOF, m)).toEqual([
      { employeeId: "p1", kind: "probation-end" },
      { employeeId: "p2", kind: "birthday" }]);
    expect(quietKudos(on, ASOF, [{ to: "p1" }, { to: "p2" }]))
      .toEqual([{ to: "p2" }]);
  });

  it("covers hospital and redundancy, then lapses", () => {
    for (const k of ["hospital", "redundancy"] as const) {
      expect(isQuiet({ ...on, care: [care(k)] }, "p1", ASOF)).toBe(true);
    }
    const old = { ...on, care: [care("bereavement", "2026-01-01")] };
    expect(isQuiet(old, "p1", ASOF)).toBe(false);
    expect(quietUntil(care("redundancy"))).not.toBe(
      quietUntil(care("bereavement")));
    expect(QUIET_DAYS.redundancy).toBeGreaterThan(0);
  });

  it("does nothing when switched off, and an event in the future waits",
    () => {
      expect(isQuiet({ ...on, empathy: false }, "p1", ASOF)).toBe(false);
      expect(quietPeople({ ...on, empathy: false }, ASOF)).toEqual([]);
      const later = { ...on, care: [care("hospital", "2099-01-01")] };
      expect(isQuiet(later, "p1", ASOF)).toBe(false);
    });

  it("gives HR a count with no name and no reason", () => {
    const person = d.board.moments().find((x) => x.kind === "birthday" ||
      x.kind === "anniversary");
    const id = person?.employeeId ?? "emp-001";
    let s = go(asHr(), { type: "ux-care-add", personId: id,
      kind: "hospital", by: hr, on: ASOF });
    const q = quietMoments(d, s, d.board.moments(), null);
    expect(q.note).toHaveLength(1);
    expect(q.note[0]).not.toMatch(/hospital|bereave|redundan|emp-/i);
    s = { ...s, role: "employee" };
    expect(quietMoments(d, s, d.board.moments(), null).note).toEqual([]);
    expect(q.week.every((m) => m.employeeId !== id ||
      m.kind === "probation-end")).toBe(true);
  });

  it("audits without a name or a kind", () => {
    const a: UxPeopleAction = { type: "ux-care-add", personId: "emp-001",
      kind: "hospital", by: hr, on: ASOF };
    const e = auditFor(a as Action, asHr(), d)!;
    expect(e.action).toBe("people.celebrations-paused");
    expect(e.summary).not.toMatch(/hospital|bereave|redundan/i);
    expect(e.summary).not.toContain(d.people.person("emp-001")!.name.en);
    const s = auditFor({ type: "ux-empathy-set", on: false, by: hr } as
      Action, asHr(), d)!;
    expect(s.summary).toContain("off");
  });

  it("the default story is untouched with nothing recorded", () => {
    const m = d.board.moments();
    expect(quietMoments(d, asHr(), m, null).week).toEqual(m);
  });
});

describe("the explain drawer and the words", () => {
  it("explains who may stand in, as the company's own table", () => {
    const x = standInExplain({ stepId: "rs-1", title: "Letter",
      role: "hr", holder: "A person", say: sayIn("en") });
    expect(contractProblems(x)).toEqual([]);
    expect(x.rules.length).toBeGreaterThan(2);
    expect(x.rules.every((r) => r.status === "convention")).toBe(true);
  });

  const holes = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1]!).sort();
  it("has Arabic for every line, with the same placeholders", () => {
    for (const k of Object.keys(EN) as (keyof typeof EN)[]) {
      expect(AR[k], k).toBeTruthy();
      expect(holes(AR[k]), k).toEqual(holes(EN[k]));
    }
    expect(Object.keys(AR)).toHaveLength(Object.keys(EN).length);
  });

  it("never says approved and claims no care, law or authority", () => {
    const all = [...Object.values(EN), ...Object.values(AR)].join(" ");
    expect(all).not.toMatch(/approved|compliant|certified|guarantee/i);
    expect(all).not.toMatch(/Keka/);
  });
});
