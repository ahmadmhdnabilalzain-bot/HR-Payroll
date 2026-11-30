import { checkSwift, ibanCountry, type SwiftProblem } from "@payroll/engine";
import { swiftOf, type PayHistSlice } from "./model";

/**
 * One bank record as the bank pages show it: the account by its last
 * four digits (never the full number), its country, the bank's routing
 * code and the SWIFT code with the result of its form check.
 */
export interface BankRow {
  employeeId: string;
  /** "•••• 0017", or null when no account is on record. */
  ending: string | null;
  country: string | null;
  routing: string;
  swift: string;
  /** "none": no code; "ok": the form is right; "bad": see problems. */
  state: "none" | "ok" | "bad";
  problems: SwiftProblem[];
}

export function endingOf(masked: string | null): string | null {
  const m = masked?.match(/(\d{4})\s*$/);
  return m?.[1] === undefined ? null : `•••• ${m[1]}`;
}

export function bankRow(h: PayHistSlice["payHist"], employeeId: string,
  masked: string | null, routing: string): BankRow {
  const swift = swiftOf(h, employeeId);
  const problems = swift === "" ? [] : checkSwift(swift, masked).problems;
  return { employeeId, ending: endingOf(masked),
    country: ibanCountry(masked), routing, swift, problems,
    state: swift === "" ? "none" : problems.length === 0 ? "ok" : "bad" };
}

/** The check over every record: how many have a code, how many lack
 * one, how many to look at. */
export function bankSummary(rows: readonly BankRow[]) {
  return { n: rows.length,
    set: rows.filter((r) => r.state !== "none").length,
    none: rows.filter((r) => r.state === "none").length,
    bad: rows.filter((r) => r.state === "bad").length };
}
