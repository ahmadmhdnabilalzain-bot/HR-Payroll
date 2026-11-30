import { PACKS, resolvePack } from "@payroll/tenant";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { waitingCount } from "../../src/demo/approvals";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildExtrasSource } from "../../src/demo/data/payroll-extras";
import { buildPayView } from "../../src/demo/data/pay";
import { runApprovalId } from "../../src/demo/derive";
import { setTenantConfig } from "../../src/tenant/tenant";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { inboxNotes, inboxTasks } from "../../src/home/inbox/model";
import { buildLedger } from "../../src/ledger/derive";
import { payLinesOf, sourcesOf } from "../../src/ledger/sources";
import { ALL_AREAS } from "../../src/nav/areas";
import {
  CHAINS,
  complete,
  nextStep,
  whyNotSign,
  whyNotUndo,
  type Signs,
} from "../../src/payrun/flow/chain";
import {
  parseResultList,
  rejectedFils,
  rejectedOpen,
  resultLines,
  whyNotClose,
  type FileLine,
  type ResultLine,
} from "../../src/payrun/flow/model";
import {
  DEMO_WHY,
  demoRefOf,
  demoResultLines,
  demoSendFor,
  parseRejectLines,
} from "../../src/payrun/flow/demo";
import type { RunFlowAction } from "../../src/payrun/flow/state";
import { financeHolder, runView } from "../../src/payrun/flow/view";
import { onlyOpening, withoutOpening } from "./ledger-only";

const src = buildDemoSource();
const x = buildExtrasSource();
const pay = buildPayView();
const d = src.at({});
const run = runApprovalId(d)!;
const hr = personFor(d, "hr");
const gm = personFor(d, "gm");
const fin = financeHolder(d);
const maker = d.runPeople().makerId;

const asHr = (s: DemoState = INITIAL): DemoState => ({ ...s, role: "hr",
  meId: null, seatGrants: [] });
const asGm = (s: DemoState = INITIAL): DemoState => ({ ...s, role: "gm",
  meId: null, seatGrants: [] });
const asFin = (s: DemoState = INITIAL): DemoState => ({ ...s,
  role: "employee", meId: fin, seatGrants: ["finance_officer"] });

/** The action as the provider does it, then its audit line. */
function go(s: DemoState, a: RunFlowAction | Action): DemoState {
  const next = reduce(s, a as Action);
  const e = next === s ? null : auditFor(a as Action, s, src.at(s.ibans));
  return e === null ? next : reduce(next, { type: "audit-append",
    entry: e });
}
const on = "2026-10-27T09:50:00+04:00";
const check = (v: "checked" | "sent-back" = "checked", by = fin)
  : RunFlowAction => ({ type: "rf-check", run, verdict: v, maker,
  seed: fin, by, on, reason: v === "sent-back" ? "Totals look wrong" : "" });
const undoCheck = (by = fin): RunFlowAction => ({ type: "rf-check-undo",
  run, maker, seed: fin, by });
const sign: Action = { type: "decide", id: run, verdict: "approve" };
const issue = (by = hr): RunFlowAction => ({ type: "rf-issue", run, by, on,
  name: "ZDB-PAYROLL-2026-10.sif", people: 24, total: 90_843_094,
  blockers: [fin, gm] });
const LINES: FileLine[] = [1, 2, 3, 4].map((n) => ({ line: n,
  name: `Person ${n}`, fils: n * 100_000 }));

