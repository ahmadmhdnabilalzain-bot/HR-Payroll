import { describe, expect, it } from "vitest";
import {
  checkBooksIntegrity,
  integrityNextAfter,
  integritySchedule,
  type IntegrityInput,
  type IntegrityJournal,
} from "../src/books/integrity";

const j = (id: string, number: number, o: Partial<IntegrityJournal> = {})
  : IntegrityJournal => ({ id, series: "PR", number, period: "2026-10",
  postingDate: "2026-10-27", entryDate: "2026-10-27", origin: "system",
  source: "pay-run", reverses: null, reversedBy: null,
  lines: [{ account: "5010", debit: 100n, credit: 0n },
    { account: "2110", debit: 0n, credit: 100n }], ...o });

type Mut<T> = { -readonly [K in keyof T]: T[K] extends readonly (infer U)[]
  ? U[] : T[K] };
const clean = (): Mut<IntegrityInput> => ({
  journals: [j("a", 1), j("b", 2), j("c", 1, { series: "MJ" })],
  accounts: ["5010", "2110"],
  periods: [{ period: "2026-09", status: "closed", closedOn: "2026-10-05" },
    { period: "2026-10", status: "open", closedOn: null }] });

const codes = (i: IntegrityInput): string[] =>
  checkBooksIntegrity(i).findings.map((f) => f.code);

describe("checkBooksIntegrity", () => {
  it("passes a clean ledger", () => {
    const r = checkBooksIntegrity(clean());
    expect(r.ok).toBe(true);
    expect(r.findings).toEqual([]);
    expect(r.checked).toBe(3);
    expect(r.firstBad).toBeNull();
    expect(r.checks.every((c) => c.pass)).toBe(true);
    expect(r.checks).toHaveLength(8);
  });

  it("finds an unbalanced journal, with the difference", () => {
    const i = clean();
    i.journals[0] = j("a", 1, { lines: [
      { account: "5010", debit: 150n, credit: 0n },
      { account: "2110", debit: 0n, credit: 100n }] });
    const r = checkBooksIntegrity(i);
    expect(r.ok).toBe(false);
    expect(r.findings.map((f) => f.code)).toEqual(
      ["JOURNAL_UNBALANCED", "TRIAL_OUT"]);
    expect(r.findings[0]?.journalIds).toEqual(["a"]);
    expect(r.findings[0]?.difference).toBe(50n);
    expect(r.firstBad).toBe("a");
  });

  it("finds a gap in a series", () => {
    const i = clean();
    i.journals.push(j("d", 4));
    const r = checkBooksIntegrity(i);
    expect(r.findings).toHaveLength(1);
    expect(r.findings[0]).toMatchObject({ code: "SERIES_GAP",
      journalIds: ["d"], ref: "PR:3" });
  });

  it("finds a duplicate number and an invalid one", () => {
    const i = clean();
    i.journals.push(j("d", 2), j("e", 0));
    const r = checkBooksIntegrity(i);
    expect(r.findings.map((f) => [f.code, f.journalIds])).toEqual([
      ["SERIES_GAP", ["e"]], ["SERIES_DUPLICATE", ["b", "d"]]]);
  });

  it("finds a line on an account not in the chart", () => {
    const i = clean();
    i.journals[1] = j("b", 2, { lines: [
      { account: "9999", debit: 100n, credit: 0n },
      { account: "2110", debit: 0n, credit: 100n }] });
    expect(codes(i)).toEqual(["ORPHAN_LINE"]);
  });

  it("finds a reversal of a journal that does not exist", () => {
    const i = clean();
    i.journals.push(j("d", 3, { origin: "reversal", reverses: "zzz" }));
    expect(codes(i)).toEqual(["ORPHAN_REVERSAL"]);
  });

  it("finds a reversedBy that the other side does not claim", () => {
    const i = clean();
    i.journals[0] = j("a", 1, { reversedBy: "b" });
    const r = checkBooksIntegrity(i);
    expect(r.findings.map((f) => f.code)).toEqual(["ORPHAN_REVERSAL"]);
    expect(r.findings[0]?.journalIds).toEqual(["a"]);
  });

  it("accepts a matched reversal pair", () => {
    const i = clean();
    i.journals[0] = j("a", 1, { reversedBy: "b" });
    i.journals[1] = j("b", 2, { origin: "reversal", reverses: "a" });
    expect(codes(i)).toEqual([]);
  });

  it("finds a journal entered after its month was closed", () => {
    const i = clean();
    i.journals.push(j("d", 3, { postingDate: "2026-09-30",
      entryDate: "2026-10-20", period: "2026-09" }));
    const r = checkBooksIntegrity(i);
    expect(r.findings).toHaveLength(1);
    expect(r.findings[0]).toMatchObject({ code: "PERIOD_LOCK_BREACH",
      journalIds: ["d"], ref: "2026-09" });
  });

  it("does not flag a journal entered before the close, or a soft close",
    () => {
      const i = clean();
      i.journals.push(j("d", 3, { postingDate: "2026-09-30",
        entryDate: "2026-10-01" }));
      i.periods.push({ period: "2026-08", status: "soft-closed",
        closedOn: "2026-09-01" });
      i.journals.push(j("e", 4, { postingDate: "2026-08-31",
        entryDate: "2026-09-10" }));
      expect(codes(i)).toEqual([]);
    });

  it("finds a trial balance that does not balance", () => {
    const i = clean();
    i.journals[0] = j("a", 1, { lines: [] });
    i.journals.push(j("d", 3, { lines: [
      { account: "5010", debit: 5n, credit: 0n }] }));
    const r = checkBooksIntegrity(i);
    expect(r.findings.map((f) => f.code)).toContain("TRIAL_OUT");
    expect(r.findings.find((f) => f.code === "TRIAL_OUT")?.difference)
      .toBe(-95n + 100n);
  });

  it("warns on an empty journal without failing the run", () => {
    const i = clean();
    i.journals[0] = j("a", 1, { lines: [] });
    i.journals[2] = j("c", 1, { series: "MJ", lines: [
      { account: "5010", debit: 100n, credit: 0n },
      { account: "2110", debit: 0n, credit: 100n }] });
    const r = checkBooksIntegrity(i);
    const empty = r.findings.find((f) => f.code === "EMPTY_JOURNAL");
    expect(empty?.severity).toBe("warning");
    expect(r.findings.map((f) => f.code)).toEqual(["EMPTY_JOURNAL"]);
    expect(r.ok).toBe(true);
  });

  it("is ok with only a warning", () => {
    const i: IntegrityInput = { journals: [j("a", 1, { lines: [] })],
      accounts: ["5010"], periods: [] };
    const r = checkBooksIntegrity(i);
    expect(r.ok).toBe(true);
    expect(r.checks.find((c) => c.code === "EMPTY_JOURNAL")?.pass)
      .toBe(false);
  });
});

