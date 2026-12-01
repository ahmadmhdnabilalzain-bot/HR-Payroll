import {
  accountProblems,
  EngineError,
  MAX_EXTRA_ACCOUNTS,
  splitAcrossAccounts,
  type AccountLine,
  type AccountProblem,
  type AccountShare,
  type Fils,
} from "@payroll/engine";

/**
 * Pay to several accounts (ROW 3): pure rules, no clock and no state.
 * The demo clock is passed in as the current pay month (YYYY-MM).
 *
 * This is not selective payment (payfx/selpay.ts), which holds part of
 * the net back for a later run, nor the post-salary remittance in
 * desk/remit. Here each fils of net goes to a named account in the
 * pay month the split takes effect.
 */

/** OFF by default: when the company setting is off nothing changes. */
export const SETTING_DEFAULT = false;

export type Share =
  | { readonly kind: "fixed"; readonly amount: Fils }
  | { readonly kind: "percent"; readonly basisPoints: bigint };

export interface BankAccount {
  readonly id: string;
  readonly label: string;
  readonly holderName: string;
  readonly bankName: string;
  readonly iban: string;
  /** Nine digits, as the salary file's routing code. */
  readonly routingCode: string;
}

export interface ExtraAccount extends BankAccount {
  readonly share: Share;
}

export interface SplitInput {
  readonly main: BankAccount;
  readonly extras: readonly ExtraAccount[];
  readonly reason: string;
}

export interface Problem {
  /** The account id, or "split" for a fault in the whole request. */
  readonly at: string;
  readonly code: AccountProblem | "ROUTING_REQUIRED" | "IBAN_DUPLICATE" |
    "SPLIT_NO_EXTRA" | "SPLIT_TOO_MANY" | "SPLIT_REFUSED";
}

const ROUTING = /^[0-9]{9}$/;
const MONTH = /^[0-9]{4}-(0[1-9]|1[0-2])$/;

const toShare = (x: ExtraAccount): AccountShare => x.share.kind === "fixed"
  ? { id: x.id, kind: "fixed", amount: x.share.amount }
  : { id: x.id, kind: "percent", basisPoints: x.share.basisPoints };

/**
 * Every problem with a split request against the current net, in order.
 * Empty when the request can be saved and signed off. Never throws.
 */
export function splitProblems(input: SplitInput, net: Fils): Problem[] {
  const out: Problem[] = [];
  const all = [input.main, ...input.extras];
  if (input.extras.length === 0) out.push({ at: "split",
    code: "SPLIT_NO_EXTRA" });
  if (input.extras.length > MAX_EXTRA_ACCOUNTS) {
    out.push({ at: "split", code: "SPLIT_TOO_MANY" });
  }
  const ibans = new Set<string>();
  for (const a of all) {
    for (const code of accountProblems(a)) out.push({ at: a.id, code });
    if (!ROUTING.test(a.routingCode)) {
      out.push({ at: a.id, code: "ROUTING_REQUIRED" });
    }
    if (ibans.has(a.iban)) out.push({ at: a.id, code: "IBAN_DUPLICATE" });
    ibans.add(a.iban);
  }
  if (out.length > 0) return out;
  try {
    splitAcrossAccounts(net, input.main.id, input.extras.map(toShare));
  } catch (e) {
    if (e instanceof EngineError) {
      out.push({ at: "split", code: "SPLIT_REFUSED" });
    } else {
      throw e;
    }
  }
  return out;
}

/** The lines the split makes from this net, or the refusal code. */
export function splitLines(input: SplitInput, net: Fils)
  : { ok: true; lines: AccountLine[] } | { ok: false; code: string } {
  try {
    return { ok: true, lines: splitAcrossAccounts(net, input.main.id,
      input.extras.map(toShare)) };
  } catch (e) {
    if (e instanceof EngineError) return { ok: false, code: e.code };
    throw e;
  }
}

/** A pay month chosen by HR: YYYY-MM and not before the current one. */
export function effectiveMonthOk(month: string, current: string): boolean {
  return MONTH.test(month) && month >= current;
}

/** The last four characters of an IBAN, for showing an account. */
export const last4 = (iban: string): string => iban.slice(-4);
