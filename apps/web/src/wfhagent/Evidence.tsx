import type { EvidenceFlag } from "@payroll/time-client/agent";
import { Empty } from "../ui/templates";
import { ExplainLink } from "../components/explain/Explain";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey } from "../i18n/t";
import { dayExplain } from "./explain";
import type { EvidenceRow } from "./model";
import s from "./wfhagent.module.css";

const FLAG: Record<EvidenceFlag, MessageKey> = {
  "no-clock-out": "wfh.flagNoClockOut",
  "hours-differ": "wfh.flagHoursDiffer",
  "mostly-idle": "wfh.flagMostlyIdle",
  "long-pause": "wfh.flagLongPause",
};

/**
 * The evidence per day: active, idle and paused minutes, the check
 * against the clocked time, the flags for review and the data source
 * (always "Demo agent" here). `detail` shows the hourly split (the
 * person's own page only); every day opens its working.
 */
export function Evidence(p: { rows: readonly EvidenceRow[]; who: string;
  detail: boolean }) {
  const { t, lang } = useLocale();
  const min = (n: number) => t("wfh.minutes", { count: n });
  return (
    // A container: each day inside carries its own "why" link.
    <section className={s.card} aria-labelledby="wfh-ev" data-static="">
      <h2 id="wfh-ev" className={s.title}>{t("wfh.evidenceTitle")}</h2>
      <p className={s.muted}>{t("wfh.flagsNote")}</p>
      {p.rows.length === 0
        ? <Empty compact title={t("wfh.evidenceEmpty")} /> : (
        <ul className={s.days}>
          {p.rows.map((e) => (
            <li key={e.date} className={s.day}
              data-testid={`wfh-day-${e.date}`}>
              <h3 className={s.title}>{formatDate(e.date, lang)}</h3>
              <dl className={s.figures}>
                <div><dt>{t("wfh.colActive")}</dt>
                  <dd>{min(e.activeMinutes)}</dd></div>
                <div><dt>{t("wfh.colIdle")}</dt>
                  <dd>{min(e.idleMinutes)}</dd></div>
                <div><dt>{t("wfh.colPaused")}</dt>
                  <dd>{min(e.pausedMinutes)}</dd></div>
                <div><dt>{t("wfh.colClock")}</dt>
                  <dd>{Math.abs(e.gapMinutes) <= 15
                    ? t("wfh.clockMatch", { clocked: e.clockedMinutes })
                    : t("wfh.clockDiffer", { gap: e.gapMinutes,
                      clocked: e.clockedMinutes })}</dd></div>
                <div><dt>{t("wfh.colFlags")}</dt>
                  <dd>{e.flags.length === 0 ? t("wfh.flagNone")
                    : e.flags.map((f) => t(FLAG[f])).join("; ")}</dd></div>
                <div><dt>{t("wfh.colSource")}</dt>
                  <dd>{t("wfh.demoLabel")}</dd></div>
              </dl>
              {p.detail && e.hours.length > 0 && (
                <p className={s.muted}>{e.hours.map((h) =>
                  t("wfh.hourLine", { hour: h.hour, active: h.active,
                    total: h.active + h.idle })).join("; ")}</p>)}
              <ExplainLink explanation={dayExplain(t, e, p.who)}>
                {t("wfh.why")}</ExplainLink>
            </li>))}
        </ul>)}
    </section>
  );
}
