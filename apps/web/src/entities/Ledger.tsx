import { hrefOf, navigate } from "../demo/route";
import { EntityPicker, Page } from "./b-Page";
import { Journal } from "./b-Journals";
import { Trial } from "./b-Trial";
import { startEntity } from "./b-fx";
import { useFx } from "./b-use";
import { GROUP_CHART, entityOf } from "./data";
import { journalsOf } from "./ic";
import s from "./fx.module.css";

/**
 * `#/entities/ledger` and `#/entities/ledger/<entityId>`: the books of
 * one entity in its own currency: chart of accounts, journals (the
 * foreign amount kept beside each line), and the trial balance.
 */
export function Ledger(p: { id?: string | undefined }) {
  const fx = useFx();
  const { say, es, lang } = fx;
  const id = startEntity(p.id ?? es.active, true);
  const entity = entityOf(id);
  if (entity === undefined) return null;
  const js = journalsOf(es, id);
  return (
    <Page title={say("b.led.title")}>
      <div className={s.bar}>
        <EntityPicker label={say("nav.entity")} value={id} bank
          onChange={(v) => navigate("entities", "ledger", v)} />
      </div>
      <p className={s.muted}>{say("b.led.base", { ccy: entity.baseCcy })}</p>
      {id === "e-bank" && <p className={s.muted}>{say("b.led.bank")}{" "}
        <a href={hrefOf("pay-run")}>{say("b.pay.bankLink")}</a></p>}
      <section aria-label={say("b.led.chart")}>
        <h2 className={s.h2}>{say("b.led.chart")}</h2>
        <div className={s.scroll}>
          <table className={s.table}>
            <caption className="visually-hidden">{say("b.led.chart")}
            </caption>
            <thead><tr>
              <th scope="col">{say("b.led.code")}</th>
              <th scope="col">{say("b.led.name")}</th>
              <th scope="col">{say("b.led.type")}</th>
            </tr></thead>
            <tbody>{GROUP_CHART.map((a) => (
              <tr key={a.code}><td>{a.code}</td>
                <td>{a.name[lang]}<span className={s.sub} lang={lang === "en"
                  ? "ar" : "en"}>{a.name[lang === "en" ? "ar" : "en"]}
                </span></td>
                <td>{say(`b.led.t.${a.type}`)}</td></tr>))}</tbody>
          </table>
        </div>
      </section>
      <section aria-label={say("b.led.journals")}>
        <h2 className={s.h2}>{say("b.led.journals")}</h2>
        {js.length === 0 ? (
          <p>{say("b.led.empty")}{" "}
            <a className={s.link} href={hrefOf("entities", "pay")}>
              {say("b.led.emptyLink")}</a></p>
        ) : js.map((j) => (
          <Journal key={j.id} fx={fx} j={j} base={entity.baseCcy} />))}
      </section>
      <Trial fx={fx} js={js} base={entity.baseCcy} />
    </Page>
  );
}
