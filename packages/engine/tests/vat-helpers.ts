import fc from "fast-check";
import {
  ledgerFils,
  makeRates,
  type DecidedTreatment,
  type LedgerFils,
  type VatLineInput,
  type VatRates,
} from "../src/index";

/** The pack-shaped rates of the 2021 guide example (secondary). */
export const RATES: VatRates = makeRates(500n, "HALF_UP", "secondary",
  "convention");

/** The same rate as a primary text would give it. */
export const RATES_OFFICIAL: VatRates = makeRates(500n, "HALF_UP",
  "official", "official");

export const F = (n: bigint | number): LedgerFils => ledgerFils(BigInt(n));

export const TREATMENTS: readonly DecidedTreatment[] = ["standard", "zero",
  "exempt", "out-of-scope", "reverse-charge"];

const fil = fc.bigInt({ min: 0n, max: 1_000_000_000_000n });

/** 1 to 6 lines of any non-import treatment, with unique ids. */
export const linesArb: fc.Arbitrary<VatLineInput[]> = fc.array(
  fc.record({ net: fil, treatment: fc.constantFrom(...TREATMENTS) }),
  { minLength: 1, maxLength: 6 },
).map((rows) => rows.map((r, i) => ({ id: `l${i}`, net: F(r.net),
  treatment: r.treatment })));

/** Signed lines of one sign per treatment group are all positive. */
export const permille = fc.array(fc.integer({ min: 0, max: 1000 }),
  { minLength: 6, maxLength: 6 });
