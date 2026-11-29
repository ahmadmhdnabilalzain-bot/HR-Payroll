import { downloadBytes, downloadText } from "../lib/download";
import {
  baseName, csvOfSheets, sheetsFor, type ExportSource,
} from "../lib/exportData";
import { toXlsx, XLSX_TYPE } from "../lib/xlsx";
import { useOptionalDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { pdfName } from "../pdf";
import type { PdfDoc } from "../pdf/types";
import { MoreMenu } from "./templates/Menu";
import { useOptionalToast } from "./Toast";

/**
 * "Download": a small menu with CSV and Excel (and nothing else), the
 * data twin of "Download PDF". The source is the rows a screen draws,
 * or the same `PdfDoc` its PDF is made from; it may be a function so
 * the rows are only gathered on the click. The viewer's rule is
 * applied to the file here: hidden amounts or the IT role make every
 * amount the mask. With `blocked`, both items wait until amounts are
 * shown (a report's older rule).
 */
export function DownloadData(p: {
  source: ExportSource | (() => ExportSource);
  /** The file name, with or without an extension; a PDF document's
   * own name is the default. */
  filename?: string;
  blocked?: boolean;
  label?: string;
}) {
  const { t } = useLocale();
  const state = useOptionalDemo()?.state;
  const toast = useOptionalToast();
  const get = (): { sheets: ReturnType<typeof sheetsFor>; base: string } => {
    const src = typeof p.source === "function" ? p.source() : p.source;
    const named = p.filename ?? (Array.isArray(src) ? "download"
      : pdfName(src as PdfDoc));
    return { sheets: sheetsFor(src, state), base: baseName(named) };
  };
  const done = (name: string): void =>
    toast?.show(t("tpl.downloaded", { name }));
  const csv = (): void => {
    const { sheets, base } = get();
    downloadText(`${base}.csv`, csvOfSheets(sheets),
      "text/csv;charset=utf-8");
    done(`${base}.csv`);
  };
  const xlsx = (): void => {
    const { sheets, base } = get();
    downloadBytes(`${base}.xlsx`, toXlsx(sheets), XLSX_TYPE);
    done(`${base}.xlsx`);
  };
  const hint = t("tpl.hiddenCsv");
  return (
    <span data-download="">
      <MoreMenu text={p.label ?? t("tpl.download")}
        label={t("tpl.downloadAs")} items={[
          { label: t("tpl.downloadCsv"), onSelect: csv,
            disabled: p.blocked === true, hint },
          { label: t("tpl.downloadXlsx"), onSelect: xlsx,
            disabled: p.blocked === true, hint }]} />
    </span>
  );
}
