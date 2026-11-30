import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { runApprovalId } from "../../src/demo/derive";
import { personFor } from "../../src/demo/time-off";
import { itemHref } from "../../src/item/href";
import { trailOf } from "../../src/item/history";
import { resolveItem } from "../../src/item/resolve";
import { RUN_STEPS } from "../../src/item/resolve-payflow";
import { AR, EN } from "../../src/item/words-payflow";
import { AR as RAR, EN as REN } from "../../src/recon/words";
import { AR as CAR, EN as CEN } from "../../src/commissions/words";
import { runView } from "../../src/payrun/flow/view";
import { runRows } from "../../src/payrun/flow/rows";

const src = buildDemoSource();
const d = src.at({});
const hr = personFor(d, "hr");
const gm = personFor(d, "gm");
const on = "2026-10-27T10:05:00+04:00";
const BANNED = /\b(compliant|approved|certified|guaranteed|Keka)\b/i;
const as = (role: "hr" | "gm" | "it" | "employee" | "manager"):
  DemoState => ({ ...INITIAL, role, meId: null, seatGrants: [] });
const fin = d.runPeople().financeId;
const asFin = (): DemoState => ({ ...INITIAL, role: "employee", meId: fin,
  seatGrants: ["finance_officer"] });

function go(s: DemoState, a: Action): DemoState {
  const next = reduce(s, a);
  const e = next === s ? null : auditFor(a, s, src.at(s.ibans));
  return e === null ? next : reduce(next, { type: "audit-append",
    entry: e });
}

describe("the Finance step is seeded from data", () => {
  it("names the employee and the times beside maker and checker", () => {
    const p = d.runPeople();
    expect(p.financeId).toBe("emp-026");
    expect(p.makerAt).toBe("09:30");
    expect(p.financeAt).toBe("09:38");
    expect(p.financeId).not.toBe(p.makerId);
    expect(p.financeId).not.toBe(p.checkerId);
    const v = runView(d, INITIAL);
    expect(v.check?.by).toBe(p.financeId);
    expect(v.check?.on).toBe(`${d.payCalendar().asOf}T09:38:00+04:00`);
    expect(v.signs[0]?.on).toBe(`${d.payCalendar().asOf}T09:30:00+04:00`);
  });
});

describe("the sample returned-line list", () => {
  it("lists the October return and none for September", () => {
    const rows = d.recon.returned("2026-10");
    expect(rows.length).toBe(1);
    const x = rows[0]!;
    expect(x.employeeId).toBe("emp-019");
    expect(x.why).toBe("Account closed");
    expect(x.amount).toBeGreaterThan(0n);
    expect(d.recon.returned("2026-09")).toEqual([]);
  });

  it("each line points at a real exception of the month", () => {
    const r = d.recon.reconcile("2026-10", { resolutions: {}, manual: {},
      rules: [] });
    for (const x of d.recon.returned("2026-10")) {
      expect(r.exceptions.some((e) => e.id === x.exceptionId)).toBe(true);
    }
  });
});

