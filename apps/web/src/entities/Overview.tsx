import { PageHead } from "../ui/templates";
import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Drawer } from "../ui/Drawer";
import { ExplainBody, titleOf } from "./a-explain";
import { activeOf } from "./a-active";
import { groupRows, mainFigures, type Which } from "./a-consol";
import { accessOf } from "./access";
import type { ConsolRow, Consolidated } from "./consolidate";
import { ENTITIES, GROUP_MONTH, entityOf } from "./data";
import { Card, SectionHeader } from "../ui/kit";
import { ForeignMoney } from "./ForeignMoney";
import { allRates, rateText } from "./money";
import { entityNow, payDate } from "./pay";
import { ALL, type Ccy } from "./types";
import { useWords, type Say } from "./words";
import s from "./overview.module.css";

/**
 * `#/entities`: the active entity's card, or, for "All entities" (GM,
 * HR, the chairman's board), the consolidated month. Bank figures come
 * from the demo's pay run; every number has an Explain button.
 */
export function Overview() {
  const { data, state } = useDemo();
  const say = useWords();
  const [which, setWhich] = useState<Which | null>(null);
  const acc = accessOf(state);
  const active = activeOf(state.entities.active, acc.consolidated,
    acc.scope);
  const g = groupRows(state.entities, mainFigures(data));
  if (!g.ok) {
    return (
      <section className={s.page}>
        <PageHead title={say("a.ov.title")} />
        <p role="alert">{say("a.ov.noRate", { ccy: g.ccy, date: g.date })}</p>
        <a href={hrefOf("entities", "rates")}>{say("a.sw.rates")}</a>
      </section>
    );
  }
  const name = (id: string): string => entityOf(id)?.name.en ?? id;
  return (
    <section className={s.page}>
      <PageHead title={say("a.ov.title")} />
      <p className={s.note}>{say("a.ov.month", { month: GROUP_MONTH })}</p>
      {active === ALL ? <AllTable c={g.c} open={setWhich} />
        : <EntityCard c={g.c} id={active} open={setWhich}
          all={acc.consolidated} />}
      <Drawer open={which !== null} onClose={() => setWhich(null)}
        title={which === null ? "" : titleOf(which, say, name(which.id))}
        lede={say("a.x.lede")}>
        {which !== null && <ExplainBody which={which} c={g.c} />}
      </Drawer>
    </section>
  );
}

type Open = (w: Which) => void;

/** A number with its Explain button (a 44 px target). */
function Figure(p: { w: Which; what: string; open: Open;
  children: React.ReactNode }) {
  const say = useWords();
  return (
    <span className={s.fig}>
      {p.children}
      <button type="button" className={`${b.btn} ${b.quiet} ${s.explain}`}
        aria-haspopup="dialog" onClick={() => p.open(p.w)}
        aria-label={say("a.ov.explainOf", { what: p.what })}>
        {say("a.ov.explain")}
      </button>
    </span>
  );
}

const rateLine = (r: ConsolRow, say: Say, lang: "en" | "ar",
  rates: ReturnType<typeof allRates>): string => {
  const w = r.working;
  if (w === null || w.fromRow === null) return say("a.ov.noConv");
  const row = rates.find((x) => x.id === w.fromRow);
  return say("a.ov.rateRow", { ccy: r.baseCcy, rate: rateText(w.fromRate),
    id: w.fromRow, date: formatDate(row?.date ?? w.date, lang),
    source: row?.source ?? "" });
};

