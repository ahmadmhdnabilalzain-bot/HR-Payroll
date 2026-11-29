import { describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildRunSource } from "../../src/demo/data/run-detail";
import { INITIAL, reduce, type DemoState } from "../../src/demo/state";
import { buildPayFx } from "../../src/payfx/engine";
import { heldOutIds, withHolds } from "../../src/payfx/hold";

const source = buildDemoSource();
const runs = buildRunSource();
const fx = buildPayFx();
const base = source.at({});
const h0 = base.headline();

const hold = (s: DemoState, id: string): DemoState => reduce(s,
  { type: "salary-hold", hold: { employeeId: id, reason: "Test",
    by: "x", role: "hr", on: "2026-10-27" } });

const inFile = base.people.people().map((p) => p.id).filter((id) =>
  base.people.payslip(id)?.held === null);

describe("a salary hold moves exactly that person's net", () => {
  it("no hold returns the same data", () => {
    expect(withHolds(base, INITIAL)).toBe(base);
  });

  it.each(inFile.slice(0, 6).map((id) => [id]))(
    "hold on %s: file down and held out up by their net", (id) => {
      const net = base.people.payslip(id)!.netFils;
      const d = withHolds(base, hold(INITIAL, id));
      const h = d.headline();
      expect(h.sifTotalFils).toBe(h0.sifTotalFils - net);
      expect(h.heldNetFils).toBe(h0.heldNetFils + net);
      expect(h.netTotalFils).toBe(h0.netTotalFils);
      expect(h.grossTotalFils).toBe(h0.grossTotalFils);
      expect(h.sifPeople).toBe(h0.sifPeople - 1);
      // The stop-pay list is untouched: a hold never blocks sign-off.
      expect(d.heldIds()).toEqual(base.heldIds());
      expect(d.issues()).toEqual(base.issues());
      // The pay run is rebuilt by the same engine and file code.
      const held = new Map([[id, "Test"]]);
      const run = fx.holdRun({}, held);
      const was = runs.at({});
      expect(run.file.total).toBe(was.file.total - net);
      expect(run.file.heldOut).toBe(was.file.heldOut + 1);
      expect(run.file.people).toBe(was.file.people - 1);
      expect(run.totals.net).toBe(was.totals.net);
      expect(run.people.find((p) => p.id === id)!.inFile).toBe(false);
      expect(fx.holdJournal({}, held).balanced).toBe(true);
    });

  it("a hold on someone with no bank account moves nothing", () => {
    const id = base.heldIds()[0]!;
    const s = hold(INITIAL, id);
    expect(heldOutIds(base, s)).toEqual([]);
    expect(withHolds(base, s)).toBe(base);
  });

  it("an account entered for a held person leaves the hold in place",
    () => {
      const id = base.heldIds()[0]!;
      const fixed = source.at({ [id]: source.bankLetterIban(id) });
      const net = fixed.people.payslip(id)!.netFils;
      const d = withHolds(fixed, hold(INITIAL, id));
      expect(d.headline().sifTotalFils)
        .toBe(fixed.headline().sifTotalFils - net);
      expect(d.headline().heldNetFils)
        .toBe(fixed.headline().heldNetFils + net);
    });

  it("release puts everything back", () => {
    const id = inFile[0]!;
    const s = reduce(hold(INITIAL, id),
      { type: "salary-release", employeeId: id });
    expect(withHolds(base, s)).toBe(base);
  });
});
