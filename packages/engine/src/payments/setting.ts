import {
  CHANNEL_IDS,
  type ChannelId,
  type ChannelSetting,
} from "./types";

/** The default of every company: today's behaviour, nothing sent. */
export const DEFAULT_CHANNEL: ChannelSetting = { id: "file-download",
  name: "" };

/** The channels a company may choose now: host to host waits for a link. */
export const CHOOSABLE: readonly ChannelId[] = ["file-download",
  "email-to-branch", "sandbox"];

/** A secret is named in capitals and underscores, never quoted. */
export const SECRET_NAME = /^[A-Z][A-Z0-9_]{2,63}$/;

/* eslint-disable no-control-regex */
const UNSAFE = /[\u0000-\u001f\u007f‪-‮⁦-⁩]/;

export type SettingResult =
  | { ok: true; setting: ChannelSetting }
  | { ok: false; field: string };

/**
 * Reads the stored or posted setting. Nothing is repaired: a bad field
 * is named. An IBAN-like or long digit string in the name is refused so
 * a typo cannot put an account number where an audit line would see it.
 */
export function parseChannelSetting(raw: unknown,
  allowed: readonly ChannelId[] = CHOOSABLE): SettingResult {
  if (typeof raw !== "object" || raw === null) {
    return { ok: false, field: "channel" };
  }
  const r = raw as Record<string, unknown>;
  const id = CHANNEL_IDS.find((c) => c === r["id"]);
  if (id === undefined || !allowed.includes(id)) {
    return { ok: false, field: "id" };
  }
  const name = r["name"] ?? "";
  if (typeof name !== "string" || name.length > 60 || UNSAFE.test(name) ||
    /\d{6,}|AE\d{4,}/i.test(name)) return { ok: false, field: "name" };
  const out: ChannelSetting = { id, name: name.trim() };
  const lines = r["rejectLines"];
  if (lines !== undefined) {
    if (id !== "sandbox" || !Array.isArray(lines) || lines.length > 50 ||
      !lines.every((n) => Number.isInteger(n) && n >= 1 && n <= 99999)) {
      return { ok: false, field: "rejectLines" };
    }
    out.rejectLines = [...new Set(lines as number[])]
      .sort((a, b) => a - b);
  }
  const short = r["fundsShort"];
  if (short !== undefined) {
    if (id !== "sandbox" || typeof short !== "boolean") {
      return { ok: false, field: "fundsShort" };
    }
    out.fundsShort = short;
  }
  const ref = r["secretRef"];
  if (ref !== undefined) {
    if (id !== "host-to-host" || typeof ref !== "string" ||
      !SECRET_NAME.test(ref)) return { ok: false, field: "secretRef" };
    out.secretRef = ref;
  }
  return { ok: true, setting: out };
}
