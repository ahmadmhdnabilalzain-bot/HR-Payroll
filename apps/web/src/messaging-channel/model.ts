import {
  DEFAULT_MESSAGING,
  NOTICE_KINDS,
  phoneLast4,
  type DeliveryReason,
  type DeliveryState,
  type MessageKind,
  type MessagingSetting,
  type NoticeKind,
} from "@payroll/engine";

/**
 * The messaging channel's own log (LEDGER 24cw). It holds the setting,
 * each person's consent and every delivery, and nothing else. It is
 * only ever added to: a change of mind is a new line. Nothing here is
 * an amount, a password or a payslip: a delivery is its kind, its
 * reference, who it was for and where it stands.
 */
interface Base {
  seq: number;
  /** The person's employee id. */
  by: string;
  /** The demo clock, ISO with the time. */
  on: string;
}

/** The consent text a person agrees to; a new text is a new version. */
export const CONSENT_VERSION = "msg-consent-1";

export type MsgEvent = Base & (
  | { kind: "setting"; setting: MessagingSetting }
  | { kind: "optin"; employee: string; phone: string }
  | { kind: "confirm"; employee: string; version: string }
  | { kind: "optout"; employee: string }
  | { kind: "send"; employee: string; mkind: MessageKind; ref: string;
    to: string; params: Record<string, string>; asked: boolean }
  | { kind: "settle"; results: SettleResult[] });

export interface SettleResult {
  ref: string;
  state: DeliveryState;
  reason: DeliveryReason;
}

type Drop<E> = E extends MsgEvent ? Omit<E, "seq"> : never;
/** An event as the reducer takes it: who and when named, no seq yet. */
export type MsgDraftEvent = Drop<MsgEvent>;
type Bare<E> = E extends MsgEvent ? Omit<E, keyof Base> : never;
/** An event as a screen makes it: who and when are filled in. */
export type MsgStep = Bare<MsgEvent>;

export interface MsgSlice {
  msgLog: MsgEvent[];
  nextMsg: number;
}

export const MSG_INITIAL: MsgSlice = { msgLog: [], nextMsg: 1 };

export type Sent = Extract<MsgEvent, { kind: "send" }>;

// ---- what the log says ------------------------------------------------

export const settingOf = (log: readonly MsgEvent[]): MessagingSetting => {
  let s = DEFAULT_MESSAGING;
  for (const e of log) if (e.kind === "setting") s = e.setting;
  return s;
};

export type ConsentState = "none" | "pending" | "on" | "off";

export interface Consent {
  employee: string;
  state: ConsentState;
  phone: string;
  /** When the state last changed (the demo clock). */
  since: string;
  version: string;
}

const NONE = (employee: string): Consent => ({ employee, state: "none",
  phone: "", since: "", version: "" });

/** One person's consent record, from the log. */
export function consentOf(log: readonly MsgEvent[], employee: string)
  : Consent {
  let c = NONE(employee);
  for (const e of log) {
    if (e.kind === "optin" && e.employee === employee) {
      c = { employee, state: "pending", phone: e.phone, since: e.on,
        version: "" };
    } else if (e.kind === "confirm" && e.employee === employee) {
      c = { ...c, state: "on", since: e.on, version: e.version };
    } else if (e.kind === "optout" && e.employee === employee) {
      c = { ...c, state: "off", since: e.on };
    }
  }
  return c;
}

/** Everyone who ever started, with where they stand, oldest first. */
export function consents(log: readonly MsgEvent[]): Consent[] {
  const ids: string[] = [];
  for (const e of log) {
    if ((e.kind === "optin") && !ids.includes(e.employee)) {
      ids.push(e.employee);
    }
  }
  return ids.map((id) => consentOf(log, id));
}

export const optedIn = (log: readonly MsgEvent[]): Consent[] =>
  consents(log).filter((c) => c.state === "on");

export const sentOf = (log: readonly MsgEvent[]): Sent[] =>
  log.filter((e): e is Sent => e.kind === "send");

export interface Delivery {
  sent: Sent;
  state: DeliveryState;
  reason: DeliveryReason;
  /** When it last changed (the demo clock). */
  at: string;
}

/** Each delivery with where it stands: queued until a status is read. */
export function deliveries(log: readonly MsgEvent[]): Delivery[] {
  const out = new Map<string, Delivery>();
  for (const e of log) {
    if (e.kind === "send") {
      out.set(e.ref, { sent: e, state: "queued", reason: "", at: e.on });
    } else if (e.kind === "settle") {
      for (const r of e.results) {
        const d = out.get(r.ref);
        if (d !== undefined) out.set(r.ref, { ...d, state: r.state,
          reason: r.reason, at: e.on });
      }
    }
  }
  return [...out.values()];
}

export const queuedOf = (log: readonly MsgEvent[]): Sent[] =>
  deliveries(log).filter((d) => d.state === "queued").map((d) => d.sent);

export const noticeOn = (s: MessagingSetting, k: NoticeKind): boolean =>
  s.notices[k] === true;

export const isNotice = (k: MessageKind): k is NoticeKind =>
  (NOTICE_KINDS as readonly string[]).includes(k);

export { phoneLast4 };
