import { useState } from "react";
import { hrefOf, navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { Empty } from "../ui/templates";
import { AmountInput, Amt, crumb, Page, Tabs, WhyLine } from "./Bits";
import { DEFAULT_LOC } from "./model";
import { planMove, type MoveAction } from "./plan";
import { purchasePort } from "./ports";
import { dataText } from "./seedAr";
import { incomingLines, type Remaining } from "./reorder";
import type { Stock } from "./useStock";
import { plainAmt, tryAmt, tryQty } from "./util";
import s from "./stock.module.css";
import o from "./stock-ops-blocks.module.css";

/** `#/stock/receipts`: open purchase order lines, to receive against.
 * `#/stock/receipts/<po>/<line>`: the receive form. */
export function ReceiptsPage(p: { st: Stock; rest: string[] }) {
  const { st } = p;
  const { say, w } = st;
  const present = purchasePort().present;
  const via = purchasePort().receiveHref;
  const lines = incomingLines(st.state, w);
  const [po, ln] = p.rest;
  const line = lines.find((l) => l.poId === po && l.lineId === ln);
  if (via === undefined && po !== undefined && ln !== undefined) {
    return line === undefined
      ? <Page title={say("rcv.formTitle")}><Tabs at="receipts" say={say} />
        {crumb(st, "rcv.back", ["receipts"])}
        <p className={s.muted}>{say("rcv.gone")}</p></Page>
      : <ReceiveForm st={st} line={line} />;
  }
  const taken = new Set(w.moves.filter((m) => m.voids !== null)
    .map((m) => m.voids));
  /** Goods that came in from a supplier, newest first (history). */
  const recent = w.moves.filter((m) => m.kind === "in" &&
    (m.reason === "supplier" || m.reason === "purchase") &&
    !taken.has(m.id)).slice(-8).reverse();
  const itemOf = (l: Remaining) => w.items.find((i) =>
    i.code === l.itemCode);
  return (
    <Page title={say("rcv.title")}>
      <Tabs at="receipts" say={say} />
      <p className={s.muted}>{say("rcv.intro")}</p>
      {!present && <Card variant="flat" container>
        <p className={o.noteText}>{say("rcv.absent")}{" "}
          <a href={hrefOf("stock", "movements")}>{say("rcv.absentLink")}</a>
        </p>
      </Card>}
      {via !== undefined && <Card variant="flat" informational>
        <p className={o.noteText}>{say("rcv.viaPurchase")}</p>
      </Card>}
      {present && lines.length === 0 && (
        <Empty compact title={say("rcv.none")} />)}
      {lines.length > 0 && (
        <Card container>
          <div className={s.scroll}>
            <table className={s.rcvTable}>
              <thead><tr>
                <th scope="col">{say("rcv.po")}</th>
                <th scope="col">{say("rcv.supplier")}</th>
                <th scope="col">{say("rcv.item")}</th>
                <th scope="col">{say("rcv.remaining")}</th>
                <th scope="col">{say("rcv.expected")}</th>
                <th scope="col"><span className="visually-hidden">
                  {say("rcv.receive")}</span></th>
              </tr></thead>
              <tbody>
                {lines.map((l) => {
                  const it = itemOf(l);
                  return (
                    <tr key={`${l.poId}/${l.lineId}`}>
                      <td dir="ltr">{l.poNumber}</td><td>{l.supplier}</td>
                      <td>{l.itemCode}{it === undefined ? ""
                        : ` ${st.nameOf(it)}`}</td>
                      <td>{st.num(l.qty)}{it === undefined ? ""
                        : ` ${st.unitOf(it.unit)}`}</td>
                      <td>{l.expected === "" ? say("rcv.noDay")
                        : st.day(l.expected)}</td>
                      <td>{via !== undefined ? <a
                        className={`${b.btn} ${b.quiet}`}
                        href={via}>{say("rcv.viaLink")}</a>
                        : st.canWork && <a className={`${b.btn} ${b.primary}`}
                        href={hrefOf("stock", "receipts", l.poId, l.lineId)}>
                        {say("rcv.receive")}</a>}</td>
                    </tr>);
                })}
              </tbody>
            </table>
          </div>
        </Card>)}
      {recent.length > 0 && <Card container>
        <div className={o.stack}>
          <SectionHeader level={2} title={say("rcv.recent")} />
          <div className={s.scroll}>
            <table className={s.rcvTable}>
              <thead><tr>
                <th scope="col">{say("rcv.date")}</th>
                <th scope="col">{say("rcv.item")}</th>
                <th scope="col">{say("rcv.qty")}</th>
                <th scope="col">{say("rcv.ref")}</th>
              </tr></thead>
              <tbody>
                {recent.map((m) => {
                  const it = w.items.find((i) => i.id === m.itemId);
                  return (
                    <tr key={m.id}>
                      <td>{st.day(m.date)}</td>
                      <td>{it === undefined ? m.itemId : <a href={hrefOf(
                        "stock", "items", it.id)}>{it.code}{" "}
                        {st.nameOf(it)}</a>}</td>
                      <td>{st.num(m.qty)}{it === undefined ? ""
                        : ` ${st.unitOf(it.unit)}`}</td>
                      <td>{dataText(st.lang, m.ref)}</td>
                    </tr>);
                })}
              </tbody>
            </table>
          </div>
        </div>
      </Card>}
    </Page>
  );
}

function ReceiveForm(p: { st: Stock; line: Remaining }) {
  const { st, line } = p;
  const { say, w } = st;
  const toast = useToast();
  const item = w.items.find((i) => i.code === line.itemCode);
  const [loc, setLoc] = useState(DEFAULT_LOC);
  const [qty, setQty] = useState("");
  const [cost, setCost] = useState(plainAmt(line.unitCost));
  const [date, setDate] = useState(st.today);
  const [ref, setRef] = useState(line.poNumber);
  const act: MoveAction = { type: "stk-in", itemId: item?.id ?? "",
    qty: tryQty(qty) ?? 0, unitCost: tryAmt(cost) ?? 0, source: "purchase",
    ref, date, by: st.me, on: st.today, locId: loc,
    po: { id: line.poId, line: line.lineId, no: line.poNumber } };
  // The port's own lines: planMove takes off what stock has booked.
  const plan = planMove(st.state.stock, st.state.ledgerLog, act,
    purchasePort().incoming(st.state));
  const unit = item === undefined ? "" : st.unitOf(item.unit);
  const touched = qty !== "";
  const save = (): void => {
    if (!plan.ok) return;
    st.act(act);
    toast.show(say("rcv.saved"));
    navigate("stock", "receipts");
  };
  return (
    <Page title={say("rcv.formTitle")}>
      <Tabs at="receipts" say={say} />
      {crumb(st, "rcv.back", ["receipts"])}
      <p className={s.muted}>{say("rcv.about", { po: line.poNumber,
        supplier: line.supplier, item: item === undefined ? line.itemCode
          : `${item.code} ${st.nameOf(item)}`, n: st.num(line.qty), unit,
        day: line.expected === "" ? say("rcv.noDay")
          : st.day(line.expected) })}</p>
      <Card container>
        <form className={s.form} onSubmit={(e) => { e.preventDefault();
          save(); }}>
          <label className={s.field}>{say("rcv.place")}
            <select value={loc} onChange={(e) => setLoc(e.target.value)}>
              {w.places.map((x) => <option key={x.id} value={x.id}>
                {x.code} {st.lang === "ar" && x.nameAr !== "" ? x.nameAr
                  : x.name}</option>)}
            </select></label>
          <label className={s.field}>{say("rcv.qty")}
            <input value={qty} inputMode="numeric" dir="ltr"
              onChange={(e) => setQty(e.target.value)} /></label>
          <AmountInput label={say("rcv.cost")} value={cost}
            placeholder="0.00" onChange={setCost} />
          <label className={s.field}>{say("rcv.date")}
            <input type="date" value={date} max={st.today} dir="ltr"
              onChange={(e) => setDate(e.target.value)} /></label>
          <label className={s.field}>{say("rcv.ref")}
            <input value={ref} onChange={(e) => setRef(e.target.value)} />
          </label>
          {plan.ok && <Card variant="tinted" informational tone="info" pad="sm">
            <p className={o.noteText}>{say("rcv.value")}{" "}
              <Amt n={plan.move.value} />{" "}
              {say("rcv.after", { n: st.num(line.qty - plan.move.qty),
                unit })}</p>
          </Card>}
          <p className={s.muted}>{say("rcv.posts")}</p>
          <WhyLine why={touched && !plan.ok ? plan.why : null} say={say} />
          <div className={s.actions}>
            <button type="submit" className={`${b.btn} ${b.primary}`}
              disabled={!plan.ok}>{say("rcv.save")}</button>
            <a className={`${b.btn} ${b.quiet}`}
              href={hrefOf("stock", "receipts")}>{say("cancel")}</a>
          </div>
        </form>
      </Card>
    </Page>
  );
}
