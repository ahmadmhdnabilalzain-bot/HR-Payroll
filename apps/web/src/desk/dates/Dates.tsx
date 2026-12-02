import { useLocale } from "../../i18n/LocaleProvider";
import { useState } from "react";
import { hrefOf } from "../../demo/route";
import { formatDayMonth } from "../../i18n/format";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { Card, StatTile, StatusChip } from "../../ui/kit";
import { CalendarDays, CircleAlert, Users } from "../../ui/kit/icons";
import { useDeskLite } from "../ctx";
import { Basis, Page } from "../ui";
import d from "../desk.module.css";
import s from "./Dates.module.css";
import { coverageDoc } from "./doc";
import { addDaysIso } from "../ctx";
import { checkDates, MAX_DAYS, suggestStart, summaryOf, TEAM_MIN_IN_PCT,
  type DayCell } from "./model";

/**
 * `#/desk/dates`: pick leave dates and see the team's cover for each
 * day before you ask. It shows how many of the team are in, the
 * company's own calendar notes, and your own leave on those days. It
 * decides nothing: the request goes to the approver as usual. An
 * employee sees counts; a manager or HR also sees who.
 */
export function Dates(_p: { rest: string[] }) {
  const { t } = useLocale();
  const c = useDeskLite();
  const start = suggestStart(c);
  const [from, setFrom] = useState(start);
  const [to, setTo] = useState(addDaysIso(start, 4));
  const r = checkDates(c, from, to);
  const days = r.ok ? r.days : [];
  const day = (iso: string): string => formatDayMonth(iso, "en");
  return (
    <Page id="dates" title={t("swDesk.datesTitle")}
      state={!r.ok ? { word: t("swW2F.datesCheck"), tone: "warning" }
        : days.some((x) => x.thin) ? { word: t("swW2F.datesThin"),
          tone: "warning" } : { word: t("swW2F.datesFine") }}
      lede={t("swDesk.datesLede")}>
      <Card container>
        <form className={d.form} onSubmit={(e) => e.preventDefault()}>
          <div className={d.row}>
            <label className={d.field}>{t("swDesk.datesFirst")}
              <input className={d.input} type="date" value={from}
                onChange={(e) => setFrom(e.target.value)} /></label>
            <label className={d.field}>{t("swDesk.datesLast")}
              <input className={d.input} type="date" value={to}
                onChange={(e) => setTo(e.target.value)} /></label>
          </div>
        </form>
      </Card>
      {!r.ok && <p className={d.warn} role="alert">{r.why}</p>}
      {r.ok && (
        <>
          <p role="status" className={s.summary}>{summaryOf(days)}</p>
          <div className={s.figures}>
            <StatTile flat icon={CalendarDays}
              label={t("swDesk.datesStatChecked")} value={days.length} />
            {!r.masked && (
              <StatTile flat icon={Users} label={t("swDesk.datesStatTeam")}
                value={r.team} />)}
            {!r.masked && (
              <StatTile flat icon={CircleAlert}
                label={t("swDesk.datesStatThin")}
                value={days.filter((x) => x.thin).length} />)}
          </div>
          <ol className={s.days} aria-label={t("swDesk.datesByDay")}>
            {days.map((x) => <Day key={x.date} x={x} day={day} />)}
          </ol>
          <div className={s.actions}>
            <a className={`${b.btn} ${b.primary}`}
              href={hrefOf("me", "leave")}>{t("swDesk.datesAsk")}</a>
            <DownloadDoc filename={`team-cover-${from}`}
              doc={() => coverageDoc(days, c.name(c.viewer.me), c.asOf)} />
          </div>
        </>)}
      <Basis>{t("swDesk.datesBasis", { pct: TEAM_MIN_IN_PCT,
        max: MAX_DAYS })}</Basis>
    </Page>
  );
}

function Day(p: { x: DayCell; day(iso: string): string }) {
  const { x } = p;
  const { t } = useLocale();
  return (
    <Card as="li" informational pad="sm"
      variant={x.thin ? "tinted" : "flat"}
      tone={x.thin ? "attention" : "neutral"}>
      <div className={s.dayRow}>
        <span>{p.day(x.date)}</span>
        <span>{x.masked ? t("swDesk.datesHidden") : x.team === 0
          ? t("swDesk.datesNoTeam")
          : t("swDesk.datesIn", { in: String(x.team - x.away),
            team: String(x.team) })}</span>
        {x.thin && <StatusChip tone="attention">
          {t("swDesk.datesThin")}</StatusChip>}
        {x.asked > 0 && <span className={s.meta}>
          {t("swDesk.datesAsked", { n: String(x.asked) })}</span>}
        {x.own !== null && <span>{t("swDesk.datesOwn",
          { own: x.own })}</span>}
        {x.warnings.map((w) => <span key={w.rule} className={s.meta}>
          {w.words}</span>)}
        {x.names.length > 0 && <span className={s.meta}>
          {x.names.join(", ")}</span>}
      </div>
    </Card>
  );
}
