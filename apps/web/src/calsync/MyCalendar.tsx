import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { Empty, Guide, PageHead } from "../ui/templates";
import { settingOf } from "./state";
import { leaveOf, syncedPeople } from "./sync";
import { useCalWords } from "./words";
import s from "./calsync.module.css";

/**
 * `#/calsync/mine`: My calendar. A person sees only their own booked
 * leave as it goes out ("Out of office") and the busy blocks that came
 * in. Never the leave type or the reason.
 */
export function MyCalendar() {
  const w = useCalWords();
  const { data, state } = useDemo();
  const now = settingOf(state.calsync);
  if (!now.enabled) {
    return (
      <div className={s.frame}>
        <PageHead title={w("off.title")} lede={w("off.body")} />
        {(state.role === "hr" || state.role === "gm") && (
          <p><a className={`${b.btn} ${b.secondary}`}
            href={hrefOf("calsync")}>{w("off.go")}</a></p>)}
      </div>);
  }
  const me = personFor(data, state.role);
  const synced = syncedPeople(data, state).includes(me);
  const out = Object.entries(state.calsync.mapping).filter(([, m]) =>
    m.personId === me);
  const inn = state.calsync.blocks.filter((x) => x.personId === me);
  const pending = synced ? leaveOf(data, state).filter((l) =>
    l.personId === me && state.calsync.mapping[l.uid] === undefined) : [];
  return (
    <div className={s.frame}>
      <PageHead title={w("mine.title")} lede={w("mine.lede")} />
      <Card variant="tinted" tone="info" pad="md" informational>
        <p className={s.privacy}>{w("mine.privacy")}</p>
      </Card>
      {!synced && <p className={s.muted}>{w("mine.notShared")}</p>}
      {out.length === 0 && inn.length === 0 && (
        <Guide title={w("mine.gTitle")} why={w("mine.gWhy")}
          steps={[w("mine.gS1"), w("mine.gS2"), w("mine.gS3")]} />)}
      <Card as="section" labelledBy="mine-out" pad="md" informational>
        <SectionHeader level={2} id="mine-out" title={w("mine.out")} />
        {out.length === 0 ? <Empty compact title={w("mine.noOut")} />
          : <ul className={s.list}>{out.map(([uid, m]) => (
            <li key={uid} className={s.row}>
              <StatusChip tone="accent">{w("mine.outLabel")}</StatusChip>
              <span>{w("dates", { start: m.start, end: m.end })}</span>
            </li>))}</ul>}
        {pending.length > 0 && <p className={s.muted}>
          {w("mine.notShared")}</p>}
      </Card>
      <Card as="section" labelledBy="mine-in" pad="md" informational>
        <SectionHeader level={2} id="mine-in" title={w("mine.in")} />
        {inn.length === 0 ? <Empty compact title={w("mine.noIn")} />
          : <ul className={s.list}>{inn.map((x) => (
            <li key={x.remoteUid} className={s.row}>
              <StatusChip tone="neutral">{w("mine.busyLabel")}</StatusChip>
              <span>{w("dates", { start: x.start, end: x.end })}</span>
            </li>))}</ul>}
      </Card>
    </div>
  );
}
