import { Explainable, type Explanation } from "../components/explain";
import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { Card, SectionHeader, StatTile, StatusChip } from "../ui/kit";
import { Amt, crumb, Method, Page, Tabs } from "./Bits";
import { avgExplanation, qtyExplanation, totalExplanation,
  valueExplanation } from "./explain";
import { MoveList } from "./Movements";
import { avgCost } from "./rules";
import { dataText } from "./seedAr";
import type { Stock } from "./useStock";
import { freeQty, inTransit, positionOf, valuationByPlace }
  from "./world";
import s from "./stock.module.css";
import o from "./stock-ops-blocks.module.css";

/** `#/stock/items/<id>`: one item, its quantity and cost, and every
 * movement it has had. */
export function ItemPage(p: { st: Stock; id: string }) {
  const { st } = p;
  const { say, w } = st;
  const item = w.items.find((i) => i.id === p.id);
  if (item === undefined) {
    return <Page title={say("items.title")}><Tabs at="items" say={say} />
      <p className={s.muted}>{say("item.gone")}</p></Page>;
  }
  const moves = w.moves.filter((m) => m.itemId === item.id);
  const pos = positionOf(w, item.id, st.today);
  const low = item.reorder > 0 && pos.qty <= item.reorder;
  const named = { ...item, name: st.nameOf(item) };
  const unit = st.unitOf(item.unit);
  const where = valuationByPlace(w, st.today)
    .filter((r) => r.item.id === item.id);
  const moving = inTransit(w, item.id);
  const movingQty = moving.reduce((n, x) => n + x.qty, 0);
  const movingVal = moving.reduce((n, x) => n + x.value, 0);
  const at = (e: Explanation, id: string): Explanation =>
    ({ ...e, id: `${e.id}:${id}` });
  const go = (kind: string): string => hrefOf("stock", "movements", "new",
    item.id, kind);
  return (
    <Page title={`${item.code} ${st.nameOf(item)}`}>
      <Tabs at="items" say={say} />
      <Method say={say} />
      {crumb(st, "items.back", ["items"])}
      <div className={o.figs}>
        <StatTile label={say("item.onHand")} sub={unit} value={
          <Explainable explanation={qtyExplanation(say, named, moves)}>
            {st.num(pos.qty)}</Explainable>} />
        <StatTile label={say("item.avg")}
          sub={say("item.perUnit", { unit })} value={
            <Explainable explanation={avgExplanation(say, named, moves)}>
              <Amt n={avgCost(pos)} /></Explainable>} />
        <StatTile label={say("item.value")} sub={say("item.valueNote")}
          value={
            <Explainable explanation={valueExplanation(say, named, moves)}>
              <Amt n={pos.value} /></Explainable>} />
      </div>
      <Card variant="flat" informational>
        <ul className={o.facts}>
          <li><strong>{say("items.unit")}</strong> {unit}</li>
          <li><strong>{say("items.reorder")}</strong>{" "}
            {item.reorder === 0 ? say("item.noLevel") : st.num(item.reorder)}
            {low && <> <StatusChip tone="attention">
              {say("items.low")}</StatusChip></>}
          </li>
          {item.note !== "" && <li><strong>{say("items.note")}</strong>{" "}
            {dataText(st.lang, item.note)}</li>}
        </ul>
      </Card>
      {st.canWork && <div className={s.actions}>
        <a className={`${b.btn} ${b.primary}`} href={go("in")}>
          {say("form.k.in")}</a>
        <a className={`${b.btn} ${b.secondary}`} href={go("out")}>
          {say("form.k.out")}</a>
        <a className={`${b.btn} ${b.secondary}`} href={go("adjust")}>
          {say("form.k.adjust")}</a>
        <a className={`${b.btn} ${b.quiet}`}
          href={hrefOf("stock", "items", item.id, "edit")}>
          {say("item.edit")}</a>
        <a className={`${b.btn} ${b.secondary}`} href={hrefOf("stock",
          "transfers", "new", item.id)}>{say("loc.xfer")}</a>
      </div>}
      <Card container>
        <div className={o.stack}>
          <SectionHeader level={2} title={say("loc.whereTitle")} />
          <div className={s.scroll}>
            <table className={s.table}>
              <thead><tr>
                <th>{say("loc.col.place")}</th><th className={s.num}>
                  {say("loc.col.qty")}</th><th className={s.num}>
                  {say("loc.col.avg")}</th><th className={s.num}>
                  {say("loc.col.value")}</th><th className={s.num}>
                  {say("loc.col.reserved")}</th><th className={s.num}>
                  {say("loc.col.free")}</th></tr></thead>
              <tbody>
                {where.map((r) => {
                  const here = moves.filter((m) => m.locId === r.place.id);
                  return (
                    <tr key={r.place.id}>
                      <td><a href={hrefOf("stock", "locations", r.place.id)}>
                        {r.place.code}</a> {st.lang === "ar" &&
                        r.place.nameAr !== "" ? r.place.nameAr : r.place.name}
                      </td>
                      <td className={s.num}><Explainable explanation={at(
                        qtyExplanation(say, named, here), r.place.id)}>
                        {st.num(r.qty)}</Explainable></td>
                      <td className={s.num}><Explainable explanation={at(
                        avgExplanation(say, named, here), r.place.id)}>
                        <Amt n={r.avg} /></Explainable></td>
                      <td className={s.num}><Explainable explanation={at(
                        valueExplanation(say, named, here), r.place.id)}>
                        <Amt n={r.value} /></Explainable></td>
                      <td className={s.num}>{st.num(r.reserved)}</td>
                      <td className={s.num}>{st.num(freeQty(w, item.id,
                        st.today, r.place.id))}</td>
                    </tr>);
                })}
              </tbody>
            </table></div>
        </div>
      </Card>
      {moving.length > 0 && <Card container variant="tinted" tone="info">
        <p className={o.noteText}>
          {say("loc.transit", { n: st.num(movingQty), unit })}{" "}
          <Explainable explanation={{ ...totalExplanation(say, moving.map(
            (x) => ({ item: named, value: x.value }))),
          id: `stock-transit:${item.id}` }}><Amt n={movingVal} />
          </Explainable>{" "}
          {moving.map((x) => <a key={x.id} className={s.link} href={hrefOf(
            "stock", "transfers", x.id)}>{x.id.toUpperCase()} </a>)}</p>
      </Card>}
      <Card container>
        <div className={o.stack}>
          <SectionHeader level={2} title={say("item.history")} />
          <MoveList st={st} moves={moves} showItem={false} />
        </div>
      </Card>
    </Page>
  );
}
