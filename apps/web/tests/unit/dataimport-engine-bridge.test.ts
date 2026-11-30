import { describe, expect, it } from "vitest";
import { extraPeopleFindings, sayExtra }
  from "../../src/dataimport/engine-bridge";
import { dryRunPeople, knownFromDemo, PERSON_FIELDS }
  from "../../src/dataimport/people";
import { DI_INITIAL, reduceImport } from "../../src/dataimport/state";
import { guessMapping, readTable } from "../../src/dataimport/table";
import { say } from "../../src/dataimport/strings";

const TODAY = "2026-11-30";
const GOOD = "AE070331234567890123456";
// Valid check digits, 22 characters: the wrong length for its country.
const SHORT = "AE93033123456789012345";
const HEAD = "Staff ID,Name,IBAN\n";

const run = (csv: string) => {
  const table = readTable(csv);
  const mapping = guessMapping(table.headers, PERSON_FIELDS);
  return { table, mapping };
};

describe("extra import checks (engine bridge)", () => {
  it("flags an account with the wrong length for its country", () => {
    const { table, mapping } = run(`${HEAD}E-100,Zed One,${SHORT}\n` +
      `E-101,Zed Two,${GOOD}\n`);
    expect(extraPeopleFindings(table, mapping, TODAY)).toEqual([
      { row: 1, code: "IMPORT_IBAN_LENGTH", field: "iban", first: "" }]);
  });

  it("flags one account written on two rows, never showing it", () => {
    const { table, mapping } = run(`${HEAD}E-100,Zed One,${GOOD}\n` +
      `E-101,Zed Two,AE07 0331 2345 6789 0123 456\n`);
    const found = extraPeopleFindings(table, mapping, TODAY);
    expect(found).toEqual([{ row: 2, code: "IMPORT_DUPLICATE_HIDDEN",
      field: "iban", first: "1" }]);
    const text = sayExtra("en", found[0]!, say("en", "f.iban"));
    expect(text).toBe("Account number already appears on row 1. Each " +
      "one may appear only once.");
    expect(text).not.toContain("0331");
    expect(sayExtra("ar", found[0]!, say("ar", "f.iban")))
      .toContain("1");
  });

  it("finds nothing in a clean file or without an account column", () => {
    const clean = run(`${HEAD}E-100,Zed One,${GOOD}\n`);
    expect(extraPeopleFindings(clean.table, clean.mapping, TODAY))
      .toEqual([]);
    const none = run("Staff ID,Name\nE-100,Zed One\n");
    expect(extraPeopleFindings(none.table, none.mapping, TODAY)).toEqual([]);
  });

  it("does not touch the dry run: the same rows and counts either way", () => {
    const { table, mapping } = run(`${HEAD}E-100,Zed One,${SHORT}\n`);
    const known = knownFromDemo([]);
    const before = dryRunPeople({ table, mapping, known, asOf: TODAY });
    extraPeopleFindings(table, mapping, TODAY);
    const after = dryRunPeople({ table, mapping, known, asOf: TODAY });
    expect(after).toEqual(before);
    expect(after.counts.new).toBe(1);
  });
});

describe("the extra checks policy", () => {
  it("is off by default", () => {
    expect(DI_INITIAL.diSettings.extraChecks).toBe(false);
  });

  it("is saved with the other setting, versioned and idempotent", () => {
    const on = reduceImport(DI_INITIAL, { type: "di-settings",
      rollbackNeedsGm: false, extraChecks: true, by: "hr", role: "hr",
      on: TODAY });
    expect(on.diSettings).toMatchObject({ version: 1, extraChecks: true,
      rollbackNeedsGm: false });
    expect(reduceImport(on, { type: "di-settings", rollbackNeedsGm: false,
      extraChecks: true, by: "hr", role: "hr", on: TODAY })).toBe(on);
    // An action that does not name it leaves it as it was.
    const gm = reduceImport(on, { type: "di-settings",
      rollbackNeedsGm: true, by: "hr", role: "hr", on: TODAY });
    expect(gm.diSettings.extraChecks).toBe(true);
    const off = reduceImport(gm, { type: "di-settings",
      rollbackNeedsGm: true, extraChecks: false, by: "hr", role: "hr",
      on: TODAY });
    expect(off.diSettings.extraChecks).toBe(false);
  });

  it("is refused for a role that may not change settings", () => {
    expect(reduceImport(DI_INITIAL, { type: "di-settings",
      rollbackNeedsGm: false, extraChecks: true, by: "x",
      role: "manager", on: TODAY })).toBe(DI_INITIAL);
  });
});
