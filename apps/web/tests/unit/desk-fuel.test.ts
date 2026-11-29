import { afterEach, describe, expect, it } from "vitest";
import { resolveSector } from "@payroll/tenant";
import { carCosts, driverCosts } from "../../src/fleet/costs";
import { world } from "../../src/fleet/model";
import { FUEL_FILLS } from "../../src/desk/data";
import { fuelDoc } from "../../src/desk/fuel/doc";
import { askTask, flagged, IDEA, mayOpen, picture }
  from "../../src/desk/fuel/model";
import { resolveItem } from "../../src/item/resolve";
import { csvOfSheets, sheetsFor } from "../../src/lib/exportData";
import { setTenantConfig } from "../../src/tenant/tenant";
import { ctx, d, log, start, t } from "../helpers/desk";

afterEach(() => setTenantConfig(null));

const pic = (s = start("hr")) => picture(ctx(s), s);

describe("fuel card fills", () => {
  it("reads twelve sample fills for the month, none after today", () => {
    const p = pic();
    expect(p.fills.length).toBe(12);
    expect(p.fills.every((x) => x.fill.on <= d.people.asOf)).toBe(true);
  });
  it("flags a fill for a car nobody held that was in the workshop", () => {
    const x = pic().fills.find((f) => f.fill.id === "fill-12")!;
    expect(x.reasons).toEqual(["no-driver", "workshop"]);
    expect(x.driverId).toBeNull();
    const earlier = pic().fills.find((f) => f.fill.id === "fill-11")!;
    expect(earlier.reasons).toEqual([]);
    expect(earlier.driverId).toBe("emp-018");
  });
  it("flags a second fill within two days, on the later one only", () => {
    const p = pic();
    expect(p.fills.find((f) => f.fill.id === "fill-6")!.reasons)
      .toEqual(["second-fill"]);
    expect(p.fills.find((f) => f.fill.id === "fill-5")!.reasons)
      .toEqual([]);
    expect(flagged(p).map((x) => x.fill.id).sort())
      .toEqual(["fill-12", "fill-6"]);
  });
  it("each car's detail adds up exactly to its statement line", () => {
    const p = pic();
    expect(p.tie.length).toBe(6);
    for (const x of p.tie) expect(x.equal, x.vehicleId).toBe(true);
  });
  it("moves no fleet total: the cost lists are the fleet's own", () => {
    const s = start("hr");
    const w = world(d, s);
    const ids = new Set(w.costs.map((x) => x.id));
    for (const f of FUEL_FILLS) expect(ids.has(f.id)).toBe(false);
    const fuel = w.costs.filter((x) => x.kind === "fuel")
      .reduce((n, x) => n + BigInt(x.amount), 0n);
    expect(carCosts(d, w).reduce((n, x) => n + BigInt(x.fuel), 0n))
      .toBe(fuel);
    // The driver view only counts the fleet's own lines too.
    const drivers = driverCosts(d, w).reduce((n, x) => n + BigInt(x.fuel),
      0n);
    expect(drivers).toBeLessThanOrEqual(fuel);
    expect(w.costs.length).toBe(d.fleet.costs.length);
  });
  it("marks fine, or asks, and the state follows the log", () => {
    let s = start("hr");
    s = log(s, { idea: IDEA, kind: "fuel-ok", ref: "fill-6" });
    s = log(s, { idea: IDEA, kind: "fuel-ask", ref: "fill-12",
      data: { taskId: "task-new-1" } });
    const p = pic(s);
    expect(p.fills.find((f) => f.fill.id === "fill-6")!.state).toBe("fine");
    const asked = p.fills.find((f) => f.fill.id === "fill-12")!;
    expect([asked.state, asked.taskId]).toEqual(["asked", "task-new-1"]);
  });
  it("asks in words of a question, with no amount", () => {
    const f = pic().fills.find((x) => x.fill.id === "fill-12")!;
    const task = askTask(f, d.people.asOf, (iso) => iso);
    expect(task.note).toContain("This is a question, not a finding.");
    expect(`${task.title} ${task.note}`).not.toMatch(/AED|\d,\d{3}/);
  });
  it("shows nothing while the fleet is off for the tenant", () => {
    setTenantConfig(resolveSector("bank", { modules: { fleet: {
      enabled: false, flags: {}, settings: {} } } }));
    expect(pic().fills).toEqual([]);
  });
  it("the file masks amounts and is for HR and the GM only", () => {
    const p = pic();
    const doc = fuelDoc(p, (id) => id ?? "", d.people.asOf);
    expect(csvOfSheets(sheetsFor(doc, undefined))).toMatch(/\d+\.\d{2}/);
    const hidden = csvOfSheets(sheetsFor(doc, { hideAmounts: true,
      role: "hr" }));
    expect(hidden).not.toMatch(/195\.00|230\.00|70\.00/);
    expect(hidden).toContain("•");
    for (const r of ["hr", "gm"] as const) {
      expect(mayOpen(ctx(start(r)).viewer)).toBe(true);
    }
    for (const r of ["manager", "employee", "it"] as const) {
      expect(mayOpen(ctx(start(r)).viewer), r).toBe(false);
      expect(resolveItem({ d, s: start(r), time: t }, "desk",
        "fuel.fill-12").status, r).not.toBe("ok");
    }
  });
  it("an item names the car and day, not an amount", () => {
    const f = resolveItem({ d, s: start("hr"), time: t }, "desk",
      "fuel.fill-12");
    if (f.status !== "ok") throw new Error("not ok");
    expect(`${f.model.title} ${f.model.what} ${f.model.why}`)
      .not.toMatch(/AED|\d,\d{3}/);
    expect(f.model.pay).toBe(true);
    expect(resolveItem({ d, s: start("hr"), time: t }, "desk",
      "fuel.fill-99").status).toBe("missing");
  });
});
