import type { LayerInput } from "../src/merge";

/**
 * The sector layers (spec 2.2). A sector sets words and the salary-file
 * route; it states no legal rule and no penalty figure. For the salary
 * file route the bank layer says `excluded` (the research reads the
 * labour ministry resolution as listing banks), the insurer layer says
 * `unconfirmed` (open question; the file and its format name stay until
 * the company records evidence, register SP01), the SME layer says
 * `required`.
 */
export const SECTOR_BANK: LayerInput = {
  name: "sector",
  id: "sector-bank",
  version: "1",
  config: {
    sector: { profile: "bank", subProfile: null },
    words: {
      theEmployer: "the bank", TheEmployer: "The bank",
      // The bank pays its own staff, so both senses are one bank.
      payrollBank: "the bank", ThePayrollBank: "The bank",
      site: "branch", sites: "branches", fileFormat: "",
    },
    wordsAr: {
      theEmployer: "البنك", TheEmployer: "البنك", payrollBank: "البنك",
      ThePayrollBank: "البنك", site: "فرع", sites: "فروع",
    },
    payroll: { wps: "excluded", wageDueDate: "unconfirmed" },
    hr: { grades: { mode: "ladder", ladder: ["1", "2", "3", "4", "5",
      "6", "7", "8", "9", "10"] } },
    security: { stepUpIbanChange: true },
  },
};

export const SECTOR_INSURER: LayerInput = {
  name: "sector",
  id: "sector-insurer",
  version: "1",
  config: {
    sector: { profile: "insurer", subProfile: null },
    words: {
      theEmployer: "the insurer", TheEmployer: "The insurer",
      payrollBank: "the payroll bank", ThePayrollBank: "The payroll bank",
      // The route is unconfirmed, not excluded: the file keeps its
      // format name until the company records evidence (register SP01).
      site: "office", sites: "offices", fileFormat: "SIF",
    },
    wordsAr: {
      theEmployer: "شركة التأمين", TheEmployer: "شركة التأمين",
      site: "مكتب", sites: "مكاتب", fileFormat: "SIF",
    },
    payroll: { wps: "unconfirmed", wageDueDate: "unconfirmed" },
    // The modules of this sector (spec 7.4, ledger 24q rule 5): the
    // agents and brokers commission register and the regulated role
    // register. Both are record-keeping only (register IN01, IN02).
    // Commissions is OFF here: a real tenant switches it on after it
    // enters its own plan terms (register IN01); a sandbox pack (the
    // insurer demo) turns it on itself.
    modules: {
      commissions: { enabled: false, flags: {}, settings: {} },
      "regulated-roles": { enabled: true, flags: {}, settings: {} },
    },
    regulated: { enabled: true },
  },
};

export const SECTOR_SME: LayerInput = {
  name: "sector",
  id: "sector-sme",
  version: "1",
  config: {
    sector: { profile: "sme", subProfile: null },
    words: {
      theEmployer: "the company", TheEmployer: "The company",
      payrollBank: "the payroll bank", ThePayrollBank: "The payroll bank",
      site: "site", sites: "sites", fileFormat: "SIF",
    },
    wordsAr: { fileFormat: "SIF" },
    payroll: { wps: "required", wageDueDate: "applies" },
  },
};

export const SECTORS: Readonly<Record<string, LayerInput>> = {
  "sector-bank@1": SECTOR_BANK,
  "sector-insurer@1": SECTOR_INSURER,
  "sector-sme@1": SECTOR_SME,
};
