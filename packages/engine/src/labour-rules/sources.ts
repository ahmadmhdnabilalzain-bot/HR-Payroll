import type { RuleSource } from "../rules/types";

/**
 * Sources of the labour-rules pack. Each is a page or instrument opened
 * in docs/research/2026-11-30-labour-rules-sources.md (retrieved 30 Nov
 * 2026); the note says the tier, the clause and what the text does and
 * does not say. The controller may move these into the registry later.
 */
const R = "docs/research/2026-11-30-labour-rules-sources.md";
const LEG = "https://uaelegislation.gov.ae/en/legislations/";
const MOHRE = "https://www.mohre.gov.ae/en/";
const NEWS = MOHRE + "media-center/news/";
const U_AE = "https://u.ae/en/information-and-services/jobs/" +
  "Sector-of-employment/employment-in-the-private-sector/";

const src = (url: string, note: string): RuleSource =>
  ({ url, note: `${note} (${R})` });

const SERVICES: Record<string, RuleSource> = {
  LR_S22_C4: src(MOHRE + "services/issuancerenewal-of-employment-" +
    "contracts-2022", "Tier 1 official, MOHRE service page, condition " +
    "4: the application is submitted within 60 days of entry or change " +
    "of status; permits may be renewed 60 days before expiry. A " +
    "service condition, not a statute article"),
  LR_S23_C7: src(MOHRE + "services/transfer-work-permit-2022",
    "Tier 1 official, MOHRE service page, condition 7: the new work " +
    "permit application is submitted within 90 days of cancellation of " +
    "the previous one"),
  LR_S19_ICP: src("https://icp.gov.ae/en/services-details/?serviceid=" +
    "64afe3c1035448005bd52e68", "Tier 1 official, ICP residency " +
    "cancellation page (dated 11 Dec 2024): grace of 180, 90, 60 or 30 " +
    "days by category, then AED 50 a day"),
};

const LAW: Record<string, RuleSource> = {
  LR_DL33_ART35: src(LEG + "1541", "Tier 1 official, DL 33/2021 Art " +
    "35: notice does not start before the day after the scheduled " +
    "return from leave, unless both parties agree otherwise; leave " +
    "types are not listed"),
  LR_DL33_ART9: src(LEG + "1541", "Tier 1 official, DL 33/2021 Art " +
    "9(1)-(2): probation up to six months; not more than once with " +
    "one employer; it counts within the service period"),
  LR_ER_ART18: src(LEG + "1547", "Tier 1 official, Executive " +
    "Regulation Art 18: part-time annual leave by working hours, " +
    "minimum five working days a year, a part of a day counts as a " +
    "full day"),
  LR_ER_ART30: src(LEG + "1547", "Tier 1 official, Executive " +
    "Regulation Art 30: part-time gratuity is the full-time gratuity " +
    "times annual contract hours over annual full-time hours; none for " +
    "temporary work or under a year"),
  LR_DL33_ART13: src(LEG + "1541", "Tier 1 official, DL 33/2021 Art " +
    "13(1): worker files kept at least two years after service ends"),
  LR_DL33_ART6_4: src(LEG + "1541", "Tier 1 official, DL 33/2021 Art " +
    "6(4): the employer may not charge the worker recruitment and " +
    "employment fees and costs, directly or indirectly"),
  LR_PDPL_ART5_7: src(LEG + "1972", "Tier 1 official, DL 45/2021 Art " +
    "5(7): personal data is not kept after its purpose is exhausted " +
    "unless anonymised; no retention number is stated for applicants"),
};

const WPS_ILOE: Record<string, RuleSource> = {
  LR_MR340_ART2: src(MOHRE + "assets/download/9e530b2e/Ministerial%20" +
    "Resolution%20No.%200340%20of%202026.pdf.aspx", "Tier 1 official, " +
    "MOHRE Ministerial Resolution 340/2026 Arts 1 to 3 and Annex 1: " +
    "due on the 1st of the next month, the 85% test, the steps by day, " +
    "in force 1 June 2026; no fine amount is in the text"),
  LR_ILOE_SITE: src("https://www.iloe.ae/", "Tier 2 official " +
    "operator site: Category A basic salary AED 16,000 or below, AED 5 " +
    "a month plus VAT, benefit up to AED 10,000; Category B above, AED " +
    "10 plus VAT, benefit up to AED 20,000"),
  LR_ILOE_NEWS: src(NEWS + "13/12/2023/fines-to-be-imposed-on-workers-" +
    "who-fail-to-comply-with-the-unemployment-insurance-scheme",
    "Tier 1 official, MOHRE notice of 13 Dec 2023: AED 60 or AED 120 a " +
    "year, subscribe within four months of a permit issued after 1 " +
    "Oct 2023, AED 400 fine; not re-checked for 2026"),
};

const EMIRATISATION: Record<string, RuleSource> = {
  LR_EM_S7: src(MOHRE + "guidance-and-awareness-portal-new/" +
    "emiratisation-targets", "Tier 1 official, MOHRE Emiratisation " +
    "targets page: 2% annual growth for 50 or more staff"),
  LR_EM_S8: src(NEWS + "22/6/2026/mohre-30-june-final-deadline-for-" +
    "achieving-private-sector-emiratisation-targets-for-the-first-half",
    "Tier 1 official, MOHRE news of 22 Jun 2026: 1% in each half, 30 " +
    "June final deadline, AED 10,000 a month (AED 120,000 a year) per " +
    "unfilled post from 1 July 2026"),
  LR_EM_S11: src(U_AE + "emiratis-employment-in-private-sector",
    "Tier 1 official, u.ae page (updated 24 Nov 2026): 10 per cent by " +
    "the end of 2026; 20 to 49 staff maintain the total from 2026; " +
    "2024 and 2025 amounts for that band"),
  LR_EM_S10: src(NEWS + "31/12/2025/mohre-raises-minimum-wage-for-" +
    "emiratis-in-the-private-sector-to-aed-6000-per-month-effective-1",
    "Tier 1 official, MOHRE news of 31 Dec 2025: minimum wage AED " +
    "6,000 from 1 January 2026"),
  LR_EM_S12: src(U_AE + "gcc-nationals-working-in-the-private-sector",
    "Tier 1 official, u.ae page (updated 15 Oct 2026): GCC nationals " +
    "are not counted towards the quota"),
};

const GPSSA: Record<string, RuleSource> = {
  LR_GPSSA_GCC: src("https://www.gpssa.gov.ae/pages/en/services/gcc-" +
    "overview", "Tier 1 official, GPSSA GCC overview (updated 08 Apr " +
    "2025): home-country scheme via GPSSA; end-of-service gratuity " +
    "only for service before the extension system applied"),
};

export const LABOUR_SOURCES: Record<string, RuleSource> = {
  ...SERVICES, ...LAW, ...WPS_ILOE, ...EMIRATISATION, ...GPSSA,
};
