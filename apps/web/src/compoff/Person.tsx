import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { canSee, personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import { dayText } from "../people/words";
import b from "../ui/button.module.css";
import { Drawer } from "../ui/Drawer";
import { PageHead } from "../ui/templates";
import { HALF_FROM, FULL_FROM } from "./earn";
import { AskForm } from "./Forms";
import { RequestList } from "./Requests";
import { ledgerFor } from "./source";
import { stateOf } from "./state";
import { daysWord, useWords, type Say } from "./words";
import s from "./compoff.module.css";

const hours = (m: number): string => String(Math.round(m / 6) / 10);

function Explain(p: { employeeId: string; name: string; open: boolean;
  onClose(): void }) {
  const say = useWords();
  const { lang } = useLocale();
  const { data, state } = useDemo();
  const l = ledgerFor(data, state, p.employeeId);
  const uses = state.compOff.requests.filter((r) =>
    r.employeeId === p.employeeId && stateOf(r) !== "withdrawn");
  const num = (h: number): number => h / 2;
  return (
    <Drawer open={p.open} onClose={p.onClose}
      title={say("drawer.title", { name: p.name })}
      lede={say("page.lede")}>
      <p className={s.who} dir="ltr">{say("drawer.formula", {
        e: num(l.earned), t: num(l.taken), h: num(l.held),
        l: num(l.lapsed), n: num(l.left) })}</p>
      <p className={s.quiet}>{say("drawer.rule",
        { half: HALF_FROM / 60, full: FULL_FROM / 60 })}</p>
      <h3 className={s.title}>{say("drawer.grants")}</h3>
      <ul className={s.list}>
        {l.rows.map((g) => (
          <li key={g.id} className={s.item}>{say("drawer.line", {
            date: dayText(g.workedOn, lang), hours: hours(g.minutes),
            days: daysWord(say, g.halves),
            expires: dayText(g.expiresOn, lang),
            state: say(`st.${g.state}`) })}</li>))}
      </ul>
      <h3 className={s.title}>{say("drawer.uses")}</h3>
      {uses.length === 0 ? <p className={s.quiet}>
        {say("drawer.noUses")}</p> : (
        <ul className={s.list}>
          {uses.map((r) => (
            <li key={r.id} className={s.item}>{say("drawer.useLine", {
              date: dayText(r.date, lang), days: daysWord(say, r.halves),
              state: say(`rq.${stateOf(r)}`) })}</li>))}
        </ul>)}
    </Drawer>
  );
}

function Tile(p: { label: string; say: Say; halves: number }) {
  return (
    <div className={s.tile}><dt>{p.label}</dt>
      <dd>{daysWord(p.say, p.halves)}</dd></div>
  );
}

/** `#/compoff/person/<id>`: one person's earned days, with expiry, the
 * balance, the requests and, for the person, the form to ask. */
export function CompOffPerson(p: { employeeId: string }) {
  const say = useWords();
  const { lang } = useLocale();
  const { data, state } = useDemo();
  const [open, setOpen] = useState(false);
  const person = data.people.person(p.employeeId);
  const me = personFor(data, state.role);
  if (person === null || !canSee(data, state, p.employeeId) ||
    state.role === "it") return <p className={s.quiet}>
    {say("page.outside")}</p>;
  const l = ledgerFor(data, state, p.employeeId);
  const mine = p.employeeId === me;
  const asks = state.compOff.requests.filter((r) =>
    r.employeeId === p.employeeId).reverse();
  const back = state.role === "employee" ? undefined
    : { label: say("page.back"), href: hrefOf("compoff") };
  return (
    <div className={s.page}>
      <PageHead title={mine ? say("page.me") : person.name.en}
        lede={say("page.lede")} back={back} />
      <dl className={s.tiles}>
        <Tile label={say("bal.left")} say={say} halves={l.left} />
        <Tile label={say("bal.held")} say={say} halves={l.held} />
        <Tile label={say("bal.taken")} say={say} halves={l.taken} />
        <Tile label={say("bal.lapsed")} say={say} halves={l.lapsed} />
      </dl>
      <p><button type="button" className={`${b.btn} ${b.secondary}`}
        onClick={() => setOpen(true)}>{say("act.why")}</button></p>
      <div className={s.scroll} role="region" tabIndex={0}
        aria-label={say("bal.earned")}>
      <table className={s.table}>
        <caption className={s.caption}>{say("bal.earned")}</caption>
        <thead><tr>
          <th scope="col">{say("col.worked")}</th>
          <th scope="col">{say("col.what")}</th>
          <th scope="col">{say("col.hours")}</th>
          <th scope="col">{say("col.earned")}</th>
          <th scope="col">{say("col.expires")}</th>
          <th scope="col">{say("col.left")}</th>
          <th scope="col">{say("col.status")}</th>
        </tr></thead>
        <tbody>
          {l.rows.map((g) => (
            <tr key={g.id}>
              <td>{dayText(g.workedOn, lang)}</td>
              <td>{g.kind === "holiday" ? say("kind.holiday",
                { name: g.label }) : say("kind.rest")}</td>
              <td>{hours(g.minutes)}</td>
              <td>{daysWord(say, g.halves)}</td>
              <td>{dayText(g.expiresOn, lang)}</td>
              <td>{daysWord(say, g.left)}</td>
              <td>{say(`st.${g.state}`)}</td>
            </tr>))}
        </tbody>
      </table>
      </div>
      {l.rows.length === 0 && <p className={s.quiet}>{say("page.none")}</p>}
      <section className={s.block} aria-labelledby="co-rq">
        <h2 id="co-rq" className={s.title}>{say("rq.title")}</h2>
        <RequestList items={asks} />
      </section>
      {mine && !state.readOnly && (
        <section className={s.block} aria-labelledby="co-ask">
          <h2 id="co-ask" className={s.title}>{say("form.title")}</h2>
          <AskForm employeeId={p.employeeId} />
        </section>)}
      <Explain employeeId={p.employeeId} name={person.name.en} open={open}
        onClose={() => setOpen(false)} />
    </div>
  );
}
