/**
 * A proposed repair for a typed value. It is only ever a proposal: a
 * "Fix to ..." chip the person taps. Nothing is changed until they do.
 */
export interface Fix {
  /** The chip: "Fix to 2026-11-01". */
  label: string;
  /** The text the cell would hold. */
  text: string;
  /** What was read and changed, in plain words (shown beside the chip). */
  why: string;
}
