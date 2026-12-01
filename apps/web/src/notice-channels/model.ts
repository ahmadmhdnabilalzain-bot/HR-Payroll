import {
  NC_CONSENT_VERSION,
  NC_DEFAULT_SETTING,
  addressTail,
  isDue,
  statusOf,
  type NcChannelId,
  type NcCode,
  type NcConsentState,
  type NcDeliveryState,
  type NcKind,
  type NcQuiet,
  type NcReason,
  type NcReplyStep,
  type NcSetting,
} from "@payroll/engine";
import type { LeaveAdvSlice } from "../leaveadv/model";
import type { FeatureSwitchSlice } from "../feature-switch/state";
import type { Seat } from "../signoff/chain";

/**
 * The notice channels' own log (append only). It holds the company's
 * routes and quiet hours, each person's consent per connector, their own
 * quiet hours, every notice with where it stands, and each reply. The
 * company switch is NOT here: it is the shared feature switch. Nothing
 * here is an amount, a payslip, a password or a full phone number: a
 * notice is its kind, its reference, who it was for (last four digits)
 * and its state.
 */

interface Base {
  seq: number;
  /** Who acted (an employee id). */
  by: string;
  /** The demo clock, ISO. */
  on: string;
}

/** The company's routes and quiet hours (its switch is the feature's). */
export type NcRouting = Omit<NcSetting, "on">;

export type NcEvent = Base & (
  | { kind: "setting"; setting: NcRouting }
  | { kind: "optin"; employee: string; channel: NcChannelId;
    address: string }
  | { kind: "confirm"; employee: string; channel: NcChannelId;
    version: string; typed: string }
  | { kind: "optout"; employee: string; channel: NcChannelId }
  | { kind: "quiet"; employee: string; window: NcQuiet | null }
  | { kind: "send"; employee: string; channel: NcChannelId; mkind: NcKind;
    /** Made by the reducer from the delivery number. */
    ref: string;
    /** The person's address on that connector, as they gave it. */
    to: string;
    params: Readonly<Record<string, string>>;
    /** The held-until stamp (UAE time), or null when sent now. */
    held: string | null;
    /** A leave advance id, for a sign-off request or reminder. */
    subject: string | null;
    /** The seat the person sits in for that step, for sign-off kinds. */
    seat: Seat | null }
  | { kind: "reply"; employee: string; channel: NcChannelId;
    /** The first characters of the reply, as typed. */
    text: string;
    step: NcReplyStep | null;
    subject: string | null;
    /** The sign-off request this answers, or "". */
    ref: string;
    /** Null when the reply was taken; else why it was refused. */
    code: NcCode | null }
  | { kind: "settle"; results: NcSettleResult[] });

export interface NcSettleResult {
  ref: string;
  state: "delivered" | "failed";
  reason: NcReason;
}

type Drop<E> = E extends NcEvent ? Omit<E, "seq"> : never;
/** An event as the reducer takes it: who and when named, no seq yet. */
export type NcDraft = Drop<NcEvent>;
type Bare<E> = E extends NcEvent ? Omit<E, keyof Base> : never;
/** An event as a screen makes it: who and when are filled in. */
export type NcStep = Bare<NcEvent>;

export interface NcSlice {
  noticeChannels: { log: NcEvent[]; nextSeq: number };
}

export type NcSend = Extract<NcEvent, { kind: "send" }>;

/** The session fields the rules read (the store carries them). */
export type NcHost = NcSlice & LeaveAdvSlice &
  Pick<FeatureSwitchSlice, "featureOn"> & { role: string;
  readOnly: boolean };

// ---- what the log says ----------------------------------------------

/** The company's switch: the shared feature switch, read from the store. */
export const companyOn = (s: Pick<NcHost, "featureOn">): boolean =>
  s.featureOn["notice-channels"];

