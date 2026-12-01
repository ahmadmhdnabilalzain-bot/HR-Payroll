import {
  NC_KINDS,
  NC_SIGNOFF_KINDS,
  acceptsKind,
  parseReply,
  prepareNotice,
  validQuiet,
  whyNotConfirm,
  whyNotOptin,
  whyNotOptout,
  whyNotRoute,
  heldUntil,
  NC_CONSENT_VERSION,
  type NcChannelId,
  type NcCode,
  type NcReplyStep,
} from "@payroll/engine";
import type { GrantId } from "../nav/seats";
import { reduceLeaveAdv, type LeaveAdvAction } from "../leaveadv/state";
import { stateOf, type LeaveAdvance } from "../leaveadv/model";
import {
  nextStep,
  whyNotSign,
  type ChainWhy,
  type Seat,
} from "../signoff/chain";
import {
  companyOn,
  consentOf,
  dueOf,
  latestRequest,
  settingOf,
  windowOf,
  type NcDraft,
  type NcHost,
} from "./model";

/**
 * The rules, as plain functions: why a step may not be added, or null
 * when it may. A refused step is logged (for replies) or leaves the state
 * as it was (for everything else). Sign-off rules are the chain's own:
 * the same whyNotSign and the same leave advance reducer the on-screen
 * sign-off uses. Codes are stable; words live in the i18n catalogue.
 */

const CHAIN_CODE: Readonly<Record<ChainWhy, NcCode>> = {
  "not-next": "NC_NOT_NEXT", "wrong-seat": "NC_WRONG_SEAT",
  "same-person": "NC_SAME_PERSON", done: "NC_NOT_WAITING",
  "not-yours": "NC_NOT_YOURS", "not-latest": "NC_NOT_NEXT",
  locked: "NC_NOT_WAITING", "nothing-to-take-back": "NC_NOT_WAITING",
};

/** The session a seat's holder is signed in with, for the reducer. */
export function sessionOfSeat(seat: Seat): { role: string;
  seatGrants: GrantId[] } {
  if (seat === "hr") return { role: "hr", seatGrants: [] };
  if (seat === "gm") return { role: "gm", seatGrants: [] };
  return { role: "employee", seatGrants: ["finance_officer"] };
}

/** Why a notice asking for `employee`'s sign-off may go, or null. */
export function whyNotRequest(s: NcHost, id: string, employee: string,
  seat: Seat | null): NcCode | null {
  const item = s.leaveAdv.items.find((x) => x.id === id);
  if (item === undefined) return "NC_NO_REQUEST";
  if (stateOf(item) !== "waiting") return "NC_NOT_WAITING";
  if (item.employeeId === employee) return "NC_OWN_REQUEST";
  const n = nextStep(item.signs);
  if (n === null) return "NC_NOT_WAITING";
  if (seat === null) return "NC_WRONG_SEAT";
  const w = whyNotSign(item.chain, item.signs, n, employee, seat);
  return w === null ? null : CHAIN_CODE[w];
}

