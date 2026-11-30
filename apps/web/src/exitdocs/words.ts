import type { DueStatus, ExitRoute } from "@payroll/engine";
import { createT, hasMessage, type MessageKey, type T } from "../i18n/t";
import { difcHint, difcLine } from "../settle-difc/words";
import { carriesText } from "./model";
import type { SettleLine } from "./state";

/** "allowance-due" to "AllowanceDue". */
const camel = (id: string): string => id.split("-").map((p) =>
  p.charAt(0).toUpperCase() + p.slice(1)).join("");

type Kind = "line" | "hint" | "step" | "route" | "basis";

/** The message key for an engine code, or null when none exists. */
function keyOf(kind: Kind, id: string): MessageKey | null {
  const key = `exitdoc.${kind}${camel(id)}`;
  return hasMessage(key) ? key : null;
}

const word = (t: T, kind: Kind, id: string): string => {
  const k = keyOf(kind, id);
  if (k !== null) return t(k);
  const ar = t("exitdoc.tab") === createT("ar")("exitdoc.tab");
  return kind === "line" ? difcLine(id, ar ? "ar" : "en")
    : kind === "hint" ? difcHint(id, ar ? "ar" : "en") : "";
};

export const routeWord = (t: T, r: ExitRoute): string =>
  word(t, "route", r);
export const basisWord = (t: T, r: ExitRoute): string =>
  word(t, "basis", r);
export const stepWord = (t: T, id: string): string => word(t, "step", id);

/** A line's label: HR's own words after a colon where the line carries
 * them (other dues, a reason), else the catalogue alone. */
export function lineWord(t: T, l: Pick<SettleLine, "id" | "text">):
  string {
  const base = word(t, "line", l.id);
  return carriesText(l.id) && l.text !== "" ? `${base}: ${l.text}` : base;
}

export const hintWord = (t: T, id: string): string => word(t, "hint", id);

export function statusWord(t: T, s: DueStatus): string {
  switch (s) {
    case "computed": return t("exitdoc.stComputed");
    case "needs-hr": return t("exitdoc.stNeedsHr");
    case "not-computed": return t("exitdoc.stNotComputed");
    case "note": return t("exitdoc.stNote");
  }
}

/** The ids the engine can return, for the catalogue test. */
export const LINE_IDS = ["gratuity", "leave", "dues", "notice-wage",
  "allowance-due", "allowance-owed", "allowance-deduction",
  "allowance-deduction-off", "allowance-remainder", "allowance-closure",
  "allowance-closure-hr", "allowance-unknown", "allowance-no-notice",
  "gratuity-effect",
  "ilo-insurance", "redundancy-pay", "savings-scheme", "deductions",
  "other-dues"] as const;
