import { isValidIsoDate } from "@payroll/engine";
import type { LedgerEvent } from "../ledger/state";
import { whyNotPlace } from "../ledger/state";
import type { Seat } from "./access";
import type { MfgSlice, MfgState } from "./model";

/** The state a manufacturing reducer reads: the slice, the seat and the
 * ledger's log (for the period lock). */
export type Host = MfgSlice & { role: Seat["role"]; readOnly: boolean;
  ledgerLog: readonly LedgerEvent[] };

/* eslint-disable no-control-regex */
const CLEAN = /[\u0000-\u001f\u007f‪-‮⁦-⁩]/g;
/** Text from a person: control and direction characters out, trimmed. */
export const clean = (t: string, max: number): string =>
  t.replace(CLEAN, " ").trim().slice(0, max);

/** Why a dated step is refused: a bad day, or a month the books have
 * closed or not opened. null when the day is fine. */
export function whyDate(log: readonly LedgerEvent[], date: string)
  : string | null {
  if (!isValidIsoDate(date)) return "bad-date";
  return whyNotPlace(log, date);
}

export const put = <S extends Host>(s: S, next: Partial<MfgState>): S =>
  ({ ...s, mfg: { ...s.mfg, ...next } });

/** Code like "TMB-OAK": capitals, digits and hyphens, 2 to 20. */
export const CODE = /^[A-Z0-9][A-Z0-9-]{1,19}$/;

export const id2 = (prefix: string, n: number): string => `${prefix}-${n}`;
