import {
  channelOf,
  checkDemoPhone,
  cleanPhone,
  phoneLast4,
  type MessageCode,
  type MessageKind,
} from "@payroll/engine";
import {
  consentOf,
  isNotice,
  noticeOn,
  queuedOf,
  settingOf,
  type MsgDraftEvent,
  type MsgEvent,
} from "./model";

/**
 * The rules, as plain functions: why a step may not be added, or null
 * when it may. A refused step leaves the log as it was, so no audit
 * line is written for it. Codes are stable; words live in words.ts.
 */
export type Why =
  | MessageCode
  | "MSG_ONLY_SELF" | "MSG_ALREADY_ON" | "MSG_NOT_PENDING"
  | "MSG_CONFIRM_MISMATCH" | "MSG_NOT_CONSENTED" | "MSG_NOTICE_OFF"
  | "MSG_NOT_OPTED_IN" | "MSG_NOTHING_QUEUED" | "MSG_CHANNEL_NOT_DEMO"
  | "MSG_CONSENT_VERSION";

/** The number the person typed back must end as their own does. */
export const lastFourMatches = (phone: string, typed: string): boolean =>
  typed.trim() === phoneLast4(phone);

export function whyNot(log: readonly MsgEvent[], e: MsgDraftEvent,
  seq: number): Why | null {
  const setting = settingOf(log);
  switch (e.kind) {
    case "setting": return null;
    case "optin": {
      // Only the person can turn on their own phone: HR cannot.
      if (e.by !== e.employee) return "MSG_ONLY_SELF";
      if (setting.id !== "demo") return "MSG_CHANNEL_NOT_DEMO";
      const bad = checkDemoPhone(e.phone);
      if (bad !== null) return bad;
      return consentOf(log, e.employee).state === "on"
        ? "MSG_ALREADY_ON" : null;
    }
    case "confirm": {
      if (e.by !== e.employee) return "MSG_ONLY_SELF";
      if (consentOf(log, e.employee).state !== "pending") {
        return "MSG_NOT_PENDING";
      }
      return e.version === "msg-consent-1" ? null : "MSG_CONSENT_VERSION";
    }
    case "optout": {
      if (e.by !== e.employee) return "MSG_ONLY_SELF";
      const st = consentOf(log, e.employee).state;
      return st === "on" || st === "pending" ? null : "MSG_NOT_OPTED_IN";
    }
    case "send": {
      const c = consentOf(log, e.employee);
      if (c.state !== "on") return "MSG_NOT_OPTED_IN";
      if (isNotice(e.mkind) && !noticeOn(setting, e.mkind)) {
        return "MSG_NOTICE_OFF";
      }
      if (cleanPhone(e.to) !== cleanPhone(c.phone)) {
        return "MSG_NOT_CONSENTED";
      }
      const r = channelOf(setting).prepare({ kind: e.mkind, to: e.to,
        params: e.params, seq });
      return r.ok ? null : r.code;
    }
    case "settle": return queuedOf(log).length === 0
      ? "MSG_NOTHING_QUEUED" : null;
  }
}

/** The kinds HR may send as a sample from the Setup page. */
export const SAMPLE_KINDS: readonly MessageKind[] = ["test-notice",
  "payslip-ready", "pay-paid", "leave-booked", "leave-declined"];
