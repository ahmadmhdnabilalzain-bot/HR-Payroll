import type { Role } from "../demo/state";
import type { FinSwitchSlice } from "../finswitch/state";
import { resend, retry } from "./provider";
import { invoiceNumbered } from "./sample";
import {
  connectorOf,
  storeFrom,
  type EinvxEvent,
  type EinvxKept,
} from "./outbox";

/**
 * The e-invoicing exchange's slice. Only HR and the General manager
 * change it. The switch is the finance switch (`finOn.einvx`): while it
 * is off the provider refuses everything, so nothing changes.
 */
export interface EinvxSlice extends EinvxKept {}

/** Who asked, their role, and the demo's date (ISO). */
interface Who {
  by: string;
  role: Role;
  at: string;
}

export type EinvxAction =
  | ({ type: "einvx-send"; number: string } & Who)
  | ({ type: "einvx-resend"; number: string } & Who)
  | ({ type: "einvx-recheck"; ref: string } & Who);

export const EINVX_INITIAL: EinvxSlice = {
  einvxSent: {},
  einvxRefs: {},
  einvxSeq: 0,
  einvxLog: [],
};

/**
 * One change to the exchange. A role other than HR or the General
 * manager, or a switch that is off, leaves the state as it was and
 * returns the same object (so no audit line is written). Otherwise the
 * provider runs, and only the new log events are added, each with who
 * asked for it. The old log is never edited.
 */
export function reduceEinvx<S extends EinvxSlice & FinSwitchSlice>(s: S,
  a: EinvxAction): S {
  if (a.role !== "hr" && a.role !== "gm") return s;
  const store = storeFrom(s, s.finOn.einvx);
  const before = store.log.length;
  const seq = store.seq;
  const p = connectorOf(store);
  if (a.type === "einvx-recheck") {
    retry(store, a.ref, a.at);
  } else {
    const inv = invoiceNumbered(a.number);
    if (inv === undefined) return s;
    const env = { invoice: inv, at: a.at };
    if (a.type === "einvx-send") p.send(env);
    else resend(store, env);
  }
  if (store.log.length === before && store.seq === seq) return s;
  const added: EinvxEvent[] = store.log.slice(before).map((e) =>
    Object.freeze({ ...e, by: a.by }));
  return { ...s, einvxSent: Object.fromEntries(store.sent),
    einvxRefs: Object.fromEntries(store.refs), einvxSeq: store.seq,
    einvxLog: Object.freeze([...s.einvxLog, ...added]) };
}
