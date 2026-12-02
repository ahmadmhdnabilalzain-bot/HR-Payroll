import { useEffect, useState } from "react";
import { useRunApproval } from "../demo/actions";
import { hrefOf } from "../demo/route";
import { rowClick } from "../ui/rowClick";
import { useRunDetail } from "../demo/useRunDetail";
import { formatDate, formatNumber, formatTime } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Icon } from "../ui/Icon";
import { amountsHidden } from "../ui/mask";
import { Money } from "../ui/Money";
import { Card, SectionHeader, StatTile } from "../ui/kit";
import { Users, Wallet } from "../ui/kit/icons";
import { useDemo } from "../demo/state";
import { demoClockIso, nowMs } from "./model";
import { FILE_DOWNLOADED } from "./RunBar";
import { DownloadDoc } from "../ui/DownloadDoc";
import { ReconStep } from "../recon/ReconStep";
import { LedgerPaid } from "../ledger/PaidCard";
import { LifeCard } from "./flow/LifeCard";
import { fileBank, fileBankCap, fileFormat, paySub, readyText }
  from "../tenant/salary";
import s from "./PayRun.module.css";

/** When the file was downloaded in this visit (ms), if it was. */
let downloadedAt: number | null = null;

function useDownloaded(): number | null {
  const [at, setAt] = useState(downloadedAt);
  useEffect(() => {
    const on = (): void => {
      downloadedAt = nowMs();
      setAt(downloadedAt);
    };
    addEventListener(FILE_DOWNLOADED, on);
    return () => removeEventListener(FILE_DOWNLOADED, on);
  }, []);
  return at;
}

/**
 * Step 4: the salary file, named in one sentence (people, amount, bank,
 * date), its summary, what the file check found in plain words, and
 * the file line by line. Never a claim that anyone accepted it.
 */
