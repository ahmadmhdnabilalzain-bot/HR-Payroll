import { buildPack, type TenantPack } from "../src/pack";

/**
 * The demo bank's client layer (a pack): only what is special about this
 * client. Everything else comes from the base and bank layers. The
 * words here are the bank's own name; the screens read them through the
 * tenant words, never as literals.
 */
export const ZARQAN: TenantPack = buildPack({
  packFormat: 1,
  manifest: {
    id: "zarqan-demo",
    kind: "client",
    extends: ["base@1", "sector-bank@1"],
    version: "1.0.0",
    createdAt: "2026-11-29",
    author: "demo",
  },
  config: {
    identity: {
      name: "Zarqan Demo Bank",
      nameAr: "بنك زرقان التجريبي",
      legalName: "Zarqan Demo Bank (fictional)",
      emirate: "Abu Dhabi",
      address: ["Head office, Corniche Road West",
        "P.O. Box 0000, Abu Dhabi", "United Arab Emirates",
        "Tel +971 0 000 0000, a fictional company"],
      letterhead: { tagline: "Human resources and payroll",
        footer: "Fictional demo data" },
    },
    words: { employer: "Zarqan Demo Bank",
      payrollBankName: "Zarqan Demo Bank" },
    wordsAr: { employer: "بنك زرقان التجريبي",
      payrollBankName: "بنك زرقان التجريبي" },
    kind: "sandbox",
  },
  assets: {},
});
