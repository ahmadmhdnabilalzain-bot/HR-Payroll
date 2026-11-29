import {
  ApproverSpec,
  FINANCE_GRANTS,
  SUBJECT_REGISTRY,
  SUBJECT_TYPE_SHAPE,
  SUBJECT_TYPE_SHAPE_SQL,
  SubjectType,
  registrationFor,
} from "@payroll/contract";
import { describe, expect, it } from "vitest";
import { DEFAULT_SUBJECTS } from "../src/expense-app";

/**
 * Slice A0 (spec 3.11, acceptance): subject types are a registry. Every
 * registered type has a chain mode, a who-signs row and a shape the
 * database check accepts; every type with a handler is registered.
 */
describe("approval subject registry", () => {
  it("every type has the shape the database check uses", () => {
    expect(SUBJECT_TYPE_SHAPE.source).toBe(SUBJECT_TYPE_SHAPE_SQL);
    for (const r of SUBJECT_REGISTRY) {
      expect(SubjectType.safeParse(r.type).success, r.type).toBe(true);
    }
    for (const bad of ["", "a", "Expense", "1claim", "x_y", "a b",
      "x".repeat(41), "-ab"]) {
      expect(SubjectType.safeParse(bad).success, bad).toBe(false);
    }
  });

  it("types are unique", () => {
    const types = SUBJECT_REGISTRY.map((r) => r.type);
    expect(new Set(types).size).toBe(types.length);
  });

  it("every type has a chain mode and a who-signs row", () => {
    for (const r of SUBJECT_REGISTRY) {
      expect(["amount", "no-amount"], r.type).toContain(r.chainMode);
      if ("grantSteps" in r.whoSigns) {
        expect(r.whoSigns.grantSteps.length, r.type).toBeGreaterThan(0);
        for (const g of r.whoSigns.grantSteps) {
          expect(FINANCE_GRANTS, r.type).toContain(g);
        }
      } else {
        expect(r.whoSigns.browserRow, r.type).not.toBe("");
      }
    }
  });

  it("every type with a handler is registered", () => {
    for (const h of DEFAULT_SUBJECTS) {
      expect(SUBJECT_REGISTRY.map((r) => r.type), h.type)
        .toContain(h.type);
    }
    expect(DEFAULT_SUBJECTS.map((h) => h.type)).toEqual(["expense-claim",
      "journal", "period-close", "bill", "payment-batch",
      "supplier-change"]);
  });

  it("the expense claim keeps its claimant and amount tiers", () => {
    expect(registrationFor("expense-claim")).toMatchObject({
      chainMode: "amount", needsClaimant: true, mfaToDecide: false,
      chainLocked: false });
  });

  it("finance subjects have no claimant; a close or release needs MFA",
    () => {
      for (const r of SUBJECT_REGISTRY.filter((x) => x.module ===
        "finance")) {
        expect(r.needsClaimant, r.type).toBe(false);
      }
      for (const t of ["period-close", "gl-release", "rule-change",
        "supplier-change", "tax-decision"]) {
        expect(registrationFor(t), t).toMatchObject({
          mfaToDecide: true, chainMode: "no-amount" });
      }
      expect(registrationFor("period-close").whoSigns)
        .toEqual({ grantSteps: ["close-period"] });
    });

  it("an unregistered shape-valid type gets the expense rules", () => {
    expect(registrationFor("something-else")).toMatchObject({
      type: "something-else", chainMode: "amount", needsClaimant: true });
  });

  it("a grant approver parses, a made-up grant does not", () => {
    expect(ApproverSpec.safeParse({ kind: "grant",
      grant: "close-period" }).success).toBe(true);
    expect(ApproverSpec.safeParse({ kind: "grant",
      grant: "root" }).success).toBe(false);
  });
});
