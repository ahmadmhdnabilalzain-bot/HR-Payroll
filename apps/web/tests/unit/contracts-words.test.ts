import { describe, expect, it } from "vitest";
import {
  CLAUSES, TEMPLATES, clauseOf, templateForKind, templateOf,
} from "../../src/contracts/clauses";
import { KINDS } from "../../src/contracts/model";
import { AR, EN, sayIn } from "../../src/contracts/words";
import { filesUnder, readWeb } from "../helpers/files";

const holes = (t: string): string[] =>
  [...t.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!).sort();
const ARABIC = /[؀-ۿ]/;

describe("Contracts words: English and Arabic", () => {
  it("the two files have the same keys", () => {
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
  });

  it("every key has the same {placeholders} in both", () => {
    for (const k of Object.keys(EN) as (keyof typeof EN)[]) {
      expect([k, holes(AR[k])]).toEqual([k, holes(EN[k])]);
    }
  });

  it("no text is empty and every Arabic text has Arabic letters", () => {
    for (const k of Object.keys(EN) as (keyof typeof EN)[]) {
      expect(EN[k].trim().length, k).toBeGreaterThan(0);
      const bare = AR[k].replace(/\{\w+\}/g, "");
      // a few are names or numbers only
      if (!["form.ownDefault"].includes(k)) {
        expect(ARABIC.test(bare), k).toBe(true);
      }
    }
  });

  it("never says 'approved' or claims a signature, in either language",
    () => {
      const all = [...Object.values(EN), ...Object.values(AR)].join("\n");
      expect(all).not.toMatch(/approv/i);
      expect(all).not.toMatch(/certif|compliant|legally valid/i);
      expect(EN["sign.note"]).toMatch(/not an electronic signature/i);
    });

  it("every key a screen asks for by name exists", () => {
    const files = filesUnder("src/contracts", [".ts", ".tsx"]);
    const used = new Set<string>();
    for (const f of files) {
      for (const m of readWeb(f).matchAll(/\bsay\(\s*"([\w.-]+)"/g)) {
        used.add(m[1]!);
      }
    }
    expect(used.size).toBeGreaterThan(100);
    expect([...used].filter((k) => !(k in EN))).toEqual([]);
  });

  it("the keys built from a status, kind, month, step or reason exist",
    () => {
      const ks = [
        ...["draft", "in-review", "signed-off", "active", "expiring",
          "expired", "renewed", "ended", "declined"].map((x) => `st.${x}`),
        ...KINDS.map((x) => `kind.${x}`),
        ...Array.from({ length: 12 }, (_, i) =>
          `mon.${String(i + 1).padStart(2, "0")}`),
        ...["created", "edited", "sent", "signed-off", "declined",
          "reopened", "renewed", "renewed-from", "ended", "ob-added",
          "ob-done", "ob-reopened", "doc-added", "doc-removed",
          "link-added", "link-removed"].map((x) => `hist.${x}`),
        ...["all", "expiring-30", "expiring-60", "expiring-90",
          "expired", "awaiting"].map((x) => `pre.${x}`),
        ...["open", "done", "overdue"].map((x) => `ob.${x}`),
        ...["all", "open", "overdue", "done"].map((x) => `obf.${x}`),
        ...["details", "steps", "obligations", "documents", "links",
          "history"].map((x) => `sec.${x}`),
        ...["deal", "purchase", "supplier"].flatMap((x) => [`lnk.${x}`,
          `lnk.search.${x}`, `lnk.free.${x}`]),
        ...["title", "party", "owner", "kind", "start", "end", "order",
          "notice", "months", "value", "employeeValue", "template",
          "clauses", "renewal", "note", "lead"].map((x) => `why.${x}`),
      ];
      expect(ks.filter((k) => !(k in EN))).toEqual([]);
    });

  it("fills a placeholder", () => {
    expect(sayIn("en")("reg.count", { n: 3 })).toBe("3 contracts shown.");
    expect(sayIn("ar")("reg.count", { n: 3 })).toContain("3");
    expect(sayIn("en")("ov.endsOn", { day: "1 Jan", who: "A" }))
      .toBe("Ends 1 Jan. Owner: A.");
  });
});

describe("the clause library and the templates", () => {
  it("has twelve clauses with distinct ids and both languages", () => {
    expect(CLAUSES).toHaveLength(12);
    expect(new Set(CLAUSES.map((c) => c.id)).size).toBe(12);
    for (const c of CLAUSES) {
      expect(c.title.en.length, c.id).toBeGreaterThan(2);
      expect(c.text.en.length, c.id).toBeGreaterThan(60);
      expect(ARABIC.test(c.title.ar), c.id).toBe(true);
      expect(ARABIC.test(c.text.ar), c.id).toBe(true);
    }
    for (const id of ["term", "renewal", "termination", "confidentiality",
      "payment", "liability", "governing-law", "data-protection",
      "force-majeure", "notices", "assignment", "variation"]) {
      expect(clauseOf(id), id).toBeDefined();
    }
  });

  it("clause wording holds no price, no figure and no claim", () => {
    for (const c of CLAUSES) {
      const all = `${c.text.en} ${c.title.en} ${c.text.ar} ${c.title.ar}`;
      expect(all, c.id).not.toMatch(/\d/);
      expect(all, c.id).not.toMatch(/AED|dirham|approv|certif/i);
    }
  });

  it("the governing law clause is neutral about the UAE courts", () => {
    const g = clauseOf("governing-law")!.text.en;
    expect(g).toMatch(/United Arab Emirates/);
    expect(g).toMatch(/courts/);
  });

  it("has five templates, one for each kind, naming only real clauses", () => {
    expect(TEMPLATES).toHaveLength(5);
    expect(TEMPLATES.map((t) => t.kind).sort()).toEqual([...KINDS].sort());
    for (const t of TEMPLATES) {
      expect(templateOf(t.id)).toBe(t);
      expect(templateForKind(t.kind)).toBe(t);
      expect(t.clauses.length, t.id).toBeGreaterThanOrEqual(5);
      expect(new Set(t.clauses).size).toBe(t.clauses.length);
      for (const id of t.clauses) expect(clauseOf(id), id).toBeDefined();
      expect(t.clauses).toContain("term");
      expect(ARABIC.test(t.title.ar) && ARABIC.test(t.about.ar)).toBe(true);
      expect(t.noticeDays).toBeGreaterThanOrEqual(0);
      expect(t.months).toBeGreaterThanOrEqual(1);
    }
  });

  it("the employee-related template holds no payment clause", () => {
    expect(templateForKind("employee").clauses).not.toContain("payment");
    expect(EN["form.noPay"]).toMatch(/no pay/i);
  });

  it("every clause is used by at least one template", () => {
    for (const c of CLAUSES) {
      expect(TEMPLATES.some((t) => t.clauses.includes(c.id)), c.id)
        .toBe(true);
    }
  });

  it("the drafting note is on screen in both languages", () => {
    expect(EN["lib.note"]).toMatch(/starting point/i);
    expect(EN["lib.note"]).toMatch(/lawyer/i);
    expect(EN["lib.note"]).toMatch(/not legal advice/i);
    expect(ARABIC.test(AR["lib.note"])).toBe(true);
  });
});
