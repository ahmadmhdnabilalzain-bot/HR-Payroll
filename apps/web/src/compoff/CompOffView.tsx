import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { Empty, PageHead } from "../ui/templates";
import type { ViewProps } from "../views";
import { Forms } from "./Admin";
import { CompOffPerson } from "./Person";
import { RequestList } from "./Requests";
import { ledgerFor, peopleFor } from "./source";
import { stateOf } from "./state";
import { daysWord, useWords } from "./words";
import s from "./compoff.module.css";

function PersonRow(p: { id: string }) {
  const say = useWords();
  const { data, state } = useDemo();
  const l = ledgerFor(data, state, p.id);
  const href = hrefOf("compoff", "person", p.id);
  return (
    <tr>
      <td><a href={href}>{data.people.person(p.id)?.name.en ?? p.id}</a>
      </td>
      <td>{daysWord(say, l.earned)}</td>
      <td>{daysWord(say, l.left)}</td>
      <td>{daysWord(say, l.held)}</td>
      <td>{daysWord(say, l.lapsed)}</td>
    </tr>
  );
}

/** `#/compoff`: a person sees their own; a manager, HR and the General
 * manager see the people they may read and what waits for them. The IT
 * manager is turned away. */
export function CompOffView(p: ViewProps) {
  const say = useWords();
  const { data, state } = useDemo();
  if (state.role === "it") return <p className={s.quiet}>
    {say("page.outside")}</p>;
  const me = personFor(data, state.role);
  const [screen, id] = p.rest;
  if (screen === "person") return <CompOffPerson employeeId={id ?? me} />;
  if (state.role === "employee") return <CompOffPerson employeeId={me} />;
  const ids = peopleFor(data, state);
  const waits = state.compOff.requests.filter((r) =>
    stateOf(r) === "waiting" && r.approverId === me);
  return (
    <div className={s.page}>
      <PageHead title={say("page.title")} lede={say("page.lede")} />
      <section className={s.block} aria-labelledby="co-wait">
        <h2 id="co-wait" className={s.title}>
          {say("rq.waitTitle")} ({waits.length})</h2>
        {waits.length === 0 ? <Empty compact
          title={say("rq.waitNone")} /> : <RequestList items={waits} showWho />}
      </section>
      <section className={s.block} aria-labelledby="co-team">
        <h2 id="co-team" className={s.title}>{say("page.team")}</h2>
        {ids.length === 0 ? <p className={s.quiet}>{say("page.none")}</p>
          : (
            <div className={s.scroll} role="region" tabIndex={0}
              aria-label={say("bal.earned")}>
            <table className={s.table}>
              <caption className={s.caption}>{say("page.team")}</caption>
              <thead><tr>
                <th scope="col">{say("col.person")}</th>
                <th scope="col">{say("bal.earned")}</th>
                <th scope="col">{say("bal.left")}</th>
                <th scope="col">{say("bal.held")}</th>
                <th scope="col">{say("bal.lapsed")}</th>
              </tr></thead>
              <tbody>{ids.map((x) => <PersonRow key={x} id={x} />)}</tbody>
            </table></div>)}
      </section>
      {state.role === "hr" && !state.readOnly && <Forms />}
    </div>
  );
}
