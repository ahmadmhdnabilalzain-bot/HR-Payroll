import type { DemoData } from "../demo/data/types";
import { formatDate } from "../i18n/format";
import { createT } from "../i18n/t";
import type { Lang } from "../i18n/types";
import { ARABIC } from "../pdf/engine/arabic/script";
import type { PdfDoc, PdfSigner } from "../pdf/types";
import { letterLines } from "./letter";
import { dayLong, type Row, statusText } from "./model";

/**
 * The resignation as a letter on paper: the text as sent (the prepared
 * wording or the person's edit), the person's own line as the first
 * signature, and each step's signature as it is made. The company name
 * and letterhead are the tenant's, drawn by the PDF layout on the
 * file only. A letter written in Arabic (the person's own text) is an
 * Arabic file: right to left, drawn with the engine's Arabic fonts, so
 * no letter is ever printed as "?". `lang` forces either.
 */
export function resignationPdf(d: DemoData, r: Row, lang?: Lang): PdfDoc {
  const ar = (lang ?? (ARABIC.test(r.letter ?? "") ? "ar" : "en")) === "ar";
  const L: Lang = ar ? "ar" : "en";
  const t = createT(L);
  const day = (iso: string): string => ar ? formatDate(iso, "ar")
    : dayLong(iso);
  const who = (id: string) => d.people.person(id);
  const last = r.chain[r.chain.length - 1];
  const to = last === undefined ? null : who(last.personId);
  const accepted = r.progress.phase === "accepted";
  const signers: PdfSigner[] = [
    { name: r.name, role: r.jobText, signedOn: r.sentOn },
    ...r.progress.signed.map((m, i) => ({ name: who(m.by)?.name[L] ?? m.by,
      role: who(m.by)?.role[L] ?? "", signedOn: m.on,
      stamp: accepted && i === r.progress.signed.length - 1 })),
  ];
  const waiting = r.progress.phase === "waiting"
    ? [statusText(d, r, t) + "."] : [];
  return {
    kind: "letter",
    ...(ar ? { lang: "ar" as const } : {}),
    title: t("resign.pdfTitle"),
    ...(accepted ? {} : { subtitle: t("resign.pdfNotYet") }),
    reference: r.reference,
    to: to === null ? [] : [to.name[L], to.role[L]],
    meta: [[t("resign.pdfEmployee"), `${r.name} (${
      who(r.employeeId)?.number ?? ""})`],
    [t("resign.pdfDate"), day(r.sentOn)],
    [t("resign.lastDay"), day(r.lastDay)]],
    sections: [{ paragraphs: [...letterLines(r.letter ?? ""), ...waiting] }],
    signers,
    verifyOf: { letterId: r.id, employeeId: r.employeeId },
  };
}