export function whyNot(s: NcHost, e: NcDraft, seq: number): NcCode | null {
  const log = s.noticeChannels.log;
  const setting = settingOf(log);
  const on = companyOn(s);
  const staff = !s.readOnly && (s.role === "hr" || s.role === "gm");
  switch (e.kind) {
    case "setting":
      if (!staff) return "NC_ROLE";
      if (!validQuiet(e.setting.quiet)) return "NC_QUIET_FORMAT";
      for (const k of NC_KINDS) {
        const ch = e.setting.routes[k];
        if (!acceptsKind(ch, k)) return "NC_CHANNEL_REFUSED";
      }
      return null;
    case "optin": {
      const c = consentOf(log, e.employee, e.channel);
      return whyNotOptin({ by: e.by, employee: e.employee,
        channel: e.channel, address: e.address, companyOn: on,
        state: c.state });
    }
    case "confirm": {
      const c = consentOf(log, e.employee, e.channel);
      return whyNotConfirm({ by: e.by, employee: e.employee, state: c.state,
        address: c.address, channel: e.channel, typed: e.typed,
        version: e.version, currentVersion: NC_CONSENT_VERSION });
    }
    case "optout":
      return whyNotOptout(e.by, e.employee,
        consentOf(log, e.employee, e.channel).state);
    case "quiet":
      if (e.by !== e.employee) return "NC_NOT_YOURS";
      if (!on) return "NC_OFF";
      return e.window === null || validQuiet(e.window) ? null
        : "NC_QUIET_FORMAT";
    case "send": {
      if (!staff) return "NC_ROLE";
      if (!on) return "NC_OFF";
      const c = consentOf(log, e.employee, e.channel);
      if (c.state !== "on") return "NC_NOT_OPTED_IN";
      const route = whyNotRoute(setting.routes, e.mkind, e.channel);
      if (route !== null) return route;
      if (NC_SIGNOFF_KINDS.includes(e.mkind)) {
        if (e.subject === null) return "NC_NO_REQUEST";
        if (e.mkind === "signoff-reminder" &&
          latestRequest(log, e.employee, e.channel) === undefined) {
          return "NC_NO_REQUEST";
        }
        const w = whyNotRequest(s, e.subject, e.employee, e.seat);
        if (w !== null) return w;
      }
      const p = prepareNotice({ kind: e.mkind, channel: e.channel,
        to: c.address, params: e.params, seq });
      return p.ok ? null : p.code;
    }
    case "settle":
      if (!staff) return "NC_ROLE";
      return dueOf(log, e.on).length === 0 ? "NC_NOTHING_DUE" : null;
    case "reply":
      return null;
  }
}

export interface NcReplyOutcome {
  code: NcCode | null;
  step: NcReplyStep | null;
  subject: string | null;
  /** The sign-off request this answers. */
  ref: string;
  /** The leave advance slice after the chain took the step, or null. */
  leave: NcHost["leaveAdv"] | null;
}

/**
 * A reply from a person, read as the chain would read their own step:
 * the request is the latest one sent to them on that connector, and the
 * step is taken by the leave advance reducer under the seat the request
 * was sent to. Refused replies return a code and change nothing.
 */
export function replyOutcome(s: NcHost, employee: string,
  channel: NcChannelId, text: string, on: string): NcReplyOutcome {
  const none = { code: null as NcCode | null, step: null, subject: null,
    ref: "", leave: null };
  const log = s.noticeChannels.log;
  if (!companyOn(s)) return { ...none, code: "NC_OFF" };
  const parsed = parseReply(text);
  if (!parsed.ok) return { ...none, code: parsed.code };
  const req = latestRequest(log, employee, channel);
  if (req === undefined || req.subject === null) {
    return { ...none, step: parsed.step, code: "NC_NO_REQUEST" };
  }
  const id = req.subject;
  const base = { step: parsed.step, subject: id, ref: req.ref };
  const w = whyNotRequest(s, id, employee, req.seat);
  if (w !== null) return { ...none, ...base, code: w };
  const seat = req.seat ?? "hr";
  const sub = { ...s, ...sessionOfSeat(seat), readOnly: false };
  const action: LeaveAdvAction = parsed.step === "sign"
    ? { type: "la-sign", id, by: employee, on }
    : { type: "la-decline", id, by: employee, on,
      reason: "Declined by a reply from a message" };
  const next = reduceLeaveAdv(sub, action);
  if (next === sub) return { ...none, ...base, code: "NC_NOT_NEXT" };
  return { ...base, code: null, leave: next.leaveAdv };
}

/** The held-until stamp for a notice made now, or null to send it now. */
export function holdFor(log: NcHost["noticeChannels"]["log"], employee: string,
  now: string): string | null {
  return heldUntil(now, windowOf(log, employee) ??
    settingOf(log).quiet);
}

/** The leave advance a request names, for a screen. */
export const requestOf = (s: NcHost, id: string): LeaveAdvance | undefined =>
  s.leaveAdv.items.find((x) => x.id === id);

