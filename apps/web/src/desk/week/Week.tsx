import { useLocale } from "../../i18n/LocaleProvider";
import { use, useState } from "react";
import { loadTimeSource } from "../../demo/data/time-load";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { formatDate, formatDayMonth } from "../../i18n/format";
import { WeekMeetings } from "../../meetings/WeekMeetings";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { RowChevron, RowLink } from "../../ui/RowLink";
import { useDesk } from "../ctx";
import { lastEntry } from "../log";
import { Basis, NotAvailable, Page, Pill, Strip, useDo } from "../ui";
import s from "../desk.module.css";
import { weekDoc } from "./doc";
import { hm, IDEA, keyOf, mayRead, mondayOf, parseKey, sentTo,
  summaryWords, teamWeek, weekOf, type Week as WeekT } from "./model";

/**
 * `#/desk/week`: your own week, built from the time you clocked and the
 * tasks given to you. You can send it to the person who decides your
 * requests, so you do not write it twice. Nothing is ranked or scored.
 * A line manager sees how many tasks are due across a team of five or
 * more, and the weeks people chose to send; no one sees a colleague's
 * hours unless the colleague sent them.
 */
export function Week(p: { rest: string[] }) {
  const [sentKey] = p.rest;
  return sentKey === undefined ? <Mine /> : <Sent keyed={sentKey} />;
}

/** A week someone sent, read-only, for the person it was sent to (an
 * IT manager too, who cannot open desk item pages). Anyone else reads
 * "not available". */
function Sent(p: { keyed: string }) {
  const { t } = useLocale();
  const c = useDesk();
  const { state } = useDemo();
  const time = use(loadTimeSource()).data;
  const k = parseKey(p.keyed);
  const sent = k === null ? null
    : lastEntry(state, IDEA, "week-send", p.keyed);
  if (k === null || sent === null || !mayRead(c, k.employeeId)) {
    return <NotAvailable />;
  }
  const w = weekOf(c, time.days, k.employeeId, k.monday);
  return (
    <Page id="week-sent" title={t("swDesk.weekSentTitle", {
      name: c.name(k.employeeId),
      date: formatDate(k.monday, "en") })}
    state={{ word: t("swW2F.weekSent") }}
    lede={t("swDesk.weekSentLede", { date: formatDate(sent.on, "en") })}
    back={{ label: t("swDesk.weekMine"), href: hrefOf("desk", "week") }}>
      <Strip items={[[t("swDesk.weekStatClocked"), hm(w.minutes)],
        [t("swDesk.weekStatDue"), w.tasks.length],
        [t("swDesk.weekStatDone"), w.done],
        [t("swDesk.weekStatOpen"), w.open]]} />
      <p role="status" className={s.meta}>{summaryWords(w)}</p>
      <DaysTable w={w} />
      <Basis>{t("swDesk.weekSentBasis")}</Basis>
    </Page>
  );
}

