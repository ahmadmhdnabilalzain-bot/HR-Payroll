import { buildPack, type TenantPack } from "../src/pack";

/**
 * The demo small and medium company: a contractor with crews on site.
 * Fictional. It extends the SME layer only, so it carries the salary
 * file route `required` and none of the bank or insurer modules.
 */
export const MIRSAL: TenantPack = buildPack({
  packFormat: 1,
  manifest: {
    id: "mirsal-demo",
    kind: "client",
    extends: ["base@1", "sector-sme@1"],
    version: "1.0.0",
    createdAt: "2026-11-29",
    author: "demo",
  },
  config: {
    identity: {
      name: "Mirsal Demo Contracting",
      nameAr: "مرسال للمقاولات التجريبية",
      legalName: "Mirsal Demo Contracting (fictional)",
      emirate: "Sharjah",
      address: ["Head office, Industrial Area 0",
        "P.O. Box 0000, Sharjah", "United Arab Emirates",
        "Tel +971 0 000 0000, a fictional company"],
      letterhead: { tagline: "Human resources and payroll",
        footer: "Fictional demo data" },
    },
    sector: { subProfile: "construction" },
    words: { employer: "Mirsal Demo Contracting", staff: "workers" },
    wordsAr: { employer: "مرسال للمقاولات التجريبية" },
    kind: "sandbox",
  },
  assets: {},
});
