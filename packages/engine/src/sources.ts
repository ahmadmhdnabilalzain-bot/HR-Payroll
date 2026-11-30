import { EngineError } from "./errors";
import { deepFreeze } from "./freeze";
import type { RuleSource } from "./rules/types";
import { EMIRATISATION_SOURCES } from "./sources-emiratisation";
import { TAX_SOURCES } from "./sources-tax";

const LAW_URL = "https://uaelegislation.gov.ae/en/legislations/1541";

const UAE_GOV_BASE = "https://u.ae/en/information-and-services/jobs/" +
  "Sector-of-employment/employment-in-the-private-sector/";

const LEG = "https://uaelegislation.gov.ae/en/legislations/";
const DL33 = "Federal Decree-Law 33 of 2021, ";
const ER1 = "Cabinet Resolution 1 of 2022 (Executive Regulation), ";
const DL57 = "Federal Decree-Law 57 of 2023, ";
const L7 = "Federal Law 7 of 1999, ";
const DIFC_EL = "https://www.difc.com/business/laws-and-regulations/" +
  "legal-database/difc-laws/employment-law-difc-law-no-2-of-2019";
const DIFC = "DIFC Employment Law, DIFC Law No. 2 of 2019 (Consolidated " +
  "Version 5, July 2025), ";
const L7_CAVEAT = " (site English text; later amendments not read)";

/** One source per article, so a param names the clause it reads. */
const ARTICLES: Record<string, RuleSource> = {
  DL33_ART1: { url: LAW_URL, note: DL33 + "Article 1 (definitions)" },
  DL33_ART17: { url: LAW_URL, note: DL33 + "Article 17(1)" },
  DL33_ART18: { url: LAW_URL, note: DL33 + "Article 18" },
  DL33_ART19: { url: LAW_URL, note: DL33 + "Article 19(1)-(5)" },
  DL33_ART21: { url: LAW_URL, note: DL33 + "Article 21" },
  DL33_ART25: { url: LAW_URL, note: DL33 + "Article 25(1)-(2)" },
  DL33_ART28: { url: LAW_URL, note: DL33 + "Article 28(2)" },
  DL33_ART29: { url: LAW_URL, note: DL33 + "Article 29(1)" },
  DL33_ART30: { url: LAW_URL, note: DL33 + "Article 30(1)-(2)" },
  DL33_ART31: { url: LAW_URL, note: DL33 + "Article 31(2)-(3)" },
  DL33_ART30_4: { url: LAW_URL, note: DL33 + "Article 30(4)" },
  DL33_ART31_1: { url: LAW_URL, note: DL33 + "Article 31(1)" },
  DL33_ART32: { url: LAW_URL, note: DL33 + "Article 32(1)-(4)" },
  DL33_ART33: { url: LAW_URL, note: DL33 + "Article 33(1)-(2)" },
  DL33_ART34: { url: LAW_URL, note: DL33 + "Article 34" },
  DL33_ART39: { url: LAW_URL, note: DL33 + "Article 39(1)(c)" },
  DL33_ART31_4: { url: LAW_URL, note: DL33 + "Article 31(4) (sick leave " +
    "is not paid when the illness results from misconduct)" },
  ER1_2022_ART20: { url: LEG + "1547", note: ER1 + "Article 20 (no sick " +
    "leave for illness caused by alcohol or drugs, or by breach of " +
    "safety instructions)" },
  DL33_ART9: { url: LAW_URL, note: DL33 + "Article 9(1)-(6)" },
  DL33_ART43: { url: LAW_URL, note: DL33 + "Article 43(1)-(5)" },
  DL33_ART44: { url: LAW_URL, note: DL33 +
    "Article 44 (heading and list read; body not read closely)" },
  DL33_ART45: { url: LAW_URL, note: DL33 + "Article 45 (list read)" },
  DL33_ART53: { url: LAW_URL, note: DL33 + "Article 53" },
  DL33_ART51_3: { url: LAW_URL, note: DL33 + "Article 51(3) (part of a " +
    "year, in proportion)" },
  DL33_ART51_4: { url: LAW_URL, note: DL33 + "Article 51(4) (days of " +
    "absence without pay are not counted)" },
  ER1_2022_ART15: { url: LEG + "1547", note: ER1 + "Article 15(2)" },
  ER1_2022_ART19: { url: LEG + "1547", note: ER1 + "Article 19(1)" },
  ER1_2022_ART19_2: { url: LEG + "1547", note: ER1 + "Article 19(2) " +
    "(the cash equivalent of leave on termination is paid on the " +
    "basic salary)" },
  DL57_ART4: { url: LEG + "2254", note: DL57 + "Article 4(1)" },
  DL57_ART5: { url: LEG + "2254", note: DL57 + "Article 5(2)" },
  DL57_ART10: { url: LEG + "2254", note: DL57 + "Article 10(2)" },
  DL57_ART11: { url: LEG + "2254", note: DL57 + "Article 11(3)-(4)" },
  DL57_ART12: { url: LEG + "2254", note: DL57 + "Article 12" },
  DIFC_EL_66_7: { url: DIFC_EL, note: DIFC + "Article 66(7)(a)-(b)" },
  DIFC_EL_66_8: { url: DIFC_EL, note: DIFC + "Article 66(8)(a)-(c)" },
  DIFC_EL_66_17: { url: DIFC_EL, note: DIFC + "Article 66(17)" },
  DIFC_EL_66_1_3: { url: DIFC_EL, note: DIFC + "Article 66(1)-(3)" },
  DIFC_EL_65: { url: DIFC_EL, note: DIFC + "Articles 65(1)-(3), 66(7)(c)" },
  GPSSA_FAQ_BASE: { url: "https://gpssa.gov.ae/pages/en/help/faq",
    note: "GPSSA FAQ (read 30 Nov 2026): contribution salary in the " +
      "private sector is basic salary plus benefits and regular " +
      "allowances; the exact allowance list is not read" },
  L7_ART1: { url: LEG + "1111", note: L7 + "Article 1(d)" + L7_CAVEAT },
  L7_ART2: { url: LEG + "1111", note: L7 + "Article 2" + L7_CAVEAT },
  L7_ART10: { url: LEG + "1111", note: L7 + "Article 10" + L7_CAVEAT },
};

