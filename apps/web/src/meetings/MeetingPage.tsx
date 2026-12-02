import { useState } from "react";
import { hrefOf } from "../demo/route";
import { Outside } from "../shell/Outside";
import b from "../ui/button.module.css";
import { Card } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { Attendees } from "./Attendees";
import { icsOf } from "./ics";
import { endTime, type Meeting } from "./model";
import { MinutesPart } from "./Minutes";
import { ReplyPanel } from "./Reply";
import { hhmm, Part, Wrap } from "./pageParts";
import s from "./page.module.css";
import { usePage, type Page } from "./usePage";

function download(m: Meeting): void {
  const url = URL.createObjectURL(new Blob([icsOf(m)],
    { type: "text/calendar" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${m.id}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Cancel(p: { o: Page; m: Meeting }) {
  const { o, m } = p;
  const toast = useToast();
  const [sure, setSure] = useState(false);
  if (!sure) {
    return <button type="button" className={`${b.btn} ${b.quiet}`}
      onClick={() => setSure(true)}>{o.say("page.cancel")}</button>;
  }
  return (
    <div role="alert">
      <Card variant="tinted" tone="attention" container pad="md">
        <div className={s.body}>
          <p className={s.plain}>{o.say("page.cancelSure")}</p>
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => {
                o.act({ type: "meeting-cancel", id: m.id, by: o.me,
                  on: o.stamp() });
                toast.show(o.say("page.cancelDone"));
              }}>{o.say("page.cancelYes")}</button>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => setSure(false)}>{o.say("page.cancelNo")}</button>
          </div>
        </div>
      </Card>
    </div>
  );
}

/** `#/meetings/<id>`: the meeting, replies, minutes and tasks. */
export function MeetingPage(p: { id: string }) {
  const o = usePage();
  const { say } = o;
  const toast = useToast();
  const m = o.state.meetings.items.find((x) => x.id === p.id);
  if (m === undefined || !o.mayRead(m)) return <Outside />;
  const to = hhmm(endTime(m.time, m.durationMin));
  const link = /^https:\/\//.test(m.link) ? m.link : "";
  const oneOne = m.oneOne && m.invitees[0] !== undefined;
  const brief = m.invitees[0]?.personId ?? "";
  const other = o.me === m.organiserId ? brief : m.organiserId;
  return (
    <Wrap title={m.title}>
      <p><a href={hrefOf("meetings")}>{say("page.back")}</a></p>
      {m.cancelled !== null && (
        <Card variant="tinted" tone="critical" informational pad="md">
          <p className={s.plain}>{say("page.cancelledBy",
            { name: o.name(m.cancelled.by), date: o.day(m.cancelled.on) })}
          </p>
        </Card>)}
      <Card informational pad="md">
        <div className={s.body}>
          <p className={s.plain}>{say("core.when", { date: o.day(m.date),
            from: hhmm(m.time), to })}{" "}({say(`core.repeat.${m.repeat}`)})
          </p>
          <p className={s.plain}>{say("page.organiser",
            { name: o.name(m.organiserId) })}</p>
        </div>
      </Card>
      <Part id="mt-link" title={say("core.link")}>
        {link === "" ? <p className={s.muted}>{say("core.noLink")}</p> : (
          <a className={s.link} href={link} target="_blank"
            rel="noopener noreferrer">{say("page.linkOpen")}: {link}</a>)}
        <p className={s.muted}>{say("page.linkNote")}</p>
      </Part>
      <Part id="mt-agenda" title={say("page.agenda")}>
        {m.agenda === "" ? <p className={s.muted}>{say("page.noAgenda")}</p>
          : <p className={s.agenda}>{m.agenda}</p>}
      </Part>
      {oneOne && o.mayBrief(other) && (
        <p><a href={hrefOf("intel", "one-on-one", other)}>
          {say("page.brief")}</a></p>)}
      <Part id="mt-who" title={say("core.invitees")}>
        <Attendees o={o} m={m} />
      </Part>
      <ReplyPanel o={o} m={m} />
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => {
            download(m);
            toast.show(say("page.icsDone"));
          }}>{say("page.ics")}</button>
        {o.mayWork(m) && m.cancelled === null && <Cancel o={o} m={m} />}
      </div>
      {(m.date <= o.today || m.minutes !== null) && (
        <MinutesPart o={o} m={m} />)}
    </Wrap>
  );
}
