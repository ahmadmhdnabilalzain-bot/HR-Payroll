import type { RuleSource } from "./rules/types";

/**
 * Emiratisation, Nafis, GCC nationals and pension: the pages and
 * instruments of docs/research/2026-11-29-emiratisation-nafis-gcc.md
 * (section 1 gives each id and its tier). Where the note prints no
 * address, the url is empty and the note names the instrument: no
 * address is invented here. Every page was read on 29 Nov 2026 unless
 * the note says it came from an earlier note.
 */
const NOTE = "docs/research/2026-11-29-emiratisation-nafis-gcc.md";
const U_AE = "https://u.ae/en/information-and-services/jobs/" +
  "Sector-of-employment/employment-in-the-private-sector/";

const src = (note: string, url = ""): RuleSource =>
  ({ url, note: `${note} (${NOTE})` });

export const EMIRATISATION_SOURCES: Record<string, RuleSource> = {
  EM_U1: src("u.ae, Employing Emiratis in the private sector, tier 2, " +
    "updated 24 Nov 2026", U_AE + "emiratis-employment-in-private-sector"),
  EM_U2: src("u.ae, GCC nationals working in the private sector, tier " +
    "2, updated 15 Oct 2026"),
  EM_M1: src("MoHRE guidance page, Emiratisation targets, tier 2, " +
    "modified 26 Nov 2026"),
  EM_M2: src("MoHRE news, minimum wage AED 6,000, tier 2, 31 Dec 2025"),
  EM_R663: src("Ministerial Resolution 663 of 2022, tier 1, read in full"),
  EM_R455: src("Ministerial Resolution 455 of 2023, tier 1, read in full"),
  EM_C43: src("Cabinet Resolution 43 of 2025, tier 1, read in full; the " +
    "Gazette date was not read"),
  EM_C64: src("Cabinet Resolution 64 of 2024, tier 1, read in full"),
  EM_G1: src("GPSSA, GCC overview, tier 2, page updated 8 Apr 2025"),
  EM_G2: src("GPSSA, registration of GCC nationals, tier 2, page " +
    "updated 26 Nov 2026"),
  EM_G3: src("GPSSA news, late penalties for GCC employees, tier 2, " +
    "7 Jul 2025"),
  EM_G4: src("GPSSA news, contribution account salary, tier 2, " +
    "23 Feb 2025"),
  EM_G5: src("GPSSA news, who Decree-Law 57 covers, tier 2, 26 Aug 2024"),
  EM_U3: src("u.ae, Pensions and social security for UAE citizens, " +
    "tier 2, updated 14 Oct 2026"),
  EM_CB: src("CBUAE Rulebook, Emiratization violations regulation " +
    "C 6/2025, tier 1, read in full, in force 14 Oct 2025"),
  EM_CBUAE_PR: src("CBUAE press release of 22 Apr 2026, sector " +
    "targets, tier 2, taken from an earlier research note and not " +
    "re-opened"),
  EM_NOT_READ: src("Ministerial Resolution 279 of 2022 (counting and " +
    "contribution mechanics): no readable text was found"),
  EM_NAFIS_SNIPPET: src("Nafis programme pages: not reachable, search " +
    "snippets only, nothing read in full"),
};
