import { describe, expect, it } from "vitest";
import { AR as hirepolAr, EN as hirepol } from "../../src/hirepol/words";
import { AR as partAr, EN as part } from "../../src/partleave/words";
import { AR as advAr, EN as adv } from "../../src/leaveadv/words";
import { AR as dgAr, EN as dg } from "../../src/docgaps/words";

/** The probe reads a title that starts like an empty line as an empty
 * state; a Guide title must read as a heading, with Arabic beside it. */
const EMPTY = new RegExp("^(nothing|no [a-z]|none\\b|there (is|are) no|" +
  "you have no|no one)", "i");

const SETS: [string, Record<string, unknown>, Record<string, unknown>,
  string[]][] = [
  ["hirepol", hirepol, hirepolAr, ["chk.gt"]],
  ["partleave", part, partAr, ["g.list", "g.so", "g.bk"]],
  ["leaveadv", adv, advAr, ["g.t"]],
  ["docgaps", dg, dgAr, ["gT"]],
];

describe("Guide titles", () => {
  for (const [name, en, ar, keys] of SETS) {
    it(`${name}: titles read as headings, Arabic is present`, () => {
      for (const k of keys) {
        expect(String(en[k])).not.toMatch(EMPTY);
        expect(String(en[k]).length).toBeGreaterThan(10);
        expect(String(ar[k] ?? "").length).toBeGreaterThan(5);
      }
    });
  }
});
