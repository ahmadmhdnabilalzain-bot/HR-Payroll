/**
 * The SWIFT code (BIC) on a bank record, checked for its form only:
 * 8 or 11 letters and digits, as ISO 9362 lays them out. Four letters
 * for the bank, two letters for the country, two letters or digits
 * for the place, and an optional three for the branch. A code that has
 * the right form may still not exist: only the bank can say that, so
 * the screens say "the form is right", never "the code is valid".
 * When the account's IBAN is known, its country should be the code's.
 */
export type SwiftProblem = "empty" | "length" | "bank" | "country" |
  "location" | "branch" | "country-differs";

export interface SwiftCheck {
  /** Upper case, spaces taken out. */
  code: string;
  problems: SwiftProblem[];
}

/** Upper case without spaces, as the code is stored. */
export const swiftClean = (text: string): string =>
  text.replace(/\s+/g, "").toUpperCase();

/** The country an IBAN names (its first two letters), if it has one. */
export function ibanCountry(iban: string | null): string | null {
  const m = /^([A-Z]{2})/.exec(swiftClean(iban ?? ""));
  return m === null ? null : m[1]!;
}

export function checkSwift(text: string, iban: string | null = null)
  : SwiftCheck {
  const code = swiftClean(text);
  if (code === "") return { code, problems: ["empty"] };
  if (code.length !== 8 && code.length !== 11) {
    return { code, problems: ["length"] };
  }
  const problems: SwiftProblem[] = [];
  if (!/^[A-Z]{4}$/.test(code.slice(0, 4))) problems.push("bank");
  if (!/^[A-Z]{2}$/.test(code.slice(4, 6))) problems.push("country");
  if (!/^[A-Z0-9]{2}$/.test(code.slice(6, 8))) problems.push("location");
  if (code.length === 11 && !/^[A-Z0-9]{3}$/.test(code.slice(8))) {
    problems.push("branch");
  }
  const country = ibanCountry(iban);
  if (problems.length === 0 && country !== null &&
    country !== code.slice(4, 6)) problems.push("country-differs");
  return { code, problems };
}
