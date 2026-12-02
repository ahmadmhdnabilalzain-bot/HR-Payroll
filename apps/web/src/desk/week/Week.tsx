import { useLocale } from "../../i18n/LocaleProvider";
import { use, useState } from "react";
import { loadTimeSource } from "../../demo/data/time-load";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { formatDate, formatDayMonth } from "../../i18n/format";
import { WeekMeetings } from "../../meetings/WeekMeetings";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import {
  Avatar, Card, KitIcon, SectionHeader, StatTile, StatusChip,
} from "../../ui/kit";
import {
  CheckCircle2, ChevronRight, CircleDashed, Clock, ListChecks, Users,
} from "../../ui/kit/icons";
import { useDesk } from "../ctx";
import { lastEntry } from "../log";
import { Basis, NotAvailable, Page, Pill, useDo } from "../ui";
import s from "../desk.module.css";
import k from "./Week.module.css";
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
  const k2 = parseKey(p.keyed);
  const sent = k2 === null ? null
    : lastEntry(state, IDEA, "week-send", p.keyed);
  if (k2 === null || sent === null || !mayRead(c, k2.employeeId)) {
    return <NotAvailable />;
  }
  const w = weekOf(c, time.days, k2.employeeId, k2.monday);
  return (
    <Page id="week-sent" title={t("swDesk.weekSentTitle", {
      name: c.name(k2.employeeId),
      date: formatDate(k2.monday, "en") })}
    state={{ word: t("swW2F.weekSent") }}
    lede={t("swDesk.weekSentLede", { date: formatDate(sent.on, "en") })}
    back={{ label: t("swDesk.weekMine"), href: hrefOf("desk", "week") }}>
      <div className={k.stack}>
        <Figures w={w} />
        <DaysTable w={w} />
      </div>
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
  const sendable = sent === null && approver !== null
    && !c.viewer.readOnly;
  return (
    <Page id="week" title={t("swDesk.weekMine")}
      state={w.open > 0 ? { word: t("swW2F.weekOpenN",
        { count: String(w.open) }), tone: "warning" }
        : { word: t("swW2F.weekNothingOpen") }}
      lede={t("swDesk.weekLede")}
      actions={<DownloadDoc filename={`my-week-${monday}`}
        doc={() => weekDoc(w, c.name(me), c.asOf)} />}>
      <div className={k.stack}>
        <Card container>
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
        </Card>
        <Figures w={w} />
        <DaysTable w={w} />
        <WeekMeetings monday={monday} me={me} />
        {(sendable || sent !== null) && (
          <Card container>
            <div className={s.actions}>
              {sendable && (
                <button type="button" className={`${b.btn} ${b.primary}`}
                  onClick={() => act.log({ idea: IDEA, kind: "week-send",
                    ref: key }, t("swDesk.weekToastSent",
                    { name: c.name(approver!) }))}>
                  {t("swDesk.weekSendBtn", { name: c.name(approver!) })}
                </button>)}
              {sent !== null && (
                <>
                  <StatusChip tone="positive">{t("swDesk.weekSentPill",
                    { date: formatDate(sent.on, "en") })}</StatusChip>
                  <a className={`${b.btn} ${b.quiet}`}
                    href={hrefOf("desk", "week", key)}>
                    {t("swDesk.weekOpenSent")}</a>
                </>)}
            </div>
          </Card>)}
        {team !== null && (
          <Card as="section" informational
            ariaLabel={t("swDesk.weekTeamLabel")}>
            <SectionHeader title={t("swDesk.weekTeamTitle")} />
            {team.masked ? (
              <p className={k.meta}>{t("swDesk.weekMasked")}</p>
            ) : (
              <div className={k.totals}>
                <StatTile flat icon={Users}
                  label={t("swDesk.weekTeamPeople")} value={team.people} />
                <StatTile flat icon={ListChecks}
                  label={t("swDesk.weekTeamDue")} value={team.due} />
                <StatTile flat icon={CheckCircle2}
                  label={t("swDesk.weekStatDone")} value={team.done} />
                <StatTile flat icon={CircleDashed}
                  label={t("swDesk.weekTeamLate")} value={team.late} />
              </div>)}
          </Card>)}
        {incoming.length > 0 && (
          <Card as="section" container
            ariaLabel={t("swDesk.weekIncomingLabel")}>
            <SectionHeader title={t("swDesk.weekIncomingTitle")} />
            <ul className={k.list}>
              {incoming.map((e) => {
                const k2 = parseKey(e.ref)!;
                return (
                  <li key={e.seq}>
                    <Card href={hrefOf("desk", "week", e.ref)}>
                      <span className={k.row}>
                        <Avatar id={k2.employeeId}
                          name={c.name(k2.employeeId)} size={32} />
                        <span className={k.text}>
                          <span className={k.title}>{t("swDesk.weekSentTitle",
                            { name: c.name(k2.employeeId),
                              date: formatDate(k2.monday, "en") })}</span>
                          <span className={k.meta}>{t("swDesk.weekSentPill",
                            { date: formatDate(e.on, "en") })}</span>
                        </span>
                        <KitIcon icon={ChevronRight} size={16} />
                      </span>
                    </Card>
                  </li>);
              })}
            </ul>
          </Card>)}
      </div>
      <Basis>{t("swDesk.weekBasis")}</Basis>
    </Page>
  );
}

/** The four figures of a week: clocked, due, done and open. Info only. */
function Figures(p: { w: WeekT }) {
  const { t } = useLocale();
  return (
    <div className={k.totals}>
      <StatTile flat icon={Clock} label={t("swDesk.weekStatClocked")}
        value={hm(p.w.minutes)} />
      <StatTile flat icon={ListChecks} label={t("swDesk.weekStatDue")}
        value={p.w.tasks.length} />
      <StatTile flat icon={CheckCircle2} label={t("swDesk.weekStatDone")}
        value={p.w.done} />
      <StatTile flat icon={CircleDashed} label={t("swDesk.weekStatOpen")}
        value={p.w.open} />
    </div>
  );
}

function DaysTable(p: { w: WeekT }) {
  const { t } = useLocale();
  return (
    <Card as="section" informational labelledBy="week-days">
      <SectionHeader id="week-days" title={t("swDesk.weekDays")} />
      <p role="status" className={k.meta}>{summaryWords(p.w)}</p>
      <div className={k.scroll}>
        <table className={k.grid} aria-label={t("swDesk.weekDays")}>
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
    </Card>
  );
}