describe("the untouched story does not move", () => {
  it("keeps the headline figures and HR's waiting count", () => {
    const h = d.headline();
    expect(waitingCount(d, asHr())).toBe(4);
    expect(String(h.netTotalFils)).toBe("93373094");
    expect(String(h.grossTotalFils)).toBe("93868094");
    expect(String(h.sifTotalFils)).toBe("90843094");
    expect(String(h.heldNetFils)).toBe("2530000");
  });

  it("shows the Finance step done by the seeded Finance seat", () => {
    const v = runView(d, asGm());
    expect(fin).not.toBe("");
    expect(v.chain).toBe("hr-finance-gm");
    expect(v.check?.seeded).toBe(true);
    expect(v.check?.by).toBe(fin);
    expect(v.financeWaiting).toBe(false);
    expect(v.signedOff).toBe(false);
    expect(v.next).toBe(2);
  });

  it("adds no To-do, bell note or area count before anyone acts", () => {
    for (const role of ["hr", "gm", "it", "manager", "employee"] as const) {
      const s = { ...INITIAL, role };
      const mine = (id: string) => /^(rf-|op-)/.test(id);
      expect(inboxTasks(d, s).filter((t) => mine(t.id))).toEqual([]);
      expect(inboxNotes(d, s).filter((n) => mine(n.id))).toEqual([]);
    }
    for (const a of ALL_AREAS.filter((y) => y.id === "pay.check" ||
      y.id === "otherpay.list")) {
      expect(a.count?.({ data: d, state: asFin() }) ?? null).toBeNull();
    }
    expect(INITIAL.runFlow.file).toBeNull();
    expect(() => JSON.stringify(INITIAL.runFlow)).not.toThrow();
  });
});

describe("the chain machine", () => {
  const s3: Signs = [{ by: "a", on: "" }, null, null];
  it("needs the next step, the right seat, a different person", () => {
    const c = "hr-finance-gm";
    expect(whyNotSign(c, s3, 2, "g", "gm")).toBe("not-next");
    expect(whyNotSign(c, s3, 1, "f", "gm")).toBe("wrong-seat");
    expect(whyNotSign(c, s3, 1, "f", null)).toBe("wrong-seat");
    expect(whyNotSign(c, s3, 1, "a", "finance")).toBe("same-person");
    expect(whyNotSign(c, s3, 1, "f", "finance")).toBeNull();
    expect(whyNotSign(c, s3, 0, "z", "hr")).toBe("done");
  });

  it("takes back only your own latest step, never once locked", () => {
    const s: Signs = [{ by: "a", on: "" }, { by: "f", on: "" }, null];
    expect(whyNotUndo(s, 1, "f", false)).toBeNull();
    expect(whyNotUndo(s, 1, "z", false)).toBe("not-yours");
    expect(whyNotUndo(s, 0, "a", false)).toBe("not-latest");
    expect(whyNotUndo(s, 2, "g", false)).toBe("nothing-to-take-back");
    expect(whyNotUndo(s, 1, "f", true)).toBe("locked");
  });

  it("property: any run of steps keeps people distinct and in order", () => {
    const people = ["p1", "p2", "p3", "p4"];
    fc.assert(fc.property(fc.constantFrom("hr-finance-gm", "hr-gm"),
      fc.array(fc.record({ undo: fc.boolean(), who: fc.constantFrom(
        ...people), pos: fc.nat(2) }), { maxLength: 40 }), (chain, ops) => {
        const seats = CHAINS[chain as "hr-gm"];
        let signs: Signs = seats.map(() => null);
        for (const o of ops) {
          const i = Math.min(o.pos, seats.length - 1);
          if (o.undo) {
            if (whyNotUndo(signs, i, o.who, false) === null) {
              signs = signs.map((y, k) => k === i ? null : y);
            }
          } else if (whyNotSign(chain as "hr-gm", signs, i, o.who,
            seats[i] ?? null) === null) {
            signs = signs.map((y, k) => k === i ? { by: o.who, on: "" }
              : y);
          }
          const by = signs.flatMap((y) => y === null ? [] : [y.by]);
          expect(new Set(by).size).toBe(by.length);
          const n = nextStep(signs);
          expect(signs.slice(n ?? signs.length).every((y) =>
            n === null || y === null)).toBe(true);
        }
        expect(complete(signs)).toBe(nextStep(signs) === null);
      }));
  });
});

