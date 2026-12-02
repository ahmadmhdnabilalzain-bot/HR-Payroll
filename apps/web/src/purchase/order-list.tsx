import { useMemo, useState } from "react";
import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { Amt, Page, Status, Tabs } from "./Bits";
import { rollOf, type Receiving } from "./derive";
import type { Order, OrderState } from "./model";
import { shownState } from "./order-state";
import type { Pur } from "./usePur";
import { Guide } from "../ui/templates";
import { Card } from "../ui/kit";
import pc from "./purchase.module.css";
import s from "../payables/payables.module.css";
import x from "./purchase-po.module.css";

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
  return (
    <Page title={say("po.title")}>
      <Tabs at="orders" say={say} />
      <p className={s.muted}>{say("po.intro")}</p>
      {pur.can.buy ? <div className={s.actions}>
        <a className={`${b.btn} ${b.primary}`}
          href={hrefOf("purchase", "orders", "new")}>{say("po.new")}</a>
      </div> : <p className={s.muted}>{say("po.onlyBuyer")}</p>}
      {st.orders.length === 0 ? (
        <Guide title={say("po.none")} why={say("po.noneWhy")}
          steps={[say("po.noneS1"), say("po.noneS2"), say("po.noneS3")]}
          way={{ label: say("po.noneWay"),
            href: hrefOf("purchase", "requisitions") }} />)
        : (<>
          <ul className={pc.figures}>
            {(["waiting", "signed-off", "sent"] as const).filter((k) =>
              state === k || count(k) > 0).map((k) => (
              <li key={k}>
                <Card container>
                  <button type="button" className={x.tileBtn}
                    aria-pressed={state === k} onClick={() => setState(k)}>
                    <span className={x.tileNum}>{count(k)}</span>
                    <span>{say(`po.st.${k}`)}</span></button>
                </Card></li>))}
          </ul>
          <Card variant="flat" pad="sm" container><div className={x.filters}>
            <label className={s.field}>{say("po.filterState")}
              <select value={state} onChange={(e) =>
                setState(e.target.value as "all" | OrderState)}>
                {STATES.map((k) => <option key={k} value={k}>
                  {k === "all" ? say("po.f.all") : say(`po.st.${k}`)}
                </option>)}
              </select></label>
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
          </div></Card>
          <p className={s.muted} role="status">{say("po.count",
            { n: rows.length, total: st.orders.length })}</p>
          {rows.length === 0 && <p className={s.muted}>
            {say("po.noMatch")}</p>}
          <ul className={pc.rows}>
            {rows.map(({ o, roll }) => {
              const shown = shownState(o, roll, pur.pay !== null);
              return (
                <Card as="li" key={o.id} variant="flat" pad="sm" container>
                  <div className={s.rowMain}>
                    <a href={hrefOf("purchase", "orders", o.id)}>
                      <strong>{say("po.heading", { n: o.number,
                        v: o.version })}</strong></a>
                    <span>{pur.supplier(o.supplierId) || "-"}</span>
                    <span className={s.muted}>{say("po.rowInfo", {
                      n: o.lines.length, c: pur.centre(o.costCentre),
                      d: pur.day(o.terms.deliveryDate) || "-" })}</span>
                    {roll.live && <span className={s.muted}>
                      {say(`po.rc.${roll.receiving}`)}
                      {pur.pay !== null &&
                        `, ${say(`po.bl.${roll.billing}`)}`}</span>}
                  </div>
                  <div className={s.rowSide}>
                    <Status state={o.state} word={say(`po.st.${shown}`)} />
                    <Amt n={roll.amounts.gross} />
                  </div>
                </Card>);
            })}
          </ul>
        </>)}
    </Page>
  );
}
