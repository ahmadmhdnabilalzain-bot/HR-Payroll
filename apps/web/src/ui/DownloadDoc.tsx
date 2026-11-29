import type { ComponentProps } from "react";
import { DownloadPdf } from "../pdf";
import { DownloadData } from "./DownloadData";
import s from "./DownloadDoc.module.css";

/**
 * A document's downloads, side by side: "Download PDF" and the
 * "Download" menu (CSV and Excel), both made from the same `PdfDoc`.
 * Same props as `DownloadPdf`; the file name of the data files follows
 * the PDF's.
 */
export function DownloadDoc(p: ComponentProps<typeof DownloadPdf>) {
  return (
    <span className={s.pair}>
      <DownloadPdf {...p} />
      <DownloadData source={p.doc}
        {...(p.filename === undefined ? {} : { filename: p.filename })} />
    </span>
  );
}
