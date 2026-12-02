import { describe, expect, it } from "vitest";
import { AREAS } from "../../src/airticket/areas";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { accruedExplain, availableExplain } from "../../src/airticket/explain";
import { termsOf, draftOf, DEFAULT_DRAFT } from "../../src/airticket/draft";
import {
  airticketAllowanceFor,
  airticketClaimsForRequest,
  atEntitlementOf,
  atMayAct,
  atPositionOf,
  atVisible,
  atWaitingFor,
  type AtView,
} from "../../src/airticket/logic";
import { atEnabled, type AtTerms } from "../../src/airticket/state";
import { WORDS, wFor, type WordKey } from "../../src/airticket/words";
import { contractProblems } from "../../src/components/explain";

const d = buildDemoSource().at({});
const TODAY = d.people.asOf;
const as = (role: Role, more: Partial<DemoState> = {}): DemoState =>
  ({ ...INITIAL, role, ...more });
const run = (s: DemoState, ...a: Action[]): DemoState =>
  a.reduce((x, y) => reduce(x, y), s);
const view = (s: DemoState): AtView => s as AtView;

const TERMS: AtTerms = { everyMonths: 12, cabin: "economy",
  route: "Dubai - Manila", allowance: 360000, self: true, spouse: true,
  children: 1, forfeitAfterMonths: null, cashInLieu: false };
const emp = personFor(d, "employee");
const hr = personFor(d, "hr");
const mgr = personFor(d, "manager");
const nonNational = d.people.people().find((p) => !p.uaeNational &&
  p.leftOn === null && p.id !== hr)?.id ?? emp;

const on = (): DemoState => run(as("hr"), { type: "at-settings", by: hr,
  on: TODAY, enabled: true, bands: [{ minGrade: 1, terms: TERMS }] });

describe("does not change existing figures", () => {
  it("is live with neutral defaults, and touches no other slice", () => {
    expect(atEnabled(INITIAL)).toBe(true);
    expect(INITIAL.atSettings).toEqual([]);
    expect(INITIAL.atClaims).toEqual([]);
    expect(airticketAllowanceFor(INITIAL, nonNational, d)?.pending)
      .toBe(0n);
    const s = run(INITIAL, { type: "at-claim", employeeId: nonNational,
      by: hr, on: TODAY, date: TODAY, route: "x", amount: 1000,
      fileName: null, requestId: null });
    const { atClaims: _c, atNext: _n, ...rest } = s;
    const { atClaims: _c0, atNext: _n0, ...rest0 } = INITIAL;
    expect(rest).toEqual(rest0);
  });
  it("HR can still switch it off", () => {
    const s = run(INITIAL, { type: "at-settings", by: hr, on: TODAY,
      enabled: false, bands: [] });
    expect(atEnabled(s)).toBe(false);
    expect(airticketAllowanceFor(s, nonNational, d)).toBeNull();
  });
});

describe("settings and entitlement", () => {
  it("versions settings, newest last, never edited in place", () => {
    const s = run(on(), { type: "at-settings", by: hr, on: TODAY,
      enabled: false, bands: [] });
    expect(s.atSettings.map((v) => v.version)).toEqual([1, 2]);
    expect(atEnabled(s)).toBe(false);
  });
  it("gives a grade default, and a UAE national only their own", () => {
    const s = on();
    expect(atEntitlementOf(d, s, nonNational)?.source).toBe("grade");
    const national = d.people.people().find((p) => p.uaeNational &&
      p.leftOn === null);
    if (national !== undefined) {
      expect(atEntitlementOf(d, s, national.id)).toBeNull();
      const t = run(s, { type: "at-entitle", employeeId: national.id,
        by: hr, on: TODAY, start: national.joinedOn, terms: TERMS });
      expect(atEntitlementOf(d, t, national.id)?.source).toBe("person");
    }
  });
  it("a person's own terms win over the grade", () => {
    const s = run(on(), { type: "at-entitle", employeeId: nonNational,
      by: hr, on: TODAY, start: "2025-01-01",
      terms: { ...TERMS, allowance: 100000 } });
    expect(atEntitlementOf(d, s, nonNational)?.terms.allowance)
      .toBe(100000);
    expect(s.atEntitlements[nonNational]).toHaveLength(1);
  });
});

