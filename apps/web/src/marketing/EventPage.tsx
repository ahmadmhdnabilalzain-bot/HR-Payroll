import { Explainable, count, text, type Explanation } from
  "../components/explain";
import b from "../ui/button.module.css";
import { mayEdit } from "./access";
import { Empty, Page, Pill, Tabs, mktHref } from "./bits";
import { eventCounts } from "./calc";
import { EventRegs } from "./EventRegs";
import { EVENT_MOVES, kindWord, stateWord, whenOf } from "./event-bits";
import type { EventState, MktEvent } from "./model";
import type { Mkt } from "./useMarketing";
import { EN, type WordKey } from "./words";
import s from "./marketing.module.css";
import e from "./marketing-events.module.css";

const MOVE_WORD: Record<EventState, WordKey> = {
  draft: "core.es.draft", open: "evt.a.open", closed: "evt.a.closed",
  held: "evt.a.held", cancelled: "evt.a.cancelled" };

/** The attendance rate and its working; not computed says why. */
function attendance(m: Mkt, x: MktEvent):
  { shown: string; why: WordKey | ""; ex: Explanation | undefined } {
  const { say } = m;
  const n = eventCounts(x, m.w.registrations);
  const marked = n.attended + n.noShow;
  const why: WordKey | "" = x.state !== "held" ? "evt.at.notHeld"
    : marked === 0 ? "evt.at.none" : "";
  if (why !== "") return { shown: say(why), why, ex: undefined };
  const pct = Math.round(n.attended * 100 / marked);
  const shown = say("evt.at.value", { pct, n: n.attended, of: marked });
  const c = (v: number) => count(v, String(v));
  return { shown, why, ex: { id: `mkt-evt-att-${x.id}`,
    title: say("evt.at.title"), subject: m.title(x),
    summary: say("evt.at.summary"),
    result: { label: say("evt.at.title"), value: text(shown) },
    inputs: [{ label: say("evt.at.total"), value: c(marked),
      from: say("evt.at.from") }],
    rules: [{ text: say("evt.at.rule"), status: "convention",
      statusLabel: null, citation: say("evt.at.cite") }],
    steps: [{ text: say("evt.at.attended"), value: c(n.attended),
      op: "add" }, { text: say("evt.at.noShow"), value: c(n.noShow),
      op: "add" }, { text: say("evt.at.total"), value: c(marked),
      op: "total" }, { text: say("evt.at.rate"), value: text(`${pct}%`) }],
    notComputed: [say("evt.at.left")], scope: say("evt.at.scope") } };
}

/** `#/marketing/events/<id>`: the event, its moves, registrations. */
export function EventPage(p: { mkt: Mkt; id: string }) {
  const m = p.mkt;
  const { say } = m;
  const x = m.w.events.find((y) => y.id === p.id);
  if (x === undefined) {
    return <Page title={say("evt.notFound")}><Tabs at="events" />
      <a className={`${b.btn} ${b.secondary}`}
        href={mktHref("events")}>{say("evt.back")}</a></Page>;
  }
  const n = eventCounts(x, m.w.registrations);
  const moves = EVENT_MOVES[x.state];
  const camp = m.w.campaigns.find((c) => c.id === x.campaignId);
  const at = attendance(m, x);
  const early = m.today < x.date;
  const hist = m.w.history.filter((h) => h.recordKind === "event" &&
    h.recordId === x.id);
  const move = (to: EventState): void => m.act({ type: "mkt-event-state",
    id: x.id, state: to, by: m.me, on: m.today });
  const label = (to: EventState): string => say(
    to === "open" && x.state === "closed" ? "evt.a.reopen" : MOVE_WORD[to]);
  return (
    <Page title={m.title(x)} actions={m.canWork && x.state !== "held" &&
      mayEdit(m.access, m.me, x.owner) ? <a
        className={`${b.btn} ${b.secondary}`}
        href={mktHref("events", x.id, "edit")}>{say("evt.edit")}</a>
      : null}>
      <Tabs at="events" />
      <p className={s.actions}>
        <Pill>{kindWord(say, x.kind)}</Pill>
        <Pill kind={x.state}>{stateWord(say, x.state)}</Pill>
        <a className={e.link} href={mktHref("events")}>
          {say("evt.back")}</a></p>
      <dl className={e.facts}>
        <div><dt>{say("evt.p.when")}</dt><dd>{whenOf(m, x)}
          {", "}{say("evt.p.length", { n: x.minutes })}</dd></div>
        <div><dt>{say("evt.p.place")}</dt><dd>{x.place === ""
          ? say("core.none") : x.place}</dd></div>
        <div><dt>{say("evt.p.campaign")}</dt><dd>{camp === undefined
          ? say("core.none") : <a className={e.link}
            href={mktHref("campaigns", camp.id)}>{m.name(camp)}</a>}
        </dd></div>
        <div><dt>{say("evt.p.owner")}</dt><dd>{m.who(x.owner)}</dd></div>
        <div><dt>{say("evt.c.capacity")}</dt><dd>
          {say("evt.p.seats", { n: n.seatsLeft, cap: x.capacity })}
        </dd></div>
        <div><dt>{say("evt.at.title")}</dt><dd>
          <Explainable explanation={at.ex}>{at.shown}</Explainable>
        </dd></div>
      </dl>
      {x.note === "" ? null : <p className={s.muted}>{x.note}</p>}
      <h2 className={s.h2}>{say("evt.a.title")}</h2>
      {!m.canWork ? <p className={s.muted}>{say("evt.a.readOnly")}</p>
        : moves.length === 0 ? <p className={s.muted}>
          {say("evt.a.final", { state: stateWord(say, x.state) })}</p> : (
          <div className={s.actions}>
            {moves.map((to) => {
              const wait = to === "held" && early;
              return (
                <button key={to} type="button" disabled={wait}
                  className={`${b.btn} ${to === "cancelled" ? b.danger
                    : b.secondary}`} onClick={() => move(to)}>
                  {label(to)}</button>);
            })}
          </div>)}
      {m.canWork && early && moves.includes("held") ? <p
        className={s.muted}>{say("evt.a.heldWait",
          { date: m.day(x.date) })}</p> : null}
      <EventRegs mkt={m} ev={x} />
      <h2 className={s.h2}>{say("evt.h.title")}</h2>
      {hist.length === 0 ? <Empty text={say("evt.h.empty")} /> : (
        <ol className={e.timeline}>
          {hist.map((h) => {
            const k = `evt.h.${h.kind}`;
            return (
              <li key={h.id}>
                <span className={s.when}>{m.day(h.on)}
                  {" · "}{m.who(h.by)}</span>
                <span>{k in EN ? say(k as WordKey) : h.kind}
                  {h.text === "" ? "" : `: ${h.text}`}</span>
              </li>);
          })}
        </ol>)}
    </Page>
  );
}
