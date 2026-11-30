import { describe, expect, it } from "vitest";
import { diffVersions, rollbackTo, verifyHistory } from "@payroll/tenant";
import { C, say } from "../../src/config-versions/copy";
import { plain } from "../../src/config-versions/plain";
import { seedHistory } from "../../src/config-versions/seed";
import { AREAS } from "../../src/nav/areas/config-versions";

const h = seedHistory("Rana Haddad", "Omar Test");

describe("configuration versions demo history", () => {
  it("has five sound versions built from the Zarqan pack", () => {
    expect(h).toHaveLength(5);
    expect(verifyHistory(h)).toEqual([]);
    expect(h[4]!.who).toBe("Rana Haddad");
  });

  it("says changes in both languages", () => {
    const d = diffVersions(h[2]!, h[3]!);
    expect(d.changes.map((c) => plain(c, "en"))).toEqual([
      'Word hq: "Main office" to "Head office".']);
    expect(plain(d.changes[0]!, "ar")).toContain("Head office");
    const m = diffVersions(h[3]!, h[4]!);
    expect(plain(m.changes[0]!, "en")).toBe(
      "Module warnings switched on.");
  });

  it("refuses to go back across the locked idle setting", () => {
    expect(rollbackTo(h, 1, "a", "d", "r").ok).toBe(false);
    expect(rollbackTo(h, 3, "a", "d", "r").ok).toBe(true);
  });

  it("every string has Arabic with the same placeholders", () => {
    const holes = (t: string): string[] => t.match(/\{\w+\}/g) ?? [];
    for (const [k, p] of Object.entries(C)) {
      expect(p.ar, k).not.toBe("");
      expect(holes(p.ar).sort(), k).toEqual(holes(p.en).sort());
      expect(`${p.en} ${p.ar}`.toLowerCase(), k).not.toContain("approved");
    }
    expect(say(C.restores, "en", { n: 2 })).toBe("Restores version 2");
  });

  it("is a read area for HR, the GM and IT", () => {
    expect(AREAS[0]!.roles).toEqual(["hr", "gm", "it"]);
  });
});
