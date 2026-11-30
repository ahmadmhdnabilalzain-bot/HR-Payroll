import {
  MESSAGE_BODY,
  MESSAGE_PARAMS,
  PASSWORD_RULE_WORDS,
  fillBody,
} from "./words";
import type {
  DeliveryStatus,
  MessageChannelDescription,
  MessageCode,
  MessageIntent,
  MessagingChannel,
  MessagingSetting,
  PrepareResult,
  Prepared,
  SendRecord,
} from "./types";

/**
 * The Demo channel (LEDGER 24cw): plain functions of their inputs. No
 * clock, no randomness, no memory and no network, so the web demo and
 * any later server give one answer for one message. Nothing here
 * reaches a phone, and none of it shows that any messaging service
 * behaves this way.
 */

/** Demo numbers only: +971 50 000 0000 to +971 50 000 9999. */
const DEMO_PHONE = /^\+97150000\d{4}$/;
const E164 = /^\+\d{8,15}$/;
/** Digits with a decimal part, or with a thousands comma: an amount. */
const AMOUNT = /\d[\d,]*\.\d{2}|\d{1,3}(,\d{3})+/;

export const cleanPhone = (raw: string): string =>
  raw.replace(/[\s-]/g, "");

/** Null when the number is a demo number, else the code why not. */
export function checkDemoPhone(raw: string): MessageCode | null {
  const p = cleanPhone(raw);
  if (!E164.test(p)) return "MSG_PHONE_FORMAT";
  return DEMO_PHONE.test(p) ? null : "MSG_PHONE_NOT_DEMO";
}

export const phoneLast4 = (phone: string): string =>
  cleanPhone(phone).slice(-4);

/** The delivery reference: from the number the caller counts. */
export const messageReference = (seq: number): string =>
  `MSG-${String(seq).padStart(4, "0")}`;

/** The file the demo "attaches": a name, never a web address. */
export const demoFileRef = (month: string, reference: string): string =>
  `demo-file:payslip-${month.replace(/\s+/g, "-")}-${reference}.pdf`;

/** Why the intent's parameters are wrong, or null. */
function whyParams(i: MessageIntent): MessageCode | null {
  const allowed = MESSAGE_PARAMS[i.kind];
  for (const k of Object.keys(i.params)) {
    if (!allowed.includes(k)) return "MSG_PARAM_UNKNOWN";
  }
  for (const k of allowed) {
    const v = i.params[k];
    if (v === undefined) return "MSG_PARAM_MISSING";
    if (v.trim() === "") return "MSG_PARAM_EMPTY";
    if (AMOUNT.test(v)) return "MSG_PARAM_AMOUNT";
  }
  return null;
}

export function prepareDemo(i: MessageIntent): PrepareResult {
  if (!Number.isInteger(i.seq) || i.seq < 1) {
    return { ok: false, code: "MSG_SEQ_INVALID" };
  }
  const phone = checkDemoPhone(i.to);
  if (phone !== null) return { ok: false, code: phone };
  const params = whyParams(i);
  if (params !== null) return { ok: false, code: params };
  const reference = messageReference(i.seq);
  const locked = i.kind === "payslip-ready";
  const link = locked ? demoFileRef(i.params["month"] ?? "", reference)
    : null;
  const body = (lang: "en" | "ar"): string => fillBody(
    MESSAGE_BODY[i.kind][lang], { ...i.params, link: link ?? "",
      rule: PASSWORD_RULE_WORDS["birth-day-month-last4"][lang] });
  const prepared: Prepared = { kind: i.kind, to: cleanPhone(i.to),
    body: { en: body("en"), ar: body("ar") }, link,
    passwordRule: locked ? "birth-day-month-last4" : null, reference };
  return { ok: true, prepared };
}

export function sendDemo(p: Prepared): SendRecord {
  return { reference: p.reference, state: "queued", channel: "demo",
    simulated: true };
}

/** The demo's rule: a listed number's last four fail, all else arrive. */
export function statusDemo(r: SendRecord, p: Prepared,
  s: Pick<MessagingSetting, "unreachable">): DeliveryStatus {
  const out = s.unreachable.includes(phoneLast4(p.to));
  return { reference: r.reference, state: out ? "failed" : "delivered",
    reason: out ? "demo-unreachable" : "" };
}

export const DEMO_DESCRIPTION: MessageChannelDescription = {
  id: "demo", simulated: true, labelKey: "channel.demo.label",
  helpKey: "channel.demo.help" };

export function demoChannel(s: MessagingSetting): MessagingChannel {
  return { describe: () => DEMO_DESCRIPTION, prepare: prepareDemo,
    send: sendDemo, status: (r, p) => statusDemo(r, p, s) };
}
