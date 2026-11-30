import { letterTemplates } from "@payroll/demo-data";
import { PACKS, resolvePack } from "@payroll/tenant";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildPayView } from "../../src/demo/data/pay";
import { INITIAL, reduce, type DemoState } from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { buildDoc } from "../../src/exitdocs/model";
import { settlementDocPdf } from "../../src/exitdocs/pdf";
import { CHOICES_DEFAULT, liveDoc } from "../../src/exitdocs/state";
import { ar } from "../../src/i18n/ar";
import { createT, flatten } from "../../src/i18n/t";
import { regulator, Regulator } from "../../src/tenant/say";
import { letterDocPdf } from "../../src/pdf/letter";
import { ensureArabicFonts } from "../../src/pdf/engine/arabic/fonts";
import { docStrings, pdfMode } from "../../src/pdf/engine/mode";
import { buildPdfBytes } from "../../src/pdf/engine/layout";
import {
  CATALOGUE_LETTER_AR,
  IT_BODY_AR,
  REQUEST_LETTER_AR,
  catalogueBodyAr,
  requestBodyAr,
  sameFields,
} from "../../src/pdf/letterAr";
import { demoCompany } from "../../src/tenant/company";
import { setTenantConfig } from "../../src/tenant/tenant";
import { chainFor } from "../../src/resign/model";
import { noticeFor } from "../../src/resign/notice";
import { resignationPdf } from "../../src/resign/pdf";
import { rowsOf } from "../../src/resign/model";
import { ARABIC } from "../../src/pdf/engine/arabic/script";

/**
 * Group G2: Arabic letter text, the settlement document and the
 * resignation letter as Arabic files, and no code point the fonts
 * cannot draw (that is what prints as "?").
 */
const d = buildDemoSource().at({});
const pay = buildPayView();
const x = pay.settlements[0]!;
const hr = personFor(d, "hr");
const run = (s: DemoState, ...a: Parameters<typeof reduce>[1][]): DemoState =>
  a.reduce(reduce, s);
const text = (b: Uint8Array): string => Buffer.from(b).toString("latin1");

afterEach(() => setTenantConfig(null));
let fonts: Awaited<ReturnType<typeof ensureArabicFonts>>;
beforeAll(async () => { fonts = await ensureArabicFonts(); });

/** Characters that draw nothing (bidi marks, odd spaces) need no glyph. */
const SILENT = /[ ​-‏‪-‮⁦-⁩؜﻿\n]/;
function uncovered(s: string): string[] {
  const out = new Set<string>();
  for (const ch of s) {
    if (SILENT.test(ch)) continue;
    const cp = ch.codePointAt(0)!;
    const ok = (["regular", "bold"] as const).every((w) =>
      fonts.ar[w].hasGlyphForCodePoint(cp) ||
      fonts.la[w].hasGlyphForCodePoint(cp));
    if (!ok) out.add(`U+${cp.toString(16).toUpperCase()}`);
  }
  return [...out];
}

describe("Arabic catalogue letters", () => {
  it("has an Arabic text for every request template, same fields", () => {
    for (const t of d.signing.templates) {
      const body = requestBodyAr(t);
      expect(body, t.id).not.toBeNull();
      if (REQUEST_LETTER_AR[t.id] !== undefined) {
        expect(sameFields(t.body, body!), t.id).toBe(true);
      }
      expect(ARABIC.test(body!), t.id).toBe(true);
    }
    expect(ARABIC.test(IT_BODY_AR)).toBe(true);
  });

  it("has an Arabic text for every setup catalogue letter", () => {
    for (const t of letterTemplates(demoCompany())) {
      const hit = CATALOGUE_LETTER_AR[t.id];
      expect(hit, t.id).toBeDefined();
      const en = t.body.replaceAll(
        /Zarqan Demo Bank|the bank/gi, "{company}");
      const fields = (s: string): string[] => [...s.matchAll(
        /\{([a-z]+)\}/g)].map((m) => m[1]!).filter((k) => k !== "company")
        .sort();
      expect(fields(hit!.body), t.id).toEqual(fields(en));
      expect(catalogueBodyAr(t.id, "الشركة")).toContain("الشركة");
    }
  });

  it("every code point of the Arabic letters is covered by the fonts", () => {
    const all = [
      ...Object.values(REQUEST_LETTER_AR).flatMap((v) => [v.name, v.body]),
      ...Object.values(CATALOGUE_LETTER_AR).flatMap((v) => [v.name,
        v.body]),
      IT_BODY_AR,
      ar.resign.letterBody, ar.resign.letterReason,
      ...Object.values(flatten(ar as never)).filter((v) =>
        typeof v === "string"),
    ].join("\n");
    expect(uncovered(all)).toEqual([]);
  });

  it("a letter file in Arabic is right to left and reads Arabic", () => {
    const tpl = d.signing.templates.find((t) =>
      t.id === "tpl-salary-certificate")!;
    const doc = letterDocPdf(d, "hr", { name: tpl.name, body: tpl.body,
      letterhead: tpl.letterhead, showsPay: true, employeeId: x.employeeId,
      choices: { purpose: "Bank loan" }, addressee: "To whom it may concern",
      on: d.people.asOf, chain: [], signed: [], draft: true },
    { lang: "ar" });
    expect(doc.lang).toBe("ar");
    expect(doc.title).toBe("شهادة راتب");
    expect(ARABIC.test((doc.sections[0]!.paragraphs ?? []).join(" ")))
      .toBe(true);
    expect(uncovered(docStrings(doc).join("\n"))).toEqual([]);
    const s = text(buildPdfBytes(doc));
    expect(s).toContain("/Type0");
  });

  it("an English letter file is unchanged", () => {
    const tpl = d.signing.templates[0]!;
    const doc = letterDocPdf(d, "hr", { name: tpl.name, body: tpl.body,
      letterhead: tpl.letterhead, showsPay: true, employeeId: x.employeeId,
      choices: {}, addressee: "A", on: d.people.asOf, chain: [],
      signed: [], draft: true });
    expect(doc.lang).toBeUndefined();
    expect(doc.title).toBe(tpl.name);
  });
});

