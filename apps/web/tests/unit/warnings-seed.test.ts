import { describe, expect, it } from "vitest";
import { buildAbsenceFx } from "../../src/absence/engine";
import { payImpact } from "../../src/absence/impact";
import { waitingCount, waitingList } from "../../src/demo/approvals";
import { buildDemoData, buildDemoSource }
  from "../../src/demo/data/adapter";
import { buildExtrasSource } from "../../src/demo/data/payroll-extras";
import { buildPayView } from "../../src/demo/data/pay";
import { runApprovalId } from "../../src/demo/derive";
import { buildLedger, trialOf } from "../../src/ledger/derive";
import { sourcesOf } from "../../src/ledger/sources";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { inboxNotes, inboxTasks, unreadCount }
  from "../../src/home/inbox/model";
import { warnNotes, warnTasks, warnWaiting } from "../../src/warnings/feeds";
import { composeLetter, heldLetter } from "../../src/warnings/letter";
import { profileCount, visibleCases, waitsForHr, waitsForPerson }
  from "../../src/warnings/model";
import { SEED_CASES, SEED_NEXT, SEEDED_STATUS }
  from "../../src/warnings/seed";
import { unpaidSickByMisconduct } from "../../src/warnings/sick";
import { referenceOf, WARN_EMPTY, type CaseDraft, type WarnAction,
  type WarnCase } from "../../src/warnings/state";
import { stepFor } from "../../src/warnings/suggest";

const d = buildDemoData();
const AS_OF = d.people.asOf;
const ps = d.people.personas();
const ROLES: Role[] = ["hr", "gm", "manager", "employee", "it"];
const EMPTY: DemoState = { ...INITIAL, ...WARN_EMPTY };
const as = (s: DemoState, role: Role): DemoState => ({ ...s, role });
const send = (s: DemoState, a: WarnAction): DemoState =>
  reduce(s, a as unknown as Action);
const W = INITIAL.warnCases;
const byId = (id: string): WarnCase => W.find((c) => c.id === id)!;

