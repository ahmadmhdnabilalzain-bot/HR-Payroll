import b from "../ui/button.module.css";
import { Empty, Page, Pill, Tabs, mktHref } from "./bits";
import { eventCounts } from "./calc";
import { EventForm } from "./EventForm";
import { EventPage } from "./EventPage";
import { kindWord, splitEvents, stateWord, whenOf } from "./event-bits";
import type { MktEvent } from "./model";
import type { Mkt } from "./useMarketing";
import s from "./marketing.module.css";
import e from "./marketing-events.module.css";

function Group(p: { mkt: Mkt; title: string; list: MktEvent[] }) {
  const m = p.mkt;
  const { say } = m;
  return (
    <section aria-label={p.title}>
      <h2 className={s.h2}>{p.title}</h2>
      {p.list.length === 0 ? <Empty text={say("evt.noneIn")} /> : (
        <div className={s.scroll}>
          <table className={s.table}>
            <caption className="visually-hidden">{p.title}</caption>
            <thead><tr>
              {(["title", "kind", "when", "place", "capacity",
                "registered", "waiting", "attended", "state"] as const)
                .map((k) => <th key={k} scope="col">
                  {say(`evt.c.${k}` as "evt.c.title")}</th>)}
            </tr></thead>
            <tbody>
              {p.list.map((x) => {
                const n = eventCounts(x, m.w.registrations);
                return (
                  <tr key={x.id}>
                    <td><a className={e.link}
                      href={mktHref("events", x.id)}>{m.title(x)}</a></td>
                    <td><Pill>{kindWord(say, x.kind)}</Pill></td>
                    <td>{whenOf(m, x)}</td>
                    <td>{x.place}</td>
                    <td className={e.cellNum}>{x.capacity}</td>
                    <td className={e.cellNum}>{n.registered}</td>
                    <td className={e.cellNum}>{n.waitlist}</td>
                    <td className={e.cellNum}>{n.attended}</td>
                    <td><Pill kind={x.state}>{stateWord(say, x.state)}
                    </Pill></td>
                  </tr>);
              })}
            </tbody>
          </table>
        </div>)}
    </section>
  );
}

/** `#/marketing/events`: the list, a new event, one event, its edit. */
export function Events(p: { mkt: Mkt; rest: string[] }) {
  const m = p.mkt;
  const { say } = m;
  const [a, c] = p.rest;
  if (a === "new") return <EventForm mkt={m} id="" />;
  if (a !== undefined && c === "edit") return <EventForm mkt={m} id={a} />;
  if (a !== undefined) return <EventPage mkt={m} id={a} />;
  const { up, past } = splitEvents(m.w.events, m.today);
  return (
    <Page title={say("core.tab.events")}
      actions={m.canWork ? <a className={`${b.btn} ${b.primary}`}
        href={mktHref("events", "new")}>{say("evt.new")}</a> : null}>
      <Tabs at="events" />
      <p className={s.muted}>{say("evt.intro")}</p>
      {m.canWork ? null : <p className={s.honest}>
        {say("evt.readOnly")}</p>}
      {m.w.events.length === 0 ? <Empty text={say("evt.none")} /> : <>
        <Group mkt={m} title={say("evt.upcoming")} list={up} />
        <Group mkt={m} title={say("evt.past")} list={past} />
      </>}
    </Page>
  );
}
