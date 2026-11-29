import { describe, expect, it } from "vitest";
import { expiryFor, kitExpiryRows, kitItems, reorders, stockRows,
  unreturnedFor, visibleKit } from "../../src/intel/ops/ppe";
import { enabled } from "../../src/intel/ops/ops-modules";
import { ctx, log, start, withSet } from "../helpers/ops";

const sme = () => withSet(start("hr"), { sector: "sme" });

describe("PPE and uniform", () => {
  const c = ctx(sme());
  it("is hidden for a bank profile and on for a field business", () => {
    expect(enabled(ctx(start("hr")).set, "ppe")).toBe(false);
    expect(enabled(c.set, "ppe")).toBe(true);
  });
  it("sorts items by state against the reorder lead time", () => {
    const by = Object.fromEntries(kitItems(c).map((i) => [i.id, i.state]));
    expect(by["iss-1"]).toBe("expiring");
    expect(by["iss-2"]).toBe("expired");
    expect(by["iss-3"]).toBe("held");
  });
  it("proposes one reorder per item and size, with the soonest expiry", () => {
    const r = reorders(c);
    expect(r.map((x) => x.key).sort()).toEqual(["ty-shoes:42",
      "ty-vest:L"]);
    expect(r.find((x) => x.key === "ty-vest:L")!.soonest).toBe("2026-11-20");
  });
  it("follows the lead-days setting", () => {
    const short = ctx(withSet(sme(), { reorderDays: 10 }));
    expect(kitItems(short).find((i) => i.id === "iss-1")!.state)
      .toBe("held");
    const long = ctx(withSet(sme(), { reorderDays: 60 }));
    expect(kitItems(long).find((i) => i.id === "iss-4")!.state)
      .toBe("expiring");
  });
  it("stops proposing a reorder once it is booked", () => {
    const s = log(sme(), { kind: "ppe-order", key: "ty-vest:L",
      taskId: "task-new-1" });
    expect(reorders(ctx(s)).find((x) => x.key === "ty-vest:L")!.booked)
      .toBe(true);
  });
  it("lowers stock by one when an item is issued", () => {
    const before = stockRows(c).find((x) => x.key === "ty-vest:L")!.onHand;
    const s = log(sme(), { kind: "ppe-issue", issueId: "iss-new-1",
      employeeId: "emp-019", typeId: "ty-vest", size: "L",
      issuedOn: "2026-10-27", expiresOn: expiryFor(c, "ty-vest",
        "2026-10-27") });
    expect(stockRows(ctx(s)).find((x) => x.key === "ty-vest:L")!.onHand)
      .toBe(before - 1);
    expect(expiryFor(c, "ty-vest", "2026-10-27")).toBe("2027-10-27");
  });
  it("lists what a leaver has not returned, for the exit checklist", () => {
    const left = unreturnedFor(c, "emp-014");
    expect(left.map((i) => i.id)).toEqual(["iss-5"]);
    expect(left[0]!.notReturned).toBe(true);
    const s = log(sme(), { kind: "ppe-return", issueId: "iss-5" });
    expect(unreturnedFor(ctx(s), "emp-014")).toEqual([]);
  });
  it("feeds the expiry list with item dates, never adding a person", () => {
    const rows = kitExpiryRows(c);
    expect(rows.every((r) => r.id.startsWith("kit-"))).toBe(true);
    expect(rows.length).toBe(kitItems(c).length);
  });
  it("shows an employee only their own kit, and IT none", () => {
    const emp = ctx({ ...sme(), role: "employee" });
    expect(visibleKit(emp, kitItems(emp)).every((i) =>
      i.employeeId === emp.viewer.me)).toBe(true);
    const it = ctx({ ...sme(), role: "it" });
    expect(visibleKit(it, kitItems(it))).toEqual([]);
  });
});
