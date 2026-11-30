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
    <Page id="week-sent" title={`${c.name(k.employeeId)}: week of ` +
      formatDate(k.monday, "en")}
    state={{ word: "Sent" }}
    lede={`A week sent on ${formatDate(sent.on, "en")}, read now from the
      records.`}
    back={{ label: "My week", href: hrefOf("desk", "week") }}>
      <Strip items={[["Clocked", hm(w.minutes)], ["Tasks due",
        w.tasks.length], ["Done", w.done], ["Open", w.open]]} />
      <p role="status" className={s.meta}>{summaryWords(w)}</p>
      <DaysTable w={w} />
      <Basis>The person chose to send this week to you. It is not used to
        rank or score anyone.</Basis>
    </Page>
  );
}

function Mine() {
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
    <Page id="week" title="My week"
      state={w.open > 0 ? { word: `${String(w.open)} open`,
        tone: "warning" } : { word: "Nothing open" }}
      lede="The time you clocked and the tasks due, day by day. Send it to
        the person who decides your requests instead of writing it out."
      actions={<DownloadDoc filename={`my-week-${monday}`}
        doc={() => weekDoc(w, c.name(me), c.asOf)} />}>
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          disabled={back >= 8} onClick={() => setBack(back + 1)}>
          Earlier week</button>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          disabled={back <= -1} onClick={() => setBack(back - 1)}>
          Later week</button>
        <Pill strong>{day(monday)} to {day(w.days[6]!.date)}</Pill>
      </div>
      <Strip items={[["Clocked", hm(w.minutes)], ["Tasks due",
        w.tasks.length], ["Done", w.done], ["Open", w.open]]} />
      <p role="status" className={s.meta}>{summaryWords(w)}</p>
      <DaysTable w={w} />
      <WeekMeetings monday={monday} me={me} />
      <div className={s.actions}>
        {sent === null && approver !== null && !c.viewer.readOnly && (
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => act.log({ idea: IDEA, kind: "week-send",
              ref: key }, `Sent to ${c.name(approver)}.`)}>
            Send this week to {c.name(approver)}</button>)}
        {sent !== null && (
          <>
            <Pill strong>Sent {formatDate(sent.on, "en")}</Pill>
            <a className={`${b.btn} ${b.quiet}`}
              href={hrefOf("desk", "week", key)}>Open the sent week</a>
          </>)}
      </div>
      {team !== null && (
        <section className={s.section} aria-label="Tasks across the team">
          <h2 className={s.h2}>Tasks due across the team</h2>
          {team.masked ? (
            <p className={s.meta}>Fewer than five people in the team: the
              count is not shown.</p>
          ) : (
            <Strip items={[["People", team.people], ["Due", team.due],
              ["Done", team.done], ["Late", team.late]]} />)}
        </section>)}
      {incoming.length > 0 && (
        <section className={s.section} aria-label="Weeks sent to you">
          <h2 className={s.h2}>Weeks people sent</h2>
          <ul className={s.list}>
            {incoming.map((e) => {
              const k = parseKey(e.ref)!;
              return (
                <li key={e.seq}>
                  <RowLink className={s.card}
                    href={hrefOf("desk", "week", e.ref)}>
                    <span className={s.cardTitle}>{c.name(k.employeeId)}:
                      {" "}week of {formatDate(k.monday, "en")}</span>
                    <span className={s.meta}>Sent {formatDate(e.on, "en")}
                      </span>
                    <RowChevron />
                  </RowLink>
                </li>);
            })}
          </ul>
        </section>)}
      <Basis>Read from: the time you clocked and the tasks given to you.
        You choose whether to send a week; only you, the person who
        decides your requests, and HR or the General manager can open one
        you sent. It is never used to rank or score anyone.</Basis>
    </Page>
  );
}

function DaysTable(p: { w: WeekT }) {
  return (
    <div className={s.tableWrap}>
      <table className={s.table} aria-label="Days">
        <thead><tr><th>Day</th><th>Clocked</th><th>Tasks due</th></tr>
        </thead>
        <tbody>
          {p.w.days.map((x) => (
            <tr key={x.date}>
              <td>{x.name} {formatDayMonth(x.date, "en")}
                {x.off !== "" && <span className={s.meta}> {x.off}</span>}
                {x.state === "leave" && <span className={s.meta}>
                  {" "}On leave</span>}
              </td>
              <td>{x.minutes > 0 ? `${x.in ?? ""} to ${x.out ?? ""}, ` +
                hm(x.minutes) : "None"}</td>
              <td>{x.due.length === 0 ? "None" : x.due.map((t) =>
                `${t.title} (${t.phase === "done" ? "done"
                  : t.phase === "overdue" ? "late" : "open"})`)
                .join("; ")}</td>
            </tr>))}
        </tbody>
      </table>
    </div>
  );
}
