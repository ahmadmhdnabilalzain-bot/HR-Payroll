import { useState } from "react";
import { useOptionalDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import type { T } from "../i18n/t";
import b from "../ui/button.module.css";
import { amountsHidden } from "../ui/mask";
import { MoreMenu } from "../ui/templates/Menu";
import { shareReport } from "../ui/templates/reportPdf";
import { downloadPdf, printPdf } from "./make";
import { carriesAmount } from "./amounts";
import type { PdfDoc } from "./types";
import s from "./pdf.module.css";

type Viewer = { hideAmounts: boolean; role: string } | undefined;

/** The doc with the viewer's rule OR-ed in: hidden amounts or the IT
 * role mask every amount in the file; nothing turns that off. */
export function withViewer(doc: PdfDoc, state: Viewer): PdfDoc {
  const hide = doc.hideAmounts === true ||
    (state !== undefined && amountsHidden(state));
  return { ...doc, hideAmounts: hide };
}

/** A doc as this viewer may take it away. */
export function usePdfDoc(doc: PdfDoc): PdfDoc {
  return withViewer(doc, useOptionalDemo()?.state);
}

/**
 * A letter that states an amount is not made while amounts are hidden:
 * a masked letter is of no use, so the tap says why and makes no file
 * (walkfix 18). Reports, statements and payslips keep their masked file.
 */
export function refusedWhileHidden(doc: PdfDoc): boolean {
  return doc.kind === "letter" && doc.hideAmounts === true &&
    carriesAmount(doc);
}

type DocSource = PdfDoc | (() => PdfDoc);
const resolve = (d: DocSource): PdfDoc => typeof d === "function" ? d() : d;

/**
 * The file for one tap: the doc with the viewer's rule, or the plain
 * reason it is refused (nothing is made, and no audit line is written).
 * The Arabic PDF stage is built by the writer, so a screen's own doc is
 * always the file, in either language.
 */
function fileFor(src: DocSource, state: Viewer, t: T)
  : { doc: PdfDoc } | { refused: string } {
  const doc = withViewer(resolve(src), state);
  return refusedWhileHidden(doc)
    ? { refused: t("tpl.showAmountsFirst") } : { doc };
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
  const { t } = useLocale();
  const state = useOptionalDemo()?.state;
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState("");
  const run = async (): Promise<void> => {
    if (busy) return;
    const f = fileFor(p.doc, state, t);
    if ("refused" in f) { setSaid(f.refused); return; }
    setBusy(true);
    p.onRun?.();
    try {
      await downloadPdf(f.doc, p.filename);
      setSaid("");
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
            const f = fileFor(p.doc, state, t);
            if ("refused" in f) { setSaid(f.refused); return; }
            void printPdf(f.doc, p.filename).then(() => setSaid(""));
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
 * the screen. Same masking and the same refusal as the download.
 */
export function PrintPdf(p: { doc: PdfDoc | (() => PdfDoc);
  english?: PdfDoc | (() => PdfDoc);
  filename?: string; label?: string; className?: string;
  onRun?: () => void }) {
  const { t } = useLocale();
  const state = useOptionalDemo()?.state;
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState("");
  const run = async (): Promise<void> => {
    if (busy) return;
    const f = fileFor(p.doc, state, t);
    if ("refused" in f) { setSaid(f.refused); return; }
    setBusy(true);
    p.onRun?.();
    try {
      await printPdf(f.doc, p.filename);
      setSaid("");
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
