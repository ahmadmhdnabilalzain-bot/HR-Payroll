import { describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildReportsSource } from "../../src/reports/source";

/**
 * The stored pay run audit key is "pay-run.approved" (the hash chain
 * keeps it). Users read the mapped label on the Audit trail screen and in
 * its PDF export, so the word "approved" must not reach either.
 */
const reports = buildReportsSource();
const d = buildDemoSource().at({});
const who = d.people.people()[0]!.id;
const LEGACY = { action: "pay-run.approved", area: "pay" as const,
  actorId: who, on: "2026-12-01", subject: { kind: "pay-run", id: "run-1",
    label: "Pay run", type: "pay-run" },
  summary: "Pay run for November 2026 approved" };

describe("pay run audit wording on the Audit trail", () => {
  const trail = reports.auditWith([LEGACY]);
  const row = trail.rows.at(-1)!;

  it("shows the mapped label for the action, never the raw key", () => {
    expect(row.action).toBe("Pay run signed off");
    expect(row.action).not.toContain("pay-run.approved");
  });

  it("the screen and PDF text carry no approved, in any case", () => {
    // The columns the Audit screen and its PDF export both render.
    const shown = [row.action, row.summary, row.subject, row.who, row.area,
      row.when, row.shortHash].join(" | ");
    expect(shown).not.toMatch(/approved/i);
    expect(row.summary).toBe("Pay run for November 2026 signed off");
  });

  it("the chain still verifies with the new entry", () => {
    const stored = trail.verify(null);
    expect(stored.ok).toBe(true);
    expect(trail.rows.length).toBe(reports.audit.length + 1);
  });
});
