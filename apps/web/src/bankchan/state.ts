import { layoutOf } from "@payroll/engine";
import type { GrantId } from "../nav/seats";
import type { PayablesSlice } from "../payables/model";
import { stoppedBy } from "../payables/state";
import { batchOf, world } from "../payables/world";
import { demoRefOf } from "../payrun/flow/demo";
import { batchSent, cleanRule, type ChanRule } from "./match";

/**
 * Supplier payment batches sent over the bank channel (the Demo
 * channel in the demo). One send per batch, never taken back (LEDGER
 * 24az): a change after the send is a new batch. The result lines are
 * not stored: they follow from the batch, the layout and the stored
 * rule, so a reload reads the same answer. The salary file's send is
 * the pay run's own (runFlow, rf-submit and rf-result), not here.
 */
export interface Stamp { by: string; on: string }

export interface ChanSend extends Stamp {
  /** The payment batch's id ("batch-s2"). */
  batch: string;
  layout: string;
  rule: ChanRule;
  /** The demo's reference, made from the batch and layout. */
  ref: string;
  /** Who read the result lines, and when; null until read. */
  read: Stamp | null;
}

/** `direct` is the company setting "Direct bank payment": off by
 * default; when off the file download flow is what the company uses. */
export interface BankChanState { sends: ChanSend[]; direct?: boolean }

export interface BankChanSlice { bankChan: BankChanState }

export const BANKCHAN_INITIAL: BankChanState = { sends: [] };

export type BankChanAction =
  | { type: "bc-send"; batch: string; layout: string; rule: ChanRule;
    by: string; on: string }
  | { type: "bc-read"; batch: string; by: string; on: string }
  | { type: "bc-direct"; value: boolean; by: string; on: string };

export const BANKCHAN_TYPES = ["bc-send", "bc-read", "bc-direct"] as const;

/** Whether the company has "Direct bank payment" on (off by default). */
export const directOn = (c: BankChanState): boolean => c.direct === true;

type Host = BankChanSlice & PayablesSlice & { role: string;
  readOnly: boolean; seatGrants: readonly GrantId[] };

/** HR and the General Manager send and read; nobody read-only does. */
export const mayUse = (s: { role: string; readOnly: boolean }): boolean =>
  !s.readOnly && (s.role === "hr" || s.role === "gm");

export const sendOf = (s: BankChanState, batch: string):
  ChanSend | undefined => s.sends.find((x) => x.batch === batch);

export function reduceBankChan<S extends Host>(s: S, a: BankChanAction)
  : S {
  if (!mayUse(s)) return s;
  const c = s.bankChan;
  const set = (sends: ChanSend[]): S =>
    ({ ...s, bankChan: { ...c, sends } });
  switch (a.type) {
    case "bc-send": {
      const w = world(s.payables);
      const b = batchOf(w, a.batch);
      if (b === undefined || b.state !== "signed-off" ||
        stoppedBy(w, b) !== null || sendOf(c, a.batch) !== undefined ||
        layoutOf(a.layout) === undefined) return s;
      const sent = batchSent(w, b);
      if (sent.length === 0 || sent.some((l) => l.account === "")) return s;
      return set([...c.sends, { batch: b.id, layout: a.layout,
        rule: cleanRule(a.rule, sent), ref: demoRefOf(`${b.ref}:${
          a.layout}`), by: a.by, on: a.on, read: null }]);
    }
    case "bc-direct":
      return { ...s, bankChan: { ...c, direct: a.value } };
    case "bc-read": {
      const x = sendOf(c, a.batch);
      if (x === undefined || x.read !== null) return s;
      return set(c.sends.map((y) => y === x ? { ...y, read: { by: a.by,
        on: a.on } } : y));
    }
  }
}