describe("claims and the chain", () => {
  const claimed = (): DemoState => run(on(), { type: "at-claim",
    employeeId: nonNational, by: nonNational, on: TODAY, date: TODAY,
    route: "Dubai - Manila", amount: 100000, fileName: "r.pdf",
    requestId: "req-1" });
  it("holds the balance while open, spends it when booked", () => {
    let s = claimed();
    const before = atPositionOf(d, s, nonNational)!.balance;
    expect(before.pending).toBe(100000n);
    const id = s.atClaims[0]!.id;
    const h = { by: hr, on: TODAY, role: "hr" as Role };
    s = run(s, { type: "at-claim-sign", id, ...h },
      { type: "at-claim-sign", id, ...h },
      { type: "at-claim-sign", id, ...h });
    expect(s.atClaims[0]!.state).toBe("ready-to-book");
    s = run(s, { type: "at-claim-book", id, ...h });
    const after = atPositionOf(d, s, nonNational)!.balance;
    expect(s.atClaims[0]!.state).toBe("booked");
    expect(after.claimed).toBe(100000n);
    expect(after.pending).toBe(0n);
  });
  it("a decline frees the balance; booking needs the chain", () => {
    let s = claimed();
    const id = s.atClaims[0]!.id;
    const h = { by: hr, on: TODAY, role: "hr" as Role };
    expect(run(s, { type: "at-claim-book", id, ...h }).atClaims[0]!.state)
      .toBe("waiting-manager");
    // A blank reason is refused, so the claim stays open.
    expect(run(s, { type: "at-claim-decline", id, ...h, reason: "" })
      .atClaims[0]!.state).toBe("waiting-manager");
    s = run(s, { type: "at-claim-decline", id, ...h,
      reason: "Not on the travel plan" });
    expect(s.atClaims[0]!.declineReason).toBe("Not on the travel plan");
    expect(atPositionOf(d, s, nonNational)!.balance.pending).toBe(0n);
    expect(run(s, { type: "at-claim-sign", id, ...h }).atClaims[0]!.state)
      .toBe("declined");
  });
  it("refuses a zero amount and links to a request by id", () => {
    const s = run(on(), { type: "at-claim", employeeId: nonNational,
      by: hr, on: TODAY, date: TODAY, route: "x", amount: 0,
      fileName: null, requestId: null });
    expect(s.atClaims).toHaveLength(0);
    const c = claimed();
    expect(airticketClaimsForRequest(c, "req-1")).toHaveLength(1);
    const un = run(c, { type: "at-link", id: c.atClaims[0]!.id,
      requestId: null, by: hr, on: TODAY });
    expect(airticketClaimsForRequest(un, "req-1")).toHaveLength(0);
  });
  it("the port reads the allowance and its link rows", () => {
    const a = airticketAllowanceFor(claimed(), nonNational, d)!;
    expect(a.pending).toBe(100000n);
    expect(a.links).toEqual([{ claimId: "atc-1", requestId: "req-1",
      state: "waiting-manager" }]);
  });
});

describe("who may act and see", () => {
  const s0 = (r: Role, more: Partial<DemoState> = {}): AtView => view(
    { ...run(on(), { type: "at-claim", employeeId: nonNational, by: hr,
      on: TODAY, date: TODAY, route: "x", amount: 1000, fileName: null,
      requestId: null }), role: r, ...more });
  it("IT sees nobody and acts on nothing", () => {
    expect(atVisible(d, as("it"))).toEqual([]);
    expect(atWaitingFor(d, s0("it"))).toEqual([]);
  });
  it("an employee sees only themselves", () => {
    expect(atVisible(d, as("employee"))).toEqual([emp]);
  });
  it("the manager step belongs to the line manager or HR", () => {
    const c = s0("hr").atClaims[0]!;
    expect(atMayAct(d, s0("hr"), c)).toBe(nonNational !== hr);
    expect(atMayAct(d, s0("employee"), c)).toBe(false);
    const boss = d.people.person(nonNational)!.approverId;
    expect(atMayAct(d, s0("manager"), c)).toBe(boss === mgr &&
      nonNational !== mgr);
  });
  it("nobody signs off their own claim", () => {
    const own = { ...s0("hr").atClaims[0]!, employeeId: hr };
    expect(atMayAct(d, s0("hr"), own)).toBe(false);
  });
  it("finance step opens to the finance seat", () => {
    const c = { ...s0("hr").atClaims[0]!, state: "waiting-finance" as const };
    expect(atMayAct(d, s0("employee", { seatGrants: ["finance_officer"],
      meId: "x" }), c)).toBe(true);
    expect(atMayAct(d, s0("employee"), c)).toBe(false);
  });
});

