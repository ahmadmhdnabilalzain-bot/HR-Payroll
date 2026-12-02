import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { auditFor } from "../../src/demo/audit-actions";
import { INITIAL, reduce, type DemoState } from "../../src/demo/state";
import { ITEM_HINT, ITEM_WORD, waitingFor } from "../../src/me/change-item";
import { changeIsOpen, changeRows, stepBy }
  from "../../src/people/requests/model";
import { swProMeDocs as en } from "../../src/i18n/en/swProMeDocs";

const d = buildDemoData();
const emp: DemoState = { ...INITIAL, role: "employee" };
const hr: DemoState = { ...INITIAL, role: "hr" };
const me = d.people.personas().employeeId;
const fieldIds = d.requests.changeFields.map((f) => f.id);
const openCount = (s: DemoState) =>
  changeRows(d, s).filter(changeIsOpen).length;

describe("walkfix 8 A: one waiting request per item", () => {
  it("the seeded mobile change is waiting, sent 26 October", () => {
    const [first, ...rest] = waitingFor(changeRows(d, emp), me, "mobile");
    expect(rest).toEqual([]);
    expect(first?.raisedOn).toBe("2026-10-26");
    expect(first?.fieldId).toBe("mobile");
  });

  it("an item with nothing waiting is not flagged", () => {
    expect(waitingFor(changeRows(d, emp), me, "address")).toEqual([]);
  });

  it("replacing withdraws the waiting one: one waiting left, HR count holds",
    () => {
      const before = waitingFor(changeRows(d, emp), me, "mobile")[0]!;
      const hrBefore = openCount(hr);
      let s = reduce(emp, { type: "req-withdraw", id: before.id,
        employeeId: me, field: before.field,
        step: stepBy(d, emp, "withdrawn") });
      s = reduce(s, { type: "req-new", draft: { kind: "profile",
        employeeId: me, raisedOn: d.requests.asOf, by: me,
        role: "employee", values: { field: "mobile",
          proposed: "+971 50 123 4567", note: "" } } });
      const waiting = waitingFor(changeRows(d, s), me, "mobile");
      expect(waiting).toHaveLength(1);
      expect(waiting[0]!.proposed).toBe("+971 50 123 4567");
      const old = changeRows(d, s).find((r) => r.id === before.id)!;
      expect(old.status).toBe("withdrawn");
      expect(changeIsOpen(old)).toBe(false);
      // HR's count: one withdrawn, one new (the old reads the same).
      expect(openCount(s) - openCount(emp)).toBe(0);
      expect(openCount(hr)).toBe(hrBefore);
    });

  it("the withdrawal and the new request each write an audit line", () => {
    const before = waitingFor(changeRows(d, emp), me, "mobile")[0]!;
    const a = { type: "req-withdraw" as const, id: before.id,
      employeeId: me, field: before.field,
      step: stepBy(d, emp, "withdrawn") };
    const line = auditFor(a, emp, d);
    expect(line?.action).toBe("people.request-withdrawn");
    const newLine = auditFor({ type: "req-new", draft: { kind: "profile",
      employeeId: me, raisedOn: d.requests.asOf, by: me, role: "employee",
      values: { field: "mobile", proposed: "+971 50 123 4567", note: "" } } },
    emp, d);
    expect(newLine?.action).toBe("people.details-change-asked");
  });
});

describe("walkfix 8 B: the hint matches the chosen item", () => {
  it("every item in the list has its own hint", () => {
    for (const id of fieldIds) {
      expect(ITEM_HINT[id], id).toBeDefined();
      expect(ITEM_WORD[id], id).toBeDefined();
    }
    const texts = fieldIds.map((id) => en[ITEM_HINT[id]!
      .replace("swProMeDocs.", "") as keyof typeof en]);
    expect(new Set(texts).size).toBe(fieldIds.length);
  });

  it("the mobile hint states the international form", () => {
    expect(en.meChangeHintMobile).toContain("+971 5x xxx xxxx");
  });

  it("the dependant hint names the name and the relationship", () => {
    expect(en.meChangeHintDependant).toBe(
      "The dependant's name and the relationship.");
  });

  it("the address hint names building, area and emirate", () => {
    expect(en.meChangeHintAddress).toBe(
      "The building, the area and the emirate.");
  });
});
