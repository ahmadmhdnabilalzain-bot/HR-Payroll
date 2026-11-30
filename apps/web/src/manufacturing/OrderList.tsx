import { useState } from "react";
import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { LinkItem } from "../ui/RowLink";
import { Method, Page, Tabs } from "./Bits";
import type { OrderState } from "./model";
import { isLate, STATES } from "./ops-util";
import type { Mfg } from "./useMfg";
import { goodQty, partOf, scrapQty } from "./world";
import type { WordKey } from "./words";
import o from "./mfg-ops.module.css";
import s from "./mfg.module.css";

/** `#/mfg/orders`: every production order, with a filter by state. */
export function OrderList(p: { st: Mfg }) {
  const { st } = p;
  const { say, m } = st;
  const [only, setOnly] = useState<OrderState | "all">("all");
  const rows = m.orders.filter((x) => only === "all" || x.state === only)
    .slice().reverse();
  const count = (k: OrderState): number =>
    m.orders.filter((x) => x.state === k).length;
  return (
    <Page title={say("ord.title")}>
      <Tabs at="orders" say={say} />
      <Method say={say} />
      <p className={s.muted}>{say("ord.intro")}</p>
      {st.canWork && <div className={s.actions}>
        <a className={`${b.btn} ${b.primary}`}
          href={hrefOf("mfg", "orders", "new")}>{say("ord.add")}</a>
      </div>}
      <ul className={o.chips} role="group" aria-label={say("ord.filter")}>
        <li><button type="button" aria-pressed={only === "all"}
          className={`${b.btn} ${only === "all" ? b.primary : b.quiet}`}
          onClick={() => setOnly("all")}>
          {say("ord.f.all", { n: st.num(m.orders.length) })}</button></li>
        {STATES.map((k) => (
          <li key={k}><button type="button" aria-pressed={only === k}
            className={`${b.btn} ${only === k ? b.primary : b.quiet}`}
            onClick={() => setOnly(k)}>
            {say(`ord.f.${k}` as WordKey, { n: st.num(count(k)) })}
          </button></li>))}
      </ul>
      {rows.length === 0 && <p className={s.muted}>{say("ord.none")}</p>}
      <ul className={s.rows}>
        {rows.map((x) => {
          const part = partOf(m, x.partId);
          const href = hrefOf("mfg", "orders", x.id);
          return (
            <LinkItem key={x.id} href={href} className={s.row}>
              <div className={s.rowMain}>
                <a href={href}><strong>{x.number}</strong></a>
                <span>{part === undefined ? x.partId
                  : `${part.code} ${st.nameOf(part)}`}</span>
                <span className={s.muted}>{say("ord.line", {
                  qty: st.num(x.qty), due: st.day(x.due),
                  good: st.num(goodQty(m, x.id)),
                  scrap: st.num(scrapQty(m, x.id)) })}</span>
              </div>
              <div className={s.rowSide}>
                <span className={o.state} data-state={x.state}>
                  {say(`ord.s.${x.state}` as WordKey)}</span>
                {isLate(x, st.today) && <span className={o.late}>
                  {say("ord.late")}</span>}
              </div>
            </LinkItem>);
        })}
      </ul>
    </Page>
  );
}