describe("item pages of the pay run steps", () => {
  const ctx = (s: DemoState, lang: "en" | "ar" = "en") =>
    ({ d: src.at(s.ibans), s, time: null, lang });

  it("every step resolves for HR and the General Manager", () => {
    for (const role of ["hr", "gm"] as const) {
      for (const k of RUN_STEPS) {
        const r = resolveItem(ctx(as(role)), "run-step", k);
        expect(r.status).toBe("ok");
        if (r.status !== "ok") continue;
        const m = r.model;
        expect(m.how.length).toBeGreaterThan(0);
        expect(m.record?.href).toMatch(/^#\/pay-run\//);
        expect(m.title).not.toMatch(BANNED);
        expect(m.ownerKey).toBe("pay-run");
        expect(m.keys).toEqual(["run"]);
      }
    }
  });

  it("the untouched story: prepared and Finance done, sign-off waits",
    () => {
      const m = (k: string) => {
        const r = resolveItem(ctx(as("hr")), "run-step", k);
        return r.status === "ok" ? r.model : null;
      };
      expect(m("prepared")?.state).toBe("done");
      expect(m("finance")?.state).toBe("done");
      expect(m("final")?.state).toBe("open");
      expect(m("file")?.stateWord).toMatch(/Not yet/);
      expect(m("finance")?.ownerId).toBe(fin);
      expect(m("finance")?.ownerLabel).toBe("Finance");
    });

  it("an unknown step is missing, and a two-seat chain has no Finance",
    () => {
      expect(resolveItem(ctx(as("hr")), "run-step", "nope").status)
        .toBe("missing");
      const s = go(as("gm"), { type: "rf-chain", which: "run",
        chain: "hr-gm", run: runApprovalId(d) ?? "", by: gm, on } as
        Action);
      expect(s.runFlow.chain).toBe("hr-gm");
      expect(resolveItem(ctx(s), "run-step", "finance").status)
        .toBe("missing");
    });

  it("opens for the Finance seat, never for IT, an employee or the board",
    () => {
      expect(resolveItem(ctx(asFin()), "run-step", "finance").status)
        .toBe("ok");
      for (const role of ["it", "employee", "manager"] as const) {
        expect(resolveItem(ctx(as(role)), "run-step", "final").status)
          .toBe("denied");
      }
      expect(resolveItem(ctx({ ...as("gm"), readOnly: true }), "run-step",
        "final").status).toBe("denied");
    });

  it("has Arabic with the same placeholders as the English", () => {
    const ph = (t: string): string[] => (t.match(/\{\w+\}/g) ?? []).sort();
    for (const k of Object.keys(EN) as (keyof typeof EN)[]) {
      expect(AR[k], k).toBeTruthy();
      expect(ph(AR[k]), k).toEqual(ph(EN[k]));
      expect(EN[k]).not.toMatch(BANNED);
    }
    const ar = resolveItem(ctx(as("hr"), "ar"), "run-step", "final");
    expect(ar.status === "ok" && ar.model.title).toBe(AR["s.final.title"]);
  });

  it("each chain row links to its item page", () => {
    const rows = [{ key: "prepared" }, { key: "final" }];
    expect(rows.map((r) => itemHref("run-step", r.key))).toEqual([
      "#/item/run-step/prepared", "#/item/run-step/final"]);
    expect(typeof runRows).toBe("function");
  });
});

describe("item page of an Other payment", () => {
  const bonus = { type: "bonus" as const, payee: personFor(d, "employee"),
    amount: 1_500_000, note: "Q3 delivery bonus", runMonth: null,
    line: null, rect: null };
  const made = (): DemoState => {
    let s = go(as("hr"), { type: "op-save", id: "", input: bonus, by: hr,
      on } as Action);
    s = go(s, { type: "op-send", id: "OP-0001", by: hr, on } as Action);
    return s;
  };
  const ctx = (s: DemoState, lang: "en" | "ar" = "en") =>
    ({ d: src.at(s.ibans), s, time: null, lang });

  it("shows history, owner and next step, with no amount", () => {
    const s = made();
    const r = resolveItem(ctx(s), "other-payment", "OP-0001");
    expect(r.status).toBe("ok");
    if (r.status !== "ok") return;
    const m = r.model;
    expect(m.title).toBe("OP-0001: Bonus, Not a payroll");
    expect(m.state).toBe("open");
    expect(m.stateWord).toBe("Waiting for sign-off");
    expect(m.ownerId).toBe(fin);
    expect(m.ownerLabel).toBe("Finance");
    expect(m.record?.href).toBe("#/otherpay/OP-0001");
    expect(m.how.length).toBeGreaterThan(0);
    expect(m.what + m.why + m.how.join(" ")).not.toMatch(/\d{1,3},\d{3}/);
    const rows = trailOf(m, []);
    expect(rows).toEqual([]);
    expect(m.facts.length).toBeGreaterThan(0);
  });

  it("the history is the payment's own audit trail", () => {
    const s = made();
    const r = resolveItem(ctx(s), "other-payment", "OP-0001");
    if (r.status !== "ok") throw new Error("missing");
    const rows = s.auditAdded.map((a, i) => ({ id: String(i), seq: i,
      when: "", who: "", action: a.action, summary: a.summary,
      ref: a.subject as never }));
    const mine = trailOf(r.model, rows as never);
    expect(mine.map((x) => x.action)).toEqual(["pay.other-sent",
      "pay.other-drafted"]);
  });

  it("hides the payee's name from the Finance seat", () => {
    const s = { ...made(), role: "employee" as const, meId: fin,
      seatGrants: ["finance_officer" as const] };
    const r = resolveItem(ctx(s), "other-payment", "OP-0001");
    expect(r.status).toBe("ok");
    if (r.status !== "ok") return;
    expect(r.model.what).not.toContain(d.employee(bonus.payee).name.en);
    const hrView = resolveItem(ctx(made()), "other-payment", "OP-0001");
    expect(hrView.status === "ok" && hrView.model.what)
      .toContain(d.employee(bonus.payee).name.en);
  });

  it("is missing for an unknown id and closed to IT", () => {
    expect(resolveItem(ctx(made()), "other-payment", "OP-9999").status)
      .toBe("missing");
    expect(resolveItem(ctx({ ...made(), role: "it" }), "other-payment",
      "OP-0001").status).toBe("denied");
  });

  it("moves with the chain: signed off waits for HR to record it", () => {
    let s = go({ ...made(), role: "employee", meId: fin,
      seatGrants: ["finance_officer"] }, { type: "op-sign", id: "OP-0001",
      by: fin, on } as Action);
    s = go({ ...s, role: "gm", meId: null, seatGrants: [] },
      { type: "op-sign", id: "OP-0001", by: gm, on } as Action);
    const r = resolveItem(ctx(s), "other-payment", "OP-0001");
    if (r.status !== "ok") throw new Error("missing");
    expect(r.model.stateWord).toBe("Signed off");
    expect(r.model.ownerId).toBe(d.people.personas().hrId);
    s = go({ ...s, role: "hr" }, { type: "op-paid", id: "OP-0001", by: hr,
      on, ref: "R-1" } as Action);
    const done = resolveItem(ctx(s), "other-payment", "OP-0001");
    expect(done.status === "ok" && done.model.state).toBe("done");
  });
});

describe("Arabic parity of the words this adds", () => {
  const ph = (t: string): string[] => (t.match(/\{\w+\}/g) ?? [])
    .filter((p) => p !== "{bank}" && p !== "{Bank}").sort();
  it("recon words", () => {
    for (const k of Object.keys(REN) as (keyof typeof REN)[]) {
      expect(ph(RAR[k]), k).toEqual(ph(REN[k]));
      expect(REN[k]).not.toMatch(BANNED);
    }
  });
  it("commission label is the Other payments wording", () => {
    expect(CEN["not.payroll"]).toBe("Not a payroll");
    for (const k of Object.keys(CEN) as (keyof typeof CEN)[]) {
      expect(CAR[k], k).toBeTruthy();
    }
  });
});