function AllTable(p: { c: Consolidated; open: Open }) {
  const { state } = useDemo();
  const { lang } = useLocale();
  const say = useWords();
  const rates = allRates(state.entities);
  return (
    <Card as="div" container pad="sm">
      <div className={s.scroll}>
        <table className={s.table}>
          <caption className="visually-hidden">{say("a.ov.title")}</caption>
          <thead><tr>
            <th scope="col">{say("a.ov.entity")}</th>
            <th scope="col" className={s.num}>{say("a.ov.headcount")}</th>
            <th scope="col" className={s.num}>{say("a.ov.costOwn")}</th>
            <th scope="col" className={s.num}>{say("a.ov.costAed")}</th>
            <th scope="col">{say("a.ov.payDate")}</th>
            <th scope="col">{say("a.ov.rate")}</th>
          </tr></thead>
          <tbody>
            {p.c.rows.map((r) => {
              const e = entityNow(state.entities, r.entityId)!;
              const n = e.name[lang];
              return (
                <tr key={r.entityId} data-entity={r.entityId}>
                  <th scope="row"><a href={hrefOf("entities", "profile",
                    r.entityId)}>{n}</a></th>
                  <td className={s.num}><Figure what={`${say("a.ov.headcount")
                    } ${n}`} w={{ kind: "head", id: r.entityId }}
                  open={p.open}>{r.headcount}</Figure></td>
                  <td className={s.num}><Figure what={`${say("a.ov.costOwn")
                    } ${n}`} w={{ kind: "own", id: r.entityId }}
                  open={p.open}><ForeignMoney minor={r.costBase}
                      ccy={r.baseCcy as Ccy} /></Figure></td>
                  <td className={s.num}><Figure what={`${say("a.ov.costAed")
                    } ${n}`} w={{ kind: "aed", id: r.entityId }}
                  open={p.open}><ForeignMoney minor={r.costAed}
                      ccy="AED" /></Figure></td>
                  <td>{formatDate(payDate(p.c.month, e.calendar), lang)}</td>
                  <td className={s.note}>{rateLine(r, say, lang, rates)}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot><tr>
            <th scope="row">{say("a.ov.total")}</th>
            <td className={s.num}><Figure what={say("a.ov.totalHead")}
              w={{ kind: "head", id: ALL }} open={p.open}>
              {p.c.headcount}</Figure></td>
            <td className={s.num}>{"—"}</td>
            <td className={s.num}><Figure what={say("a.ov.totalAed")}
              w={{ kind: "aed", id: ALL }} open={p.open}>
              <ForeignMoney minor={p.c.costAed} ccy="AED" /></Figure></td>
            <td /><td />
          </tr></tfoot>
        </table>
      </div>
    </Card>
  );
}

function EntityCard(p: { c: Consolidated; id: string; open: Open;
  all: boolean }) {
  const { state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = useWords();
  const e = entityNow(state.entities, p.id) ?? ENTITIES[0]!;
  const r = p.c.rows.find((x) => x.entityId === e.id);
  const n = e.name[lang];
  return (
    <Card as="article" container ariaLabel={n} pad="md">
      <SectionHeader level={2} title={n} />
      <dl className={s.facts} data-entity={e.id}>
        <dt>{say("a.pf.licence")}</dt><dd>{e.licence}</dd>
        <dt>{say("a.pf.authority")}</dt><dd>{e.authority[lang]}</dd>
        <dt>{say("a.pf.baseCcy")}</dt>
        <dd><span className={s.chip}>{e.baseCcy}</span></dd>
        <dt>{say("a.ov.headcount")}</dt>
        <dd>{r === undefined ? null : <Figure what={`${say("a.ov.headcount")
        } ${n}`} w={{ kind: "head", id: e.id }} open={p.open}>
          {r.headcount}</Figure>}</dd>
        <dt>{say("a.ov.costOwn")}</dt>
        <dd>{r === undefined ? null : <Figure what={`${say("a.ov.costOwn")
        } ${n}`} w={{ kind: "own", id: e.id }} open={p.open}>
          <ForeignMoney minor={r.costBase} ccy={e.baseCcy} /></Figure>}</dd>
      </dl>
      <div className={s.row}>
        <a className={s.link} href={hrefOf("entities", "profile", e.id)}>
          {say("a.sw.profile")}</a>
        <a className={s.link} href={hrefOf("entities", "pay")}>
          {say("a.sw.pay")}</a>
        <a className={s.link} href={hrefOf("entities", "ledger", e.id)}>
          {say("a.sw.ledger")}</a>
        {p.all && <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => dispatch({ type: "ent-active", id: ALL })}>
          {say("a.ov.showAll")}</button>}
      </div>
    </Card>
  );
}
