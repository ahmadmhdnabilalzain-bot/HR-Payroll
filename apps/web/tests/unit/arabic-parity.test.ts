import { readFileSync } from "node:fs";
import { auditCatalogs, findingId } from "@payroll/glossary";
import { describe, expect, it } from "vitest";
import { auditInput } from "../../scripts/arabic-audit-input";
import { BASELINE } from "../../scripts/arabic-parity";

/**
 * The live Arabic catalogue against the committed baseline of known
 * gaps (apps/web/tests/unit/fixtures/arabic-parity.baseline.json).
 * A new gap fails; so does a baseline line that no longer matches
 * (the gap was fixed: shrink the baseline with
 * `pnpm i18n:ar-parity --update --report`). No catalogue is changed
 * by this audit; translation is a separate step (LEDGER 24u).
 */
const baseline: string[] = JSON.parse(readFileSync(BASELINE, "utf8"));
const result = auditCatalogs(auditInput());

describe("Arabic parity audit", () => {
  it("has no gap beyond the baseline", () => {
    const now = new Set(result.open.map(findingId));
    expect([...now].filter((id) => !baseline.includes(id))).toEqual([]);
  });

  it("has no stale baseline line", () => {
    const now = new Set(result.open.map(findingId));
    expect(baseline.filter((id) => !now.has(id))).toEqual([]);
  });

  it("keeps every allowance in use", () => {
    expect(result.unusedAllowances).toEqual([]);
  });

  it("gives each allowance a reason", () => {
    expect(result.allowed.filter((a) => a.reason.trim() === "")).toEqual([]);
  });

  it("keeps the baseline sorted and free of structural gaps", () => {
    expect([...baseline].sort()).toEqual(baseline);
    const structural = /^(missing-key|extra-key|shape|empty|placeholder) /;
    expect(baseline.filter((id) => structural.test(id))).toEqual([]);
  });
});
