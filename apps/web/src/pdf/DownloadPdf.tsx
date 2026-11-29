import { useState } from "react";
import { useOptionalDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { amountsHidden } from "../ui/mask";
import { MoreMenu } from "../ui/templates/Menu";
import { shareReport } from "../ui/templates/reportPdf";
import { downloadPdf } from "./make";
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

/**
 * "Download PDF" (44 px, ink) and a small menu with Print and Share
 * link. The doc may be a function, so its rows are only gathered on
 * the click; the writer loads then too.
 */
export function DownloadPdf(p: { doc: PdfDoc | (() => PdfDoc);
  filename?: string; menu?: boolean; label?: string }) {
  const { t } = useLocale();
  const state = useOptionalDemo()?.state;
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState("");
  const run = async (): Promise<void> => {
    if (busy) return;
    setBusy(true);
    try {
      const doc = typeof p.doc === "function" ? p.doc() : p.doc;
      await downloadPdf(withViewer(doc, state), p.filename);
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
          { label: t("tpl.print"), onSelect: () => print() },
          { label: t("tpl.share"), onSelect: () => { void share(); } }]} />
      )}
      {said !== "" && <span className={s.said} role="status">{said}</span>}
    </span>
  );
}