describe("the Finance step on the demo's run", () => {
  it("is taken back by its owner, and the run waits for Finance", () => {
    let s = go(asFin(), undoCheck());
    expect(runView(d, s).financeWaiting).toBe(true);
    expect(s.runFlow.check).toBeNull();
    expect(s.auditAdded.at(-1)?.action).toBe("pay.run-check-undone");
    s = go(asFin(s), check());
    expect(runView(d, s).financeWaiting).toBe(false);
    expect(runView(d, s).check?.seeded).toBe(false);
    expect(s.auditAdded.at(-1)?.action).toBe("pay.run-checked");
  });

  it("is refused to HR, the GM and anyone who prepared the run", () => {
    const open = go(asFin(), undoCheck());
    for (const by of [asHr(open), asGm(open)]) {
      expect(reduce(by, check() as Action)).toBe(by);
    }
    // The person who prepared it never checks it.
    const fake = { ...asFin(open), meId: maker };
    expect(reduce(fake, check("checked", maker) as Action)).toBe(fake);
  });

  it("cannot be taken back by someone else, or after the GM acts", () => {
    expect(reduce(asHr(), undoCheck(hr) as Action)).toEqual(asHr());
    const signed = go(asGm(), sign);
    const same = asFin(signed);
    expect(reduce(same, undoCheck() as Action)).toBe(same);
    expect(runView(d, signed).signedOff).toBe(true);
  });

  it("can be sent back with a reason, and HR sends it again", () => {
    let s = go(asFin(), undoCheck());
    expect(reduce(asFin(s), { ...check("sent-back"), reason: "" } as Action))
      .toEqual(asFin(s));
    s = go(asFin(s), check("sent-back"));
    expect(runView(d, s).financeWaiting).toBe(true);
    expect(s.runFlow.check?.verdict).toBe("sent-back");
    expect(reduce(asGm(s), { type: "rf-resubmit", run, by: gm, on } as
      Action)).toEqual(asGm(s));
    s = go(asHr(s), { type: "rf-resubmit", run, by: hr, on });
    expect(s.runFlow.check).toBeNull();
  });

  it("is dropped by a two-step chain, set by the GM only", () => {
    expect(reduce(asHr(), { type: "rf-chain", which: "run", chain: "hr-gm",
      run, by: hr, on } as Action).runFlow.chain).toBe("hr-finance-gm");
    const s = go(asGm(), { type: "rf-chain", which: "run", chain: "hr-gm",
      run, by: gm, on });
    expect(s.runFlow.chain).toBe("hr-gm");
    expect(runView(d, go(asFin(s), undoCheck())).financeWaiting)
      .toBe(false);
    expect(s.auditAdded.at(-1)?.action).toBe("pay.chain-changed");
    // Once the run is signed off its chain stays.
    const signed = go(asGm(), sign);
    expect(go(signed, { type: "rf-chain", which: "run", chain: "hr-gm",
      run, by: gm, on }).runFlow.chain).toBe("hr-finance-gm");
    // Other payments take their own setting at any time.
    expect(go(signed, { type: "rf-chain", which: "other", chain: "hr-gm",
      run, by: gm, on }).runFlow.otherChain).toBe("hr-gm");
  });
});

