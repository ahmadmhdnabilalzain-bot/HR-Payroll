import { describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildRunSource } from "../../src/demo/data/run-detail";
import { auditFor } from "../../src/demo/audit-actions";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { selpay as en } from "../../src/i18n/en/selpay";
import { selpay as ar } from "../../src/i18n/ar/selpay";
import { buildPayFx } from "../../src/payfx/engine";
import { withHolds } from "../../src/payfx/hold";
import { cutsOf, withSplits } from "../../src/payfx/selpay";
import { eligible, rowsOf, totalsOf } from "../../src/selpay/model";
import { signOffOf } from "../../src/selpay/state";

/**
 * Selective payments (PAY-049). Default: nothing is split and the
 * headline figures do not move. A split moves exactly the held part
 * out of the salary file, to the fils; release carries it to the next
 * run; two-person sign-off keeps a split waiting; every action writes
 * an audit line; Arabic has the same keys and placeholders.
 */
const source = buildDemoSource();
const runs = buildRunSource();
const fx = buildPayFx();
const base = source.at({});
const h0 = base.headline();
const TODAY = base.people.asOf;
const hr: DemoState = { ...INITIAL, role: "hr" };
const run = (s: DemoState, ...a: Action[]): DemoState =>
  a.reduce((x, y) => reduce(x, y), s);

const inFile = base.people.people().map((p) => p.id).filter((id) =>
  base.people.payslip(id)?.held === null);
const ID = inFile[0]!;
const NET = base.people.payslip(ID)!.netFils;
const split = (id: string, now: bigint, bp: bigint | null = null): Action =>
  ({ type: "selpay-split", split: { employeeId: id,
    net: base.people.payslip(id)!.netFils, nowFils: now as typeof NET,
    basisPoints: bp, reason: "Test", by: "hr-1", role: "hr",
    on: TODAY } });
const release = (id: string): Action => ({ type: "selpay-release",
  employeeId: id, by: "hr-1", on: TODAY });

describe("the default story", () => {
  it("no split: the same data and the headline figures", () => {
    expect(withSplits(base, INITIAL)).toBe(base);
    expect(INITIAL.selPay).toEqual({ splits: [], versions: [] });
    expect(signOffOf(INITIAL)).toBe("one");
    expect(h0.netTotalFils).toBe(93373094n);
    expect(h0.grossTotalFils).toBe(93868094n);
    expect(h0.sifTotalFils).toBe(90843094n);
    expect(h0.heldNetFils).toBe(2530000n);
    expect(runs.at({}).totals.net).toBe(93373094n);
  });
});

describe("a split moves exactly the held part out of the file", () => {
  it.each(inFile.slice(0, 5).map((id) => [id]))("on %s", (id) => {
    const net = base.people.payslip(id)!.netFils;
    const now = net / 3n;
    const held = net - now;
    const s = run(hr, split(id, now));
    const d = withSplits(base, s);
    const h = d.headline();
    expect(h.sifTotalFils).toBe(h0.sifTotalFils - held);
    expect(h.heldNetFils).toBe(h0.heldNetFils + held);
    expect(h.netTotalFils).toBe(h0.netTotalFils);
    expect(h.grossTotalFils).toBe(h0.grossTotalFils);
    expect(h.sifPeople).toBe(h0.sifPeople);
    const was = runs.at({});
    const r = fx.splitRun({}, new Map(), cutsOf(d, s));
    expect(r.file.total).toBe(was.file.total - held);
    expect(r.file.heldOut).toBe(was.file.heldOut);
    expect(r.file.people).toBe(was.file.people);
    expect(r.totals.net).toBe(was.totals.net);
    const rec = r.file.records.find((x) => x.name ===
      base.employee(id).name.en);
    expect(rec?.total).toBe(now);
  });

  it("a percent is rounded in fils and keeps now + held = net", () => {
    const s = run(hr, split(ID, 0n, 3333n));
    const sp = rowsOf(withSplits(base, s), s)[0]!;
    expect(sp.now + sp.held).toBe(NET);
    expect(sp.now).toBeGreaterThan(0n);
  });

  it("the money adds up with a whole hold beside it", () => {
    const other = inFile[1]!;
    const s = run(hr, split(ID, NET / 2n), { type: "salary-hold",
      hold: { employeeId: other, reason: "Test", by: "x", role: "hr",
        on: TODAY } });
    const d = withSplits(withHolds(base, s), s);
    const gone = base.people.payslip(other)!.netFils + (NET - NET / 2n);
    expect(cutsOf(d, s).size).toBe(1);
    expect(d.headline().sifTotalFils).toBe(h0.sifTotalFils - gone);
    expect(d.headline().heldNetFils).toBe(h0.heldNetFils + gone);
  });
});

