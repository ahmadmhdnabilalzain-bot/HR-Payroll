import { TRN_FORMAT_NOTE } from "@payroll/contract";
import { participantIdFor } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { checkTrn } from "../src/tax/trn";

describe("checkTrn (pure)", () => {
  it("15 digits is valid with TIN and participant id", () => {
    const r = checkTrn("100000000000003");
    expect(r).toEqual({ valid: true, problems: [], tin: "1000000000",
      participantId: participantIdFor("100000000000003"),
      note: TRN_FORMAT_NOTE });
    expect(r.participantId).toEqual({ scheme: "0235", id: "1000000000" });
  });
  it.each(["10000000000000", "1000000000000AB", " 100000000000003"])(
    "%s is NOT_15_DIGITS", (t) => {
      expect(checkTrn(t)).toEqual({ valid: false,
        problems: ["NOT_15_DIGITS"], tin: null, participantId: null,
        note: TRN_FORMAT_NOTE });
    });
});