describe("the final sign-off waits for Finance, from any screen", () => {
  it("is refused by the reducer while the check is taken back", () => {
    const open = go(asFin(), undoCheck());
    expect(open.runFlow.hold).toBe(run);
    const tried = go(asGm(open), sign);
    expect(tried.decided[run]).toBeUndefined();
    expect(tried.auditAdded).toHaveLength(open.auditAdded.length);
    const l = buildLedger(sourcesOf(src.at(tried.ibans), tried, x, pay));
    // The demo opening journals only (G2): no payroll journal.
    expect(onlyOpening(l)).toBe(true);
    // Finance checks again: the sign-off goes through and posts.
    const again = go(asGm(go(asFin(open), check())), sign);
    expect(again.decided[run]).toBe("approve");
    expect(again.runFlow.hold).toBeNull();
    expect(withoutOpening(buildLedger(sourcesOf(src.at(again.ibans), again,
      x, pay))).journals.map((j) => j.number)).toEqual(["PR-0001"]);
  });

  it("is held by a send-back until HR sends again and Finance checks", () => {
    let s = go(asFin(go(asFin(), undoCheck())), check("sent-back"));
    expect(go(asGm(s), sign).decided[run]).toBeUndefined();
    s = go(asHr(s), { type: "rf-resubmit", run, by: hr, on });
    expect(go(asGm(s), sign).decided[run]).toBeUndefined();
    s = go(asFin(s), check());
    expect(go(asGm(s), sign).decided[run]).toBe("approve");
  });

  it("does not hold a company whose chain has no Finance step", () => {
    const s = go(asFin(go(asGm(), { type: "rf-chain", which: "run",
      chain: "hr-gm", run, by: gm, on })), undoCheck());
    expect(s.runFlow.hold).toBeNull();
    expect(go(asGm(s), sign).decided[run]).toBe("approve");
  });
});

describe("who an audit line names", () => {
  it("names the Finance seat holder, not the employee persona", () => {
    const s = go(asFin(), undoCheck());
    const line = s.auditAdded.at(-1)!;
    expect(line.actorId).toBe(fin);
    expect(line.summary).toContain(d.employee(fin).name.en);
    expect(line.summary).not.toContain(d.employee(
      personFor(d, "employee")).name.en);
  });
});

describe("the Finance seat", () => {
  it("does not submit, record a result or issue: no page for it", () => {
    const signed = go(asGm(), sign);
    const s = go(asHr(signed), issue());
    const sub = { type: "rf-submit", by: fin, on, via: "portal",
      ref: "R1" } as Action;
    expect(reduce(asFin(s), sub)).toEqual(asFin(s));
    const res = { type: "rf-result", by: fin, on, source: "typed",
      lines: resultLines(LINES, {}) } as Action;
    const submitted = go(asHr(s), { ...sub, by: hr } as Action);
    expect(reduce(asFin(submitted), res)).toEqual(asFin(submitted));
  });
});

describe("every tenant shows the Finance step in the untouched story", () => {
  for (const id of ["zarqan", "najma", "mirsal", "elnilein"]) {
    it(`${id}: nothing waits for Finance, and the GM may sign`, () => {
      const r = resolvePack(PACKS[id]!);
      if (!r.ok) throw new Error(id);
      setTenantConfig(r.config);
      try {
        const dd = buildDemoSource().at({});
        const v = runView(dd, asGm());
        expect(v.financeWaiting).toBe(false);
        expect(v.chain).toBe("hr-finance-gm");
        expect(v.next).toBe(2);
        // A company with no Finance seat holder reads "no one" and is
        // not held up by it.
        expect([id, v.holder === "" ? v.check?.by === "" : true])
          .toEqual([id, true]);
      } finally {
        setTenantConfig(null);
      }
    });
  }
});