describe("the settlement document in Arabic", () => {
  const doc = (lang?: "ar"): ReturnType<typeof settlementDocPdf> => {
    const b = buildDoc({ route: "resignation", noticeDays: 30,
      noticeServedDays: 30, wage: d.papers.contractSalary(x.employeeId),
      settlement: { gratuity: x.gratuity, leavePay: x.leavePay },
      dues: undefined });
    const s = run({ ...INITIAL, role: "hr" }, { type: "settle-doc-issue",
      draft: { employeeId: x.employeeId, route: "resignation",
        issuedBy: hr, issuedOn: d.people.asOf, lastDay: x.lastDay,
        payBy: x.due, noticeDays: 30, noticeServedDays: 30,
        choices: CHOICES_DEFAULT, lines: b.lines, total: b.total } });
    return settlementDocPdf(d, liveDoc(s, x.employeeId)!, lang);
  };

  it("takes lang and writes the file in Arabic", () => {
    const a = doc("ar");
    expect(a.lang).toBe("ar");
    expect(a.title).toBe(createT("ar")("exitdoc.pdfTitle"));
    expect(pdfMode(a)).toBe("rtl");
    expect(uncovered(docStrings(a).join("\n"))).toEqual([]);
    const s = text(buildPdfBytes(a));
    expect(s).toContain("/Type0");
  });

  it("Hide amounts still masks the Arabic file", () => {
    const hidden = buildPdfBytes({ ...doc("ar"), hideAmounts: true });
    expect(text(hidden)).not.toContain("191,702");
  });

  it("stays English when no language is given", () => {
    const e = doc();
    expect(e.lang).toBeUndefined();
    expect(e.title).toBe("Settlement document");
  });
});

describe("the resignation letter in Arabic", () => {
  const row = (letter: string) => {
    const n = noticeFor(d, d.people.personas().employeeId, d.people.asOf,
      createT("en"));
    if (!n.ok) throw new Error(n.text);
    const id = d.people.personas().employeeId;
    const s = run({ ...INITIAL, role: "employee" }, { type: "resign-new",
      draft: { employeeId: id, by: id, sentOn: d.people.asOf,
        lastDay: n.lastDay, noticeDays: n.noticeDays, payBy: n.payBy,
        reason: "", letter, edited: true, chain: chainFor(d, id) } });
    return rowsOf(d, s)[0]!;
  };

  it("an Arabic letter makes an Arabic file, with no '?' glyph", () => {
    const body = createT("ar")("resign.letterBody", { date: "٢٧ أكتوبر",
      to: "فاطمة", toRole: "مدير", company: "الشركة", role: "صراف",
      name: "خوسيه", number: "EB-1", days: 30, lastDay: "٢٦ نوفمبر",
      reasonLine: "" });
    const doc = resignationPdf(d, row(body));
    expect(doc.lang).toBe("ar");
    const strings = docStrings(doc).join("\n");
    expect(uncovered(strings)).toEqual([]);
    expect(strings).not.toContain("?");
    expect(text(buildPdfBytes(doc))).toContain("/Type0");
  });

  it("an English letter stays an English file", () => {
    const doc = resignationPdf(d, row("Dear HR,\n\nI resign."));
    expect(doc.lang).toBeUndefined();
    expect(doc.title).toBe("Resignation letter");
  });
});

describe("the regulator word follows the tenant", () => {
  it("a bank names the Central Bank, a company stays neutral", () => {
    const use = (id: string): void => {
      const r = resolvePack(PACKS[id]!);
      if (!r.ok) throw new Error(JSON.stringify(r.problems));
      setTenantConfig(r.config);
    };
    use("zarqan");
    expect(regulator()).toBe("the Central Bank");
    use("mirsal");
    expect(regulator()).toBe("the regulator");
    expect(Regulator()).toBe("The regulator");
    expect(regulator()).not.toMatch(/bank/i);
  });
});