describe("the warnings seed", () => {
  it("is the start state, plain data that round-trips as JSON", () => {
    expect(W).toEqual([...SEED_CASES]);
    expect(JSON.parse(JSON.stringify(INITIAL.warnCases))).toEqual(W);
    expect(INITIAL.warnSeq).toBe(SEED_NEXT);
    expect(INITIAL.warnSettings).toEqual(WARN_EMPTY.warnSettings);
    expect(INITIAL.warnSettings.rules.every((r) => !r.enabled)).toBe(true);
  });

  it("has unique ids and references, and the counter after them", () => {
    const ids = W.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(Object.keys(SEEDED_STATUS).sort()).toEqual([...ids].sort());
    expect(W.map((c) => c.reference)).toEqual(["WRN-2026-0002",
      "WRN-2026-0001"]);
    for (const c of W) {
      const n = Number(c.reference.slice(-4));
      expect(c.reference).toBe(referenceOf(c.bookedOn, n));
      expect(n).toBeLessThan(SEED_NEXT);
    }
    expect(SEED_NEXT).toBe(W.length + 1);
  });

  it("two cases in different states, about real demo staff", () => {
    expect(new Set(W.map((c) => c.status)).size).toBe(W.length);
    expect(W.map((c) => [c.id, c.status])).toEqual([["warn-s2", "issued"],
      ["warn-s1", "revoked"]]);
    for (const c of W) {
      const p = d.people.person(c.employeeId);
      expect(p?.status).toBe("active");
      // Never HR or the General manager: those cases are the GM's.
      expect([ps.hrId, ps.gmId]).not.toContain(c.employeeId);
      expect(c.bookedBy).toBe(ps.hrId);
      expect(c.sick).toBeUndefined();
      const dates = [...c.evidence, ...c.events.map((e) => e.on)];
      for (const x of dates) {
        expect(x >= "2026-09-01" && x <= AS_OF).toBe(true);
      }
    }
    // The issued case is the employee seat's own.
    expect(byId("warn-s2").employeeId).toBe(ps.employeeId);
  });

  it("is what the module's own reducer makes, step by step", () => {
    const draft = (c: WarnCase): CaseDraft => ({ employeeId: c.employeeId,
      ruleId: c.ruleId, rung: c.rung, nextRung: c.nextRung,
      ladderEnded: c.ladderEnded, evidence: c.evidence,
      threshold: c.threshold, windowDays: c.windowDays,
      bookedOn: c.bookedOn, bookedBy: c.bookedBy, letter: c.letter });
    const a = byId("warn-s1");
    const b = byId("warn-s2");
    let s = EMPTY;
    // Each rung is the ladder's step for the person on the booking day.
    expect(stepFor(s.warnCases, s.warnSettings, a.employeeId, a.bookedOn))
      .toEqual({ rung: a.rung, nextRung: a.nextRung, ended: false });
    s = send(s, { type: "warn-book", draft: draft(a) });
    s = send(s, { type: "warn-statement", id: "warn-1",
      ...a.statement! });
    s = send(s, { type: "warn-issue", id: "warn-1", on: a.issuedOn!,
      by: ps.hrId });
    s = send(s, { type: "warn-grieve", id: "warn-1", ...a.grievance! });
    s = send(s, { type: "warn-answer", id: "warn-1", ...a.outcome! });
    s = send(s, { type: "warn-revoke", id: "warn-1", reason: a.reason,
      on: a.outcome!.on, by: ps.hrId });
    expect(stepFor(s.warnCases, s.warnSettings, b.employeeId, b.bookedOn))
      .toEqual({ rung: b.rung, nextRung: b.nextRung, ended: false });
    s = send(s, { type: "warn-book", draft: draft(b) });
    s = send(s, { type: "warn-statement", id: "warn-2",
      ...b.statement! });
    s = send(s, { type: "warn-issue", id: "warn-2", on: b.issuedOn!,
      by: ps.hrId });
    const seedId = (id: string): string => id.replace("warn-", "warn-s");
    expect(s.warnCases.map((c) => ({ ...c, id: seedId(c.id) })))
      .toEqual(W);
    expect(s.warnSeq).toBe(INITIAL.warnSeq);
  });

  it("holds each letter as the module composed it on the day", () => {
    for (const c of W) {
      const n = Number(c.reference.slice(-4));
      const made = composeLetter(d, { ...c,
        facts: c.evidence.map((date) => ({ date, minutes: 0 })),
        reference: referenceOf(c.bookedOn, n), on: c.bookedOn },
      WARN_EMPTY.warnSettings);
      // The tenant's words are tokens in the seed, filled on reading.
      expect({ en: heldLetter(d, c, "en"), ar: heldLetter(d, c, "ar") })
        .toEqual(made);
      expect(c.letter.en).toContain("{company}");
      expect(c.edited).toBe(false);
    }
  });

  it("a sanction: the written caution held in the file", () => {
    const k = byId("warn-s2");
    expect(["caution", "warning"]).toContain(k.rung);
    expect(k.rung).toBe("caution");
    expect(k.issuedOn).not.toBeNull();
    expect(heldLetter(d, k, "en")).toContain("written caution");
    expect(heldLetter(d, k, "ar")).toContain("لفت نظر كتابي");
  });

  it("a day justification: the absent day, with its reason", () => {
    const k = byId("warn-s1");
    expect([k.ruleId, k.evidence]).toEqual(["absence", ["2026-09-16"]]);
    expect(k.outcome?.text).toMatch(/16 Sep 2026.*justified/);
    expect(k.reason).toMatch(/^Day justified: .*16 Sep 2026/);
    expect(k.events.map((e) => e.kind)).toEqual(["booked", "statement",
      "issued", "grievance", "answered", "revoked"]);
  });

  it("uses no word the product forbids", () => {
    const text = JSON.stringify(W);
    expect(text).not.toMatch(/approv/i);
    expect(text).not.toMatch(/Keka/);
  });
});

