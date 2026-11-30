import { whyNotLog, type EinvDraft, type EinvSlice } from "./model";

/**
 * The reducer for the e-invoicing log: only ever added to. An export
 * (or a check of a file against its checksum) is written down once,
 * whole. A refusal returns the state as it was, so no audit line is
 * written for it. Nothing here touches the invoices.
 */
export type EinvAction = { type: "einv-log"; entry: EinvDraft };

export const EINV_ACTIONS = ["einv-log"] as const;

export function reduceEinv<S extends EinvSlice>(s: S, a: EinvAction): S {
  if (whyNotLog(a.entry) !== null) return s;
  const { log, next } = s.einvoice;
  return { ...s, einvoice: { log: [...log,
    { ...a.entry, seq: next } as EinvSlice["einvoice"]["log"][number]],
  next: next + 1 } };
}
