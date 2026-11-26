import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const DIR = join(import.meta.dirname, "..", "src", "parallel");

/**
 * The parallel run reads and compares; it never writes pay. Its one
 * Plan 17 dependency under src/assist/ is the audit wrapper (every
 * Plan 17 service audits through `assistAudit`).
 */
describe("parallel-run structure", () => {
  const files = readdirSync(DIR).filter((f) => f.endsWith(".ts"));
  it("has files to scan", () => {
    expect(files.length).toBeGreaterThan(3);
  });
  for (const f of files) {
    it(f, () => {
      const text = readFileSync(join(DIR, f), "utf8");
      const imports = [...text.matchAll(/from\s+"([^"]+)"/g)]
        .map((m) => m[1]!);
      for (const i of imports) {
        if (i.includes("/assist/")) expect(i).toBe("../assist/audit");
        expect(i).not.toMatch(/payroll\/pay-runs/);
      }
      expect(text).not.toMatch(/INSERT\s+INTO\s+pay_runs/i);
      expect(text).not.toMatch(/INSERT\s+INTO\s+payslips/i);
    });
  }
});
