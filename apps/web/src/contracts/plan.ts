import { CLAUSES, templateOf } from "./clauses";
import { addDays, isIso, termCheck, termMonths } from "./dates";
import { isFils, KINDS, type ContractFields, type Settings } from "./model";

/**
 * The checks on what a person typed, as pure functions, so the screen
 * and the reducer refuse the same things for the same reason. `why` is a
 * word key suffix (`why.<why>`): the screen says it in words.
 */
export type Why = "title" | "party" | "owner" | "kind" | "start" | "end" |
  "order" | "notice" | "months" | "value" | "employeeValue" | "template" |
  "clauses" | "renewal" | "note" | "reason" | "person" | "steps" |
  "dupe" | "due" | "name" | "lead" | "state" | "seat" | "turn";

export type Checked =
  | { ok: true; fields: ContractFields; months: number }
  | { ok: false; why: Why };

const text = (t: string, max: number): boolean => t.trim().length > 0 &&
  t.length <= max;

export function fieldsOk(f: ContractFields): Checked {
  if (!text(f.titleEn, 120) || f.titleAr.length > 120) {
    return { ok: false, why: "title" };
  }
  if (f.ownParty.length > 120 || !text(f.counterparty, 120)) {
    return { ok: false, why: "party" };
  }
  if (f.ownerId.trim() === "") return { ok: false, why: "owner" };
  if (!(KINDS as readonly string[]).includes(f.kind)) {
    return { ok: false, why: "kind" };
  }
  const months = Math.max(1, isIso(f.startOn) && isIso(f.endOn) &&
    f.endOn >= f.startOn ? termMonths(f.startOn, f.endOn) : 1);
  const t = termCheck(f.startOn, f.endOn, f.noticeDays, months);
  if (!t.ok) return { ok: false, why: t.why! };
  if (f.value !== null && !isFils(f.value)) {
    return { ok: false, why: "value" };
  }
  if (f.kind === "employee" && f.value !== null) {
    return { ok: false, why: "employeeValue" };
  }
  if (f.templateId !== "" && templateOf(f.templateId) === undefined) {
    return { ok: false, why: "template" };
  }
  const known = new Set(CLAUSES.map((c) => c.id));
  if (f.clauseIds.some((x) => !known.has(x)) ||
    new Set(f.clauseIds).size !== f.clauseIds.length) {
    return { ok: false, why: "clauses" };
  }
  const autoOn = f.autoRenew && f.renewalOn === ""
    ? addDays(f.endOn, 1) : f.renewalOn;
  if (autoOn !== "" && (!isIso(autoOn) || autoOn <= f.startOn)) {
    return { ok: false, why: "renewal" };
  }
  if (f.note.length > 500) return { ok: false, why: "note" };
  return { ok: true, months, fields: { ...f, titleEn: f.titleEn.trim(),
    titleAr: f.titleAr.trim(), ownParty: f.ownParty.trim(),
    counterparty: f.counterparty.trim(), renewalOn: autoOn,
    note: f.note.trim() } };
}

export function settingsOk(s: Settings): boolean {
  const day = (n: number, lo: number): boolean => Number.isInteger(n) &&
    n >= lo && n <= 365;
  return day(s.expiryLeadDays, 1) && day(s.noticeLeadDays, 0) &&
    (s.ownerRole === "hr" || s.ownerRole === "gm") &&
    typeof s.separateSigner === "boolean";
}

/** A reason a person gives: at least three letters, at most 300. */
export const reasonOk = (t: string): boolean => t.trim().length >= 3 &&
  t.trim().length <= 300;
