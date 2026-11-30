import { useMemo, useState } from "react";
import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { Amt, Page, Status, Tabs } from "./Bits";
import { rollOf, type Receiving, type Roll } from "./derive";
import type { Order, OrderState } from "./model";
import { shownState } from "./order-state";
import type { Pur } from "./usePur";
import { Empty } from "../ui/templates";
import { DataTable, type Column } from "../ui/DataTable";
import d from "./purchase-doc.module.css";
import s from "../payables/payables.module.css";
import x from "./purchase-po.module.css";

type Row = { o: Order; roll: Roll };
const STATES: ("all" | OrderState)[] = ["all", "draft", "waiting",
  "signed-off", "sent", "closed", "cancelled"];
const RECEIVING: ("any" | Receiving)[] = ["any", "not-received",
  "partly-received", "received"];

/** `#/purchase/orders`: every order, filtered and searched. */
export function OrderList(p: { pur: Pur }) {
  const { pur } = p;
  const { say, p: st } = pur;
  const [state, setState] = useState<"all" | OrderState>("all");
  const [sup, setSup] = useState("");
  const [rec, setRec] = useState<"any" | Receiving>("any");
  const [q, setQ] = useState("");
  const all = useMemo(() => [...st.orders].reverse().map((o) =>
    ({ o, roll: rollOf(st, o, pur.pay) })), [st, pur.pay]);
  const needle = q.trim().toLowerCase();
  const hit = (o: Order): boolean => needle === "" ||
    [o.number, pur.supplier(o.supplierId), ...o.lines.map((l) =>
      l.description)].some((t) => t.toLowerCase().includes(needle));
  const rows = all.filter(({ o, roll }) => (state === "all" ||
    o.state === state) && (sup === "" || o.supplierId === sup) &&
    (rec === "any" || roll.receiving === rec) && hit(o));
  const used = [...new Set(st.orders.map((o) => o.supplierId))];
  const count = (k: OrderState): number =>
    st.orders.filter((o) => o.state === k).length;
  const cols: Column<Row>[] = [
    { key: "n", head: say("col.number"),
      cell: ({ o }) => o.version > 1 ? say("po.heading", { n: o.number,
        v: o.version }) : o.number },
    { key: "s", head: say("col.supplier"),
      cell: ({ o }) => pur.supplier(o.supplierId) },
    { key: "c", head: say("col.centre"),
      cell: ({ o }) => pur.centre(o.costCentre) },
    { key: "d", head: say("col.delivery"),
      cell: ({ o }) => pur.day(o.terms.deliveryDate) },
    { key: "r", head: say("col.receiving"), cell: ({ roll }) => !roll.live
      ? null : <>{say(`po.rc.${roll.receiving}`)}{pur.pay !== null && <span
        className={d.sub}>{say(`po.bl.${roll.billing}`)}</span>}</> },
    { key: "t", head: say("col.status"), cell: ({ o, roll }) => <Status
      state={o.state} word={say(`po.st.${shownState(o, roll,
        pur.pay !== null)}`)} /> },
    { key: "g", head: say("col.total"), end: true,
      cell: ({ roll }) => <Amt n={roll.amounts.gross} /> }];
  return (
    <Page title={say("po.title")}>
      <Tabs at="orders" say={say} />
      <p className={s.muted}>{say("po.intro")}</p>
      {pur.can.buy ? <div className={s.actions}>
        <a className={`${b.btn} ${b.primary}`}
          href={hrefOf("purchase", "orders", "new")}>{say("po.new")}</a>
      </div> : <p className={s.muted}>{say("po.onlyBuyer")}</p>}
      {st.orders.length === 0 ? <Empty compact title={say("po.none")} />
        : (<>
          <div className={`${b.seg} ${b.segWrap}`} role="group"
            aria-label={say("po.filterState")}>
            {STATES.map((k) => (
              <button key={k} type="button" className={b.segItem}
                aria-pressed={state === k} onClick={() => setState(k)}>
                {`${k === "all" ? say("po.f.all") : say(`po.st.${k}`)} ${
                  k === "all" ? st.orders.length : count(k)}`}</button>))}
          </div>
          <div className={x.filters}>
            <label className={s.field}>{say("po.filterSupplier")}
              <select value={sup} onChange={(e) => setSup(e.target.value)}>
                <option value="">{say("po.f.anySupplier")}</option>
                {used.map((id) => <option key={id} value={id}>
                  {pur.supplier(id) || id}</option>)}
              </select></label>
            <label className={s.field}>{say("po.filterReceiving")}
              <select value={rec} onChange={(e) =>
                setRec(e.target.value as "any" | Receiving)}>
                {RECEIVING.map((k) => <option key={k} value={k}>
                  {k === "any" ? say("po.f.any") : say(`po.rc.${k}`)}
                </option>)}
              </select></label>
            <label className={s.field}>{say("po.search")}
              <input type="search" value={q}
                onChange={(e) => setQ(e.target.value)} /></label>
          </div>
          <p className={s.muted} role="status">{say("po.count",
            { n: rows.length, total: st.orders.length })}</p>
          {rows.length === 0 && <p className={s.muted}>
            {say("po.noMatch")}</p>}
          {rows.length > 0 && <DataTable caption={say("po.title")}
            columns={cols} rows={rows} rowKey={(r) => r.o.id}
            href={(r) => hrefOf("purchase", "orders", r.o.id)} />}
        </>)}
    </Page>
  );
}
