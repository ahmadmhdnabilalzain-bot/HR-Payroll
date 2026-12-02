import { useLocale } from "../../i18n/LocaleProvider";
import type { T } from "../../i18n/t";
import { hiresOf, visibleHires, type Milestone } from "./ramp";
import { Empty } from "../../ui/templates";
import { Basis, Page, useOps } from "./ui";
import s from "./ops.module.css";
import { Avatar, Card, SectionHeader } from "../../ui/kit";

function line(m: Milestone, daysIn: number, t: T): string {
  const med = m.median === null ? t("swIntelOps.rampNotEnough",
    { n: String(m.n) }) : t("swIntelOps.rampPast",
    { median: String(m.median), n: String(m.n) });
  if (m.reached) {
    return `${m.recorded ? t("swIntelOps.rampReachedOn",
      { days: String(m.days) }) : t("swIntelOps.rampReachedNoDate")} ${med}`;
  }
  return `${t("swIntelOps.rampNotYet", { day: String(daysIn) })} ${med}`;
}

/**
 * `#/intel/ramp`: a new hire's first weeks beside how past hires went.
 * Milestones against a median: no score, no rank, no colour verdict.
 */
export function RampPage() {
  const c = useOps();
  const { t } = useLocale();
  const rows = visibleHires(c, hiresOf(c));
  return (
    <Page id="intel-ramp" title={t("swIntelOps.rampTitle")}
      state={{ word: rows.length === 0 ? t("swW2B.rampNoHires")
        : t(rows.length === 1 ? "swW2B.rampHireOne" : "swW2B.rampHireMany",
          { n: String(rows.length) }) }}
      lede={t("swIntelOps.rampLede")}>
      <ul className={s.list} aria-label={t("swIntelOps.rampAria")}>
        {rows.map((h) => (
          <Card as="li" variant="flat" pad="md" key={h.employeeId}
            informational>
            <div className={s.cardHead}>
              <div className={s.personHead}>
                <Avatar id={h.employeeId} name={c.name(h.employeeId)}
                  size={32} />
                <SectionHeader level={3} title={c.name(h.employeeId)} />
              </div>
              <span className={s.meta}>{t("swIntelOps.rampStarted",
                { on: h.startedOn, day: String(h.daysIn) })}</span>
            </div>
            <ul className={s.list}>
              {h.milestones.map((m) => (
                <li key={m.id}>
                  <strong>{m.label}</strong>
                  <span className={s.meta}>{` ${line(m, h.daysIn, t)}`}</span>
                </li>))}
            </ul>
          </Card>))}
        {rows.length === 0 && (
          <li><Empty compact title={t("swW2B.rampNoneTitle")}
            why={t("swW2B.rampNoneWhy")} /></li>)}
      </ul>
      <Basis>{t("swIntelOps.rampBasis")}</Basis>
    </Page>
  );
}
