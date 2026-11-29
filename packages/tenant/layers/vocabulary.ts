/**
 * Vocabulary that belongs to one sector's demo seed (spec 8.1 and 5.6).
 * It is data for the pack lint and the acceptance tests, not for any
 * screen: a pack of another sector must not carry it. Kept outside
 * `src` so the audit of client words in code does not count the list
 * that guards against them.
 */
import type { SectorProfile } from "../src/config";

/** Words that read as the demo bank's own (departments, jobs, places,
 * the employer sense of "bank"). */
export const BANK_SEED_WORDS: RegExp = new RegExp("\\b(Teller|" +
  "Corporate banking|Retail and branches|Khalidiya|Al Ain branch|" +
  "Branch manager|Core banking|Credit and risk|Relationship manager|" +
  "the bank('s)?)\\b", "i");

/** Per sector: what a pack of ANOTHER sector must not contain. A
 * sector with no seed vocabulary yet has none. */
export const SEED_WORDS: Readonly<Record<SectorProfile, RegExp | null>> = {
  bank: BANK_SEED_WORDS,
  insurer: null,
  sme: null,
};

/** Wording that would state a legal or regulatory status. A pack or a
 * layer never says any of these (ledger 24t: no such claim). */
export const CLAIM_WORDS: readonly string[] = ["lawful", "compliant",
  "complies", "exempt", "certified", "licen[cs]ed", "regulated by",
  "approved by", "guarantee", "100 ?%", "central bank", "supervis"];
export const CLAIM_PATTERN = new RegExp(CLAIM_WORDS.join("|"), "i");
