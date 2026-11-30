import { describe, expect, it } from "vitest";
import { demoRunRecords } from "@payroll/demo-data/run-records";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { loadRunSource } from "../../src/demo/data/run-load";
import { compareRuns, serverRun } from "../../src/payrun/serverResult";
import { serverparity as en } from "../../src/i18n/en/serverparity";
import { serverparity as ar } from "../../src/i18n/ar/serverparity";

/**
 * The server's pay run (the API's own `computePayRun` on the stored
 * records of the sample company) against the web demo's run, person by
 * person. Both sides are computed live here: neither is a pinned copy.
 * The headline figures are asserted too, so a change to either side
 * that moves them fails.
 */
const source = buildDemoSource();
const d = source.at({});
const server = serverRun();
const records = demoRunRecords();

describe("server pay run equals the web demo's", () => {
  it("every person's salary net equals the demo's payslip net", () => {
    const deltas: string[] = [];
    for (const e of records.employees) {
      const web = d.people.payslip(e.employeeId);
      const srv = server.byEmployee.get(e.employeeId);
      if (web === null || srv === undefined || web.netFils !== srv) {
        deltas.push(`${e.employeeId}: web ${web?.netFils ?? "none"} ` +
          `server ${srv ?? "none"}`);
      }
    }
    // Any delta is listed by name (none is expected for the sample).
    expect(deltas).toEqual([]);
    expect(server.byEmployee.size).toBe(records.employees.length);
  });

  it("the run's totals equal the headline figures", () => {
    expect(server.net).toBe(93373094n);
    expect(server.gross).toBe(93868094n);
    expect(server.fileNet).toBe(90843094n);
    expect(server.heldNet).toBe(2530000n);
    expect(server.problems).toBe(0);
  });

  it("the run detail screen reads the same: no delta", async () => {
    const run = (await loadRunSource()).at({});
    const p = compareRuns({ net: run.totals.net,
      people: run.people.map((x) => ({ id: x.id, name: x.name,
        net: x.net })) });
    expect(p.deltas).toEqual([]);
    expect(p.netDelta).toBe(0n);
    expect(p.agrees).toBe(true);
    expect(p.checked).toBe(31);
  });

  it("a difference on either side is listed, not hidden", () => {
    const first = [...server.byEmployee][0]!;
    const p = compareRuns({ net: server.net,
      people: [{ id: first[0], name: "A", net: (first[1] + 1n) as never }] });
    expect(p.agrees).toBe(false);
    expect(p.deltas.map((x) => x.id)).toContain(first[0]);
    // Everyone else on the server run is "not on this screen".
    expect(p.deltas).toHaveLength(server.byEmployee.size);
  });
});

describe("server check words", () => {
  it("English and Arabic have the same keys and placeholders", () => {
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort());
    const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
    for (const k of Object.keys(en) as (keyof typeof en)[]) {
      expect(holes(ar[k]), k).toEqual(holes(en[k]));
    }
  });
  it("never says approved", () => {
    for (const v of [...Object.values(en), ...Object.values(ar)]) {
      expect(v.toLowerCase()).not.toContain("approved");
    }
  });
});