export function PayStep() {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const a = useRunApproval();
  const d = useRunDetail();
  const f = { ...d.file, bank: fileBank(d.file.bank) };
  const ready = a.phase === "file";
  const got = useDownloaded();
  const issues = f.findings.filter((x) => x.kind === "issue");
  return (
    <section aria-labelledby="step-title" className={s.step}>
      <h2 id="step-title" className={s.stepTitle}>{t("payrun.payTitle")}</h2>
      <p className={s.stepSub}>{paySub(t)}</p>

      {/* The file as an object: what it is, the amount at display
          size, where it goes, and its state. Download is the row's
          one primary action above. */}
      <div className={s.fileCardWrap} data-ready={ready}>
        <Card pad="none" container className={s.fileCard}>
          <span className={s.fileGlyph} aria-hidden="true">
            <Icon name="file" size={28} />
            {fileFormat() !== "" && (
              <span className={s.fileExt}>{fileFormat()}</span>)}
          </span>
          <div className={s.fileCardText}>
            <p className={s.fileLabel}>{t("payrun.fileLabel")}</p>
            <p className={s.fileFigure}>
              <Money value={f.total} size="hero" tween={false} />
            </p>
            <p className={s.fileMeta}>
              {t("payrun.fileMeta", { count: f.people, bank: f.bank,
                date: formatDate(f.dated, lang) })}
            </p>
            <p className={s.status} data-tone={ready ? "ok" : "warn"}
              role="status">
              <span className={s.pip} aria-hidden="true" />
              {!ready ? t("payrun.draft")
                : got !== null ? t("payrun.downloaded", { bank: f.bank,
                  time: formatTime(demoClockIso(got, f.dated, f.time),
                    lang) })
                  : readyText(t, f.bank)}
            </p>
          </div>
        </Card>
      </div>
      {ready && amountsHidden(state) && (
        <p id="file-why" className={s.fileMeta}>{t("tpl.hiddenCsv")}</p>)}

      {ready && <LifeCard />}
      <LedgerPaid />
      <ReconStep />

      <Card variant="flat" as="section" labelledBy="summary-title"
        className={s.blockCard}>
        <SectionHeader level={3} id="summary-title"
          title={t("payrun.summaryTitle")} />
        <div className={s.blockSub}>
          <DownloadDoc menu={false} label={t("payrun.summaryPdf")}
            doc={() => ({ kind: "statement",
              title: `${t("payrun.fileLabel")}: ${t("payrun.summaryTitle")}`,
              subtitle: t("payrun.fileMeta", { count: f.people,
                bank: f.bank, date: formatDate(f.dated, lang) }),
              sections: [{ kvs: [
                [t("payrun.sumPeople"), f.people],
                [t("payrun.sumAmount"), { fils: f.total }],
                [t("payrun.sumBank"), fileBankCap(d.file.bank)],
                [t("payrun.sumDated"), formatDate(f.dated, lang)],
                [t("payrun.fileName"), f.fileName],
                [t("payrun.lines"), t("payrun.linesValue", {
                  total: formatNumber(f.lines.total, lang),
                  salary: formatNumber(f.lines.salary, lang),
                  allowance: formatNumber(f.lines.allowance, lang),
                  control: formatNumber(f.lines.control, lang) })],
                [t("payrun.heldOut"), f.heldOut === 0 ? t("payrun.nobody")
                  : t("payrun.fileLine", { count: f.heldOut })]] },
              { heading: t("payrun.findingsTitle"),
                paragraphs: issues.length === 0 ? [t("payrun.findingsNone")]
                  : issues.map((x) => `${x.title}. ${x.text}`) }] })} />
        </div>
        <div className={s.statRow}>
          <StatTile label={t("payrun.sumPeople")} icon={Users}
            value={<span className="tabular">
              {formatNumber(f.people, lang)}</span>} />
          <StatTile label={t("payrun.sumAmount")} icon={Wallet}
            value={<Money value={f.total} size="lg" tween={false} />} />
        </div>
        <dl className={`${s.group} ${s.inCard} ${s.summary}`}>
          <div className={s.sumLine}>
            <dt>{t("payrun.sumBank")}</dt>
            <dd>{fileBankCap(d.file.bank)}</dd>
          </div>
          <div className={s.sumLine}>
            <dt>{t("payrun.sumDated")}</dt>
            <dd>{formatDate(f.dated, lang)}</dd>
          </div>
          <div className={s.sumLine}>
            <dt>{t("payrun.fileName")}</dt>
            <dd className={s.mono}>{f.fileName}</dd>
          </div>
          <div className={s.sumLine}>
            <dt>{t("payrun.lines")}</dt>
            <dd>{t("payrun.linesValue", {
              total: formatNumber(f.lines.total, lang),
              salary: formatNumber(f.lines.salary, lang),
              allowance: formatNumber(f.lines.allowance, lang),
              control: formatNumber(f.lines.control, lang) })}</dd>
          </div>
          <div className={s.sumLine}>
            <dt>{t("payrun.heldOut")}</dt>
            <dd>{f.heldOut === 0 ? t("payrun.nobody")
              : t("payrun.fileLine", { count: f.heldOut })}</dd>
          </div>
        </dl>
      </Card>

      <Card variant="flat" as="section" labelledBy="findings-title"
        className={s.blockCard}>
        <SectionHeader level={3} id="findings-title"
          title={t("payrun.findingsTitle")} />
        <p className={s.blockSub}>{t("payrun.findingsSub")}</p>
        {issues.length === 0 && (
          <p className={s.allGood}>
            <Icon name="check" size={18} />{t("payrun.findingsNone")}
          </p>
        )}
        {issues.length > 0 && (
          <ul className={`${s.group} ${s.inCard}`}>
            {issues.map((x) => (
              <li key={x.id} className={s.row}>
                <span className={s.rowMain}>
                  <span className={s.kind}>
                    <span className={s.dot8} data-tone="bad"
                      aria-hidden="true" />
                    {t("payrun.needsFix")}
                  </span>
                  <span className={s.name}>{x.title}</span>
                  <span className={s.reasonMain}>{x.text}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card variant="flat" as="section" labelledBy="records-title"
        className={s.blockCard}>
        <SectionHeader level={3} id="records-title"
          title={t("payrun.recordsTitle")} />
        <p className={s.blockSub}>{f.linesNote}</p>
        <div className={s.tableWrap}>
        <table className={`${s.table} ${s.records}`}>
          <thead>
            <tr>
              <th scope="col" className={s.lineCol}>{t("payrun.colLine")}</th>
              <th scope="col">{t("payrun.colName")}</th>
              <th scope="col" className={s.acctCol}>
                {t("payrun.colAccount")}
              </th>
              <th scope="col" className={s.numCol}>{t("payrun.colDays")}</th>
              <th scope="col" className={s.numCol}>
                {t("payrun.colFixed")}
              </th>
              <th scope="col" className={s.numCol}>
                {t("payrun.colVariable")}
              </th>
              <th scope="col" className={s.numCol}>{t("payrun.colTotal")}</th>
            </tr>
          </thead>
          <tbody>
            {f.records.map((r) => {
              // A record opens the person it pays (bank details live there).
              const who = data.people.people().find((x) =>
                x.name.en === r.name);
              const href = who === undefined ? undefined
                : hrefOf("people", who.id);
              return (
              <tr key={r.line} onClick={rowClick(href)} data-href={href}
                className={href === undefined ? undefined : s.linkRow}>
                <td className={s.lineCol} data-label={t("payrun.colLine")}>
                  <span className="tabular">{r.line}</span>
                </td>
                <th scope="row" className={s.who}>
                  {href === undefined ? <span className={s.name}>{r.name}</span>
                    : <a className={s.name} href={href}>{r.name}</a>}
                </th>
                <td className={`${s.acctCol} ${s.mono}`}
                  data-label={t("payrun.colAccount")}>{r.account}</td>
                <td className={`${s.numCol} ${s.wideOnly}`}
                  data-label={t("payrun.colDays")}>
                  <span className="tabular">{r.days}</span>
                </td>
                <td className={`${s.numCol} ${s.wideOnly}`}
                  data-label={t("payrun.colFixed")}>
                  <Money value={r.fixed} size="sm" tween={false} />
                </td>
                <td className={`${s.numCol} ${s.wideOnly}`}
                  data-label={t("payrun.colVariable")}>
                  <Money value={r.variable} size="sm" tween={false} />
                </td>
                <td className={s.numCol} data-label={t("payrun.colTotal")}>
                  <Money value={r.total} size="sm" tween={false} />
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
        </div>
        <details className={s.raw}>
          <summary>{t("payrun.showText")}</summary>
          <pre className={s.pre} dir="ltr">{amountsHidden(state)
            ? t("shell.amountsHidden") : f.text}</pre>
        </details>
      </Card>
    </section>
  );
}
