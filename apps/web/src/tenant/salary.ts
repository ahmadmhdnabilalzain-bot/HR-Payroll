import type { T } from "../i18n/t";
import { words, wpsRequired } from "./tenant";

/**
 * The salary-file wording that depends on the tenant's route
 * (`payroll.wps`, spec 2.5). `required` keeps the Wage Protection
 * wording and the file's format label; `excluded` and `unconfirmed`
 * show the same screens as a plain salary payment file, with no claim
 * either way about which route is lawful (the client decides its own
 * legal settings). One place, so a screen never picks the wording by
 * itself.
 */

/** The Pay step's subtitle. */
export function paySub(t: T): string {
  return t(wpsRequired() ? "payrun.paySubWps" : "payrun.paySub");
}

/** The line that says the file is ready to upload. */
export function readyText(t: T, bank: string): string {
  return t(wpsRequired() ? "payrun.readyWps" : "payrun.ready", { bank });
}

/** The file type label on the file card ("" shows no label). */
export function fileFormat(): string {
  return words().fileFormat;
}
