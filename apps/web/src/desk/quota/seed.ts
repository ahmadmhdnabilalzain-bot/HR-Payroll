/**
 * Sample figures for the demo, FICTIONAL, offered by a button and then
 * logged like anything a person types. Nothing here is read until a
 * person chooses to use it. The company's own target and present split
 * replace it.
 */
export const SAMPLE_TARGET_FILS = 600_000_000;

/** A sample present split (fils per person), by the demo's staff id;
 * it adds up to the sample target. */
export const SAMPLE_PRESENT_FILS: Readonly<Record<string, number>> = {
  "emp-012": 210_000_000,
  "emp-013": 240_000_000,
  "emp-015": 150_000_000,
};
