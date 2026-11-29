import { describe, expect, it } from "vitest";
import {
  TAX_TREATMENTS,
  decideTreatment,
  isDecided,
  type TaxTreatment,
} from "../src/ledger";

const code = (c: string) => expect.objectContaining({ code: c });

describe("decideTreatment", () => {
  it("a decided code is its own treatment", () => {
    for (const t of TAX_TREATMENTS.filter(isDecided)) {
      expect(decideTreatment(t, null)).toBe(t);
      expect(decideTreatment(t, t)).toBe(t);
    }
  });

  it("an undetermined code has no default: a person must choose", () => {
    expect(() => decideTreatment("undetermined", null))
      .toThrowError(code("TREATMENT_NOT_DECIDED"));
    expect(() => decideTreatment("undetermined", "undetermined"))
      .toThrowError(code("TREATMENT_NOT_DECIDED"));
  });

  it("a chosen, decided treatment resolves it", () => {
    for (const t of TAX_TREATMENTS.filter(isDecided)) {
      expect(decideTreatment("undetermined", t)).toBe(t);
    }
  });

  it("a choice cannot override a decided code", () => {
    expect(() => decideTreatment("standard", "zero"))
      .toThrowError(code("TREATMENT_CONFLICT"));
  });

  it("the list is the seven treatments, one of them open", () => {
    expect(TAX_TREATMENTS).toHaveLength(7);
    const open: TaxTreatment[] = TAX_TREATMENTS.filter((t) => !isDecided(t));
    expect(open).toEqual(["undetermined"]);
  });
});
