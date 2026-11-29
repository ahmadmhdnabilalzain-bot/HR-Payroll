import {
  EXPENSE_MAP_DEFS,
  FALLBACK_ACCOUNT,
  mapKey,
  type ExpenseMapEntry,
  type MapField,
} from "@payroll/engine";
import { ACCOUNTS, type LedgerAccount } from "./accounts";
import type { MapChange } from "./mapLog";

/** The fallback is a pseudo category with one key. */
export const FALLBACK = "fallback";

/** The values on the change form, one set per category. */
export interface MapForm {
  account: string;
  vat: string;
  receipt: boolean;
  route: string;
}

/** The accounts a claim may post to: open, expense, not pay. */
export const MAP_ACCOUNTS: readonly LedgerAccount[] = ACCOUNTS.filter((a) =>
  a.type === "expense" && a.cls === "normal" && a.profile === undefined);

export const formOf = (e: ExpenseMapEntry): MapForm => ({
  account: e.account, vat: e.vat, receipt: e.receipt, route: e.route });

/**
 * The changes a form makes against what is in force. A value that goes
 * back to the shipped one becomes `to: null` (the override is removed);
 * a value that does not move is left out. A rated kind (mileage, per
 * diem) never changes its VAT or its receipt here: the contract fixes
 * them.
 */
export function formChanges(code: string, f: MapForm,
  now: ExpenseMapEntry): MapChange[] {
  if (code === FALLBACK) {
    return f.account === now.account ? [] : [{ key: mapKey(code,
      "fallback"), to: f.account === FALLBACK_ACCOUNT ? null
      : f.account }];
  }
  const def = EXPENSE_MAP_DEFS.find((d) => d.code === code);
  const out: MapChange[] = [];
  const put = (field: MapField, was: string | boolean,
    next: string | boolean, shipped: string | boolean | undefined) => {
    if (was === next) return;
    out.push({ key: mapKey(code, field),
      to: shipped !== undefined && shipped === next ? null : next });
  };
  put("account", now.account, f.account, def?.account);
  if (now.kind === "receipt") {
    put("vat", now.vat, f.vat, def?.vat ?? "UND");
    put("receipt", now.receipt, f.receipt, def?.receipt ?? true);
  }
  put("route", now.route, f.route, def?.route ?? "claim");
  return out;
}
