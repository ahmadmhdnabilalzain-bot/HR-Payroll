import type { EvidenceFlag } from "@payroll/time-client/agent";
import { ExplainLink } from "../components/explain/Explain";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey } from "../i18n/t";
import { Card, SectionHeader, StatTile } from "../ui/kit";
import { Empty } from "../ui/templates";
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
    <Card as="section" labelledBy="wfh-ev" container>
      <SectionHeader id="wfh-ev" title={t("wfh.evidenceTitle")} />
      <p className={s.muted}>{t("wfh.flagsNote")}</p>
      {p.rows.length === 0
        ? <Empty compact title={t("wfh.evidenceEmpty")} /> : (
        <ul className={s.days}>
          {p.rows.map((e) => (
            <li key={e.date} className={s.day}
              data-testid={`wfh-day-${e.date}`}>
              <SectionHeader level={3}
                title={formatDate(e.date, lang)} />
              <div className={s.dayFigures}>
                <StatTile flat label={t("wfh.colActive")}
                  value={min(e.activeMinutes)} />
                <StatTile flat label={t("wfh.colIdle")}
                  value={min(e.idleMinutes)} />
                <StatTile flat label={t("wfh.colPaused")}
                  value={min(e.pausedMinutes)} />
                <StatTile flat label={t("wfh.colClock")}
                  value={Math.abs(e.gapMinutes) <= 15
                    ? t("wfh.clockMatch", { clocked: e.clockedMinutes })
                    : t("wfh.clockDiffer", { gap: e.gapMinutes,
                      clocked: e.clockedMinutes })} />
                <StatTile flat label={t("wfh.colFlags")}
                  value={e.flags.length === 0 ? t("wfh.flagNone")
                    : e.flags.map((f) => t(FLAG[f])).join("; ")} />
                <StatTile flat label={t("wfh.colSource")}
                  value={t("wfh.demoLabel")} />
              </div>
              {p.detail && e.hours.length > 0 && (
                <p className={s.muted}>{e.hours.map((h) =>
                  t("wfh.hourLine", { hour: h.hour, active: h.active,
                    total: h.active + h.idle })).join("; ")}</p>)}
              <ExplainLink explanation={dayExplain(t, e, p.who)}>
                {t("wfh.why")}</ExplainLink>
            </li>))}
        </ul>)}
    </Card>
  );
}
