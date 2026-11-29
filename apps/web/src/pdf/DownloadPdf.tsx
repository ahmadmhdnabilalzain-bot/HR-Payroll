import { useState } from "react";
import { useOptionalDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import type { T } from "../i18n/t";
import b from "../ui/button.module.css";
import { amountsHidden } from "../ui/mask";
import { MoreMenu } from "../ui/templates/Menu";
import { shareReport } from "../ui/templates/reportPdf";
import { ArabicPdfError } from "./arabic";
import { downloadPdf, printPdf } from "./make";
import type { PdfDoc } from "./types";
import s from "./pdf.module.css";

/** The doc with the viewer's rule OR-ed in: hidden amounts or the IT
 * role mask every amount in the file; nothing turns that off. */
export function withViewer(doc: PdfDoc,
  state: { hideAmounts: boolean; role: string } | undefined): PdfDoc {
  const hide = doc.hideAmounts === true ||
    (state !== undefined && amountsHidden(state));
  return { ...doc, hideAmounts: hide };
}

/** A doc as this viewer may take it away. */
export function usePdfDoc(doc: PdfDoc): PdfDoc {
  return withViewer(doc, useOptionalDemo()?.state);
}

type DocSource = PdfDoc | (() => PdfDoc);
const resolve = (d: DocSource): PdfDoc => typeof d === "function" ? d() : d;

/**
 * The one place the Arabic rule is applied to the buttons. The writer
 * draws Latin text only (pdf/arabic.ts). In Arabic mode a screen that
 * offers an `english` builder gets that file and a note saying so;
 * without one the screen's own doc is tried, and a doc that holds
 * Arabic is refused with the reason, never written with "?". Returns
 * the note to show (empty when there is nothing to say).
 */
async function make(p: { doc: DocSource; english?: DocSource | undefined },
  lang: string, t: T, run: (doc: PdfDoc) => Promise<void>)
  : Promise<string> {
  const inArabic = lang === "ar";
  const src = inArabic && p.english !== undefined ? p.english : p.doc;
  try {
    await run(resolve(src));
  } catch (err) {
    if (err instanceof ArabicPdfError) return t("tpl.pdfNoArabic");
    throw err;
  }
  return inArabic ? t("tpl.pdfInEnglish") : "";
}

/**
 * "Download PDF" (44 px, ink) and a small menu with Print and Share
 * link. The doc may be a function, so its rows are only gathered on
 * the click; the writer loads then too.
 */
export function DownloadPdf(p: { doc: PdfDoc | (() => PdfDoc);
  /** The English file to give in Arabic mode (else the doc is tried). */
  english?: PdfDoc | (() => PdfDoc);
  filename?: string; menu?: boolean; label?: string;
  /** Runs on the tap, before the file is made (an audit entry). */
  onRun?: () => void }) {
  const { t, lang } = useLocale();
  const state = useOptionalDemo()?.state;
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState("");
  const run = async (): Promise<void> => {
    if (busy) return;
    setBusy(true);
    p.onRun?.();
    try {
      setSaid(await make(p, lang, t, (doc) =>
        downloadPdf(withViewer(doc, state), p.filename)));
    } finally {
      setBusy(false);
    }
  };
  const share = async (): Promise<void> => {
    const title = (typeof p.doc === "function" ? p.doc() : p.doc).title;
    const r = await shareReport(title);
    if (r === "copied") setSaid(t("tpl.linkCopied", { title }));
    else if (r === "none") setSaid(t("tpl.shareFailed"));
  };
  return (
    <span className={s.wrap} data-pdf="">
      <button type="button" className={`${b.btn} ${b.primary} ${s.btn}`}
        aria-busy={busy} onClick={() => { void run(); }}>
        {busy ? t("tpl.pdfMaking") : (p.label ?? t("tpl.pdf"))}
      </button>
      {p.menu !== false && (
        <MoreMenu label={t("tpl.pdfMenu")} items={[
          { label: t("tpl.print"), onSelect: () => {
            void make(p, lang, t, (doc) =>
              printPdf(withViewer(doc, state), p.filename)).then(setSaid);
          } },
          { label: t("tpl.share"), onSelect: () => { void share(); } }]} />
      )}
      {said !== "" && <span className={s.said} role="status">{said}</span>}
    </span>
  );
}

/**
 * "Print": the same official PDF as the download, opened in a tab so
 * the viewer's print is one click. Never the browser's print sheet of
 * the screen. Same masking as the download.
 */
export function PrintPdf(p: { doc: PdfDoc | (() => PdfDoc);
  english?: PdfDoc | (() => PdfDoc);
  filename?: string; label?: string; className?: string;
  onRun?: () => void }) {
  const { t, lang } = useLocale();
  const state = useOptionalDemo()?.state;
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState("");
  const run = async (): Promise<void> => {
    if (busy) return;
    setBusy(true);
    p.onRun?.();
    try {
      setSaid(await make(p, lang, t, (doc) =>
        printPdf(withViewer(doc, state), p.filename)));
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <button type="button" aria-busy={busy}
        className={p.className ?? `${b.btn} ${b.quiet} ${s.btn}`}
        onClick={() => { void run(); }}>
        {p.label ?? t("tpl.print")}
      </button>
      {said !== "" && <span className={s.said} role="status">{said}</span>}
    </>
  );
}