describe("audit lines", () => {
  it("one line per action, no amount, route, file or words", () => {
    let s = on();
    const acts: Action[] = [
      { type: "at-settings", by: hr, on: TODAY, enabled: true, bands: [] },
      { type: "at-entitle", employeeId: nonNational, by: hr, on: TODAY,
        start: TODAY, terms: TERMS },
      { type: "at-claim", employeeId: nonNational, by: hr, on: TODAY,
        date: TODAY, route: "SECRETROUTE", amount: 987654,
        fileName: "secret.pdf", requestId: null }];
    s = run(s, acts[2]!);
    const id = s.atClaims[0]!.id;
    const h = { id, by: hr, on: TODAY, role: "hr" as Role };
    acts.push({ type: "at-claim-sign", ...h },
      { type: "at-claim-decline", ...h, reason: "Not on the travel plan" },
      { type: "at-claim-book", ...h },
      { type: "at-link", id, requestId: "r1", by: hr, on: TODAY });
    for (const a of acts) {
      const line = auditFor(a, s, d);
      expect(line).not.toBeNull();
      const text = JSON.stringify(line);
      for (const bad of ["SECRETROUTE", "987654", "secret.pdf"]) {
        expect(text).not.toContain(bad);
      }
    }
  });
});

describe("explain and Arabic", () => {
  it("every figure has a sound working in both languages", () => {
    const s = run(on(), { type: "at-claim", employeeId: nonNational,
      by: hr, on: TODAY, date: TODAY, route: "x", amount: 1000,
      fileName: null, requestId: null });
    const pos = atPositionOf(d, s, nonNational)!;
    for (const lang of ["en", "ar"] as const) {
      const w = wFor(lang);
      expect(contractProblems(accruedExplain(w, "N", nonNational, pos)))
        .toEqual([]);
      expect(contractProblems(availableExplain(w, "N", nonNational,
        pos))).toEqual([]);
    }
  });
  it("every string has Arabic with the same placeholders", () => {
    const holes = (x: string): string[] =>
      (x.match(/\{\w+\}/g) ?? []).sort();
    for (const k of Object.keys(WORDS) as WordKey[]) {
      const { en, ar } = WORDS[k];
      expect(ar.trim(), k).not.toBe("");
      expect(holes(ar), k).toEqual(holes(en));
      expect(`${en} ${ar}`.toLowerCase(), k).not.toContain("approv");
      expect(ar, k).not.toMatch(/^[\x00-\x7f]+$/);
    }
  });
  it("area labels are bilingual and never offered to IT", () => {
    for (const a of AREAS) {
      expect(a.label.ar).not.toBe("");
      expect(a.noIt).toBe(true);
      expect(a.roles).not.toContain("it");
    }
    expect(AREAS.map((a) => a.id)).toEqual(["airticket.mine",
      "airticket.register", "airticket.claims", "airticket.setup"]);
  });
});

describe("the setup draft", () => {
  it("round-trips and refuses bad figures", () => {
    expect(termsOf(draftOf(TERMS))).toEqual(TERMS);
    expect(termsOf(DEFAULT_DRAFT)).toBeNull();
    expect(termsOf({ ...draftOf(TERMS), forfeit: "x" })).toBeNull();
    expect(termsOf({ ...draftOf(TERMS), allowance: "-5" })).toBeNull();
  });
});
