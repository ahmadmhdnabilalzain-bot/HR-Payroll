import type { T } from "../i18n/t";
import { words, wps } from "./tenant";

/**
 * The salary-file wording that depends on the tenant's route
 * (`payroll.wps`, spec 2.5). `required` keeps the Wage Protection
 * wording and the file's format label; `excluded` shows the same
 * screens as a plain salary payment file; `unconfirmed` keeps the file
 * and says the route is not confirmed (register SP01). No value is
 * called lawful: the client decides its own legal settings. One place, so a screen never picks the wording by
 * itself.
 */

/** The Pay step's subtitle. `unconfirmed` says the route is not
 * confirmed and who decides (register SP01). */
export function paySub(t: T): string {
  const r = wps();
  return t(r === "required" ? "payrun.paySubWps"
    : r === "unconfirmed" ? "payrun.paySubUnconfirmed" : "payrun.paySub");
}

/** The line that says the file is ready to upload. */
export function readyText(t: T, bank: string): string {
  const r = wps();
  return t(r === "required" ? "payrun.readyWps"
    : r === "unconfirmed" ? "payrun.readyUnconfirmed" : "payrun.ready",
  { bank });
}

/** The file type label on the file card ("" shows no label). */
export function fileFormat(): string {
  return words().fileFormat;
}