describe("the salary file's life", () => {
  const signed = go(asGm(), sign);

  it("is issued once, by HR, after the GM, and not by a signer", () => {
    expect(reduce(asHr(), issue() as Action)).toEqual(asHr());
    expect(reduce(asFin(signed), issue(fin) as Action))
      .toEqual(asFin(signed));
    // A person who checked or signed off the run does not issue its file.
    expect(reduce(asHr(signed), issue(gm) as Action).runFlow.file)
      .toBeNull();
    expect(reduce(asHr(signed), issue(fin) as Action).runFlow.file)
      .toBeNull();
    const s = go(asHr(signed), issue());
    expect(s.runFlow.file?.name).toBe("ZDB-PAYROLL-2026-10.sif");
    expect(s.auditAdded.at(-1)?.action).toBe("pay.file-issued");
  });

  it("refuses a second issue, naming the first file, and says so", () => {
    const s = go(asHr(signed), issue());
    const second = { ...issue(), name: "OTHER.sif" } as RunFlowAction;
    const again = go(asHr(s), second);
    expect(again.runFlow.file?.name).toBe("ZDB-PAYROLL-2026-10.sif");
    expect(again.runFlow.refused.at(-1)?.file)
      .toBe("ZDB-PAYROLL-2026-10.sif");
    expect(again.auditAdded.at(-1)?.action)
      .toBe("pay.file-second-issue-refused");
    expect(again.auditAdded.at(-1)?.summary).toContain(
      "ZDB-PAYROLL-2026-10.sif");
  });

  it("has no recall: nothing is taken back after the issue", () => {
    const s = go(asHr(signed), issue());
    expect(reduce(asGm(s), { type: "undecide", id: run } as Action)).toEqual(
      asGm(s));
    expect(s.decided[run]).toBe("approve");
    expect(reduce(asFin(s), undoCheck() as Action)).toEqual(asFin(s));
    // Before the issue the decision is still taken back.
    expect(reduce(asGm(signed), { type: "undecide", id: run } as Action)
      .decided[run]).toBeUndefined();
  });

  it("goes issued, submitted, result, closed, in order", () => {
    let s = go(asHr(signed), issue());
    const submit = (via = "portal", ref = "REF-1"): RunFlowAction =>
      ({ type: "rf-submit", by: hr, on, via: via as "portal", ref });
    const result: RunFlowAction = { type: "rf-result", by: hr, on,
      lines: resultLines(LINES, { 2: { status: "rejected",
        why: "Account closed" } }), source: "typed" };
    expect(reduce(asHr(s), result as Action)).toEqual(asHr(s));
    expect(reduce(asHr(s), submit("portal", " ") as Action))
      .toEqual(asHr(s));
    s = go(asHr(s), submit());
    expect(s.auditAdded.at(-1)?.action).toBe("pay.file-submitted");
    expect(reduce(asHr(s), submit() as Action)).toEqual(asHr(s));
    s = go(asHr(s), result);
    expect(s.runFlow.result?.lines.filter((l) => l.status === "rejected"))
      .toHaveLength(1);
    expect(s.auditAdded.at(-1)?.summary).toContain("3 paid, 1 returned");
    // Closing waits for the books, the statement and the returned line.
    const others = [{ type: "rectification", state: "paid", line: 2,
      rect: "rejected-line" }];
    const close = (n: boolean, o = others): RunFlowAction => ({
      type: "rf-close", by: gm, on, ledgerPaid: n, reconciled: true,
      others: o });
    expect(reduce(asGm(s), close(false) as Action)).toEqual(asGm(s));
    expect(reduce(asGm(s), close(true, []) as Action)).toEqual(asGm(s));
    expect(reduce(asHr(s), close(true) as Action)).toEqual(asHr(s));
    s = go(asGm(s), close(true));
    expect(s.runFlow.close?.by).toBe(gm);
    expect(whyNotClose(s.runFlow, { ledgerPaid: true, reconciled: true,
      by: gm, others })).toBe("closed");
  });

  it("is not closed by the person who issued it", () => {
    let s = go(asHr(signed), issue());
    s = go(asHr(s), { type: "rf-submit", by: hr, on, via: "email",
      ref: "R" + "1" });
    s = go(asHr(s), { type: "rf-result", by: hr, on, source: "list",
      lines: resultLines(LINES, {}) });
    expect(whyNotClose(s.runFlow, { ledgerPaid: true, reconciled: true,
      by: hr, others: [] })).toBe("closer-issued");
  });
});

