import { describe, expect, it } from "vitest";
import { defaultLayout, strictLayout } from "../src/layout";
import { validateSif } from "../src/validate";
import { BASE, setField as set, text } from "./fixtures";

const checksum = (lines: string[], layout = strictLayout) =>
  validateSif(text(lines), layout, "2016-02-01")
    .filter((f) => f.code === "IBAN_CHECKSUM");

describe("strictLayout", () => {
  it("is the default layout with a failed mod 97 as an error", () => {
    expect({ ...strictLayout, ibanChecksum: undefined })
      .toEqual({ ...defaultLayout, ibanChecksum: undefined });
    expect(strictLayout.ibanChecksum).toBe("error");
    expect(defaultLayout.ibanChecksum).toBeUndefined();
  });

  it("reports a wrong check digit as an error, the default as a warning",
    () => {
      const bad = set(3, 4, "AE140240043520123456702");
      expect(checksum(bad).map((f) => f.severity)).toEqual(["error"]);
      expect(checksum(bad, defaultLayout).map((f) => f.severity))
        .toEqual(["warning"]);
    });

  it("has no finding for a right check digit", () => {
    expect(checksum([...BASE])).toEqual([]);
  });
});
