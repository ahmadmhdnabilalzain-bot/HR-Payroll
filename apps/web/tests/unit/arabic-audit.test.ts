import { auditCatalogs, forbidden, foldArabic, leaks, placeholders,
  structure, type Flat } from "@payroll/glossary";
import { describe, expect, it } from "vitest";

/**
 * Each scanner is shown to catch a planted violation, and to let a
 * clean control through: an empty result alone would prove nothing.
 */

const kinds = (xs: readonly { kind: string; key: string }[]): string[] =>
  xs.map((x) => `${x.kind} ${x.key}`);
const none = new Set<string>();

describe("structure", () => {
  it("finds a missing key, an extra key, a shape and an empty text", () => {
    const en: Flat = { "a.one": "x", "a.two": "y", "a.n": { one: "1",
      other: "2" }, "a.s": "z" };
    const ar: Flat = { "a.one": "س", "a.n": { one: "١", other: "٢" },
      "a.s": { one: "ص" }, "a.extra": " " };
    expect(kinds(structure(en, ar)).sort()).toEqual([
      "extra-key a.extra", "missing-key a.two", "shape a.n",
      "shape a.s"]);
    expect(kinds(structure({ k: "x" }, { k: "  " }))).toEqual(["empty k"]);
  });

  it("accepts all six Arabic plural forms", () => {
    const six = { zero: "a", one: "b", two: "c", few: "d", many: "e",
      other: "f" };
    expect(structure({ k: { one: "1", other: "2" } }, { k: six }))
      .toEqual([]);
  });
});

describe("placeholders", () => {
  it("finds a dropped, an added and a renamed placeholder", () => {
    const en: Flat = { a: "Hi {name}", b: "Hi", c: "Hi {name}",
      d: { one: "{count} day", other: "{count} days" } };
    const ar: Flat = { a: "مرحبا", b: "مرحبا {name}", c: "مرحبا {who}",
      d: { zero: "لا أيام", one: "يوم", two: "يومان", few: "{count}",
        many: "{count}", other: "{count}" } };
    expect(kinds(placeholders(en, ar)).sort())
      .toEqual(["placeholder a", "placeholder b", "placeholder c"]);
  });
});

describe("english leaks", () => {
  it("finds English-only and mixed text, not placeholders or acronyms", () => {
    const ar: Flat = { only: "Save the file", mixed: "احفظ ملف Report",
      ok1: "مرحبا {name}", ok2: "ملف PDF و CSV", ok3: "رقم IBAN",
      plural: { one: "One day", other: "يوم" } };
    expect(kinds(leaks(ar)).sort()).toEqual(["english-mixed mixed",
      "english-only only", "english-only plural"]);
  });
});

describe("forbidden Arabic wording", () => {
  const hit = (text: string): string[] =>
    kinds(forbidden({ k: text }, "ar", none));

  it("catches approval wording in its forms, with marks and prefixes", () => {
    for (const t of ["تم اعتماد الرواتب", "لم يُعتمد العرض", "بانتظار الاعتماد",
      "موافقات معلّقة", "وافق المدير", "الإجازة المُعتمدة", "تصديق الطلب",
      "تمت المصادقة على الطلب", "طلب مصادق عليه", "نوافق على الطلب",
      "أوافق على الطلب", "وافقوا على الطلب", "اعتمدوا الرواتب",
      "يعتمدون الرواتب"]) {
      expect(hit(t), t).toContain("ar-approved k");
    }
  });

  it("lets the sign off, book and decline words and authentication pass",
    () => {
      for (const t of ["التوقيع على الرواتب", "محجوزة", "مرفوضة",
        "رمز تطبيق المصادقة غير صحيح", "مطابقة السجلات", "يعتمد النظام"
          .replace("يعتمد", "يستند")]) {
        expect(hit(t), t).toEqual([]);
      }
    });

  it("catches compliance, lawfulness, law-requires, certified, guaranteed",
    () => {
      const cases: [string, string][] = [
        ["الشركة ممتثلة للوائح", "ar-compliant k"],
        ["متوافق مع القانون", "ar-compliant k"],
        ["مطابق للقانون", "ar-compliant k"],
        ["هذا الإجراء قانوني", "ar-lawful k"],
        ["يشترط القانون ذلك", "ar-law-requires k"],
        ["القانون يلزم صاحب العمل", "ar-law-requires k"],
        ["الحقل إلزامي", "ar-law-requires k"],
        ["مستند مصدّق", "ar-certified k"],
        ["الدفع مضمون", "ar-guaranteed k"],
        ["نضمن الدقة", "ar-guaranteed k"],
      ];
      for (const [text, kind] of cases) expect(hit(text), text).toContain(kind);
    });

  it("catches WPS wording, but not in a WPS-only message", () => {
    const flat: Flat = { plain: "ملف نظام حماية الأجور", wps: "WPS file",
      only: "نظام حماية الأجور" };
    expect(kinds(forbidden(flat, "ar", new Set(["only"]))).sort())
      .toEqual(["ar-wps plain", "ar-wps wps"]);
  });

  it("folds alef and hamza forms and removes marks", () => {
    expect(foldArabic("إِعْتِمَاد أَوَّل")).toBe("اعتماد اول");
  });
});

