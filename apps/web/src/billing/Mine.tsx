import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { Card, SectionHeader } from "../ui/kit";
import { PageHead } from "../ui/templates";
import { hoursOf } from "./calc";
import { monthOf } from "./dates";
import { Entries } from "./Entries";
import { LogForm } from "./LogForm";
import { mineHref, PeriodStep, overviewHref, useWords } from "./parts";
import { entriesOf, seesAll } from "./select";
import s from "./billing.module.css";

/** `#/billing/mine[/<month>]`: a person's own hours on client projects
 * for the month, with the form to log more. It shows hours only: a
 * person never sees what the client is charged. */
export function Mine(p: { period: string }) {
  const { t } = useWords();
  const { data, state } = useDemo();
  const me = personFor(data, state.role);
  const mine = entriesOf(state).filter((e) => e.employeeId === me &&
    monthOf(e.date) === p.period);
  const sum = (want: boolean): number => mine
    .filter((e) => e.billable === want)
    .reduce((n, e) => n + e.minutes, 0);
  return (
    <div className={s.page}>
      <PageHead title={t("billing.mineTitle")} lede={t("billing.mineLede")}
        {...(seesAll(state.role) ? { back: { label: t("billing.back"),
          href: overviewHref(p.period) } } : {})}
        meta={<PeriodStep period={p.period} hrefFor={mineHref} />} />
      <p className={s.status}>{t("billing.mineTotal",
        { billable: hoursOf(sum(true)), internal: hoursOf(sum(false)) })}
      </p>
      {mine.length === 0 ? (
        <Card as="section" labelledBy="bill-none" informational
          variant="flat" pad="md">
          <SectionHeader level={2} id="bill-none"
            title={t("billing.mineNone")} />
          <p className={s.quiet}>{t("billing.mineNoneWhy")}</p>
          <h3 className={s.how}>{t("tpl.guideHow")}</h3>
          <ol className={s.steps}>
            <li>{t("billing.mineNoneS1")}</li>
            <li>{t("billing.mineNoneS2")}</li>
            <li>{t("billing.mineNoneS3")}</li>
          </ol>
        </Card>) : (
        <Card as="section" ariaLabel={t("billing.mineTitle")} container
          pad="md">
          <Entries entries={mine} by="project" />
        </Card>)}
      <LogForm />
    </div>
  );
}
