import { GPSSA_PACKS } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { RATE_ROWS, openRows, rowParam } from "../../src/pension/rate-table";
import { EN, AR } from "../../src/pension/words";

/**
 * The GPSSA rate table: every row names its source, and a row we could
 * not re-read says so. The values are read from the rule pack, so
 * this table cannot change a figure.
 */
describe("GPSSA rate table", () => {
  it("gives every row a source, an article and dates", () => {
    for (const r of RATE_ROWS) {
      expect(r.url).toMatch(/^https:\/\//);
      expect(r.article.length).toBeGreaterThan(0);
      expect(r.effective.length).toBeGreaterThan(0);
      expect(r.lastRead).toMatch(/^\d{1,2} \w{3} \d{4}$/);
    }
  });

  it("marks every statute row Needs confirmation, read 26 Nov 2026", () => {
    const statute = RATE_ROWS.filter((r) => r.url.includes("uaelegislation"));
    expect(statute.length).toBe(10);
    for (const r of statute) {
      expect(r.status).toBe("needs-confirmation");
      expect(r.lastRead).toBe("26 Nov 2026");
    }
  });

  it("marks the January, payment-window and late-charge rows confirmed", () => {
    const faq = RATE_ROWS.filter((r) => r.id === "fixing" ||
      r.id === "window" || r.id === "late");
    expect(faq.length).toBe(3);
    for (const r of faq) {
      expect(r.status).toBe("confirmed");
      expect(r.lastRead).toBe("1 Dec 2026");
    }
  });

  it("counts the rows still open", () => {
    expect(openRows()).toBe(RATE_ROWS.filter((r) =>
      r.status === "needs-confirmation").length);
    expect(openRows()).toBe(11);
  });

  it("reads each value from the pack, unchanged", () => {
    const pack = GPSSA_PACKS[0]!;
    for (const r of RATE_ROWS) {
      if (r.param === null) continue;
      expect(rowParam(r)?.value).toBe(pack.params[r.param]!.value);
    }
    expect(rowParam(RATE_ROWS.find((r) => r.id === "dl57Employee")!)
      ?.value).toBe(1100);
  });

  it("has the same words in English and Arabic for every row", () => {
    for (const r of RATE_ROWS) {
      const k = `rate.row.${r.id}` as keyof typeof EN;
      expect(EN[k]).toBeTruthy();
      expect(AR[k]).toBeTruthy();
    }
  });
});
