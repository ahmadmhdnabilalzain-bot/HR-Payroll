import { tenantConfig, words } from "./tenant";

/**
 * The tenant words a screen says most often, as functions: short to
 * write, and read when called, never when the module loads, so a test
 * (or a later tenant switch) that sets another tenant is followed.
 * Never call these at the top of a module.
 *
 * Two senses of "bank" never share a function (spec 2.3, 5.3): the
 * client itself (`theEmployer`) and the bank that receives the salary
 * file and sends the statement (`payrollBank`). The employee's own bank
 * wording ("bank details", "bank account") is generic and stays in the
 * text.
 */
export const theEmployer = (): string => words().theEmployer;
export const TheEmployer = (): string => words().TheEmployer;
export const payrollBank = (): string => words().payrollBank;
export const PayrollBank = (): string => words().ThePayrollBank;
export const salaryFile = (): string => words().salaryFile;
export const SalaryFile = (): string => words().SalaryFile;

/**
 * The authority a regulated client reports to. A bank or an insurer
 * names the Central Bank; any other client sees the neutral word, so a
 * company that is not a bank is never told to report to one.
 */
export const regulator = (): string =>
  tenantConfig().sector.profile === "sme" ? "the regulator"
    : "the Central Bank";
export const Regulator = (): string => {
  const r = regulator();
  return r.charAt(0).toUpperCase() + r.slice(1);
};

/** The same word for a screen in `lang` (Arabic keeps its own words). */
export const regulatorIn = (lang: "en" | "ar"): string =>
  lang === "en" ? regulator()
    : tenantConfig().sector.profile === "sme" ? "الجهة المنظِّمة"
      : "المصرف المركزي";
