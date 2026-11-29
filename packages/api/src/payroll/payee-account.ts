import { ibanChecksumOk, strictLayout } from "@payroll/wps";

/**
 * Pure rules for the payment account of a person on an approved run
 * (LEDGER 24ac). No database, clock or randomness; nothing here prints an
 * account.
 */
export interface Account {
  routingCode: string;
  iban: string;
}

/** The shape of a snapshot employee, as far as these rules need it. */
export interface Payee {
  employeeId: string;
  bank: Account | null;
}

/** The account as a plain pair, whatever else the row carries. */
export function accountOf(p: Pick<Payee, "bank">): Account | null {
  const a = p.bank;
  return a === null ? null : { routingCode: a.routingCode, iban: a.iban };
}

/**
 * True when the account would stop a file: the length and the mod 97
 * check, the two things the strict layout turns into errors on the
 * account field. A test pins this against the file validator.
 */
export const ibanStopsFile = (iban: string): boolean =>
  iban.length !== strictLayout.accountLength || !ibanChecksumOk(iban);

/** People with an account that stops a file (no account is not counted). */
export const payeesWithInvalidIban = (payees: readonly Payee[]): number =>
  payees.filter((p) => {
    const a = accountOf(p);
    return a !== null && ibanStopsFile(a.iban);
  }).length;

/** A payee with no usable account: none stored, or one that fails. */
function blocked(p: Payee): boolean {
  const a = accountOf(p);
  return a === null || ibanStopsFile(a.iban);
}

/**
 * The payees as the next file will see them: the approved details, with
 * each signed-off correction laid over them (a later one wins). The
 * input is not changed.
 */
export function withCorrections<T extends Payee>(payees: readonly T[],
  signedOff: ReadonlyMap<string, Account>): T[] {
  return payees.map((p) => {
    const fix = signedOff.get(p.employeeId);
    return fix === undefined ? p : { ...p, bank: { ...fix } };
  });
}

const same = (a: Account | null, b: Account | null): boolean =>
  a === b || (a !== null && b !== null && a.iban === b.iban &&
    a.routingCode === b.routingCode);

export interface Fixable {
  /** Blocked payees whose live detail is usable: what to ask for. */
  fixes: Map<string, Account>;
  /** Blocked payees with no usable live detail either. */
  stillBlocked: number;
}

/**
 * What a correction may change, and nothing wider: only a payee whose
 * effective detail is missing or fails the check, and only to a live
 * detail that passes it. A usable approved account is never replaced,
 * so a later edit cannot redirect pay that was approved as it stood.
 */
export function fixable(effective: readonly Payee[],
  live: ReadonlyMap<string, Account | null>): Fixable {
  const fixes = new Map<string, Account>();
  let stillBlocked = 0;
  for (const p of effective.filter(blocked)) {
    const now = live.get(p.employeeId) ?? null;
    if (now !== null && !ibanStopsFile(now.iban) &&
      !same(accountOf(p), now)) {
      fixes.set(p.employeeId, { routingCode: now.routingCode,
        iban: now.iban });
    } else stillBlocked += 1;
  }
  return { fixes, stillBlocked };
}

/** True when every sealed detail still equals the live one. */
export const stillMatches = (asked: ReadonlyMap<string, Account>,
  live: ReadonlyMap<string, Account | null>): boolean =>
  [...asked].every(([id, a]) => same(a, live.get(id) ?? null));
