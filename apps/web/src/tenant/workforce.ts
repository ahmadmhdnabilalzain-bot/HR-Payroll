import type { TenantConfig } from "@payroll/tenant";
import {
  activateWorkforce,
  codeInitials,
  codePrefix,
  DEMO_BANK,
  type DemoWords,
  type WorkforceId,
} from "@payroll/demo-data/workforce";

/**
 * Whose people the demo data describes (tenant-configuration spec,
 * steps 4 and 5). The workforce follows the tenant's sector: the
 * shipped demo company for the first sector, the insurer's own people
 * for an insurer, the contractor's for a small or medium company (the
 * one field-heavy seed built so far; the other sub-profiles use it
 * until their own seeds exist). The company's name and emirate come
 * from the tenant's identity, never from the data package.
 */
export function workforceOf(c: TenantConfig): WorkforceId {
  const sector = c.sector.profile;
  if (sector === "insurer") return "insurer";
  if (sector === "sme") return "construction";
  // The shipped company is the data package's own; a second bank has
  // the same people on sites named by position.
  return c.identity.name === "" || c.identity.name === DEMO_BANK.name
    ? "default" : "bank";
}

/** The tenant words the demo text reads (spec 2.3). */
function demoWordsOf(c: TenantConfig): DemoWords {
  const w = c.words;
  return { theEmployer: w.theEmployer, TheEmployer: w.TheEmployer,
    payrollBank: w.payrollBank, ThePayrollBank: w.ThePayrollBank,
    salaryFile: w.salaryFile, SalaryFile: w.SalaryFile, hq: w.hq };
}

/**
 * Make the tenant's workforce the data package's active one. An
 * identity with no name (a bare sector layer, as tests build) keeps
 * the shipped demo identity and takes the tenant's words. `null`
 * restores the default.
 */
export function activateFor(c: TenantConfig | null): void {
  if (c === null) {
    activateWorkforce("default");
    return;
  }
  const i = c.identity;
  const words = demoWordsOf(c);
  activateWorkforce(workforceOf(c), i.name === ""
    ? { name: DEMO_BANK.name, nameAr: DEMO_BANK.nameAr,
      emirate: DEMO_BANK.emirate, hq: words.hq, words }
    : { name: i.name, nameAr: i.nameAr ?? i.name, emirate: i.emirate,
      hq: words.hq, words });
}

/** The prefix of staff numbers and references ("ZB"), taken from the
 * tenant's name by the data package; read when shown. */
export { codeInitials, codePrefix };
