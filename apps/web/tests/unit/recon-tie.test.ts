import { describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL } from "../../src/demo/state";
import { statementTie } from "../../src/recon/tie";
import { EN, AR } from "../../src/recon/words";

/**
 * G4: the reconciliation's headline ties to the pay run. Payroll
 * expected is the run's own net pay, less the pay held out of the
 * salary file, plus the signed-off claims and the leaver's settlement;
 * the difference to the bank is the exceptions, and the unexplained
 * part is the open ones; the statement's lines are the matched ones and
 * the ones in an exception.
 */
const d = buildDemoSource().at({});
const P = "2026-10" as const;
const res = (resolutions = {}) => d.recon.reconcile(P, { resolutions,
  manual: {}, rules: INITIAL.recon.rules });

describe("Payroll expected ties to the run", () => {
  const t = d.recon.tie(P);
  const h = d.headline();
  it("takes net pay, held pay and the file from the run", () => {
    expect(t.net).toBe(h.netTotalFils);
    expect(String(t.net)).toBe("93373094");
    expect(t.held).toBe(h.heldNetFils);
    expect(String(t.held)).toBe("2530000");
    expect(t.file).toBe(h.sifTotalFils);
    expect(String(t.file)).toBe("90843094");
    expect(t.net - t.held).toBe(t.file);
    expect(t.filePeople).toBe(h.sifPeople);
    expect(t.filePeople + t.heldPeople).toBe(h.headcount);
  });
  it("adds the claims and the settlement, to the fils", () => {
    expect(String(t.settlement)).toBe("19170227");
    expect(String(t.claims)).toBe("42500");
    expect(t.file + t.claims + t.settlement).toBe(t.expected);
    expect(String(t.expected)).toBe("110055821");
    expect(res().totals.expected).toBe(t.expected);
  });
  it("the file is the one the statement's debit carries", () => {
    const r = res();
    expect(r.fileCheck?.expected).toBe(t.file);
    expect(r.fileCheck?.difference).toBe(0n);
  });
  it("September ties the same way", () => {
    const s = d.recon.tie("2026-09");
    expect(s.net - s.held).toBe(s.file);
    expect(s.file + s.claims + s.settlement).toBe(s.expected);
    const r = d.recon.reconcile("2026-09", { resolutions: {}, manual: {},
      rules: INITIAL.recon.rules });
    expect(r.totals.expected).toBe(s.expected);
  });
});

describe("the difference to the bank is the exceptions", () => {
  it("as the statement is loaded: 30 of 37, 6 open", () => {
    const st = statementTie(res());
    expect(String(st.expected)).toBe("110055821");
    expect(String(st.bank)).toBe("103219321");
    expect(st.expected - st.bank).toBe(st.difference);
    expect(st.settled + st.open + st.rounding).toBe(st.difference);
    expect(st.unexplained).toBe(st.open);
    expect(String(st.unexplained)).toBe("6844000");
    expect([st.matchedLines, st.lines, st.openCount, st.settledCount])
      .toEqual([30, 37, 6, 1]);
    expect(st.matchedLines + st.exceptionLines).toBe(st.lines);
  });
  it("the bank figure is the matched lines plus the exception lines",
    () => {
      const r = res();
      const st = statementTie(r);
      const lines = d.recon.statement(P).lines;
      const inExc = new Set(r.exceptions.flatMap((e) => e.lineIds));
      const matched = r.rows.filter((x) => x.klass === "matched" &&
        x.line !== null).map((x) => x.line!.id);
      expect(new Set([...inExc, ...matched]).size).toBe(lines.length);
      expect(st.matchedBank + st.exceptionBank).toBe(st.bank);
      const control = r.rows.find((x) => x.control)!;
      // The file's debit on the statement is the salary file.
      expect(control.line!.amount).toBe(d.recon.tie(P).file);
    });
  it("accepting every proposal leaves nothing unexplained", () => {
    const r0 = res();
    const all = Object.fromEntries(r0.exceptions.map((e) => [e.id,
      { kind: e.proposal.kind, by: "emp-028", role: "hr" as const,
        on: "2026-10-27" }]));
    const st = statementTie(res(all));
    expect(st.openCount).toBe(0);
    expect(st.unexplained).toBe(0n);
    expect(st.settled + st.rounding).toBe(st.difference);
  });
});

describe("words", () => {
  it("every tie word has Arabic with the same placeholders", () => {
    const ph = (x: string) => (x.match(/\{\w+\}/g) ?? []).sort();
    for (const k of Object.keys(EN) as (keyof typeof EN)[]) {
      if (!k.startsWith("tie.")) continue;
      expect(AR[k], k).toBeTruthy();
      expect(ph(AR[k]).filter((x) => !/bank/i.test(x)), k)
        .toEqual(ph(EN[k]).filter((x) => !/bank/i.test(x)));
      expect(EN[k]).not.toMatch(/approved/i);
    }
  });
});