describe("a result list", () => {
  it("reads line, word and reason, and names what it cannot read", () => {
    const r = parseResultList(
      "1, paid\n2, returned, Account closed\n9, paid\n3; huh\n\n4\tfailed",
      LINES);
    expect(r.marks[2]).toEqual({ status: "rejected",
      why: "Account closed" });
    expect(r.marks[1]).toEqual({ status: "paid", why: "" });
    expect(r.marks[4]?.status).toBe("rejected");
    expect(r.bad).toEqual(["9, paid", "3; huh"]);
  });

  it("property: paid plus returned always equals the file", () => {
    fc.assert(fc.property(fc.array(fc.record({
      fils: fc.integer({ min: 1, max: 5_000_000 }),
      back: fc.boolean() }), { minLength: 1, maxLength: 40 }), (xs) => {
      const known = xs.map((r, i) => ({ line: i + 1, name: `P${i}`,
        fils: r.fils }));
      const marks = Object.fromEntries(xs.flatMap((r, i) => r.back
        ? [[i + 1, { status: "rejected" as const, why: "closed" }]] : []));
      const lines = resultLines(known, marks);
      const total = known.reduce((a, k) => a + k.fils, 0);
      const back = lines.filter((l) => l.status === "rejected")
        .reduce((a, l) => a + l.fils, 0);
      const paid = lines.filter((l) => l.status === "paid")
        .reduce((a, l) => a + l.fils, 0);
      expect(paid + back).toBe(total);
      const f = { ...INITIAL.runFlow, result: { by: "a", on: "", lines,
        source: "typed" as const } };
      expect(rejectedFils(f)).toBe(back);
      const none = rejectedOpen(f, []).length;
      expect(none).toBe(xs.filter((r) => r.back).length);
    }));
  });
});

describe("the books follow the file, and the file's returns", () => {
  const signed = go(asGm(), sign);
  const ledgerOf = (s: DemoState) =>
    buildLedger(sourcesOf(src.at(s.ibans), s, x, pay));
  const paid = (s: DemoState): DemoState => reduce(asHr(s), {
    type: "ledger-log", event: { kind: "paid", run: "2026-10",
      seal: payLinesOf(x, {}), by: hr, on: "2026-10-27" } } as Action);

  it("clears the whole file when nothing came back", () => {
    const l = ledgerOf(paid(signed));
    const f = l.journals.find((j) => j.id === "auto:file:2026-10")!;
    const run = l.journals.find((j) => j.id === "auto:pay-run:2026-10")!;
    const owed = run.lines.filter((y) => y.account === "2110")
      .reduce((n, y) => n + y.credit, 0n);
    expect(f.total).toBe(owed);
    expect(f.lines.map((y) => y.account)).toEqual(["2110", "1090"]);
  });

  it("leaves a returned line payable, so the books still balance", () => {
    const whole = ledgerOf(paid(signed)).journals
      .find((j) => j.id === "auto:file:2026-10")!;
    const s0 = go(asHr(signed), issue());
    const s1 = go(asHr(s0), { type: "rf-submit", by: hr, on, via: "portal",
      ref: "REF-1" });
    const s2 = go(asHr(s1), { type: "rf-result", by: hr, on,
      source: "typed", lines: [{ line: 2, name: "P", fils: 250_000,
        status: "rejected", why: "Account closed" }, { line: 1, name: "Q",
        fils: 100, status: "paid", why: "" }] });
    const part = ledgerOf(paid(s2)).journals
      .find((j) => j.id === "auto:file:2026-10")!;
    expect(whole.total - part.total).toBe(250_000n);
    expect(ledgerOf(paid(s2)).exceptions).toEqual([]);
  });
});

