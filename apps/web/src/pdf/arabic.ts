/**
 * The web PDF writer draws Latin text only (engine/encode.ts): an
 * Arabic letter would be written as "?". Until the Arabic PDF stage is
 * built (docs/arabic/pdf-plan.md) a document that holds Arabic is
 * refused here, never written with question marks. This is the one
 * place the rule lives: `buildPdfBytes` calls it, so every download,
 * print and share goes through it.
 */

/** Arabic, Arabic Supplement and Extended-A, and both Presentation Forms. */
const ARABIC = new RegExp("[\\u0600-\\u06FF\\u0750-\\u077F" +
  "\\u08A0-\\u08FF\\uFB50-\\uFDFF\\uFE70-\\uFEFF]");

export class ArabicPdfError extends Error {
  readonly code = "ARABIC_PDF_NOT_BUILT";
  constructor() {
    super("This document holds Arabic text; the PDF writer cannot draw it.");
    this.name = "ArabicPdfError";
  }
}

/** True when any text in the value (nested rows, cells, notes) is Arabic. */
export function hasArabic(v: unknown): boolean {
  if (typeof v === "string") return ARABIC.test(v);
  if (Array.isArray(v)) return v.some(hasArabic);
  if (v !== null && typeof v === "object") {
    return Object.values(v).some(hasArabic);
  }
  return false;
}

/** Throws ArabicPdfError when the document holds Arabic. */
export function assertNoArabic(doc: unknown): void {
  if (hasArabic(doc)) throw new ArabicPdfError();
}
