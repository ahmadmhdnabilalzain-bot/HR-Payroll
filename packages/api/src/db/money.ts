import { MONEY_MAX_FILS } from "@payroll/contract";
import { parseAed, type Fils } from "@payroll/engine";
import { CodedError } from "../coded-error";

export { parseAed };


/** Fils to the wire string "4000.00". The only way out of `Fils`. */
export function toMoney(f: Fils): string {
  if (f < 0n) {
    throw new CodedError("NEGATIVE_AMOUNT", "amount below zero");
  }
  if (f > MONEY_MAX_FILS) {
    throw new CodedError("AMOUNT_TOO_LARGE", "amount above the wire cap");
  }
  const frac = (f % 100n).toString().padStart(2, "0");
  return `${f / 100n}.${frac}`;
}

/** Signed fils to "-12.00" (zero is "0.00"); the wire cap applies. */
export function toSignedMoney(f: Fils): string {
  const abs = f < 0n ? -f : f;
  const text = toMoney(abs as Fils);
  return f < 0n ? `-${text}` : text;
}
