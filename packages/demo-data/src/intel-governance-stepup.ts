import { addDays, daysBetween } from "@payroll/engine";
import { PAY_CALENDAR } from "./calendar";
import { ibanChecksumOk } from "@payroll/wps";
import { settingValue } from "./intel-governance-modules";
import { sha256Hex } from "./wp7";

/**
 * Idea 2 (spec 2): step-up approval. Pure rules. The out-of-band
 * confirmation is a PORT: the demo simulates the second device with a
 * short code; the real product needs passkeys (WebAuthn) and the
 * backend. Nothing here moves money or edits a payroll record.
 */

export type StepKind = "iban-change" | "off-cycle";

export const STEP_KIND_WORD: Record<StepKind, string> = {
  "iban-change": "Change of salary account",
  "off-cycle": "Bonus or off-cycle payment" };

/** How the instruction reached the maker (the deepfake guard). */
export type StepChannel = "in-app" | "phone" | "message" | "video";

export const STEP_CHANNELS: readonly { id: StepChannel; label: string }[] =
  [{ id: "in-app", label: "I am raising it myself, here" },
    { id: "phone", label: "A phone call or voice note asked for it" },
    { id: "message", label: "A message or email asked for it" },
    { id: "video", label: "A video call asked for it" }];

export const outsideApp = (c: StepChannel): boolean => c !== "in-app";

export const OUTSIDE_NOTE = "A voice, video or message request is not an " +
  "approval, however urgent or familiar it sounds. The person named must " +
  "approve it here, on their own seat and their own device.";

/** Role of the maker as the step-up chain knows it. */
export type StepMaker = "hr" | "gm" | "finance";

/** The checker is the other of HR and the GM; never the maker. */
export const checkerRoleFor = (maker: StepMaker): "hr" | "gm" =>
  maker === "gm" ? "hr" : "gm";

export interface StepSettings { coolingOffHours: number;
  cutoffDays: number }

export const stepSettings = (stored: Readonly<Record<string, number>> = {})
  : StepSettings => ({
  coolingOffHours: settingValue("stepup.coolingOffHours", stored),
  cutoffDays: settingValue("stepup.cutoffDays", stored) });

/**
 * Does replacing this account need the step-up path? Only when the
 * current account works (passes its check digits) and the new one is
 * different. First entry for a missing account and the correction of
 * one the check already rejects stay in the IBAN fix flow: they cannot
 * receive money, so there is nothing to protect.
 */
export function needsStepUp(current: string | null, next: string): boolean {
  const a = (current ?? "").replace(/\s+/g, "").toUpperCase();
  const b = next.replace(/\s+/g, "").toUpperCase();
  return a !== "" && a !== b && ibanChecksumOk(a);
}

/** The shape check for a typed account (AE and 21 digits). */
export const IBAN_SHAPE = /^AE\d{21}$/;

export const cleanIban = (v: string): string =>
  v.replace(/\s+/g, "").toUpperCase();

/** Right shape and right check digits. */
export const ibanValid = (v: string): boolean =>
  IBAN_SHAPE.test(cleanIban(v)) && ibanChecksumOk(cleanIban(v));

/**
 * A sample account in the demo's fake range (bank digits 999, never a
 * real bank), with correct check digits, so the demo flow can be walked
 * without typing one. `n` picks which.
 */
export function sampleIban(n: number): string {
  const body = `999${String(700000000000000 + n).padStart(16, "0")}`;
  // Check digits: 98 minus (body followed by "AE00" as digits) mod 97.
  const digits = `${body}101400`;
  let rem = 0;
  for (const ch of digits) rem = (rem * 10 + Number(ch)) % 97;
  const check = String(98 - rem).padStart(2, "0");
  return `AE${check}${body}`;
}

/** The same day next month (the demo's next pay date). */
function nextMonth(iso: string): string {
  const y = Number(iso.slice(0, 4));
  const m = Number(iso.slice(5, 7));
  const ny = m === 12 ? y + 1 : y;
  const nm = m === 12 ? 1 : m + 1;
  return `${ny}-${String(nm).padStart(2, "0")}-${iso.slice(8, 10)}`;
}

export interface Effective { date: string; why: string }

/**
 * When a confirmed account change may take effect. Cooling-off first;
 * then, when the confirmation falls within the cut-off days of pay day
 * (or after it), the change waits for the next pay date. The run in
 * progress is never changed by this module.
 */
export function effectiveFrom(confirmedOn: string, s: StepSettings,
  payday: string = PAY_CALENDAR.payday): Effective {
  const wait = addDays(confirmedOn, Math.ceil(s.coolingOffHours / 24));
  const close = daysBetween(confirmedOn, payday) <= s.cutoffDays;
  if (close) {
    return { date: nextMonth(payday), why: "Confirmed close to pay day: " +
      "it applies from the next run, not this one." };
  }
  return { date: wait, why: s.coolingOffHours > 0
    ? `Cooling-off of ${s.coolingOffHours} hours after the confirmation.`
    : "No cooling-off is set." };
}

/**
 * The code on the checker's second device (DEMO only). Deterministic
 * from the request and the checker, so a test can read it. Not a
 * secret: a real challenge comes from the port below.
 */
export function demoCode(requestId: string, checkerId: string): string {
  const h = sha256Hex(`stepup|${requestId}|${checkerId}`);
  const n = parseInt(h.slice(0, 8), 16) % 1000000;
  return String(n).padStart(6, "0");
}

/** The port a real implementation fills (passkeys, WebAuthn). */
export interface StepUpPort {
  /** Starts a challenge bound to the request; returns an opaque handle. */
  challenge(requestId: string, approverId: string): { handle: string };
  /** True only when the approver's own device answered the handle. */
  verify(handle: string, response: string): boolean;
}

/** The demo's stand-in: the code is shown on screen; proves nothing. */
export const demoStepUpPort: StepUpPort = {
  challenge: (requestId, approverId) =>
    ({ handle: `${requestId}|${approverId}` }),
  verify: (handle, response) => {
    const [req, who] = handle.split("|");
    return req !== undefined && who !== undefined &&
      demoCode(req, who) === response.replace(/\s+/g, "");
  },
};

export const STEP_DEMO_NOTE = "Demo: the code below stands in for the " +
  "prompt on your own phone. A real tenant uses a passkey on the " +
  "approver's device; this screen proves nothing about who is there.";

/** Last four, for the screen: the full account is never shown. */
export const maskIbanTail = (v: string): string =>
  `AE** **** **** **** ***${v.replace(/\s+/g, "").slice(-4)}`;
