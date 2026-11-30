import type { GrantId } from "../nav/seats";
import type { Seat } from "./access";
import type { PurchaseSlice, PurchaseState } from "./model";

/** The state a purchase reducer reads: the slice and the seat. */
export type Host = PurchaseSlice & { role: Seat["role"];
  seatGrants: readonly GrantId[]; readOnly: boolean };

/* eslint-disable no-control-regex */
const CLEAN = /[\u0000-\u001f\u007f‪-‮⁦-⁩]/g;
/** Text from a person: control and direction characters out, trimmed. */
export const clean = (t: string, max: number): string =>
  t.replace(CLEAN, " ").trim().slice(0, max);

/** A reason of at least three characters once cleaned. */
export const reasonOk = (r: string): boolean => clean(r, 300).length >= 3;

export const swap = <T extends { id: string }>(xs: T[], id: string,
  f: (x: T) => T): T[] => xs.map((x) => x.id === id ? f(x) : x);

/** The next four-digit number: ("REQ", 7) is "REQ-0007". */
export const numberOf = (prefix: string, n: number): string =>
  `${prefix}-${String(n).padStart(4, "0")}`;

export const MAX_LINES = 100;

/** Put a changed slice back into the host state. */
export const withPurchase = <S extends Host>(s: S,
  next: Partial<PurchaseState>): S =>
  ({ ...s, purchase: { ...s.purchase, ...next } });
