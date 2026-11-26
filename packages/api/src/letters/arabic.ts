import type { TemplateBody } from "@payroll/contract";

/**
 * A letter of a right-to-left script: Hebrew, Arabic, Syriac, Thaana,
 * NKo, Samaritan, Mandaic and Arabic Supplement and Extended-A/B
 * (U+0590 to U+08FF), presentation forms A and B (U+FB1D to U+FDFF,
 * U+FE70 to U+FEFF), Arabic Extended-C (U+10EC0 to U+10EFF) and the
 * Arabic Mathematical Alphabetic Symbols (U+1EE00 to U+1EEFF).
 */
export const RTL_LETTER = new RegExp("[\\u0590-\\u08ff\\ufb1d-\\ufdff" +
  "\\ufe70-\\ufeff\\u{10ec0}-\\u{10eff}\\u{1ee00}-\\u{1eeff}]", "u");

/** Bidi controls: never kept in template text or merge values. */
export const BIDI_CONTROLS = new RegExp("[\\u061c\\u200e\\u200f" +
  "\\u202a-\\u202e\\u2066-\\u2069]", "g");

export const hasRtl = (texts: readonly string[]) =>
  texts.some((t) => RTL_LETTER.test(t));

/**
 * Whether a template version needs a native review before issue: an
 * Arabic template, or any template whose text holds an Arabic letter
 * (so an "en" template cannot carry unreviewed Arabic to an employee).
 */
export function needsNativeReview(lang: "en" | "ar", body: TemplateBody)
  : boolean {
  return lang === "ar" || hasRtl([body.title, ...body.paragraphs]);
}

/** The body without bidi controls (they would reorder printed text). */
export function withoutBidi(body: TemplateBody): TemplateBody {
  return { title: body.title.replace(BIDI_CONTROLS, ""),
    paragraphs: body.paragraphs.map((p) => p.replace(BIDI_CONTROLS, "")) };
}
