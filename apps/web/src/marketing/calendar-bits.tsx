import { mayEdit } from "./access";
import { mktHref } from "./bits";
import type { CalEntry } from "./calc";
import { CONTENT_STATES, PLATFORMS, type MktContent } from "./model";
import type { Mkt } from "./useMarketing";
import { EN, type WordKey } from "./words";
import b from "../ui/button.module.css";
import e from "./marketing-events.module.css";

/** `YYYY-MM` of a real month, else false. */
export const ymOk = (t: string | undefined): t is string =>
  t !== undefined && /^\d{4}-(0[1-9]|1[0-2])$/.test(t) &&
  Number(t.slice(0, 4)) >= 2000 && Number(t.slice(0, 4)) <= 2100;

/** The month `n` months from `ym`, as `YYYY-MM`. */
export function shiftMonth(ym: string, n: number): string {
  const i = Number(ym.slice(0, 4)) * 12 + Number(ym.slice(5, 7)) - 1 + n;
  return `${String(Math.floor(i / 12)).padStart(4, "0")}-` +
    String((i % 12) + 1).padStart(2, "0");
}

export const monthName = (m: Mkt, ym: string): string =>
  `${m.say(`cal.m.${Number(ym.slice(5, 7))}` as WordKey)} ` +
  ym.slice(0, 4);

const has = (k: string): boolean => k in EN;

/** The word for an entry's channel: campaign channel, event kind, or
 * the platform or channel of a content line. */
export function channelWord(m: Mkt, x: CalEntry): string {
  const k = x.kind === "event" ? `core.ek.${x.channel}`
    : x.kind === "content" && (PLATFORMS as readonly string[])
      .includes(x.channel) ? `core.pl.${x.channel}`
      : `core.ch.${x.channel}`;
  return has(k) ? m.say(k as WordKey) : x.channel;
}

export function entryState(m: Mkt, x: CalEntry): string {
  const k = `core.${x.kind === "campaign" ? "cs" : x.kind === "event"
    ? "es" : "cn"}.${x.state}`;
  return has(k) ? m.say(k as WordKey) : x.state;
}

export const entryHref = (x: CalEntry): string => x.kind === "content"
  ? mktHref("calendar", "item", x.id) : mktHref(...x.rest);

/** One entry as a real link: kind word, title, state and channel. */
export function EntryLink(p: { mkt: Mkt; x: CalEntry }) {
  const { mkt: m, x } = p;
  return (
    <a className={e.entry} data-kind={x.kind} href={entryHref(x)}>
      <span className={e.kind}>{m.say(`cal.kind.${x.kind}` as WordKey)}
      </span>{": "}{m.lang === "ar" && x.titleAr !== "" ? x.titleAr
        : x.title}
      <span className={e.sub}>{entryState(m, x)}{" · "}
        {channelWord(m, x)}</span>
    </a>
  );
}

/** Idea, drafting, ready, posted, dropped: for the owner or a manager. */
export function ContentStates(p: { mkt: Mkt; line: MktContent }) {
  const { mkt: m, line } = p;
  if (!m.canWork || !mayEdit(m.access, m.me, line.owner)) return null;
  return (
    <div className={e.stateBtns} role="group"
      aria-label={m.say("cal.state.label")}>
      {CONTENT_STATES.map((st) => (
        <button key={st} type="button" aria-pressed={line.state === st}
          disabled={line.state === st}
          className={`${b.btn} ${b.secondary}`}
          onClick={() => m.act({ type: "mkt-content-state", id: line.id,
            state: st, by: m.me, on: m.today })}>
          {m.say(`core.cn.${st}` as WordKey)}</button>))}
    </div>
  );
}

/** A list of entries; content lines carry their state buttons. */
export function EntryRows(p: { mkt: Mkt; list: CalEntry[] }) {
  return (
    <ul className={e.plain}>
      {p.list.map((x) => {
        const line = x.kind === "content"
          ? p.mkt.w.content.find((c) => c.id === x.id) : undefined;
        return (
          <li key={`${x.kind}-${x.id}`} className={e.entryRow}>
            <span className={e.sub}>{p.mkt.day(x.date)}</span>
            <EntryLink mkt={p.mkt} x={x} />
            {line === undefined ? null
              : <ContentStates mkt={p.mkt} line={line} />}
          </li>);
      })}
    </ul>
  );
}
