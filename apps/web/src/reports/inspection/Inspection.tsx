import { hrefOf } from "../../demo/route";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { PageHead } from "../../ui/templates";
import type { ViewProps } from "../../views";
import { PrintPdf } from "../../pdf";
import { DownloadData } from "../../ui/DownloadData";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { PackBody, packPdf } from "./Pack";
import { useLivePack } from "./live";
import { useAuditData } from "./load";
import s from "./audit.module.css";

/** X33: one page per month of evidence for an inspector, printable. */
export function Inspection(p: ViewProps) {
  const { t } = useLocale();
  const d = useAuditData();
  const key = d.months.find((m) => m.key === p.rest[1])?.key ??
    d.months.at(-1)!.key;
  const pack = d.packs[key]!;
  const live = useLivePack(pack, key);
  return (
    <div className={s.page}>
      <PageHead title={t("swReports.ipTitle")}
        state={{ word: live.statusText }}
        lede={t("swReports.ipLede")}
        actions={(
          <>
            <DownloadDoc doc={() => packPdf(live, t)} menu={false} />
            <PrintPdf doc={() => packPdf(live, t)}
              className={`${b.btn} ${b.secondary} ${s.tap}`} />
            <DownloadData label={t("swReports.ipDownload")}
              filename={`payroll-register-${key}`}
              source={() => [{ name: t("swReports.pkRegister"),
                title: t("swReports.pkRegisterAria",
                  { title: pack.title }),
                header: [t("swReports.pkColEmployeeNo"),
                  t("swReports.shPerson"), t("swReports.ipGrossAed"),
                  t("swReports.ipNetAed")],
                rows: live.register.lines.map((l) => [l.number, l.name,
                  { fils: l.gross }, { fils: l.net }]) }]} />
            <a className={`${b.btn} ${b.quiet} ${s.tap}`}
              href={hrefOf("reports", "inspection", "room")}>
              {t("swReports.ipAuditorView")}</a>
          </>
        )} />
      <nav aria-label={t("swReports.shMonth")}>
        <ul className={s.months}>
          {d.months.map((m) => (
            <li key={m.key}>
              <a className={s.month} href={hrefOf("reports", "inspection",
                m.key)} aria-current={m.key === key ? "page" : undefined}>
                {m.label}</a>
            </li>
          ))}
        </ul>
      </nav>
      <PackBody pack={pack} month={key} />
    </div>
  );
}
