import b from "../ui/button.module.css";
import { Explainable } from "../components/explain/Explain";
import { hrefOf } from "../demo/route";
import type { Action } from "../demo/state";
import { useToast } from "../ui/Toast";
import type { Planned } from "./model";
import { plannedExplain } from "./mrpExplain";
import { purchasePort } from "./ports";
import type { Mfg } from "./useMfg";
import { partOf } from "./world";
import type { WordKey } from "./words";
import o from "./mfg-ops.module.css";
import s from "./mfg.module.css";

function reasonText(st: Mfg, r: string): string {
  if (r.startsWith("parent:")) {
    const code = partOf(st.m, r.slice(7))?.code ?? r.slice(7);
    return st.say("mrp.r.parent", { part: code });
  }
  return st.say("mrp.r.demand");
}

/** The planned orders of the last run, each with its next step. */
export function PlanRows(p: { st: Mfg }) {
  const { st } = p;
  const { say, m } = st;
  const toast = useToast();
  const port = purchasePort();
  const rows = m.planned.slice().sort((a, c) =>
    a.releaseDate.localeCompare(c.releaseDate) ||
    a.partId.localeCompare(c.partId));
  const ask = (pl: Planned): void => {
    const part = partOf(m, pl.partId);
    if (part === undefined) return;
    const act = port.present ? port.requisition(st.state, [{
      partId: part.id, code: part.code, name: part.name, qty: pl.qty,
      estUnit: part.stdCost }], say("mrp.reqTitle", { code: part.code }),
    pl.dueDate, st.me, st.today) : null;
    if (act !== null) st.dispatch(act as Action);
    st.act({ type: "mfg-plan-buy", id: pl.id,
      via: act === null ? "manufacturing" : "purchase", by: st.me,
      on: st.today });
    toast.show(say(act === null ? "mrp.askedHere" : "mrp.askedPurchase"));
  };
  if (rows.length === 0) return <p className={s.muted}>
    {say("mrp.noPlanned")}</p>;
  return (
    <ul className={s.rows}>
      {rows.map((pl) => {
        const part = partOf(m, pl.partId);
        return (
          <li key={pl.id} className={s.row}>
            <div className={s.rowMain}>
              <strong>{part?.code} {part === undefined ? ""
                : st.nameOf(part)}</strong>
              <span>{say(pl.kind === "make" ? "mrp.make" : "mrp.buy", {
                qty: st.num(pl.qty) })}</span>
              <span className={s.muted}>{say("mrp.dates", {
                release: st.day(pl.releaseDate),
                due: st.day(pl.dueDate) })}</span>
              <span className={s.muted}>{reasonText(st, pl.reason)}</span>
              {pl.late && <span className={o.late}>{say("mrp.late")}</span>}
            </div>
            <div className={s.rowSide}>
              <span className={o.state} data-state={pl.state}>
                {say(`mrp.s.${pl.state}` as WordKey)}</span>
              <Explainable explanation={plannedExplain(st, pl)}>
                <span>{say("mrp.why")}</span></Explainable>
              {pl.state === "converted" && pl.madeRef.startsWith("mo-") &&
                <a href={hrefOf("mfg", "orders", pl.madeRef)}>
                  {say("mrp.openOrder")}</a>}
              {st.canWork && pl.state === "open" && <div
                className={s.rowActions}>
                {pl.kind === "make" ? <button type="button"
                  className={`${b.btn} ${b.primary}`} onClick={() => {
                    st.act({ type: "mfg-plan-make", id: pl.id, by: st.me,
                      on: st.today }); toast.show(say("mrp.madeToast"));
                  }}>{say("mrp.makeBtn")}</button>
                  : <button type="button"
                    className={`${b.btn} ${b.primary}`}
                    onClick={() => ask(pl)}>{say(port.present
                      ? "mrp.askPurchase" : "mrp.askHere")}</button>}
                <button type="button" className={`${b.btn} ${b.quiet}`}
                  onClick={() => { st.act({ type: "mfg-plan-dismiss",
                    id: pl.id, by: st.me });
                  toast.show(say("mrp.dismissToast")); }}>
                  {say("mrp.dismiss")}</button>
              </div>}
            </div>
          </li>);
      })}
    </ul>
  );
}