describe("rules", () => {
  it("now must be above 0 and below the net: the reducer's rows refuse",
    () => {
      for (const now of [0n, NET, NET + 1n]) {
        const s = run(hr, split(ID, now));
        expect(cutsOf(base, s).size).toBe(0);
        expect(withSplits(base, s)).toBe(base);
      }
    });
  it("no account: stays held as today, a split moves nothing", () => {
    const id = base.heldIds()[0]!;
    const s = run(hr, { type: "selpay-split", split: { employeeId: id,
      net: NET, nowFils: NET / 2n as typeof NET, basisPoints: null,
      reason: "", by: "x", role: "hr", on: TODAY } });
    expect(cutsOf(base, s).size).toBe(0);
    expect(eligible(base, INITIAL)).not.toContain(id);
    expect(withSplits(base, s)).toBe(base);
  });
  it("the whole-salary hold wins over a split", () => {
    const s = run(hr, split(ID, NET / 2n), { type: "salary-hold",
      hold: { employeeId: ID, reason: "Test", by: "x", role: "hr",
        on: TODAY } });
    // Seen through the holds layer: the person is held, not split.
    expect(cutsOf(withHolds(base, s), s).size).toBe(0);
  });
});

describe("release and undo", () => {
  it("release keeps the part out of this file and names it carried", () => {
    const s0 = run(hr, split(ID, NET / 2n));
    const s1 = run(s0, release(ID));
    const t = totalsOf(rowsOf(base, s1));
    expect(t.carried).toBe(NET - NET / 2n);
    expect(cutsOf(base, s1).get(ID)).toBe(NET - NET / 2n);
    expect(totalsOf(rowsOf(base, s0)).carried).toBe(0n);
  });
  it("take back the release, then the split: paid in full again", () => {
    const s = run(hr, split(ID, NET / 2n), release(ID),
      { type: "selpay-undo", employeeId: ID, step: "release" });
    expect(s.selPay.splits[0]!.status).toBe("active");
    const t = run(s, { type: "selpay-undo", employeeId: ID,
      step: "split" });
    expect(t.selPay.splits).toEqual([]);
    expect(withSplits(base, t)).toBe(base);
    // A released split cannot be taken back as a split, nor changed.
    const r = run(hr, split(ID, NET / 2n), release(ID));
    expect(run(r, { type: "selpay-undo", employeeId: ID,
      step: "split" })).toBe(r);
    expect(run(r, split(ID, NET / 4n))).toBe(r);
  });
  it("release needs an active split", () => {
    expect(run(hr, release(ID))).toEqual(hr);
  });
});

describe("two people sign off", () => {
  const two = (): DemoState => run(hr, { type: "selpay-policy", by: "x",
    on: TODAY, signOff: "two" });
  it("the split waits and moves nothing until a second person signs",
    () => {
      const s = run(two(), split(ID, NET / 2n));
      expect(s.selPay.splits[0]!.status).toBe("waiting");
      expect(cutsOf(base, s).size).toBe(0);
      // Not the same person.
      expect(run(s, { type: "selpay-signoff", employeeId: ID,
        by: "hr-1", on: TODAY })).toBe(s);
      const t = run(s, { type: "selpay-signoff", employeeId: ID,
        by: "gm-1", on: TODAY });
      expect(t.selPay.splits[0]).toMatchObject({ status: "active",
        signedBy: "gm-1" });
      expect(cutsOf(base, t).size).toBe(1);
    });
  it("versions are kept, newest last", () => {
    const s = run(two(), { type: "selpay-policy", by: "x", on: TODAY,
      signOff: "one" });
    expect(s.selPay.versions.map((v) => v.version)).toEqual([1, 2]);
    expect(signOffOf(s)).toBe("one");
  });
});

describe("audit", () => {
  it("every action writes a line", () => {
    const a1: Action = split(ID, NET / 2n);
    const a2: Action = release(ID);
    const a3: Action = { type: "selpay-undo", employeeId: ID,
      step: "release" };
    const a4: Action = { type: "selpay-policy", by: "x", on: TODAY,
      signOff: "two" };
    const acts: Action[] = [];
    acts.push(a1, a2, a3, a4);
    let s: DemoState = hr;
    const lines: string[] = [];
    for (const a of acts) {
      const e = auditFor(a, s, base);
      expect(e, a.type).not.toBeNull();
      lines.push(e!.action);
      s = reduce(s, a);
    }
    expect(lines).toEqual(["pay.selpay-split", "pay.selpay-release",
      "pay.selpay-undo", "setup.selpay-policy"]);
    const sign = run(hr, { type: "selpay-policy", by: "x", on: TODAY,
      signOff: "two" }, split(ID, NET / 2n));
    expect(auditFor({ type: "selpay-signoff", employeeId: ID,
      by: "gm-1", on: TODAY }, sign, base)!.action)
      .toBe("pay.selpay-signoff");
  });
});

describe("Arabic parity", () => {
  it("same keys, same placeholders", () => {
    const keys = (o: object): string[] => Object.keys(o).sort();
    expect(keys(ar)).toEqual(keys(en));
    const slots = (v: unknown): string[] => String(v)
      .match(/\{\w+\}/g)?.sort() ?? [];
    for (const k of Object.keys(en) as (keyof typeof en)[]) {
      expect(slots(ar[k]), k).toEqual(slots(en[k]));
    }
    expect(JSON.stringify(ar)).not.toContain("approved");
    expect(en.title).toBe("Selective payments");
  });
});
