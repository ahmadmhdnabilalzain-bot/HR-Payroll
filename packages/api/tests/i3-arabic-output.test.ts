import { describe, expect, it } from "vitest";
import { needsNativeReview, RTL_LETTER } from "../src/letters/arabic";
import { CERT, letterWorld } from "./helpers/letter-world";

const body = (title: string) => ({ title, paragraphs: ["x"] });

/** Re-review I-3: the gate reads the rendered letter, every block. */
describe("Arabic anywhere in a letter needs a native review", () => {
  it("covers every Arabic block, astral ones included", () => {
    for (const ch of ["ب", "ݐ", "ࢠ", "ﭐ", "ﺍ",
      "\u{1ee00}", "\u{10ec0}"]) {
      expect(RTL_LETTER.test(`a${ch}b`), ch.codePointAt(0)!.toString(16))
        .toBe(true);
      expect(needsNativeReview("en", body(`T ${ch}`))).toBe(true);
    }
    expect(RTL_LETTER.test("plain English 123")).toBe(false);
  });

  it("an English letter with Arabic typed in is refused", async () => {
    const w = await letterWorld("i3a");
    const r = await w.issue(w.s.hr, "noc", { employeeId: w.s.emp.report,
      inputs: { "input.addressee": "إلى من يهمه الأمر",
        "input.purpose": "Loan" } });
    expect([r.status, r.body.error.code])
      .toEqual([422, "ARABIC_NOT_REVIEWED"]);
    const ok = await w.issue(w.s.hr, "noc", { employeeId: w.s.emp.report,
      ...CERT });
    expect(ok.status, ok.text).toBe(201);
  });

  it("a template's bidi controls are dropped when it is saved",
    async () => {
      const w = await letterWorld("i3b");
      const t = await w.req(w.s.hr, "POST", "/v1/letter-templates", {
        kind: "noc", name: "R", lang: "en", body: { title: "Note‮A",
          paragraphs: ["To: {{input.addressee}}⁦"] } });
      expect(t.status, t.text).toBe(201);
      expect(t.body.versions[0].body).toEqual({ title: "NoteA",
        paragraphs: ["To: {{input.addressee}}"] });
    });
});