/** Frozen: callers cannot change a source that every pack shares. */
export const SOURCES: Record<string, RuleSource> = deepFreeze({
  ...ARTICLES,
  ...TAX_SOURCES,
  ...EMIRATISATION_SOURCES,
  LAW_33_2021: {
    url: LAW_URL,
    note: "Federal Decree-Law 33 of 2021, Articles 29 and 51",
  },
  UAE_GOV_EOSB: {
    url: UAE_GOV_BASE + "end-of-service-benefits-for-employees-in-" +
      "the-private-sector",
    note: "Official summary on u.ae (a government page, not the legal " +
      "text of the law)",
  },
  UAE_GOV_LEAVES: {
    url: UAE_GOV_BASE + "Types-of-leaves",
    note: "Official summary on u.ae (a government page, not the legal " +
      "text of the law)",
  },
  ARABIAN_BUSINESS_EOSB: {
    url: "https://www.arabianbusiness.com/business/" +
      "uae-gratuity-rules-how-to-calculate-end-of-service-pay",
    note: "Secondary press summary of a MOHRE post",
  },
  X0PA_EOSB_CALC: {
    url: "https://x0pa.com/calculators/end-of-service-gratuity/",
    note: "Secondary vendor calculator",
  },
  MR340_2026_SUMMARY: {
    url: UAE_GOV_BASE + "payment-of-wages",
    note: "Ministerial Resolution 340 of 2026. The u.ae page is a summary. " +
      "The official Ministry text (English PDF, 6 pages) was read on 29 " +
      "Nov 2026: Art 1(1) due on the first day of each month, Art 2 the " +
      "85 per cent test, in force 1 June 2026 (docs/legal/2026-11-29-" +
      "quote-verification.md rows 3.01 and 3.02). This pack still cites " +
      "it as secondary until the status is reviewed",
  },
  RESEARCH_EMIRATISATION: {
    url: "",
    note: "docs/research/2026-11-25-gpssa-emiratisation-nafis.md, " +
      "snippet level; primary MOHRE text not read",
  },
  ENGINE_CONVENTION: {
    url: "",
    note: "engine convention, not law",
  },
  HYPOTHETICAL: {
    url: "",
    note: "hypothetical change, not law",
  },
  EXPENSE_MAP_DESIGN: {
    url: "",
    note: "design choice, not law: docs/research/2026-11-29-expense-" +
      "category-account-map.md, section 5; confirm with the accountant",
  },
});

export function sourceOf(id: string): RuleSource {
  const source = Object.hasOwn(SOURCES, id) ? SOURCES[id] : undefined;
  if (source === undefined) {
    throw new EngineError("UNKNOWN_SOURCE", `Unknown source id: ${id}`, {
      id,
    });
  }
  return source;
}