describe("integritySchedule", () => {
  const at = (frequency: "off" | "daily" | "weekly" | "monthly",
    lastRun: string | null, today: string) =>
    integritySchedule({ frequency, lastRun, today });

  it("is never due while off", () => {
    expect(at("off", null, "2026-11-30")).toEqual({ due: false,
      nextDue: null });
  });
  it("is due at once when it has never run", () => {
    expect(at("weekly", null, "2026-11-30")).toEqual({ due: true,
      nextDue: "2026-11-30" });
  });
  it("daily falls due the next day", () => {
    expect(at("daily", "2026-11-30", "2026-11-30"))
      .toEqual({ due: false, nextDue: "2026-12-01" });
    expect(at("daily", "2026-11-29", "2026-11-30").due).toBe(true);
  });
  it("weekly falls due seven days on, across a year end", () => {
    expect(integrityNextAfter("weekly", "2026-12-28")).toBe("2027-01-04");
    expect(at("weekly", "2026-11-24", "2026-11-30").due).toBe(false);
    expect(at("weekly", "2026-11-23", "2026-11-30").due).toBe(true);
  });
  it("monthly keeps the day, clamped to the month end", () => {
    expect(integrityNextAfter("monthly", "2026-01-31")).toBe("2026-02-28");
    expect(integrityNextAfter("monthly", "2028-01-31")).toBe("2028-02-29");
    expect(integrityNextAfter("monthly", "2026-12-15")).toBe("2027-01-15");
    expect(at("monthly", "2026-10-30", "2026-11-30").due).toBe(true);
    expect(at("monthly", "2026-11-01", "2026-11-30").due).toBe(false);
  });
});
