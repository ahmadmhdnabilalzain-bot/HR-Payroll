import type { Fils } from "@payroll/engine";
import { cleanIban, IBAN_SHAPE, suggestIban } from "../../autofix/iban";
import type { DemoSource } from "../../demo/data/types";
import type { Action, DemoState } from "../../demo/state";
import { formatMoney } from "../../i18n/format";
import type { Lang } from "../../i18n/types";
import type { Change } from "../model";
import type { Problem } from "../EditableGrid";

/** Money as plain text for a cell or the clipboard (no bidi marks). */
export const plainMoney = (f: Fils, lang: Lang): string =>
  formatMoney(f, lang).replace(/[⁦-⁩‎‏]/g, "");

/** The column key every sheet uses for a bank account. */
export const IBAN_KEY = "iban";

/**
 * Why a typed IBAN cannot be saved, in words, with a "Fix to ..."
 * proposal when only its formatting is wrong. The shape is checked
 * here; a complete IBAN then goes through the same salary-file check the
 * Home and Fix forms use (`source.tryIban`), so a refusal reads the same.
 */
export function ibanProblem(source: DemoSource, state: DemoState,
  lang: Lang, employeeId: string, text: string): Problem | null {
  const clean = cleanIban(text);
  if (clean === "") return null;
  if (!IBAN_SHAPE.test(clean)) {
    const fix = suggestIban(text);
    return { message: `An IBAN is AE and 21 digits (23 characters); ` +
      `this has ${clean.length}.`, ...(fix === null ? {} : { fix }) };
  }
  const r = source.tryIban(state.ibans, employeeId, clean);
  return r.ok ? null : { message: r.reason[lang] };
}

/**
 * Saves the pending bank accounts through the same action the forms
 * use ("iban": it writes the audit line "pay.iban-saved"). Returns the
 * ids saved, so the caller can undo the batch.
 */
export function saveIbans(dispatch: (a: Action) => void,
  changes: readonly Change[]): string[] {
  const mine = changes.filter((c) => c.colKey === IBAN_KEY &&
    cleanIban(c.text) !== "");
  mine.forEach((c) => dispatch({ type: "iban", employeeId: c.rowId,
    value: cleanIban(c.text) }));
  return mine.map((c) => c.rowId);
}

export const undoIbans = (dispatch: (a: Action) => void,
  ids: readonly string[]): void => ids.forEach((id) =>
  dispatch({ type: "unset-iban", employeeId: id }));