describe("forbidden English wording (the mirror)", () => {
  it("catches each group", () => {
    const flat: Flat = { a: "It is approved", b: "compliant", c: "lawful",
      d: "The law requires it", e: "certified", f: "guaranteed",
      g: "Wage Protection System", clean: "Sign off the run" };
    expect(kinds(forbidden(flat, "en", none)).sort()).toEqual(
      ["en-approved a", "en-compliant b", "en-guaranteed f",
        "en-law-requires d", "en-lawful c", "en-certified e",
        "en-wps g"].sort());
  });
});

describe("auditCatalogs", () => {
  const en: Flat = { "x.consent": "Your consent", "x.run": "Sign off" };
  const ar: Flat = { "x.consent": "موافقتك", "x.run": "اعتماد" };

  it("splits open gaps from allowed ones, with the reason", () => {
    const r = auditCatalogs({ en, ar, wpsOnlyKeys: none, allow: [
      { kind: "ar-approved", key: "x.consent", reason: "consent" }] });
    expect(kinds(r.open)).toEqual(["ar-approved x.run"]);
    expect(r.allowed.map((a) => a.reason)).toEqual(["consent"]);
    expect(r.unusedAllowances).toEqual([]);
  });

  it("reports an allowance that matches nothing", () => {
    const r = auditCatalogs({ en, ar: { "x.consent": "إذنك",
      "x.run": "توقيع" },
      wpsOnlyKeys: none, allow: [{ kind: "ar-approved", key: "x.gone",
        reason: "stale" }] });
    expect(r.open).toEqual([]);
    expect(r.unusedAllowances).toHaveLength(1);
  });
});

describe("hard-coded English in components", () => {
  it("catches each kind of planted text, and lets controls through",
    async () => {
      const { findInSource } = await import(
        "../../../../scripts/find-hardcoded-english.mjs");
      const planted = [
        "export const A = () => <p>Save the file</p>;",
        "export const B = () => <input aria-label=\"Search people\" />;",
        "export const C = () => <button title=\"Close it\">x</button>;",
        "export const D = () => <b>{ok ? \"Done now\" : \"Not yet\"}</b>;",
        "toast(\"Saved the change\");",
        "const cols = [{ header: \"Net pay\" }];",
      ];
      for (const code of planted) {
        expect((await findInSource(code)).length, code).toBeGreaterThan(0);
      }
      const clean = [
        "export const A = () => <p>{t(\"x.y\")}</p>;",
        "export const B = () => <p className=\"card wide\">{12}</p>;",
        "export const C = () => <p data-testid=\"save-button\">AED</p>;",
        "export const D = () => <i>MubinFlow</i>;",
        "export const E = () => <a href=\"#/home\">{n}</a>;",
        "// i18n-ok: a code\nexport const F = () => <p>Plain words</p>;",
      ];
      for (const code of clean) {
        expect(await findInSource(code), code).toEqual([]);
      }
    });

  it("finds none in apps/web/src: a new one cannot be added", async () => {
    const { scan } = await import(
      "../../../../scripts/find-hardcoded-english.mjs");
    const hits = await scan();
    const shown = hits.slice(0, 20).map((h: { file: string; line: number;
      text: string }) => `${h.file}:${h.line} ${h.text}`);
    expect(shown, "move the text into the i18n catalogues (en and ar)")
      .toEqual([]);
  }, 120_000);
});
