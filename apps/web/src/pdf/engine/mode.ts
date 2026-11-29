import type { PdfCell, PdfDoc } from "../types";
import { ARABIC } from "./arabic/script";

/**
 * Which writer a document takes.
 *
 * - "en": the original writer (Helvetica, Latin only), byte for byte as
 *   it always was. A document with no Arabic letter in it.
 * - "shaped": a document whose text holds an Arabic letter but which did
 *   not ask for Arabic (`lang` is not "ar"): drawn left to right with the
 *   Arabic-capable fonts, so no letter is ever printed as "?".
 * - "rtl": a document that asks for Arabic (`lang: "ar"`): the page is
 *   mirrored, text reads right to left, tables run right to left.
 */
export type PdfMode = "en" | "shaped" | "rtl";

function cellStrings(c: PdfCell | undefined): string[] {
  return typeof c === "string" ? [c] : [];
}

/** Every string a document will print. */
export function docStrings(d: PdfDoc): string[] {
  const out: string[] = [d.title, d.subtitle ?? "", d.reference ?? "",
    d.verification ?? "", ...(d.to ?? [])];
  for (const [l, v] of d.meta ?? []) out.push(l, ...cellStrings(v));
  for (const s of d.sections) {
    out.push(s.heading ?? "", ...(s.paragraphs ?? []));
    for (const [l, v] of s.kvs ?? []) out.push(l, ...cellStrings(v));
    if (s.table !== undefined) {
      out.push(...s.table.columns);
      for (const r of [...s.table.rows, s.table.total ?? []]) {
        for (const c of r) out.push(...cellStrings(c));
      }
    }
  }
  for (const g of d.signers ?? []) out.push(g.name, g.role, g.signedOn);
  return out;
}

export function pdfMode(d: PdfDoc): PdfMode {
  if (d.lang === "ar") return "rtl";
  return docStrings(d).some((t) => ARABIC.test(t)) ? "shaped" : "en";
}
