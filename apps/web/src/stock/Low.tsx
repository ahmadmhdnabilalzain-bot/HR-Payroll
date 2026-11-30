import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { LinkItem } from "../ui/RowLink";
import { Method, Page, Tabs } from "./Bits";
import type { Stock } from "./useStock";
import { lowRows, reorderQty } from "./world";
import s from "./stock.module.css";

/** `#/stock/low`: items at or below their reorder level. */
export function LowPage(p: { st: Stock }) {
  const { st } = p;
  const { say, w } = st;
  const rows = lowRows(w, st.today);
  return (
    <Page title={say("low.title")}>
      <Tabs at="low" say={say} />
      <Method say={say} />
      <p className={s.muted}>{say("low.intro")}</p>
      <p className={s.honest}>{say("low.rule")}</p>
      {rows.length === 0 && <p className={s.muted}>{say("low.none")}</p>}
      <ul className={s.rows}>
        {rows.map((r) => {
          const href = hrefOf("stock", "items", r.item.id);
          const unit = st.unitOf(r.item.unit);
          return (
            <LinkItem key={r.item.id} href={href} className={s.row}>
              <div className={s.rowMain}>
                <a href={href}><strong>{r.item.code}</strong></a>
                <span>{st.nameOf(r.item)}</span>
                <span className={s.muted}>{say("low.line", {
                  n: st.num(r.qty), level: st.num(r.item.reorder),
                  unit })}</span>
              </div>
              <div className={s.rowSide}>
                <strong>{say("low.order", { n: st.num(reorderQty(r)),
                  unit })}</strong>
              </div>
              {st.canWork && <div className={s.rowActions}>
                <a className={`${b.btn} ${b.primary}`} href={hrefOf("stock",
                  "movements", "new", r.item.id, "in")}>
                  {say("low.stockIn")}</a>
              </div>}
            </LinkItem>);
        })}
      </ul>
    </Page>
  );
}
