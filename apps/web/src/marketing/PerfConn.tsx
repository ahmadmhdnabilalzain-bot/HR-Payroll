import { useEffect, useRef, useState } from "react";
import b from "../ui/button.module.css";
import { PERF_ADAPTERS, adapterOf, type PerfAdapter } from "./adapters";
import { Pill, type Mkt } from "./bits";
import { adName, perfHref } from "./PerfBits";
import { CATS } from "./perf-calc";
import type { WordKey } from "./words";
import s from "./marketing.module.css";
import p from "./marketing-performance.module.css";

/** The plain consent screen shown before a demo connection. */
function Consent(q: { m: Mkt; ad: PerfAdapter; onYes: () => void;
  onNo: () => void }) {
  const { m, ad } = q;
  const { say } = m;
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => { head.current?.focus(); }, []);
  return (
    <section className={p.consent} aria-labelledby="mkt-consent-h">
      <h3 id="mkt-consent-h" ref={head} tabIndex={-1}>
        {say("prf.consent.title", { name: adName(m, ad) })}</h3>
      <p className={s.demo}>{say("prf.consent.statement")}</p>
      <div>
        <strong>{say("prf.consent.reads")}</strong>
        <p className={s.muted}>
          {say(`prf.reads.${ad.family}` as WordKey)}</p>
      </div>
      <div>
        <strong>{say("prf.consent.never")}</strong>
        <p className={s.muted}>{say("prf.consent.neverList")}</p>
      </div>
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={q.onYes}>{say("prf.conn.confirm")}</button>
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={q.onNo}>{say("core.cancel")}</button>
      </div>
    </section>
  );
}

function Card(q: { m: Mkt; ad: PerfAdapter; onAsk: () => void }) {
  const { m, ad } = q;
  const { say } = m;
  const row = m.w.connections.find((c) => c.adapterId === ad.id);
  const on = row?.active === true;
  return (
    <li className={p.card}>
      <span className={p.cardName}>{adName(m, ad)}</span>
      <Pill kind={on ? "won" : "lost"}>
        {say(on ? "prf.conn.on" : "prf.conn.off")}</Pill>
      <span className={s.muted}>{row === undefined
        ? say("prf.conn.never") : say(on ? "prf.conn.since"
          : "prf.conn.left", { day: m.day(row.on) })}</span>
      {on ? <a className={p.link} href={perfHref(ad.id)}>
        {say("prf.conn.open")}</a> : null}
      {m.canManage ? (on
        ? <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => m.act({ type: "mkt-disconnect",
            adapterId: ad.id, by: m.me, on: m.today })}>
          {say("prf.conn.disconnect")}</button>
        : <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={q.onAsk}>{say("prf.conn.connect")}</button>)
        : null}
    </li>
  );
}

/** A card per adapter; only a manager connects or disconnects. */
export function Connections(q: { m: Mkt }) {
  const { m } = q;
  const { say } = m;
  const [asking, setAsking] = useState<string | null>(null);
  const ad = asking === null ? undefined : adapterOf(asking);
  return (
    <section className={p.section} aria-labelledby="mkt-conn-h">
      <h2 id="mkt-conn-h" className={s.h2}>{say("prf.conn.title")}</h2>
      <p className={s.muted}>{say("prf.conn.intro")}</p>
      {m.canManage ? null
        : <p className={s.honest}>{say("prf.conn.managers")}</p>}
      {ad === undefined ? null : <Consent m={m} ad={ad}
        onNo={() => setAsking(null)} onYes={() => {
          m.act({ type: "mkt-connect", adapterId: ad.id, by: m.me,
            on: m.today });
          setAsking(null);
        }} />}
      {CATS.map((c) => (
        <div key={c}>
          <h3 className={p.sub}>{say(`core.cat.${c}` as WordKey)}</h3>
          <ul className={p.cards}>
            {PERF_ADAPTERS.filter((x) => x.category === c).map((x) => (
              <Card key={x.id} m={m} ad={x}
                onAsk={() => setAsking(x.id)} />))}
          </ul>
        </div>))}
    </section>
  );
}
