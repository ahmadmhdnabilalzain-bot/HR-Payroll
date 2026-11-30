import type { LayerInput } from "../src/merge";

/**
 * The base layer (spec 3.3): every key of TenantConfig has a value
 * here, so any pack that extends it resolves to a complete config.
 * Nothing here states a legal rule. Numbers marked `convention` are
 * product conventions the owner confirms; unknown legal values stay
 * null and the dependent step stays blocked (spec 2.2).
 */
export const BASE: LayerInput = {
  name: "base",
  id: "base",
  version: "1",
  config: {
    identity: {
      name: "", nameAr: null, legalName: "", tradeLicence: null,
      taxRegistrationNumber: null, emirate: "", address: [], phone: null,
      letterhead: { tagline: "", footer: "", signatoryLine: null,
        logoAssetId: null, logoDarkAssetId: null, brandColour: null,
        demoMark: false },
      languages: { primary: "en", secondary: "ar",
        secondaryEnabled: false },
      currency: "AED",
      timezone: "Asia/Dubai",
    },
    sector: { profile: "sme", subProfile: null },
    words: {
      employer: "", theEmployer: "the company", TheEmployer: "The company",
      payrollBank: "the payroll bank", ThePayrollBank: "The payroll bank",
      payrollBankName: "", hq: "Head office", site: "site",
      sites: "sites", salaryFile: "salary file",
      SalaryFile: "Salary file", fileFormat: "", staff: "staff",
    },
    wordsAr: {
      employer: "", theEmployer: "الشركة", TheEmployer: "الشركة",
      payrollBank: "بنك الرواتب", ThePayrollBank: "بنك الرواتب",
      payrollBankName: "", hq: "المقر الرئيسي", site: "موقع",
      sites: "مواقع", salaryFile: "ملف الرواتب",
      SalaryFile: "ملف الرواتب", fileFormat: "", staff: "الموظفون",
    },
    modules: {},
    payroll: { wps: "unconfirmed", wageDueDate: "unconfirmed" },
    rulePacks: {},
    reports: { packs: [], dashboards: {} },
    signing: { requests: [], letters: [] },
    templates: { requests: [], letters: [] },
    expiry: { kinds: [] },
    hr: {
      grades: { mode: "company", ladder: [] },
      leavePolicyIds: [], shiftPolicyIds: [], holidayCalendar: null,
      probationMonths: null,
    },
    finance: { chartTemplateId: null, postingRuleSetId: null,
      vatProfile: null, periodLockPolicy: null },
    regulated: { enabled: false, roles: [] },
    integrations: {},
    access: { roles: [], chairmanReadOnly: true, itSeesPay: false },
    retention: { classes: [] },
    security: {
      mfaRoles: ["hr", "gm", "it"],
      sessionIdleMinutes: 10,
      sessionAbsoluteMinutes: 480,
      ipAllowList: [],
      passwordMinLength: 12,
      externalShare: { allowed: false, expiryDays: 7 },
      stepUpIbanChange: true,
      hideAmountsDefault: false,
    },
    onboarding: { steps: [] },
    kind: "production",
  },
  // A lower layer may raise a floor, never lower it (spec 3.3).
  locks: [
    { path: "access.itSeesPay", rule: "fixed" },
    { path: "access.chairmanReadOnly", rule: "true" },
    { path: "security.stepUpIbanChange", rule: "true" },
    { path: "security.passwordMinLength", rule: "min", value: 12 },
    { path: "security.sessionIdleMinutes", rule: "max", value: 10 },
    { path: "security.sessionAbsoluteMinutes", rule: "max", value: 480 },
    { path: "identity.currency", rule: "fixed" },
    { path: "identity.timezone", rule: "fixed" },
  ],
};
