import { hrefOf, navigate } from "../demo/route";
import { useDemo } from "../demo/state";
import { accessOf } from "./access";
import { useWords } from "./words";
import { EntityPicker, Page } from "./b-Page";
import { Journal } from "./b-Journals";
import { Trial } from "./b-Trial";
import { entityGate } from "./b-fx";
import { useFx } from "./b-use";
import { Card, SectionHeader } from "../ui/kit";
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
  const { state } = useDemo();
  const denied = useWords();
  const { say, es, lang } = fx;
  const scope = accessOf(state).scope;
  const id = entityGate(p.id, es.active, scope);
  if (id === null) return <Page title={denied("denied")}>{null}</Page>;
  const entity = entityOf(id);
  if (entity === undefined) return null;
  const js = journalsOf(es, id);
  return (
    <Page title={say("b.led.title")}>
      <div className={s.bar}>
        {scope === null && (
          <EntityPicker label={say("nav.entity")} value={id} bank
            onChange={(v) => navigate("entities", "ledger", v)} />)}
      </div>
      <p className={s.muted}>{say("b.led.base", { ccy: entity.baseCcy })}</p>
      {id === "e-bank" && <p className={s.muted}>{say("b.led.bank")}{" "}
        <a href={hrefOf("pay-run")}>{say("b.pay.bankLink")}</a></p>}
      <Card as="section" informational ariaLabel={say("b.led.chart")}
        pad="md">
        <SectionHeader level={2} title={say("b.led.chart")} />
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
      </Card>
      <Card as="section" container ariaLabel={say("b.led.journals")}
        pad="md">
        <SectionHeader level={2} title={say("b.led.journals")} />
        {js.length === 0 ? (
          <p>{say("b.led.empty")}{" "}
            <a className={s.link} href={hrefOf("entities", "pay")}>
              {say("b.led.emptyLink")}</a></p>
        ) : js.map((j) => (
          <Journal key={j.id} fx={fx} j={j} base={entity.baseCcy} />))}
      </Card>
      <Trial fx={fx} js={js} base={entity.baseCcy} />
    </Page>
  );
}
