import { describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL } from "../../src/demo/state";
import { mayDownload, mayOpen, viewerFor } from "../../src/docs/access";
import { docHref } from "../../src/docs/href";
import type { DocRecord } from "../../src/docs/types";
import { letterRows } from "../../src/people/papers/model";
import { myRequestItems } from "../../src/me/requests-model";

const d = buildDemoSource().at({});
const seeded = letterRows(d, INITIAL).filter((l) => l.askId === null);
const first = seeded[0];
if (first === undefined) throw new Error("no seeded paper letter");

/** A paper letter's record, as the document guard reads it. */
const paper = (holderId: string, draft: boolean): DocRecord =>
  ({ holderId, cls: "hr", draft, sensitive: false }) as unknown as DocRecord;

describe("an employee's own seeded letter", () => {
  it("the employee the letter is about may open it", () => {
    const l = first;
    const me = viewerFor(d, l.employeeId);
    expect(mayOpen(me, paper(l.employeeId, true))).toBe(true);
  });

  it("another employee is refused", () => {
    const l = first;
    const other = d.people.people().find((p) => p.id !== l.employeeId &&
      p.status === "active" && viewerFor(d, p.id).role === "employee");
    expect(other).toBeDefined();
    const colleague = viewerFor(d, other?.id ?? "");
    expect(mayOpen(colleague, paper(l.employeeId, false))).toBe(false);
  });

  it("the employee never downloads a letter not yet issued", () => {
    const l = first;
    const me = viewerFor(d, l.employeeId);
    expect(mayDownload(me, paper(l.employeeId, true))).toBe(false);
  });

  it("the employee downloads an issued letter (its final copy)", () => {
    const l = first;
    const me = viewerFor(d, l.employeeId);
    expect(mayDownload(me, paper(l.employeeId, false))).toBe(true);
  });

  it("HR and the General manager may take a draft, as before", () => {
    const l = first;
    const hr = viewerFor(d, d.people.personas().hrId);
    expect(mayDownload(hr, paper(l.employeeId, true))).toBe(true);
  });

  it("their list links the letter to its document, with its status", () => {
    const l = first;
    const row = myRequestItems(d, INITIAL, l.employeeId)
      .find((i) => i.id === l.id);
    expect(row?.href).toBe(docHref("letter", l.id));
    expect(row?.issuedOn ?? null).toBe(l.issuedOn);
  });
});
