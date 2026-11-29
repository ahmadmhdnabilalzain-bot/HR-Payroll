import { describe, expect, it } from "vitest";
import { accessDoc } from "../../src/desk/access/doc";
import { IDEA, leaversOf, mayOpen, reviewTask }
  from "../../src/desk/access/model";
import { ACCESS_SYSTEMS } from "../../src/desk/data";
import { resolveItem } from "../../src/item/resolve";
import { csvOfSheets, sheetsFor } from "../../src/lib/exportData";
import { ctx, d, log, start, t } from "../helpers/desk";

const close = (s: ReturnType<typeof start>, emp: string, system: string) =>
  log(s, { idea: IDEA, kind: "access-close", ref: emp, data: { system } });

describe("access review for leavers", () => {
  it("lists a leaver with every company system open", () => {
    const s = start("hr");
    const list = leaversOf(ctx(s), s);
    const one = list.find((x) => x.employeeId === "emp-014")!;
    expect(one.name).toBe("James Whitfield");
    expect(one.stage).toBe("left");
    expect(one.systems.length).toBe(ACCESS_SYSTEMS.length);
    expect(one.open).toBe(ACCESS_SYSTEMS.length);
    expect(one.late).toBe(true);
  });
  it("names company systems only", () => {
    const text = JSON.stringify(ACCESS_SYSTEMS);
    expect(text).not.toMatch(/personal|private|whatsapp|gmail|social/i);
  });
  it("a closed system is recorded with the day, and all closed clears late",
    () => {
      let s = start("hr");
      s = close(s, "emp-014", "mail");
      const one = leaversOf(ctx(s), s).find((x) =>
        x.employeeId === "emp-014")!;
      expect(one.open).toBe(ACCESS_SYSTEMS.length - 1);
      expect(one.systems[0]).toMatchObject({ state: "closed",
        closedOn: d.people.asOf });
      for (const y of ACCESS_SYSTEMS) s = close(s, "emp-014", y.id);
      const done = leaversOf(ctx(s), s).find((x) =>
        x.employeeId === "emp-014")!;
      expect([done.open, done.late]).toEqual([0, false]);
    });
  it("the IT task is due today for someone already gone", () => {
    const s = start("hr");
    const one = leaversOf(ctx(s), s).find((x) =>
      x.employeeId === "emp-014")!;
    const task = reviewTask(one, d.people.asOf);
    expect(task.dueDate).toBe(d.people.asOf);
    expect(task.title).toBe("Close company access for James Whitfield");
    expect(task.note).toContain("Company email and calendar");
  });
  it("opens for HR, the General manager and IT, not a manager", () => {
    for (const r of ["hr", "gm", "it"] as const) {
      expect(mayOpen(ctx(start(r)).viewer), r).toBe(true);
    }
    for (const r of ["manager", "employee"] as const) {
      expect(mayOpen(ctx(start(r)).viewer), r).toBe(false);
    }
    expect(mayOpen(ctx({ ...start("gm"), readOnly: true }).viewer))
      .toBe(false);
  });
  it("the file lists the systems and holds no pay", () => {
    const s = close(start("hr"), "emp-014", "vpn");
    const doc = accessDoc(leaversOf(ctx(s), s), d.people.asOf);
    const csv = csvOfSheets(sheetsFor(doc, undefined));
    expect(csv).toContain("Remote access (VPN)");
    expect(csv).toContain("Closed 27 October 2026");
    expect(JSON.stringify(doc)).not.toMatch(/AED|salary|settlement/i);
  });
  it("is an item for HR and the General manager, not IT or others", () => {
    const open = (role: "hr" | "gm" | "manager" | "employee" | "it")
      : string => resolveItem({ d, s: start(role), time: t }, "desk",
      "access.emp-014").status;
    expect(open("hr")).toBe("ok");
    expect(open("gm")).toBe("ok");
    expect(open("it")).not.toBe("ok");
    expect(open("manager")).not.toBe("ok");
    expect(open("employee")).not.toBe("ok");
    expect(resolveItem({ d, s: start("hr"), time: t }, "desk",
      "access.emp-017").status).toBe("missing");
  });
});
