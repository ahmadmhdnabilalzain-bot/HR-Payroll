import type { ReconPeriod } from "../demo/data/recon-types";
import { downloadText } from "../lib/download";
import { toCsv } from "../lib/csv";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { DownloadPdf } from "../pdf";
import { amountsHidden, maskMoney, useMaskText } from "../ui/mask";
import { MoreMenu } from "../ui/templates";
import { whoIs } from "../lib/dayWho";
import { csvRows, reconDoc, type DocInput } from "./doc";
import { useRecon } from "./model";

/** The page's downloads: the official PDF, and the CSV in a menu. */
export function useDocInput(period: ReconPeriod): DocInput {
  const { lang } = useLocale();
  const mask = useMaskText();
  const r = useRecon(period);
  const { data } = r;
  return { label: r.label, result: r.result, statement: r.statement,
    classWord: data.recon.classWord,
    resolutionWord: data.recon.resolutionWord, mask,
    who: (id) => whoIs(data, id),
    preparedBy: r.loaded === null ? null : whoIs(data, r.loaded.by),
    signed: r.signed, date: (iso) => formatDate(iso, lang),
    file: r.loaded?.file ?? r.statement.fileName };
}

/**
 * PDF on the demo letterhead (amounts masked in the file while hidden
 * or for the IT role: the PDF engine does it) and CSV. The CSV is the
 * one seam for a spreadsheet file: swap `download` for the shared
 * DownloadData when it lands.
 */
export function ReconDownloads(p: { period: ReconPeriod }) {
  const { t } = useLocale();
  const input = useDocInput(p.period);
  const r = useRecon(p.period);
  const hidden = amountsHidden(r.state);
  const name = `bank-reconciliation-${p.period}`;
  const download = (): void => downloadText(`${name}.csv`,
    toCsv(csvRows(input).map((row) => row.map((c) => typeof c === "string"
      ? maskMoney(c) : c))), "text/csv;charset=utf-8");
  return (
    <>
      <DownloadPdf doc={() => reconDoc(input)} filename={`${name}.pdf`}
        menu={false} />
      <MoreMenu items={[{ label: t("swRecon.dlCsv"), onSelect: download,
        disabled: hidden, hint: t("swRecon.dlHint") }]} />
    </>
  );
}