describe("the Demo channel", () => {
  const signed = go(asGm(go(asFin(), check())), sign);
  const sentVia = (rule: { rejectLines: number[]; fundsShort: boolean }) => {
    const demo = demoSendFor(LINES, rule);
    let s = go(asHr(signed), issue());
    s = go(asHr(s), { type: "rf-submit", by: hr, on, via: "demo",
      ref: demoRefOf("ZDB-PAYROLL-2026-10.sif"), demo });
    return { s, demo };
  };

  it("makes one reference per file name, with no long digit run", () => {
    const r = demoRefOf("ZDB-PAYROLL-2026-10.sif");
    expect(r).toMatch(/^SBX-[0-9A-F]{8}$/);
    expect(demoRefOf("ZDB-PAYROLL-2026-10.sif")).toBe(r);
    expect(demoRefOf("other.sif")).not.toBe(r);
  });

  it("reads typed line numbers: whole, in range, no repeats", () => {
    expect(parseRejectLines("4, 2 2;9 x 0 -1 1.5", 4)).toEqual([2, 4]);
    expect(parseRejectLines("", 4)).toEqual([]);
  });

  it("confirms funds by the rule and says so in the audit line", () => {
    const { s, demo } = sentVia({ rejectLines: [], fundsShort: false });
    expect(demo.funds).toBe("confirmed");
    expect(s.runFlow.submit).toMatchObject({ via: "demo", demo });
    const a = s.auditAdded.at(-1);
    expect(a?.action).toBe("pay.file-demo-sent");
    expect(a?.summary).toContain("Demo channel");
    expect(a?.summary).toContain("Nothing left the system");
  });

  it("returns the listed lines and adds up to the file's total", () => {
    const d1 = demoSendFor(LINES, { rejectLines: [2, 4],
      fundsShort: false });
    const lines = demoResultLines(LINES, d1);
    expect(lines.map((l) => l.status)).toEqual(["paid", "rejected",
      "paid", "rejected"]);
    expect(lines[1]?.why).toBe(DEMO_WHY["demo-rule"]);
    expect(lines.reduce((a, l) => a + l.fils, 0)).toBe(1_000_000);
  });

  it("returns every line when the demo says funds are short", () => {
    const d1 = demoSendFor(LINES, { rejectLines: [], fundsShort: true });
    expect(d1.funds).toBe("insufficient");
    const lines = demoResultLines(LINES, d1);
    expect(lines.every((l) => l.status === "rejected" &&
      l.why === DEMO_WHY["no-funds"])).toBe(true);
  });

  it("reads its answer once, and the rest of the flow still works", () => {
    const { s, demo } = sentVia({ rejectLines: [3], fundsShort: false });
    const result: RunFlowAction = { type: "rf-result", by: hr, on,
      source: "demo", lines: demoResultLines(LINES, demo) };
    const done = go(asHr(s), result);
    expect(done.runFlow.result?.source).toBe("demo");
    expect(done.auditAdded.at(-1)?.summary).toContain(
      "Demo channel's answer");
    expect(rejectedOpen(done.runFlow, [])).toHaveLength(1);
    expect(reduce(asHr(done), result as Action)).toEqual(asHr(done));
  });

  it("refuses a demo rule on another route, and a demo answer without one",
    () => {
      const demo = demoSendFor(LINES, { rejectLines: [], fundsShort: false });
      const issued = go(asHr(signed), issue());
      const bad = { type: "rf-submit", by: hr, on, via: "portal",
        ref: "REF-1", demo } as RunFlowAction;
      expect(reduce(asHr(issued), bad as Action)).toEqual(asHr(issued));
      const noRule = { type: "rf-submit", by: hr, on, via: "demo",
        ref: "SBX-1" } as RunFlowAction;
      expect(reduce(asHr(issued), noRule as Action)).toEqual(asHr(issued));
      const typed = go(asHr(issued), { type: "rf-submit", by: hr, on,
        via: "portal", ref: "REF-1" });
      const fake: RunFlowAction = { type: "rf-result", by: hr, on,
        source: "demo", lines: resultLines(LINES, {}) };
      expect(reduce(asHr(typed), fake as Action)).toEqual(asHr(typed));
    });

  it("says funds are not known for a person-typed route", () => {
    const typed = go(asHr(go(asHr(signed), issue())), { type: "rf-submit",
      by: hr, on, via: "portal", ref: "REF-1" });
    expect(typed.runFlow.submit?.demo).toBeUndefined();
  });
});
