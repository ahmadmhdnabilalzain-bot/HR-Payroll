import type { T } from "../i18n/t";
import { payrollBank } from "./say";
import { words, wps } from "./tenant";

/**
 * The bank a salary file goes to. Its own name when the tenant names
 * one; else the generic word ("the payroll bank"), never the client's
 * own name (a contractor does not pay its crews into itself).
 */
export function fileBank(name: string): string {
  return words().payrollBankName !== "" ? name : payrollBank();
}

/** The same, to start a sentence or fill a label. */
export function fileBankCap(name: string): string {
  const b = fileBank(name);
  return b.charAt(0).toUpperCase() + b.slice(1);
}

/**
 * The salary-file wording that depends on the tenant's route
 * (`payroll.wps`, spec 2.5). `required` keeps the Wage Protection
 * wording and the file's format label; `excluded` shows the same
 * screens as a plain salary payment file; `unconfirmed` keeps the file
 * and says the route is not confirmed (register SP01). No value is
 * called lawful: the client decides its own legal settings. One
 * place, so a screen never picks the wording by itself.
 */

/** The Pay step's subtitle. `unconfirmed` says the route is not
 * confirmed and who decides (register SP01). */
export function paySub(t: T): string {
  const r = wps();
  if (r === "required") return t("payrun.paySubWps");
  return r === "unconfirmed" ? `${t("payrun.paySub")} ${t(
    "payrun.routeNote")}` : t("payrun.paySub");
}

/** The line that says the file is ready to upload. */
export function readyText(t: T, bank: string): string {
  const r = wps();
  const v = { bank };
  if (r === "required") return t("payrun.readyWps", v);
  return r === "unconfirmed" ? `${t("payrun.ready", v)} ${t(
    "payrun.routeNote")}` : t("payrun.ready", v);
}

/** The file type label on the file card ("" shows no label). */
export function fileFormat(): string {
  return words().fileFormat;
}