/** The company's routes and quiet hours from the log, or the defaults. */
export const settingOf = (log: readonly NcEvent[]): NcRouting => {
  let s: NcRouting = { routes: NC_DEFAULT_SETTING.routes,
    quiet: NC_DEFAULT_SETTING.quiet };
  for (const e of log) if (e.kind === "setting") s = e.setting;
  return s;
};

/** One person's own quiet window, or null for the company's. */
export function windowOf(log: readonly NcEvent[], employee: string)
  : NcQuiet | null {
  let w: NcQuiet | null = null;
  for (const e of log) {
    if (e.kind === "quiet" && e.employee === employee) w = e.window;
  }
  return w;
}

export interface NcConsent {
  employee: string;
  channel: NcChannelId;
  state: NcConsentState;
  address: string;
  /** When the state last changed (the demo clock). */
  since: string;
  version: string;
}

/** One person's consent on one connector, from the log. */
export function consentOf(log: readonly NcEvent[], employee: string,
  channel: NcChannelId): NcConsent {
  let c: NcConsent = { employee, channel, state: "none", address: "",
    since: "", version: "" };
  for (const e of log) {
    if (!("employee" in e) || e.employee !== employee) continue;
    if (!("channel" in e) || e.channel !== channel) continue;
    if (e.kind === "optin") {
      c = { ...c, state: "pending", address: e.address, since: e.on };
    } else if (e.kind === "confirm") {
      c = { ...c, state: "on", since: e.on, version: e.version };
    } else if (e.kind === "optout") {
      c = { ...c, state: "off", since: e.on };
    }
  }
  return c;
}

/** Every person and connector that ever started, oldest first. */
export function consents(log: readonly NcEvent[]): NcConsent[] {
  const keys: { employee: string; channel: NcChannelId }[] = [];
  for (const e of log) {
    if (e.kind !== "optin") continue;
    if (!keys.some((k) => k.employee === e.employee &&
      k.channel === e.channel)) keys.push({ employee: e.employee,
      channel: e.channel });
  }
  return keys.map((k) => consentOf(log, k.employee, k.channel));
}

/** Who is on a connector now, and so may be sent a notice there. */
export const onOn = (log: readonly NcEvent[], channel: NcChannelId)
  : NcConsent[] => consents(log).filter((c) => c.channel === channel &&
  c.state === "on");

export interface NcDelivery {
  ev: NcSend;
  state: NcDeliveryState;
  reason: NcReason;
  /** The held-until stamp while held, else null. */
  until: string | null;
  /** When it last changed (the demo clock). */
  at: string;
}

/** Each notice with where it stands: queued until a status is read. */
export function deliveries(log: readonly NcEvent[]): NcDelivery[] {
  const out = new Map<string, NcDelivery>();
  for (const e of log) {
    if (e.kind === "send") {
      out.set(e.ref, { ev: e, state: e.held === null ? "queued" : "held",
        reason: "", until: e.held, at: e.on });
    } else if (e.kind === "settle") {
      for (const r of e.results) {
        const d = out.get(r.ref);
        if (d !== undefined) out.set(r.ref, { ...d, state: r.state,
          reason: r.reason, until: null, at: e.on });
      }
    }
  }
  return [...out.values()];
}

/** The references a status read would settle now: queued, or held and
 * due by the demo clock. */
export function dueOf(log: readonly NcEvent[], now: string): NcDelivery[] {
  return deliveries(log).filter((d) => d.state === "queued" ||
    (d.state === "held" && d.until !== null && isDue(d.until, now)));
}

/** The status the Demo connector gives a notice when it is read. */
export const statusNow = (d: NcDelivery) =>
  statusOf(d.ev.ref, addressTail(d.ev.to));

/** The latest sign-off request sent to this person on this connector. */
export function latestRequest(log: readonly NcEvent[], employee: string,
  channel: NcChannelId): NcSend | undefined {
  let out: NcSend | undefined;
  for (const e of log) {
    if (e.kind === "send" && e.employee === employee &&
      e.channel === channel && (e.mkind === "signoff-request" ||
      e.mkind === "signoff-reminder")) out = e;
  }
  return out;
}
