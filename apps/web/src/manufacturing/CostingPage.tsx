import { Explainable } from "../components/explain/Explain";
import { hrefOf } from "../demo/route";
import { LinkItem } from "../ui/RowLink";
import { Amt, crumb, Method, Page, Tabs } from "./Bits";
import { costRows } from "./costParts";
import { costsOf, orderExplain } from "./costExplain";
import type { Order } from "./model";
import type { Mfg } from "./useMfg";
import { orderOf, partOf, standards, total4 } from "./world";
import type { WordKey } from "./words";
import o from "./mfg-ops.module.css";
import s from "./mfg.module.css";

/** Work in progress of an order: what went in (material issued, time
 * absorbed, fees) less what came out (finished goods at standard and
 * the variance booked at close). History from before the module is
 * not in the books, so it holds nothing. */
export function wipOf(st: Mfg, ord: Order): number {
  if (ord.seed) return 0;
  const { m } = st;
  const into = m.issues.filter((x) => x.orderId === ord.id)
    .reduce((n, x) => n + x.value, 0) +
    m.opLogs.filter((x) => x.orderId === ord.id)
      .reduce((n, x) => n + x.labour + x.overhead + x.fee, 0);
  const out = m.receipts.filter((x) => x.orderId === ord.id)
    .reduce((n, x) => n + x.value, 0) + (ord.closed?.total ?? 0);
  return into - out;
}

function Split(p: { st: Mfg; ord: Order }) {
  const { st, ord } = p;
  const c = costsOf(st, ord);
  const rows = costRows(c, ord.closed);
  return (
    <div className={s.scroll}>
      <table className={s.table}>
        <thead><tr><th>{st.say("ord.cost.head")}</th>
          <th className={s.num}>{st.say("ord.cost.std")}</th>
          <th className={s.num}>{st.say("ord.cost.act")}</th>
          <th className={s.num}>{st.say("ord.cost.var")}</th></tr></thead>
        <tbody>
          {rows.map((r) => <tr key={r.key}><td>{st.say(r.key)}</td>
            <td className={s.num}><Amt n={r.std} /></td>
            <td className={s.num}><Amt n={r.act} /></td>
            <td className={s.num}><Amt n={r.var} /></td></tr>)}
        </tbody>
      </table>
    </div>
  );
}

function Detail(p: { st: Mfg; ord: Order }) {
  const { st, ord } = p;
  const { say } = st;
  const c = costsOf(st, ord);
  const total = ord.closed?.total ?? c.v.total;
  return (
    <Page title={say("cost.order", { no: ord.number })}>
      <Tabs at="costing" say={say} />
      <Method say={say} />
      {crumb(st, "cost.back", ["costing"])}
      <p className={s.muted}>{say(ord.closed === null ? "cost.live"
        : "cost.booked")}</p>
      <Split st={st} ord={ord} />
      <p><Explainable explanation={orderExplain(st, ord)}>
        <strong>{say(total > 0 ? "ord.cost.adverse" : total < 0
          ? "ord.cost.favourable" : "ord.cost.even")}{" "}
        <Amt n={Math.abs(total)} /></strong></Explainable></p>
      <p className={s.muted}>{say("cost.wip")}: <Amt n={wipOf(st, ord)} />
      </p>
      <p><a href={hrefOf("mfg", "orders", ord.id)}>
        {say("cost.openOrder")}</a></p>
    </Page>
  );
}

/** `#/mfg/costing[/<order>]`: standard against actual, the variance
 * and the work in progress of each order, and the standard cost of
 * each part. */
export function CostingPage(p: { st: Mfg; rest: string[] }) {
  const { st } = p;
  const { say, m } = st;
  const one = p.rest[0] === undefined ? undefined
    : orderOf(m, p.rest[0]);
  if (one !== undefined && one.state !== "draft") {
    return <Detail st={st} ord={one} />;
  }
  const rows = m.orders.filter((x) => x.state !== "draft" &&
    x.state !== "cancelled");
  const wipTotal = rows.reduce((n, x) => n + wipOf(st, x), 0);
  const stds = standards(m);
  return (
    <Page title={say("cost.title")}>
      <Tabs at="costing" say={say} />
      <Method say={say} />
      <p className={s.muted}>{say("cost.intro")}</p>
      <p><strong>{say("cost.wipTotal")}: <Amt n={wipTotal} /></strong></p>
      {rows.length === 0 && <p className={s.muted}>{say("cost.none")}</p>}
      <ul className={s.rows}>
        {rows.map((x) => {
          const c = costsOf(st, x);
          const total = x.closed?.total ?? c.v.total;
          const href = hrefOf("mfg", "costing", x.id);
          const part = partOf(m, x.partId);
          return (
            <LinkItem key={x.id} href={href} className={s.row}>
              <div className={s.rowMain}>
                <a href={href}><strong>{x.number}</strong></a>
                <span>{part?.code}</span>
                <span className={s.muted}>{say(x.closed === null
                  ? "cost.live" : "cost.booked")}</span>
              </div>
              <dl className={o.facts}>
                <div><dt>{say("ord.cost.std")}</dt>
                  <dd><Amt n={c.relieved} /></dd></div>
                <div><dt>{say("ord.cost.act")}</dt>
                  <dd><Amt n={c.act.material + c.act.labour +
                    c.act.overhead + c.act.subcontract} /></dd></div>
                <div><dt>{say("ord.cost.var")}</dt>
                  <dd><Amt n={total} /></dd></div>
                <div><dt>{say("cost.wip")}</dt>
                  <dd><Amt n={wipOf(st, x)} /></dd></div>
              </dl>
            </LinkItem>);
        })}
      </ul>
      <h2 className={s.h2}>{say("cost.parts.title")}</h2>
      <div className={s.scroll}>
        <table className={s.table}>
          <thead><tr><th>{say("ord.c.part")}</th>
            <th className={s.num}>{say("cost.parts.std")}</th>
            <th>{say("cost.parts.kind")}</th></tr></thead>
          <tbody>
            {m.parts.map((x) => {
              const u = stds.get(x.id);
              return (
                <tr key={x.id}>
                  <td>{x.code} {st.nameOf(x)}</td>
                  <td className={s.num}><Amt n={u === undefined ? 0
                    : total4(u)} /></td>
                  <td>{say(`cost.kind.${x.kind}` as WordKey)}</td>
                </tr>);
            })}
          </tbody>
        </table>
      </div>
    </Page>
  );
}
