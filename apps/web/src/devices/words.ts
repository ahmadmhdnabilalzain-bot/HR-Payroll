import {
  adapterById,
  type DeviceKind,
  type LineProblem,
  type PunchDirection,
  type UnmatchedReason,
} from "@payroll/time-client/devices";
import type { MessageKey, T } from "../i18n/t";

/** Screen words for the device module's codes (both languages). */
const KIND: Record<DeviceKind, MessageKey> = { face: "devices.kindFace",
  fingerprint: "devices.kindFingerprint", kiosk: "devices.kindKiosk",
  card: "devices.kindCard" };

const PROBLEM: Record<LineProblem, MessageKey> = {
  fields: "devices.pFields", device: "devices.pDevice",
  badge: "devices.pBadge", date: "devices.pDate", time: "devices.pTime",
  direction: "devices.pDirection", format: "devices.pFormat" };

export const kindWord = (k: DeviceKind, t: T): string => t(KIND[k]);
export const problemWord = (p: LineProblem, t: T): string => t(PROBLEM[p]);

export const dirWord = (d: PunchDirection | null, t: T): string =>
  t(d === "in" ? "devices.dirIn" : d === "out" ? "devices.dirOut"
    : "devices.dirNone");

export function reasonWord(r: UnmatchedReason, n: number, t: T): string {
  switch (r) {
    case "unknown-device": return t("devices.rUnknown");
    case "disabled-device": return t("devices.rDisabled");
    case "no-holder": return t("devices.rNoHolder");
    case "several-holders": return t("devices.rSeveral", { n });
  }
}

/** The adapter's own (fictional) name; never translated. */
export const formatName = (id: string): string =>
  adapterById(id)?.name ?? id;

/** `2026-10-27T07:45:12` as `2026-10-27 07:45` (digits read both ways). */
export const atText = (at: string): string =>
  `${at.slice(0, 10)} ${at.slice(11, 16)}`;
