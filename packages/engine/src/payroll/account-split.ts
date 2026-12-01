import { EngineError } from "../errors";
import { fils, mulDiv, type Fils } from "../money";

/**
 * Pay to several accounts (ROW 3): one person's net pay split across a
 * main account and one or more extra accounts. Each extra account takes
 * a fixed amount or a percent of the net; the main account takes the
 * rest. Pure fils arithmetic, no clock. The invariant is that the lines
 * sum to the net exactly: nothing is created or lost.
 *
 * This is NOT the selective payment split (payroll/split-payment.ts),
 * which holds part of the net back for a later run. Here every fils
 * goes to a named account now.
 */

/** Percent in basis points: 10000 is 100 percent. */
export const MAX_BASIS_POINTS = 10000n;

/** Enough for a sensible split; the screen offers no more than this. */
export const MAX_EXTRA_ACCOUNTS = 4;

export type AccountShare =
  | { readonly id: string; readonly kind: "fixed"; readonly amount: Fils }
  | { readonly id: string; readonly kind: "percent";
    readonly basisPoints: bigint };

export interface AccountLine {
  readonly id: string;
  readonly amount: Fils;
  /** True for the main account, which takes the rest of the net. */
  readonly main: boolean;
  /** The percent asked, in basis points, when the line was a percent. */
  readonly basisPoints: bigint | null;
}

const refuse = (code: string, msg: string,
  detail: Record<string, string> = {}): never => {
  throw new EngineError(code, msg, detail);
};

/**
 * Split a net amount. `extras` are the accounts other than the main one.
 * Refused (never clipped): a non-positive net, no extra account, more
 * than MAX_EXTRA_ACCOUNTS, a repeated account id, a fixed amount that is
 * not above nothing or is above the net, a percent outside 0 to 100, or
 * extras that together would leave the main account below nothing.
 */
export function splitAcrossAccounts(net: Fils, mainId: string,
  extras: readonly AccountShare[]): AccountLine[] {
  if (net <= 0n) {
    refuse("SPLIT_NO_NET", "There is no net pay to split",
      { net: String(net) });
  }
  if (extras.length === 0) {
    refuse("SPLIT_NO_EXTRA", "A split needs at least one extra account");
  }
  if (extras.length > MAX_EXTRA_ACCOUNTS) {
    refuse("SPLIT_TOO_MANY", "Too many extra accounts",
      { count: String(extras.length) });
  }
  const ids = new Set<string>([mainId]);
  let extraSum = 0n;
  let percentSum = 0n;
  const lines: AccountLine[] = [];
  for (const x of extras) {
    if (ids.has(x.id)) {
      refuse("SPLIT_DUPLICATE_ACCOUNT", "An account appears twice",
        { id: x.id });
    }
    ids.add(x.id);
    if (x.kind === "fixed") {
      if (x.amount <= 0n) {
        refuse("SPLIT_FIXED_NOT_POSITIVE",
          "A fixed amount must be more than nothing",
          { id: x.id, amount: String(x.amount) });
      }
      if (x.amount > net) {
        refuse("SPLIT_FIXED_OVER_NET",
          "A fixed amount cannot be more than the net pay",
          { id: x.id, amount: String(x.amount), net: String(net) });
      }
      extraSum += x.amount;
      lines.push({ id: x.id, amount: x.amount, main: false,
        basisPoints: null });
    } else {
      if (x.basisPoints <= 0n || x.basisPoints > MAX_BASIS_POINTS) {
        refuse("SPLIT_PERCENT_RANGE",
          "A percent must be above 0 and at most 100",
          { id: x.id, basisPoints: String(x.basisPoints) });
      }
      percentSum += x.basisPoints;
      const amount = mulDiv(net, x.basisPoints, MAX_BASIS_POINTS,
        "HALF_UP");
      extraSum += amount;
      lines.push({ id: x.id, amount, main: false,
        basisPoints: x.basisPoints });
    }
  }
  if (percentSum > MAX_BASIS_POINTS) {
    refuse("SPLIT_PERCENT_OVER_100",
      "The percents for the extra accounts add up to more than 100",
      { percent: String(percentSum) });
  }
  if (extraSum >= net) {
    refuse("SPLIT_OVER_NET",
      "The extra accounts take all of the net pay or more",
      { extra: String(extraSum), net: String(net) });
  }
  const main: AccountLine = { id: mainId, amount: fils(net - extraSum),
    main: true, basisPoints: null };
  return [main, ...lines];
}

/** Sum of the lines in fils. Equal to the net when split correctly. */
export const lineTotal = (lines: readonly AccountLine[]): Fils =>
  fils(lines.reduce((s, l) => s + l.amount, 0n));

/** Whether the lines add back to the net exactly. */
export function sumsToNet(net: Fils, lines: readonly AccountLine[]): boolean {
  return lineTotal(lines) === net;
}

/* ---- Account validation: UAE IBAN and the holder and bank names ---- */

/** A UAE IBAN is 23 characters: AE, two check digits, 19 digits. */
export const UAE_IBAN_LENGTH = 23;

export type AccountProblem =
  | "IBAN_LENGTH" | "IBAN_COUNTRY" | "IBAN_FORMAT" | "IBAN_CHECKSUM"
  | "HOLDER_REQUIRED" | "BANK_REQUIRED";

/**
 * ISO 13616 mod-97: move the first four characters to the end, turn
 * letters into two-digit numbers (A=10 .. Z=35), and the remainder by 97
 * must be 1. Returns false for anything malformed, never throws.
 */
export function ibanMod97Ok(iban: string): boolean {
  const moved = iban.slice(4) + iban.slice(0, 4);
  let rem = 0;
  for (const ch of moved) {
    const code = ch.charCodeAt(0);
    if (code >= 65 && code <= 90) {
      rem = (rem * 100 + (code - 55)) % 97;
    } else if (code >= 48 && code <= 57) {
      rem = (rem * 10 + (code - 48)) % 97;
    } else {
      return false;
    }
  }
  return rem === 1;
}

/** Problems with a UAE IBAN, empty when it is valid. Uppercase only. */
export function uaeIbanProblems(iban: string): AccountProblem[] {
  if (iban.length !== UAE_IBAN_LENGTH) return ["IBAN_LENGTH"];
  if (!iban.startsWith("AE")) return ["IBAN_COUNTRY"];
  if (!/^AE[0-9]{2}[0-9]{19}$/.test(iban)) return ["IBAN_FORMAT"];
  return ibanMod97Ok(iban) ? [] : ["IBAN_CHECKSUM"];
}

export interface AccountDetails {
  readonly iban: string;
  readonly holderName: string;
  readonly bankName: string;
}

/** Problems with one account's details. Empty when it can be used. */
export function accountProblems(a: AccountDetails): AccountProblem[] {
  const out: AccountProblem[] = [...uaeIbanProblems(a.iban)];
  if (a.holderName.trim() === "") out.push("HOLDER_REQUIRED");
  if (a.bankName.trim() === "") out.push("BANK_REQUIRED");
  return out;
}
