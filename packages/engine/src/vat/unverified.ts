/**
 * The open items of the VAT engine. Every place where the text read is
 * silent, NOT FOUND or in conflict surfaces one of these codes in the
 * result, with the note or register reference that holds the question.
 * A result that carries none of them still claims nothing: the engine
 * proposes, a named person decides, and the FTA or the advisor confirm.
 *
 * Refs: "note" is docs/research/2026-11-29-uae-vat-finance-rules.md;
 * "register" is docs/legal/register.md; "second pass" is
 * docs/legal/2026-11-29-second-pass.md; "R" rows and "Q" items are the
 * note's rule table and open questions.
 */
export const UNVERIFIED = {
  RATE_SOURCE_SECONDARY: {
    basis: "The standard rate is read from the rule pack, where it rests " +
      "on a worked example in the 2021 FTA guide; the article that sets " +
      "the rate is not printed in the note",
    ref: "note 1 (rate article absent), spec 3.7, pack ae-vat",
  },
  ROUNDING_TIE_CONVENTION: {
    basis: "ER 61 says nearest fils on a mathematical rounding; it does " +
      "not say how an exact half is settled, so half-up is an engine " +
      "convention",
    ref: "note 1.2 (ER 61), pack ae-vat vatRounding",
  },
  ROUNDING_LEVEL_NOT_STATED: {
    basis: "ER 61 does not say whether tax is rounded per line or per " +
      "document; it is rounded once per document and treatment group, " +
      "then shared to lines by largest remainder",
    ref: "note R06, 2.2 (P6 12.2), spec 3.7",
  },
  TEXT_VERSION_ER59_60: {
    basis: "The particulars of ER 59 and 60 are from the English PDF, an " +
      "older consolidation than the portal text amended on 1 Sep 2026; " +
      "any change to them is not seen",
    ref: "note 1.1, 1.2, quote check row 4.30",
  },
  EINVOICE_FIELD_LIST_NOT_APPLIED: {
    basis: "The UAE data dictionary and the PINT-AE specification were " +
      "not found; only the ER 59 and 60 particulars are checked, not " +
      "the electronic field list",
    ref: "note 2.2, Q12",
  },
  ER60_8_CLAUSES_NOT_READ: {
    basis: "ER 60(8) lifts items (1)(e), (2) and (3) for an electronic " +
      "credit note; only item (1)(e) is read, so clauses (2) and (3) " +
      "are still asked of an electronic credit note",
    ref: "note 1.2 (ER 60(8))",
  },
  CREDIT_NOTE_RECIPIENT_PARTICULARS_AMBIGUOUS: {
    basis: "ER 60(1) asks for the supplier's and the recipient's " +
      "details without the registrant condition ER 59(1)(c) has; the " +
      "recipient's name and address are asked of every credit note and " +
      "the registration number only of a registrant",
    ref: "note 1.2 (ER 60(1) against ER 59(1)(c))",
  },
  CONSIDERATION_INCLUDES_TAX_NOT_STATED: {
    basis: "ER 59(5) tests the consideration against the simplified " +
      "invoice limit; the note does not say whether consideration " +
      "includes tax, so the gross amount is tested",
    ref: "note 1.2 (ER 59(5))",
  },
  CREDIT_NOTE_CHAIN_TEXT_PORTAL_ONLY: {
    basis: "The rule that a later credit note starts from the value " +
      "adjusted by the earlier ones is from the portal text of ER " +
      "60(1)(e); the English PDF does not have it",
    ref: "note 1.2, quote check row 4.30, R07",
  },
  ISSUE_DEADLINE_CONFLICT: {
    basis: "DL 67 and ER 59(13) say 14 days; MD 243 as amended says 14 " +
      "business days for an electronic invoice. The stricter calendar " +
      "days are used",
    ref: "note 1.2, 2.3, Q2",
  },
  DESIGNATED_ZONE_LIST_NOT_READ: {
    basis: "A designated zone is an input flag; the Cabinet list and " +
      "ER 51 beyond clauses (1) and (10) were not read, so the flag " +
      "changes no treatment and the code must be chosen by a person",
    ref: "note 1.8, Q8, R24",
  },
  REVERSE_CHARGE_SCOPE_PARTIAL: {
    basis: "Reverse charge follows DL 48(1) and ER 48(3)-(5) for a " +
      "non-resident supplier; domestic reverse-charge cases (oil and " +
      "gas, scrap metal) were not read",
    ref: "note 1.3, Q29",
  },
  VAT201_LAYOUT_2021_GUIDE: {
    basis: "The VAT 201 boxes follow the 2021 guide; the current form " +
      "and any 2026 change were not found",
    ref: "note 1.8, Q9, second pass V13 (STILL NOT FOUND)",
  },
  APPORTION_FUTURE_TEXT_COMMENCEMENT: {
    basis: "The value-of-supplies text of ER 55(6)-(7) is future text, " +
      "from the first tax year commencing after 1 Oct 2027 as the FTA " +
      "consolidation annotates it; the Gazette text was not seen",
    ref: "note 1.6, register SP02, second pass V5, Q4",
  },
  APPORTION_INPUT_RATIO_FORMULA_SECONDARY: {
    basis: "The in-force input-tax ratio is taken from ER 55(7) as the " +
      "English PDF words it and from the 2019 financial services guide " +
      "read through a third-party mirror; which input tax sits in the " +
      "two terms is therefore an input",
    ref: "note 1.6 (CONFLICT), P5 5.1.3, Q28",
  },
  APPORTION_ROUNDING_NOT_STATED: {
    basis: "Whole-percent rounding is stated only in the future text; " +
      "the input-tax ratio is not rounded to a percent here",
    ref: "note 1.6 (ER 55(7)(c))",
  },
  APPORTION_DENOMINATOR_UNRESOLVED: {
    basis: "Whether interest and margin income count in the denominator " +
      "is not resolved; the figures are inputs, never inferred",
    ref: "note 1.6, Q4, register SP02",
  },
  APPORTION_ANNUAL_TEXT_COMMENCEMENT: {
    basis: "The annual adjustment and the actual-use test are read in " +
      "the Arabic amendments page (my translation); their commencement " +
      "is not confirmed",
    ref: "note 1.6 (ER 55(9)-(11)), second pass V5",
  },
  CASH_LIMIT_NOT_FOUND: {
    basis: "The Ministerial decision that sets the cash limit under ER " +
      "54(3) was not found; the limit is empty, a cash payment is " +
      "flagged and nothing is blocked",
    ref: "note 1.6, R17, register SP03, Q3",
  },
  TAX_POINT_ADVANCE_EXTENT: {
    basis: "A payment before the other events sets the tax point (DL " +
      "25); that it fixes the supply only to the amount received is " +
      "the rule table's reading, not a quoted sentence",
    ref: "note 1.3 (DL 25), R09",
  },
  TAX_POINT_PERIODIC_YEAR_ANCHOR: {
    basis: "DL 26(1) names the day on which a year has lapsed; the " +
      "note does not quote what the year runs from, so the caller " +
      "supplies that day",
    ref: "note 1.3 (DL 26(1))",
  },
  BAD_DEBT_TEXT_PARTIAL: {
    basis: "Only DL 64 is quoted. A partial write-off, the part of the " +
      "tax relieved, the Executive Regulation conditions and the " +
      "return box that carries the relief are not in the note",
    ref: "note 1.2 (DL 64), R08",
  },
  BAD_DEBT_RECIPIENT_CLOCK_START: {
    basis: "DL 64 says the recipient reverses input tax if unpaid for " +
      "over six months; the starting day is not quoted, the day of " +
      "supply is used",
    ref: "note 1.2 (DL 64), R08, R16",
  },
  MONTH_END_CLAMP: {
    basis: "Six months from a day that does not exist in the target " +
      "month is clamped to that month's last day; the text is silent",
    ref: "note 1.2 (DL 64)",
  },
} as const satisfies Record<string, { basis: string; ref: string }>;

export type UnverifiedCode = keyof typeof UNVERIFIED;

export const UNVERIFIED_CODES = Object.keys(UNVERIFIED) as UnverifiedCode[];

export interface Unverified {
  code: UnverifiedCode;
  basis: string;
  ref: string;
}

export function flag(code: UnverifiedCode): Unverified {
  return { code, ...UNVERIFIED[code] };
}

/** The distinct flags of the given codes, in registry order. */
export function flagsOf(codes: Iterable<UnverifiedCode>): Unverified[] {
  const set = new Set(codes);
  return UNVERIFIED_CODES.filter((c) => set.has(c)).map(flag);
}

/** A result carries its open items; the engine only proposes. */
export interface Proposed {
  readonly status: "proposed";
  readonly unverified: readonly Unverified[];
}
