import { useState } from "react";
import { hrefOf } from "../demo/route";
import { Basis, Page, Strip } from "../desk/ui";
import { itemHref } from "../item/href";
import b from "../ui/button.module.css";
import { DownloadDoc } from "../ui/DownloadDoc";
import { useAct, useLabour } from "./act";
import { LABOUR_BASIS, tradesDoc } from "./docs";
import { crewPeople, tradeOf, tradesOf } from "./model";
import s from "./labour.module.css";

/**
 * `#/labour/trades`: the company's list of trades, who holds each and
 * in which crew. A trade is a label for the work a person does on site;
 * it carries no pay and no grade. HR and the General manager set a
 * person's trade (or clear it); each change is logged, audited and has
 * an undo.
 */
export function Trades() {
  const { src, today } = useLabour();
  const act = useAct();
  const rows = tradesOf(src);
  const people = crewPeople(src);
  const [who, setWho] = useState("");
  const [trade, setTrade] = useState("");
  const name = people.find((x) => x.id === who)?.name ?? "";
  const pick = rows.find((r) => r.trade.id === trade)?.trade.name;
  const current = who === "" ? null : tradeOf(src.s, who);
  return (
    <Page id="trades" title="Trades"
      lede={"The company's own list of trades, and who holds each. A " +
        "trade is a label for the work a person does on site."}
      actions={<DownloadDoc filename="trades"
        doc={() => tradesDoc(rows, today)} />}>
      <Strip items={[["Trades", rows.length],
        ["People with a trade", rows.reduce((n, r) =>
          n + r.people.length, 0)],
        ["Held by one person only", rows.filter((r) =>
          r.people.length === 1).length],
        ["Nobody entered", rows.filter((r) =>
          r.people.length === 0).length]]} />
      <section className={s.section} aria-labelledby="trades-list">
        <h2 className={s.h2} id="trades-list">The list</h2>
        <div className={s.tableWrap}>
          <table className={s.table} aria-label="Trades">
            <thead><tr><th>Trade</th><th>People</th><th>Crews</th>
              <th>Cover</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.trade.id}>
                  <td><a href={itemHref("labour", `trade.${r.trade.id}`)}>
                    {r.trade.name}</a><br />
                  <small>{r.trade.note}</small></td>
                  <td>{r.people.map((p) => p.name).join(", ") ||
                    "Nobody entered"}</td>
                  <td>{[...new Set(r.people.map((p) => p.crew))]
                    .join(", ")}</td>
                  <td>{r.people.length === 0 ? "None"
                    : r.people.length === 1 ? "One person only"
                      : "More than one"}</td>
                </tr>))}
            </tbody>
          </table>
        </div>
      </section>
      <section className={`${s.card}`} aria-labelledby="trades-set">
        <h2 className={s.h2} id="trades-set">Set a person's trade</h2>
        <form className={s.actions} onSubmit={(e) => {
          e.preventDefault();
          if (who === "") return;
          act.log("trade-set", who, { trade }, trade === ""
            ? `Trade cleared for ${name}.`
            : `${name} set as ${(pick ?? "").toLowerCase()}.`);
          setWho("");
          setTrade("");
        }}>
          <label className={s.field}>Person
            <select className={s.select} value={who}
              onChange={(e) => setWho(e.target.value)}>
              <option value="">Choose a person</option>
              {people.map((x) => (
                <option key={x.id} value={x.id}>{x.name}</option>))}
            </select>
          </label>
          <label className={s.field}>Trade
            <select className={s.select} value={trade}
              onChange={(e) => setTrade(e.target.value)}>
              <option value="">No trade</option>
              {rows.map((r) => (
                <option key={r.trade.id} value={r.trade.id}>
                  {r.trade.name}</option>))}
            </select>
          </label>
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={who === "" || (current?.id ?? "") === trade}>
            Save the trade</button>
        </form>
        <p className={s.meta}>People are listed from the crews. Their
          crew is on the <a href={hrefOf("labour", "crews")}>crews page</a>.
        </p>
      </section>
      <Basis>{LABOUR_BASIS}</Basis>
    </Page>
  );
}
