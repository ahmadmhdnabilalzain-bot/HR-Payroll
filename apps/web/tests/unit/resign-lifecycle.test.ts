import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildRunSource } from "../../src/demo/data/run-detail";
import { withSessionPeople } from "../../src/demo/people-overlay";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { createT } from "../../src/i18n/t";
import { leaverItems, listIdOf, settlementOf, settlementExplain }
  from "../../src/resign/leaver";
import { LIFE_AR, LIFE_EN } from "../../src/resign/life-words";
import { chainFor, rowsOf } from "../../src/resign/model";
import { noticeFor } from "../../src/resign/notice";
import { sessionRecords } from "../../src/shell/records";

const d = buildDemoSource().at({});
const t = createT("en");
const TODAY = d.people.asOf;
const P = d.people.personas();
const run = (s: DemoState, ...a: Action[]): DemoState => a.reduce(reduce, s);
const as = (role: DemoState["role"]): DemoState => ({ ...INITIAL, role });

function sent(id = P.employeeId): DemoState {
  const n = noticeFor(d, id, TODAY, t);
  if (!n.ok) throw new Error(n.text);
  return run(as("hr"), { type: "resign-new", draft: { employeeId: id,
    by: id, sentOn: TODAY, lastDay: n.lastDay, noticeDays: n.noticeDays,
    payBy: n.payBy, reason: "Moving", letter: "Dear HR", edited: false,
    chain: chainFor(d, id) } });
}
const sign = (s: DemoState, by: string, order: number): DemoState =>
  run(s, { type: "resign-mark", mark: { target: s.resignations[0]!.id,
    order, verdict: "signed", by, on: TODAY, comment: "" } });
const accepted = (): DemoState =>
  sign(sign(sent(), P.managerId, 1), P.hrId, 2);
const change = (s: DemoState, over: Record<string, string> = {}): Action =>
  ({ type: "resign-change", change: { target: s.resignations[0]!.id,
    kind: "shorter", noticeFrom: TODAY, lastDay: "2026-11-12",
    agreedBy: P.gmId, by: P.hrId, on: TODAY, note: "", ...over } as never });

describe("an agreed shorter notice and a notice start", () => {
  it("shortens the notice, says who agreed, and undoes", () => {
    const s0 = accepted();
    const s1 = run(s0, change(s0));
    const r = rowsOf(d, s1)[0]!;
    expect(r.lastDay).toBe("2026-11-12");
    expect(r.noticeDays).toBe(16);
    expect(r.baseDays).toBe(30);
    expect(r.change?.agreedBy).toBe(P.gmId);
    expect(r.payBy).not.toBe(rowsOf(d, s0)[0]!.payBy);
    const s2 = run(s1, { type: "resign-change-undo",
      target: s0.resignations[0]!.id });
    expect(rowsOf(d, s2)[0]!.lastDay).toBe("2026-11-26");
  });
  it("moves the notice start and keeps the length", () => {
    const s0 = accepted();
    const s1 = run(s0, change(s0, { kind: "start", noticeFrom:
      "2026-11-02", lastDay: "2026-12-02" }));
    const r = rowsOf(d, s1)[0]!;
    expect(r.noticeFrom).toBe("2026-11-02");
    expect(r.noticeDays).toBe(30);
  });
  it("refuses a last day before the start, and a closed request", () => {
    const s0 = accepted();
    expect(run(s0, change(s0, { lastDay: "2026-10-01" }))).toBe(s0);
    const s = sent();
    const withdrawn = run(s, { type: "resign-mark", mark: {
      target: s.resignations[0]!.id, order: 0, verdict: "withdrawn",
      by: P.employeeId, on: TODAY, comment: "" } });
    expect(run(withdrawn, change(withdrawn))).toBe(withdrawn);
  });
  it("is in the audit trail with who agreed", () => {
    const s0 = accepted();
    const a = auditFor(change(s0), s0, d);
    expect(a?.action ?? "").toBe("people.resignation-notice-changed");
    expect(a?.summary).toContain(d.people.person(P.gmId)!.name.en);
    expect(a?.summary).toContain("12 November 2026");
  });
});

describe("a person whose last day has come is left", () => {
  it("moves to left only on or after the last day, by the demo clock", () => {
    const s0 = accepted();
    expect(withSessionPeople(d, s0).people.person(P.employeeId)!.status)
      .not.toBe("left");
    const s1 = run(s0, change(s0, { lastDay: TODAY }));
    const p = withSessionPeople(d, s1).people.person(P.employeeId)!;
    expect(p.status).toBe("left");
    expect(p.leftOn).toBe(TODAY);
    // Undo the agreement and the person is back.
    const s2 = run(s1, { type: "resign-change-undo",
      target: s0.resignations[0]!.id });
    expect(withSessionPeople(d, s2).people.person(P.employeeId)!.status)
      .not.toBe("left");
  });
  it("does not move before the request is accepted", () => {
    const s0 = sent();
    const s1 = run(s0, change(s0, { lastDay: TODAY }));
    expect(withSessionPeople(d, s1)).toBe(d);
  });
});

describe("an accepted resignation has a checklist and a figure", () => {
  const s0 = accepted();
  const r = rowsOf(d, s0)[0]!;
  it("lists the leaver steps, dated from the last day", () => {
    const items = leaverItems(r, LIFE_EN, (x) => x);
    expect(items.length).toBe(10);
    expect(items[0]!.state).toBe("done");
    expect(items.find((x) => x.key === "assets")!.dueOn.iso)
      .toBe(r.lastDay);
    expect(listIdOf(r)).toBe(`resign-${r.id}`);
  });
  it("works out a settlement with the engine and explains it", () => {
    const x = settlementOf(d, s0, r)!;
    expect(x.settle.total).toBe(x.settle.gratuity + x.settle.leavePay);
    expect(x.settle.total).toBeGreaterThan(0n);
    const e = settlementExplain(r, x, LIFE_EN, "Jose", (i) => i,
      d.people.person(r.employeeId)!.joinedOn);
    expect(e.result.value).toEqual({ kind: "money", fils:
      x.settle.total });
    expect(e.steps.map((y) => y.op)).toEqual(["add", "add", "total"]);
  });
  it("leaves the headline settlement and figures alone", async () => {
    const h = withSessionPeople(d, run(s0, change(s0, { lastDay: TODAY })))
      .headline();
    expect(h.netTotalFils).toBe(93373094n);
    expect(h.grossTotalFils).toBe(93868094n);
    const detail = (await buildRunSource()).at({});
    expect(detail.settlements[0]?.total).toBe(19170227n);
  });
});

describe("the palette finds a resignation", () => {
  it("lists it for HR with its status, by name or reference", () => {
    expect(sessionRecords(d, as("hr"))).toEqual([]);
    const s = sent();
    const rec = sessionRecords(d, { ...s, role: "hr" })
      .find((x) => x.label.startsWith("Resignation,"))!;
    expect(rec.href).toBe(`#/resign/${s.resignations[0]!.id}`);
    expect(rec.keywords).toContain(s.resignations[0]!.reference);
    expect(rec.hint).toBeTruthy();
  });
});

describe("words", () => {
  it("have Arabic for every key with the same placeholders", () => {
    const ph = (x: string): string[] => (x.match(/\{\w+\}/g) ?? []).sort();
    for (const k of Object.keys(LIFE_EN) as (keyof typeof LIFE_EN)[]) {
      expect(LIFE_AR[k], k).toBeTruthy();
      expect(ph(LIFE_AR[k]), k).toEqual(ph(LIFE_EN[k]));
      expect(LIFE_EN[k]).not.toMatch(/approved/i);
    }
  });
});
