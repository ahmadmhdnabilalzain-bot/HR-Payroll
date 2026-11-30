import {
  CRM_MAX_FILS,
  type CrmRecordKind,
  type CrmTemplate,
  type CrmValues,
} from "../api/contract";
import { isoValid } from "@payroll/engine/crm";
import type { CrmCounters, CrmState } from "./model";

/* eslint-disable no-control-regex */
const CLEAN = /[\u0000-\u001f\u007f‪-‮⁦-⁩]/g;

/** Text a person typed: control and direction marks out, trimmed. */
export const clean = (t: string, max: number): string =>
  String(t).replace(CLEAN, " ").trim().slice(0, max);

/** Whole fils: a safe integer from zero up to the contract's ceiling. */
export const isFils = (n: unknown): n is number => typeof n === "number" &&
  Number.isSafeInteger(n) && n >= 0 && n <= CRM_MAX_FILS;

export const isDay = (d: unknown): d is string => typeof d === "string" &&
  isoValid(d);

const EMAIL = /^[^\s@]+@[^\s@]+$/;
const PHONE = /^[+0-9 ()-]*$/;
export const emailOk = (e: string): boolean => e === "" || EMAIL.test(e);
export const phoneOk = (p: string): boolean => PHONE.test(p);

const PREFIX: Record<keyof CrmCounters, string> = {
  company: "comp", contact: "cont", lead: "lead", opp: "opp",
  activity: "act", quote: "quote", line: "line", renewal: "ren",
  attachment: "att", event: "ev", customer: "cust", draft: "draft",
  message: "msg" };

export const pad = (n: number): string => String(n).padStart(4, "0");

/** The id the counter would give next (does not move it). */
export const peek = (d: CrmState, c: keyof CrmCounters): string =>
  `${PREFIX[c]}-${pad(d.next[c])}`;

/** Take the next id of a kind. `d` is the reducer's own copy. */
export function mk(d: CrmState, c: keyof CrmCounters): string {
  const id = peek(d, c);
  d.next[c] += 1;
  return id;
}

export const put = <T extends { id: string }>(xs: readonly T[], row: T):
  T[] => xs.some((x) => x.id === row.id)
  ? xs.map((x) => x.id === row.id ? row : x) : [...xs, row];

/** Append a dated line to a record's timeline. */
export function event(d: CrmState, recordKind: CrmRecordKind,
  recordId: string, by: string, on: string, kind: string, text: string):
  void {
  d.events = [...d.events, { id: mk(d, "event"), recordKind, recordId, on,
    by, kind, text: clean(text, 400) }];
}

/** The custom values a template field allows, or null if one is bad. */
export function cleanValues(v: CrmValues, tpl: CrmTemplate,
  kind: "lead" | "opportunity"): CrmValues | null {
  const out: CrmValues = {};
  for (const [key, raw] of Object.entries(v)) {
    const f = tpl.fields.find((x) => x.key === key);
    if (f === undefined || (f.appliesTo !== "both" && f.appliesTo !== kind)) {
      return null;
    }
    if (f.type === "number" || f.type === "money") {
      if (raw === "") continue;
      const n = typeof raw === "number" ? raw : Number.NaN;
      if (!Number.isSafeInteger(n) || n < 0 ||
        (f.type === "money" && !isFils(n))) return null;
      out[key] = n;
      continue;
    }
    const t = clean(String(raw), 400);
    if (t === "") continue;
    if (f.type === "date" && !isoValid(t)) return null;
    if (f.type === "choice" && !f.options.some((o) => o.value === t)) {
      return null;
    }
    out[key] = t;
  }
  return out;
}
