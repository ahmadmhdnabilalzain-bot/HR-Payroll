import { Explainable } from "../components/explain";
import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { Amt, crumb, Method, Page, Tabs } from "./Bits";
import { avgExplanation, qtyExplanation, valueExplanation } from "./explain";
import { MoveList } from "./Movements";
import { avgCost } from "./rules";
import type { Stock } from "./useStock";
import { positionOf } from "./world";
import s from "./stock.module.css";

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
  const go = (kind: string): string => hrefOf("stock", "movements", "new",
    item.id, kind);
  return (
    <Page title={`${item.code} ${st.nameOf(item)}`}>
      <Tabs at="items" say={say} />
      <Method say={say} />
      {crumb(st, "items.back", ["items"])}
      <ul className={s.tiles}>
        <li className={s.tile}>
          <span>{say("item.onHand")}</span>
          <span className={s.tileNum}>
            <Explainable explanation={qtyExplanation(say, named, moves)}>
              {st.num(pos.qty)}</Explainable></span>
          <span className={s.muted}>{unit}</span>
        </li>
        <li className={s.tile}>
          <span>{say("item.avg")}</span>
          <span className={s.tileNum}>
            <Explainable explanation={avgExplanation(say, named, moves)}>
              <Amt n={avgCost(pos)} /></Explainable></span>
          <span className={s.muted}>{say("item.perUnit", { unit })}</span>
        </li>
        <li className={s.tile}>
          <span>{say("item.value")}</span>
          <span className={s.tileNum}>
            <Explainable explanation={valueExplanation(say, named, moves)}>
              <Amt n={pos.value} /></Explainable></span>
          <span className={s.muted}>{say("item.valueNote")}</span>
        </li>
      </ul>
      <ul className={s.where}>
        <li><strong>{say("items.unit")}</strong> {unit}</li>
        <li><strong>{say("items.reorder")}</strong>{" "}
          {item.reorder === 0 ? say("item.noLevel") : st.num(item.reorder)}
          {low && <> <span className={s.flag}>{say("items.low")}</span></>}
        </li>
        {item.note !== "" && <li><strong>{say("items.note")}</strong>{" "}
          {item.note}</li>}
      </ul>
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
      </div>}
      <h2 className={s.h2}>{say("item.history")}</h2>
      <MoveList st={st} moves={moves} showItem={false} />
    </Page>
  );
}
