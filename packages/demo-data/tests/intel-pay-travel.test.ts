import { describe, expect, it } from "vitest";
import {
  NOT_MODELLED,
  perDiemDays,
  SAMPLE_SOURCE,
  SEED_RATES,
  settleTrip,
  BUSINESS_TRIPS,
} from "../src/index";

describe("per-diem settler", () => {
  it("amount is days times the destination rate, equal to the draft", () => {
    const r = BUSINESS_TRIPS[0]!;
    const s = settleTrip(r, SEED_RATES, "inclusive");
    expect(s.days).toBe(3);
    expect(s.total).toBe(30000n * 3n);
    expect(s.draft!.total).toBe(s.total);
    expect(s.draft!.lines.reduce((n, l) => n + l.amount, 0n)).toBe(s.total);
  });

  it("nights count one fewer than calendar days", () => {
    const r = BUSINESS_TRIPS[1]!;
    expect(perDiemDays(r, "inclusive")).toBe(5);
    expect(perDiemDays(r, "nights")).toBe(4);
  });

  it("a destination with no rate cannot be settled", () => {
    const s = settleTrip(BUSINESS_TRIPS[3]!, SEED_RATES, "inclusive");
    expect(s.total).toBeNull();
    expect(s.draft).toBeNull();
    expect(s.blocked).toMatch(/Enter a rate with its source/);
  });

  it("a later entry for a destination replaces the earlier rate", () => {
    const s = settleTrip(BUSINESS_TRIPS[0]!, [...SEED_RATES, {
      ...SEED_RATES[0]!,
      perDay: 50000n as never }], "inclusive");
    expect(s.total).toBe(50000n * 3n);
  });

  it("the travel days run from departure to return", () => {
    const s = settleTrip(BUSINESS_TRIPS[0]!, SEED_RATES, "inclusive");
    expect(s.travelDays).toEqual(["2026-11-03", "2026-11-04", "2026-11-05"]);
  });

  it("rates are marked as samples and tax is not modelled", () => {
    expect(SEED_RATES.every((r) => r.source === SAMPLE_SOURCE)).toBe(true);
    expect(NOT_MODELLED).toMatch(/not modelled/);
    expect(NOT_MODELLED).not.toMatch(/tax-free is|are tax-free|deductible$/);
  });
});
