import { describe, expect, it } from "vitest";
import { confirmationsDoc } from "../../src/desk/safety/doc";
import { GROUP_MIN, IDEA, mayOpen, progressOf }
  from "../../src/desk/safety/model";
import { MICRO_TRAININGS } from "../../src/desk/data";
import { resolveItem } from "../../src/item/resolve";
import { csvOfSheets, sheetsFor } from "../../src/lib/exportData";
import { ctx, d, log, start, t } from "../helpers/desk";

const confirm = (s: ReturnType<typeof start>, by: string, id = "lifting") =>
  log(s, { idea: IDEA, kind: "safety-confirm", ref: id }, by);

describe("short safety trainings", () => {
  it("has English texts of three points each, no claim of compliance", () => {
    expect(MICRO_TRAININGS.length).toBe(4);
    for (const x of MICRO_TRAININGS) {
      expect(x.points.length, x.id).toBe(3);
      expect(JSON.stringify(x), x.id).not.toMatch(
        /complian|certif|legal|law|mandatory|required by/i);
    }
  });
  it("records a person's own confirmation and no one else's", () => {
    const me = d.people.personas().employeeId;
    const s = confirm(start("employee"), me);
    expect(progressOf(ctx(s), s)[0]!.mine?.by).toBe(me);
    const s2 = confirm(start("employee"), "emp-018");
    expect(progressOf(ctx(s2), s2)[0]!.mine).toBeNull();
  });
  it("HR sees counts by department and names of those who have not", () => {
    let s = start("hr");
    s = confirm(s, "emp-017");
    s = confirm(s, "emp-018");
    const p = progressOf(ctx(s), s)[0]!;
    expect(p.confirmed).toBe(2);
    expect(p.total).toBe(30);
    expect(p.missing.length).toBe(28);
    expect(p.missing).not.toContain("Jose Reyes");
    const ops = p.byDept.find((x) => x.department === "Operations")!;
    expect(ops).toMatchObject({ confirmed: 2, total: 5 });
    expect(p.masked).toBe(false);
  });
  it("a manager's team of fewer than five has no count", () => {
    let s = start("manager");
    s = confirm(s, "emp-017");
    const p = progressOf(ctx(s), s)[0]!;
    expect(ctx(s).viewer.reports.size).toBeLessThan(GROUP_MIN);
    expect(p.masked).toBe(true);
    expect(p.missing).toEqual([]);
    expect(p.byDept).toEqual([]);
  });
  it("an employee and a leaver's confirmation add nothing to counts", () => {
    let s = start("employee");
    expect(progressOf(ctx(s), s)[0]!.total).toBe(0);
    s = confirm(start("hr"), "emp-014");
    expect(progressOf(ctx(s), s)[0]!.confirmed).toBe(0);
  });
  it("opens for the IT manager as their own list, not as a count", () => {
    expect(mayOpen(ctx(start("it")).viewer)).toBe(true);
    expect(mayOpen(ctx({ ...start("gm"), readOnly: true }).viewer))
      .toBe(false);
    const p = progressOf(ctx(start("it")), start("it"))[0]!;
    expect(p.total).toBe(0);
  });
  it("the file has counts and names only of those not confirmed", () => {
    const s = confirm(start("hr"), "emp-017");
    const doc = confirmationsDoc(progressOf(ctx(s), s), d.people.asOf);
    const csv = csvOfSheets(sheetsFor(doc, undefined));
    expect(csv).toContain("Not yet confirmed");
    const lifting = csv.split("\n").find((l) =>
      l.startsWith("Lifting and carrying,\"Aisha"))!;
    expect(lifting).not.toContain("Jose Reyes");
    expect(lifting).toContain("Arjun Menon");
    expect(csv).toContain("Lifting and carrying,Operations,1 of 5");
    expect(JSON.stringify(doc)).not.toMatch(/AED|certificate of/i);
  });
  it("opens as an item page for every working seat, not for a stranger id",
    () => {
      for (const role of ["hr", "gm", "manager", "employee"] as const) {
        const f = resolveItem({ d, s: start(role), time: t }, "desk",
          "safety.exits");
        expect(f.status, role).toBe("ok");
      }
      expect(resolveItem({ d, s: start("hr"), time: t }, "desk",
        "safety.nothing").status).toBe("missing");
    });
});
