import type { ReconPeriod, ReconRow } from "../demo/data/recon-types";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Card, SectionHeader } from "../ui/kit";
import { Money } from "../ui/Money";
import { useRowLink } from "../ui/RowLink";
import { dayMonth } from "../pay/derive";
import { exHref, useRecon } from "./model";
import s from "./recon.module.css";
import { SalaryFile } from "../tenant/say";
import { FeedTag, useFromFeed } from "../bankfeed/Tag";

/** One row of the two-column view: the statement's line, the payroll's. */
function Line(p: { row: ReconRow; period: ReconPeriod;
  fromFeed: (reference: string) => boolean }) {
  const { lang, t } = useLocale();
  const { data } = useDemo();
  const r = p.row;
  const link = useRowLink({ href: r.exceptionId === null ? undefined
    : exHref(p.period, r.exceptionId) });
  const l = r.line;
  const x = r.item;
  const word = r.control ? SalaryFile() : data.recon.classWord[r.klass];
  return (
    <tr {...(r.exceptionId === null ? {} : link)}
      className={r.exceptionId === null ? "" : link.className}>
      <td>{l === null ? "" : dayMonth(l.date, lang)}</td>
      <td>{l === null ? <span className={s.note}>
        {t("swRecon.twoNotOnStatement")}</span>
        : <>{l.narrative}<br /><span className={s.note}>
        {l.reference}</span>{p.fromFeed(l.reference) && <FeedTag />}</>}</td>
      <td className={s.end}>{l === null ? "" : (
        <Money value={l.amount} size="sm" />)}</td>
      <td>{x === null ? <span className={s.note}>
        {t("swRecon.twoNotInPayroll")}</span>
        : <>{x.name}<br /><span className={s.note}>{x.source}
      </span></>}</td>
      <td className={s.end}>{x === null ? "" : (
        <Money value={x.amount} size="sm" />)}</td>
      <td>{word}</td>
    </tr>
  );
}

/**
 * The statement against the payroll, side by side: the statement's lines
 * on the left, what the payroll expected on the right, the verdict in
 * the last column. A row with an exception opens its record.
 */
export function TwoColumn(p: { period: ReconPeriod }) {
  const { t } = useLocale();
  const r = useRecon(p.period);
  const fromFeed = useFromFeed(p.period);
  if (r.loaded === null) return null;
  return (
    <Card container as="section" pad="md" ariaLabel={t("swRecon.twoTitle")}
      className={s.stack}>
      <SectionHeader level={2} title={t("swRecon.twoTitle")} />
      <div className={s.scroll}>
        <table className={s.two}>
          <thead>
            <tr>
              <th scope="col">{t("swRecon.fldDate")}</th>
              <th scope="col">{t("swRecon.loadStatement")}</th>
              <th scope="col" className={s.end}>{t("swRecon.fldAmount")}</th>
              <th scope="col">{t("swRecon.excPayroll")}</th>
              <th scope="col" className={s.end}>{t("swRecon.excExpected")}</th>
              <th scope="col">{t("swRecon.twoResult")}</th>
            </tr>
          </thead>
          <tbody>
            {r.result.rows.map((row) => (
              <Line key={`${row.key}:${row.klass}`} row={row}
                period={p.period} fromFeed={fromFeed} />
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
