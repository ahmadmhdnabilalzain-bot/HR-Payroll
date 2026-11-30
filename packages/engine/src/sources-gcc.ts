import type { RuleSource } from "./rules/types";

/**
 * GCC nationals' home-scheme contributions: the pages and instruments
 * of docs/research/2026-11-30-gcc-reverify.md. Tier 1 is statute
 * text, tier 2 an official page. Where no address was read the url
 * is empty and the note names the instrument: none is invented.
 */
const NOTE = "docs/research/2026-11-30-gcc-reverify.md";
const GCC_PAGE = "https://www.gpssa.gov.ae/pages/en/services/gcc-overview";

const page = (what: string): RuleSource => ({ url: GCC_PAGE,
  note: `GPSSA, GCC overview, tier 2, ${what}, page "Last Updated ` +
    `08/04/2025", re-read 30 Nov 2026 (${NOTE})` });

export const GCC_SOURCES: Record<string, RuleSource> = {
  GCC_PAGE_BH: page("Bahrain private (SIO) rows"),
  GCC_PAGE_OM: page("Oman private (Social Protection Fund) row"),
  GCC_PAGE_SA: page("Saudi Arabia private (GOSI) row"),
  GCC_PAGE_KW: page("Kuwait (PIFSS) row, KD cap and floor"),
  GCC_PAGE_QA: page("Qatar (GRSIA) row, QR 6,000 ceiling"),
  GCC_C64_ART2: { url: "", note: "Cabinet Resolution 64 of 2024, " +
    "Article 2, tier 1, read in full on 29 Nov 2026 " +
    "(docs/research/2026-11-29-emiratisation-nafis-gcc.md); not " +
    "re-read on 30 Nov 2026" },
  GCC_DUE_DAY: { url: "", note: "GPSSA, registration of GCC nationals, " +
    "tier 2, page updated 26 Nov 2026 " +
    "(docs/research/2026-11-29-emiratisation-nafis-gcc.md); not " +
    "re-verified today" },
  GCC_LATE: { url: "", note: "GPSSA news, late penalties for GCC " +
    "employees, tier 2, 7 Jul 2025. The re-check of 30 Nov 2026 did " +
    "not find 0.1% a day on the GCC pages, the unified law or " +
    "Cabinet Resolution 18 of 2007 (" + NOTE + ")" },
  GCC_CONVENTION: { url: "", note: "Engine convention, tier n/a: " +
    "half-up rounding to the fils" },
};
