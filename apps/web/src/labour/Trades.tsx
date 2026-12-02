import { useState } from "react";
import { hrefOf } from "../demo/route";
import { Basis, Page, Strip } from "../desk/ui";
import { useLocale } from "../i18n/LocaleProvider";
import { itemHref } from "../item/href";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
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
  const { t } = useLocale();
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
    <Page id="trades" title={t("swRecon.tradesTitle")}
      lede={t("swRecon.tradesLede")}
      actions={<DownloadDoc filename="trades"
        doc={() => tradesDoc(rows, today)} />}>
      <Strip items={[[t("swRecon.tradesTitle"), rows.length],
        [t("swRecon.tradesWithTrade"), rows.reduce((n, r) =>
          n + r.people.length, 0)],
        [t("swRecon.tradesOnePerson"), rows.filter((r) =>
          r.people.length === 1).length],
        [t("swRecon.tradesNobody"), rows.filter((r) =>
          r.people.length === 0).length]]} />
      <Card as="section" labelledBy="trades-list" pad="md">
        <SectionHeader level={2} id="trades-list"
          title={t("swRecon.tradesList")} />
        <div className={s.tableWrap}>
          <table className={s.table} aria-label={t("swRecon.tradesTitle")}>
            <thead><tr><th>{t("swRecon.labTrade")}</th>
              <th>{t("swRecon.labPeople")}</th>
              <th>{t("swRecon.labCrews")}</th>
              <th>{t("swRecon.tradesCover")}</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.trade.id}>
                  <td><a href={itemHref("labour", `trade.${r.trade.id}`)}>
                    {r.trade.name}</a><br />
                  <small>{r.trade.note}</small></td>
                  <td>{r.people.map((p) => p.name).join(", ") ||
                    t("swRecon.tradesNobody")}</td>
                  <td>{[...new Set(r.people.map((p) => p.crew))]
                    .join(", ")}</td>
                  <td>{r.people.length === 0 ? t("swRecon.tradesNone")
                    : r.people.length === 1 ? t("swRecon.tradesOneOnly")
                      : t("swRecon.tradesMore")}</td>
                </tr>))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card as="section" labelledBy="trades-set" pad="md">
        <SectionHeader level={2} id="trades-set"
          title={t("swRecon.tradesSet")} />
        <form className={s.actions} onSubmit={(e) => {
          e.preventDefault();
          if (who === "") return;
          act.log("trade-set", who, { trade }, trade === ""
            ? t("swRecon.tradesCleared", { name })
            : t("swRecon.tradesSetAs",
              { name, trade: (pick ?? "").toLowerCase() }));
          setWho("");
          setTrade("");
        }}>
          <label className={s.field}>{t("swRecon.labPerson")}
            <select className={s.select} value={who}
              onChange={(e) => setWho(e.target.value)}>
              <option value="">{t("swRecon.tradesChoosePerson")}</option>
              {people.map((x) => (
                <option key={x.id} value={x.id}>{x.name}</option>))}
            </select>
          </label>
          <label className={s.field}>{t("swRecon.labTrade")}
            <select className={s.select} value={trade}
              onChange={(e) => setTrade(e.target.value)}>
              <option value="">{t("swRecon.tradesNoTrade")}</option>
              {rows.map((r) => (
                <option key={r.trade.id} value={r.trade.id}>
                  {r.trade.name}</option>))}
            </select>
          </label>
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={who === "" || (current?.id ?? "") === trade}>
            {t("swRecon.tradesSave")}</button>
        </form>
        <p className={s.meta}>{t("swRecon.tradesNote1")}{" "}
          <a href={hrefOf("labour", "crews")}>
            {t("swRecon.tradesNoteLink")}</a>.
        </p>
      </Card>
      <Basis>{LABOUR_BASIS}</Basis>
    </Page>
  );
}
