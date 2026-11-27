import { fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { dutyOf, ownersFor, RESPONSIBILITY } from "../src/index";

describe("responsibility matrix", () => {
  it("has one row per kind and an owner on every row", () => {
    const kinds = RESPONSIBILITY.map((r) => r.kind);
    expect(new Set(kinds).size).toBe(kinds.length);
    expect(RESPONSIBILITY.every((r) => r.owners.length > 0)).toBe(true);
  });

  it("routes by department, not to the general manager", () => {
    expect(ownersFor("pay-issue")).toEqual(["hr"]);
    expect(dutyOf("pay-issue").informed).toEqual(["gm"]);
    expect(ownersFor("expiry")).toEqual(["hr"]);
    expect(ownersFor("pay-sign-off")).toEqual(["gm"]);
    expect(ownersFor("it-access")).toEqual(["it"]);
  });

  it("asks the general manager for an expense only above the limit", () => {
    expect(ownersFor("expense", fils(5000n)))
      .toEqual(["line-manager", "hr"]);
    expect(ownersFor("expense", fils(500000n)))
      .toEqual(["line-manager", "hr", "gm"]);
  });
});
