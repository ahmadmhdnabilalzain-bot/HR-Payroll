/**
 * Ledger reports, pure part (spec 3.13, slice D): the shapes the SQL
 * hands over and the rules that turn sums into report rows. No db,
 * clock, env or crypto.
 *
 * Masking rule (spec 3.9, as A1b's journal list does it): a reader
 * without `view-pay-cost` gets no amount that depends on a journal
 * holding a pay-confidential line. SQL counts such lines per account
 * (`maskedBefore`, `maskedIn`); a figure built from any of them is
 * `null`, and so is every total, subtotal and result that contains
 * one. Debits equal credits inside a journal, so a visible line of a
 * hidden journal would give the hidden figure away: the whole journal
 * counts as hidden.
 */
export const REPORT_ACCOUNT_TYPES = ["asset", "liability", "equity",
  "income", "expense"] as const;
export type ReportAccountType = (typeof REPORT_ACCOUNT_TYPES)[number];

export type ReportAccountClass = "normal" | "pay-confidential" | "tax" |
  "clearing";

/** An amount in fils, or `null` when the reader may not see it. */
export type Amount = bigint | null;

export interface AccountFact {
  code: string;
  name: string;
  nameAr: string;
  type: ReportAccountType;
  accountClass: ReportAccountClass;
  normalSide: "debit" | "credit";
  contra: boolean;
  wrongSide: "show" | "block-close";
}

/**
 * One account's sums over a report window, raw as the database holds
 * them (they never leave the service; the builders null them first).
 * The opening is everything before the window, the movement is the
 * window itself.
 */
export interface AccountSums {
  code: string;
  openingDebit: bigint;
  openingCredit: bigint;
  debit: bigint;
  credit: bigint;
  /** Lines before the window that sit in a hidden journal. */
  maskedBefore: number;
  /** Lines inside the window that sit in a hidden journal. */
  maskedIn: number;
}

/** One line of a report; an account, or the one staff-cost row. */
export interface AccountLabel {
  /** `null` is the staff-cost row a reader without the grant sees. */
  accountCode: string | null;
  name: string;
  nameAr: string;
  type: ReportAccountType | null;
  accountClass: ReportAccountClass;
  masked: boolean;
}

/**
 * The single row that stands for every pay-confidential account when
 * the reader lacks the grant (spec 3.9: "one staff cost row"). Its
 * amounts are null. The Arabic text is a draft; nobody has reviewed it.
 */
export const STAFF_COST_LABEL: Omit<AccountLabel, "masked"> = {
  accountCode: null, name: "Staff cost", nameAr: "تكلفة الموظفين",
  type: null, accountClass: "pay-confidential",
};

/** The sum, or null when any part is hidden. Empty: zero. */
export function sumOrNull(list: readonly Amount[]): Amount {
  let total = 0n;
  for (const v of list) {
    if (v === null) return null;
    total += v;
  }
  return total;
}

/** `a + b`, null when either is hidden. */
export const addOrNull = (a: Amount, b: Amount): Amount =>
  a === null || b === null ? null : a + b;

/** The balance on the account's natural side (debit minus credit). */
export const netOf = (debit: bigint, credit: bigint): bigint =>
  debit - credit;

/**
 * Natural sign: an asset or expense is shown as debit minus credit, a
 * liability, equity or income as credit minus debit. A contra account
 * therefore shows as a negative amount inside its section.
 */
export function natural(type: ReportAccountType, net: bigint): bigint {
  return type === "asset" || type === "expense" ? net : -net;
}

/** True when a balance sits on the side opposite the account's own. */
export function onWrongSide(f: AccountFact, net: bigint): boolean {
  return f.normalSide === "debit" ? net < 0n : net > 0n;
}

/** Debits equal credits over every line the sums cover. */
export function sumsBalance(sums: readonly AccountSums[]): boolean {
  let d = 0n;
  let c = 0n;
  for (const s of sums) {
    d += s.openingDebit + s.debit;
    c += s.openingCredit + s.credit;
  }
  return d === c;
}