describe("the seed reaches no pay figure", () => {
  it("the pay figures and the ledger built from the state are the same",
    () => {
      // Built from each state (the run signed off in both): the pay
      // journal's lines, the settlements, every journal and the trial.
      const src = buildDemoSource();
      const x = buildExtrasSource();
      const pv = buildPayView();
      const sign: Action = { type: "decide",
        id: runApprovalId(src.at({}))!, verdict: "approve" };
      const figures = (s: DemoState) => {
        const st = reduce(as(s, "gm"), sign);
        const so = sourcesOf(src.at(st.ibans), st, x, pv);
        const l = buildLedger(so);
        return { pay: so.payLines, settle: so.settlements,
          journals: l.journals, trial: trialOf(l.journals, "S", true).rows };
      };
      const seeded = figures(INITIAL);
      expect(seeded.journals.length).toBeGreaterThan(0);
      expect(seeded).toEqual(figures(EMPTY));
    });

  it("no day turns unpaid, in any month the seed touches", () => {
    for (const p of d.people.people()) {
      for (const m of ["2026-09", "2026-10", "2026-11"]) {
        expect(unpaidSickByMisconduct(INITIAL, p.id, m)).toEqual([]);
      }
    }
  });

  it("the October pay notice is the same with and without the seed", () => {
    const fx = buildAbsenceFx();
    for (const r of ["hr", "gm"] as const) {
      expect(payImpact(fx, d, as(INITIAL, r)))
        .toEqual(payImpact(fx, d, as(EMPTY, r)));
    }
  });
});

describe("the seed waits on no one", () => {
  it("no case waits for HR, the GM or the person", () => {
    expect(W.some(waitsForHr)).toBe(false);
    expect(W.some(waitsForPerson)).toBe(false);
  });

  it("Home, the bell and Waiting for a decision as before, per role",
    () => {
      for (const r of ROLES) {
        const [s, e] = [as(INITIAL, r), as(EMPTY, r)];
        expect(warnTasks(d, s)).toEqual([]);
        expect(warnNotes(d, s)).toEqual([]);
        expect(warnWaiting(d, s)).toBe(0);
        expect(inboxTasks(d, s)).toEqual(inboxTasks(d, e));
        expect(inboxNotes(d, s)).toEqual(inboxNotes(d, e));
        expect(unreadCount(d, s)).toBe(unreadCount(d, e));
        expect(waitingList(d, s)).toEqual(waitingList(d, e));
      }
      const open = (r: Role): number => inboxTasks(d, as(INITIAL, r))
        .filter((x) => !x.done).length;
      expect(waitingCount(d, as(INITIAL, "hr"))).toBe(4);
      expect(open("hr")).toBe(13);
      expect(open("gm")).toBe(9);
    });

  it("a change in the session still rings: HR takes the caution back",
    () => {
      const s = send(as(INITIAL, "hr"), { type: "warn-revoke",
        id: "warn-s2", reason: "Paperwork error", on: AS_OF,
        by: ps.hrId });
      expect(warnNotes(d, as(s, "employee")).map((n) => n.id))
        .toEqual(["warn-me:warn-s2:revoked"]);
    });
});

describe("who reads the seeded cases", () => {
  it("HR and the GM both; the person their own; others nothing", () => {
    const ids = (r: Role): string[] => visibleCases(d, as(INITIAL, r))
      .map((c) => c.id);
    expect(ids("hr")).toEqual(["warn-s2", "warn-s1"]);
    expect(ids("gm")).toEqual(["warn-s2", "warn-s1"]);
    expect(ids("employee")).toEqual(["warn-s2"]);
    expect(ids("manager")).toEqual([]);
    expect(ids("it")).toEqual([]);
  });

  it("the file counts the held caution, not the one taken back", () => {
    const hr = as(INITIAL, "hr");
    expect(profileCount(d, hr, ps.employeeId)).toBe(1);
    expect(profileCount(d, hr, "emp-023")).toBe(0);
    expect(profileCount(d, as(INITIAL, "it"), ps.employeeId)).toBeNull();
  });
});