function Mine() {
  const { t } = useLocale();
  const c = useDesk();
  const { state } = useDemo();
  const act = useDo();
  const time = use(loadTimeSource()).data;
  const [back, setBack] = useState(0);
  const monday = mondayOf(c.asOf, -back);
  const me = c.viewer.me;
  const w = weekOf(c, time.days, me, monday);
  const key = keyOf(me, monday);
  const sent = lastEntry(state, IDEA, "week-send", key);
  const approver = c.person(me)?.approverId ?? null;
  const team = teamWeek(c, monday);
  const incoming = sentTo(c, state);
  const day = (iso: string): string => formatDayMonth(iso, "en");
  return (
    <Page id="week" title={t("swDesk.weekMine")}
      state={w.open > 0 ? { word: t("swW2F.weekOpenN",
        { count: String(w.open) }), tone: "warning" }
        : { word: t("swW2F.weekNothingOpen") }}
      lede={t("swDesk.weekLede")}
      actions={<DownloadDoc filename={`my-week-${monday}`}
        doc={() => weekDoc(w, c.name(me), c.asOf)} />}>
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          disabled={back >= 8} onClick={() => setBack(back + 1)}>
          {t("swDesk.weekEarlier")}</button>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          disabled={back <= -1} onClick={() => setBack(back - 1)}>
          {t("swDesk.weekLater")}</button>
        <Pill strong>{t("swDesk.weekRange", { from: day(monday),
          to: day(w.days[6]!.date) })}</Pill>
      </div>
      <Strip items={[[t("swDesk.weekStatClocked"), hm(w.minutes)],
        [t("swDesk.weekStatDue"), w.tasks.length],
        [t("swDesk.weekStatDone"), w.done],
        [t("swDesk.weekStatOpen"), w.open]]} />
      <p role="status" className={s.meta}>{summaryWords(w)}</p>
      <DaysTable w={w} />
      <WeekMeetings monday={monday} me={me} />
      <div className={s.actions}>
        {sent === null && approver !== null && !c.viewer.readOnly && (
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => act.log({ idea: IDEA, kind: "week-send",
              ref: key }, t("swDesk.weekToastSent",
              { name: c.name(approver) }))}>
            {t("swDesk.weekSendBtn", { name: c.name(approver) })}</button>)}
        {sent !== null && (
          <>
            <Pill strong>{t("swDesk.weekSentPill",
              { date: formatDate(sent.on, "en") })}</Pill>
            <a className={`${b.btn} ${b.quiet}`}
              href={hrefOf("desk", "week", key)}>
              {t("swDesk.weekOpenSent")}</a>
          </>)}
      </div>
      {team !== null && (
        <section className={s.section} aria-label={t("swDesk.weekTeamLabel")}>
          <h2 className={s.h2}>{t("swDesk.weekTeamTitle")}</h2>
          {team.masked ? (
            <p className={s.meta}>{t("swDesk.weekMasked")}</p>
          ) : (
            <Strip items={[[t("swDesk.weekTeamPeople"), team.people],
              [t("swDesk.weekTeamDue"), team.due],
              [t("swDesk.weekStatDone"), team.done],
              [t("swDesk.weekTeamLate"), team.late]]} />)}
        </section>)}
      {incoming.length > 0 && (
        <section className={s.section}
          aria-label={t("swDesk.weekIncomingLabel")}>
          <h2 className={s.h2}>{t("swDesk.weekIncomingTitle")}</h2>
          <ul className={s.list}>
            {incoming.map((e) => {
              const k = parseKey(e.ref)!;
              return (
                <li key={e.seq}>
                  <RowLink className={s.card}
                    href={hrefOf("desk", "week", e.ref)}>
                    <span className={s.cardTitle}>{t("swDesk.weekSentTitle",
                      { name: c.name(k.employeeId),
                        date: formatDate(k.monday, "en") })}</span>
                    <span className={s.meta}>{t("swDesk.weekSentPill",
                      { date: formatDate(e.on, "en") })}</span>
                    <RowChevron />
                  </RowLink>
                </li>);
            })}
          </ul>
        </section>)}
      <Basis>{t("swDesk.weekBasis")}</Basis>
    </Page>
  );
}

function DaysTable(p: { w: WeekT }) {
  const { t } = useLocale();
  return (
    <div className={s.tableWrap}>
      <table className={s.table} aria-label={t("swDesk.weekDays")}>
        <thead><tr><th>{t("swDesk.weekColDay")}</th>
          <th>{t("swDesk.weekStatClocked")}</th>
          <th>{t("swDesk.weekStatDue")}</th></tr>
        </thead>
        <tbody>
          {p.w.days.map((x) => (
            <tr key={x.date}>
              <td>{x.name} {formatDayMonth(x.date, "en")}
                {x.off !== "" && <span className={s.meta}> {x.off}</span>}
                {x.state === "leave" && <span className={s.meta}>
                  {" "}{t("swDesk.weekOnLeave")}</span>}
              </td>
              <td>{x.minutes > 0 ? t("swDesk.weekClockSpan", { in: x.in ?? "",
                out: x.out ?? "", hm: hm(x.minutes) })
                : t("swDesk.weekNone")}</td>
              <td>{x.due.length === 0 ? t("swDesk.weekNone")
                : x.due.map((d) => t("swDesk.weekTaskLine", {
                  title: d.title, phase: t(d.phase === "done"
                    ? "swDesk.weekPhaseDone" : d.phase === "overdue"
                      ? "swDesk.weekPhaseLate" : "swDesk.weekPhaseOpen") }))
                  .join("; ")}</td>
            </tr>))}
        </tbody>
      </table>
    </div>
  );
}
