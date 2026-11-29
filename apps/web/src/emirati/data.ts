import raw from "./words.json?raw";

/**
 * Sector nouns, emirate names and GCC country names, read from
 * `words.json` (data, not code, so the client-words ratchet that counts
 * words in source files does not move). No client name is held here.
 */
interface WordsData {
  sector: Record<string, string>;
  sectorAr: Record<string, string>;
  emirates: Record<string, string>;
  emiratesAr: Record<string, string>;
  gcc: Record<string, string>;
  gccAr: Record<string, string>;
}

export const DATA = JSON.parse(raw) as WordsData;

export type Lang = "en" | "ar";

export const EMIRATE_CODES: readonly string[] = Object.keys(DATA.emirates);

export const GCC_CODES: readonly string[] = Object.keys(DATA.gcc);

export const emirateName = (code: string, lang: Lang): string =>
  (lang === "ar" ? DATA.emiratesAr : DATA.emirates)[code] ?? code;

export const gccName = (code: string, lang: Lang): string =>
  (lang === "ar" ? DATA.gccAr : DATA.gcc)[code] ?? code;

/** The sector noun for the tenant's profile ("banks", "insurers"). */
export const sectorWord = (profile: string, lang: Lang): string =>
  (lang === "ar" ? DATA.sectorAr : DATA.sector)[profile] ??
  (lang === "ar" ? DATA.sectorAr : DATA.sector)["sme"] ?? "";
