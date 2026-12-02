import { Guide, PageHead } from "../ui/templates";
import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import {
  Avatar, Card, SectionHeader, StatusChip,
} from "../ui/kit";
import { UserRound } from "../ui/kit/icons";
import { RowLink } from "../ui/RowLink";
import { mayRead } from "./access";
import { endTime, meetsOn, type Meeting } from "./model";
import { useMeetings, type Mt } from "./useMeetings";
import s from "./meetings.module.css";

const key = (m: Meeting): string => `${m.date}${m.time}`;

/** "3 of 4 accepted": invitees who accepted, of those invited. */
export const accepted = (m: Meeting): number =>
  m.invitees.filter((i) => i.reply === "accepted").length;

function Row(p: { o: Mt; m: Meeting }) {
  const { o, m } = p;
  const { say } = o;
  const mine = m.invitees.find((i) => i.personId === o.me);
  const when = say("core.when", { date: o.day(m.date), from: m.time,
    to: endTime(m.time, m.durationMin) });
  return (
    <li><RowLink className={s.row} href={hrefOf("meetings", m.id)}
      data-meeting={m.id}>
      <Avatar id={m.organiserId} name={o.person(m.organiserId)} size={32} />
      <span className={s.rowMain}>
        <span className={s.rowTitle}>{m.title}</span>
        <span>{when}</span>
        <span className={s.muted}>{say("list.by",
          { name: o.person(m.organiserId) })}{m.organiserId === o.me
          ? ` ${say("core.you")}` : ""}</span>
      </span>
      <span className={s.rowSide}>
        {m.cancelled !== null && <StatusChip tone="critical">
          {say("core.cancelled")}</StatusChip>}
        {m.oneOne && <StatusChip tone="accent" icon={UserRound}>
          {say("core.oneOne")}</StatusChip>}
        <span>{say("list.replies", { n: accepted(m),
          total: m.invitees.length })}</span>
        <span className={s.muted}>{mine !== undefined
          ? say("list.mine", { reply: say(`core.reply.${mine.reply}`) })
          : m.organiserId === o.me ? say("list.yours") : ""}</span>
      </span>
    </RowLink></li>
  );
}

function Group(p: { o: Mt; id: string; title: string; items: Meeting[] }) {
  if (p.items.length === 0) return null;
  return (
    <Card as="section" labelledBy={p.id} pad="md" container>
      <SectionHeader level={2} id={p.id} title={p.title} />
      <ul className={s.rows}>{p.items.map((m) =>
        <Row key={m.id} o={p.o} m={m} />)}</ul>
    </Card>
  );
}

/** Meetings the viewer may read: today, upcoming, then past and
 * cancelled. HR and the General Manager see all of them. */
export function MeetingsList() {
  const o = useMeetings();
  const { say, today } = o;
  const seen = o.state.meetings.items.filter((m) =>
    mayRead(o.state, o.me, m)).sort((a, c) => key(a).localeCompare(key(c)));
  const live = seen.filter((m) => m.cancelled === null);
  const todays = live.filter((m) => meetsOn(m, today));
  const upcoming = live.filter((m) => m.date > today ||
    (m.repeat !== "none" && !meetsOn(m, today)));
  const past = seen.filter((m) => !live.includes(m) ||
    (m.date < today && m.repeat === "none"));
  const rest = upcoming.filter((m) => !todays.includes(m) &&
    !past.includes(m));
  return (
    <div className={s.wrap}>
      <PageHead title={say("core.title")} lede={say("list.lede")}
        actions={o.may ? <a className={`${b.btn} ${b.primary}`}
          data-new-meeting
          href={hrefOf("meetings", "new")}>{say("list.new")}</a> : undefined} />
      {!o.may && <p className={s.muted}>{say("list.readOnly")}</p>}
      {seen.length === 0 && (
        <Guide title={say("list.none")} why={say("list.noneWhy")}
          steps={[say("list.noneS1"), say("list.noneS2"),
            say("list.noneS3")]}
          way={o.may ? { label: say("list.new"),
            href: hrefOf("meetings", "new") } : undefined} />)}
      <Group o={o} id="mt-today" title={say("list.today")} items={todays} />
      <Group o={o} id="mt-up" title={say("list.upcoming")} items={rest} />
      <Group o={o} id="mt-past" title={say("list.past")}
        items={[...past].reverse()} />
    </div>
  );
}
