import b from "../ui/button.module.css";
import { Explainable } from "../components/explain/Explain";
import { useToast } from "../ui/Toast";
import { Amt, WhyLine } from "./Bits";
import { costRows } from "./costParts";
import type { Order } from "./model";
import { acct } from "./ops-util";
import { VARIANCE, WIP } from "./postings";
import { whyDate } from "./rules";
import type { Mfg } from "./useMfg";
import { costsOf, orderExplain } from "./costExplain";
import o from "./mfg-ops.module.css";
import s from "./mfg.module.css";

/** Standard against actual, the variance a close would book, and the
 * close (or reopen) button. The figures show BEFORE the click. */
export function ClosePanel(p: { st: Mfg; ord: Order; day: string }) {
  const { st, ord } = p;
  const { say } = st;
  const toast = useToast();
  const done = ord.state === "done";
  const c = costsOf(st, ord);
  const dayWhy = whyDate(st.state.ledgerLog, p.day);
  const ready = ord.state === "inprogress" && c.good >= 1 &&
    ord.ops.every((x) => x.state === "done");
  const parts = costRows(c, done ? ord.closed : null);
  const total = done && ord.closed !== null ? ord.closed.total
    : c.v.total;
  return (
    <section className={o.box} aria-label={say("ord.cost.title")}>
      <h2 className={s.h2}>{say("ord.cost.title")}</h2>
      <table className={s.table}>
        <thead><tr><th>{say("ord.cost.head")}</th>
          <th className={s.num}>{say("ord.cost.std")}</th>
          <th className={s.num}>{say("ord.cost.act")}</th>
          <th className={s.num}>{say("ord.cost.var")}</th></tr></thead>
        <tbody>
          {parts.map((r) => (
            <tr key={r.key}><td>{say(r.key)}</td>
              <td className={s.num}><Amt n={r.std} /></td>
              <td className={s.num}><Amt n={r.act} /></td>
              <td className={s.num}><Amt n={r.var} /></td></tr>))}
        </tbody>
      </table>
      <p>
        <Explainable explanation={orderExplain(st, ord)}>
          <strong>{say(total > 0 ? "ord.cost.adverse"
            : total < 0 ? "ord.cost.favourable" : "ord.cost.even")}
          {" "}<Amt n={Math.abs(total)} /></strong></Explainable>
      </p>
      <p className={o.books}>{say("ord.books", { dr: acct(st, VARIANCE),
        cr: acct(st, WIP) })} {say("ord.cost.booksNote")}</p>
      <WhyLine why={dayWhy} say={say} />
      {st.canWork && <div className={s.actions}>
        {!done && <button type="button" className={`${b.btn} ${b.primary}`}
          disabled={!ready || dayWhy !== null} onClick={() => {
            st.act({ type: "mfg-mo-close", id: ord.id, date: p.day,
              by: st.me }); toast.show(say("ord.cost.closed")); }}>
          {say("ord.cost.close")}</button>}
        {done && !ord.seed && <button type="button"
          className={`${b.btn} ${b.quiet}`} onClick={() => {
            st.act({ type: "mfg-mo-reopen", id: ord.id, by: st.me });
            toast.show(say("ord.cost.reopened")); }}>
          {say("ord.cost.reopen")}</button>}
      </div>}
      {!done && !ready && <p className={s.muted}>
        {say("ord.cost.notReady")}</p>}
    </section>
  );
}
