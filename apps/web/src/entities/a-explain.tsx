import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import type { Which } from "./a-consol";
import type { ConsolRow, Consolidated } from "./consolidate";
import { GROUP_EMPLOYEES, entityOf } from "./data";
import { ForeignMoney } from "./ForeignMoney";
import { allRates, rateText } from "./money";
import { entityPay, type EntityPay } from "./pay";
import { MAIN_ENTITY, type Ccy } from "./types";
import { useWords, type Say } from "./words";
import s from "./overview.module.css";

type Props = { which: Which; c: Consolidated };

/** A person's name: a group person, else the bank's record. */
export function usePersonName(): (id: string) => string {
  const { data } = useDemo();
  const { lang } = useLocale();
  return (id) => {
    const g = GROUP_EMPLOYEES.find((x) => x.id === id);
    if (g !== undefined) return g.name[lang];
    try { return data.employee(id).name[lang]; } catch { return id; }
  };
}

export function titleOf(w: Which, say: Say, name: string): string {
  const k = w.kind === "head" ? "a.ov.headcount" : w.kind === "own"
    ? "a.ov.costOwn" : "a.ov.costAed";
  return `${say(k)}: ${w.id === "all" ? say("a.ov.total") : name}`;
}

/** The working behind one number of the All entities page. Every
 * amount is drawn by ForeignMoney, so Hide amounts masks it here. */
export function ExplainBody(p: Props) {
  const say = useWords();
  const { state } = useDemo();
  const { lang } = useLocale();
  const day = (iso: string): string => formatDate(iso, lang);
  const row = p.c.rows.find((r) => r.entityId === p.which.id);
  if (p.which.id === "all" || row === undefined) {
    return <Totals c={p.c} kind={p.which.kind} />;
  }
  if (row.entityId === MAIN_ENTITY) return <Bank row={row} c={p.c} />;
  const pay = entityPay(state.entities, row.entityId, p.c.month);
  return (
    <div className={s.page}>
      <p>{say("a.x.dates", { cut: day(pay.cutOff), pay: day(pay.payDate) })}
      </p>
      {p.which.kind === "aed" ? <Rate row={row} /> : <People pay={pay} />}
    </div>
  );
}

function Bank(p: { row: ConsolRow; c: Consolidated }) {
  const say = useWords();
  return (
    <div className={s.page}>
      <p>{say("a.x.bank", { n: p.row.headcount })}</p>
      <p><ForeignMoney minor={p.row.costBase} ccy="AED" /></p>
    </div>
  );
}

function People(p: { pay: EntityPay }) {
  const say = useWords();
  const name = usePersonName();
  return (
    <table className={s.table}>
      <caption className="visually-hidden">{say("a.x.people")}</caption>
      <thead><tr><th scope="col">{say("a.x.person")}</th>
        <th scope="col" className={s.num}>{say("a.x.gross")}</th>
        <th scope="col" className={s.num}>{say("a.x.inBase",
          { ccy: p.pay.base })}</th></tr></thead>
      <tbody>
        {p.pay.lines.map((l) => (
          <tr key={l.personId}>
            <th scope="row">{name(l.personId)}</th>
            <td className={s.num}><ForeignMoney minor={l.gross}
              ccy={l.ccy} /></td>
            <td className={s.num}><ForeignMoney minor={l.paid}
              ccy={p.pay.base} /></td>
          </tr>
        ))}
        <tr><th scope="row">{say("a.ov.total")}</th><td />
          <td className={s.num}><ForeignMoney minor={p.pay.paid}
            ccy={p.pay.base} /></td></tr>
      </tbody>
    </table>
  );
}

function Rate(p: { row: ConsolRow }) {
  const say = useWords();
  const { state } = useDemo();
  const { lang } = useLocale();
  const w = p.row.working;
  if (w === null) return null;
  const used = allRates(state.entities).find((r) => r.id === w.fromRow);
  const ccy = p.row.baseCcy as Ccy;
  return (
    <dl className={s.facts}>
      <dt>{say("a.x.paidIn", { ccy })}</dt>
      <dd><ForeignMoney minor={w.foreign} ccy={ccy} /></dd>
      <dt>{say("a.x.rate")}</dt>
      <dd>{used === undefined ? say("a.x.noRate", { ccy })
        : say("a.x.rateIs", { ccy, rate: rateText(w.fromRate),
          date: formatDate(used.date, lang) })}</dd>
      {used !== undefined && <><dt>{say("a.x.source")}</dt>
        <dd>{used.source} ({used.id})</dd></>}
      <dt>{say("a.x.inAed")}</dt>
      <dd><ForeignMoney minor={w.base} ccy="AED" /></dd>
    </dl>
  );
}

function Totals(p: { c: Consolidated; kind: Which["kind"] }) {
  const say = useWords();
  const { lang } = useLocale();
  const aed = p.kind === "aed";
  return (
    <table className={s.table}>
      <caption className="visually-hidden">{say("a.x.sumOf")}</caption>
      <thead><tr><th scope="col">{say("a.ov.entity")}</th>
        <th scope="col" className={s.num}>{say(aed ? "a.ov.costAed"
          : "a.ov.headcount")}</th></tr></thead>
      <tbody>
        {p.c.rows.map((r) => (
          <tr key={r.entityId}>
            <th scope="row">{entityOf(r.entityId)?.name[lang]}</th>
            <td className={s.num}>{aed ? <ForeignMoney minor={r.costAed}
              ccy="AED" /> : r.headcount}</td>
          </tr>
        ))}
        <tr><th scope="row">{say("a.ov.total")}</th>
          <td className={s.num}>{aed ? <ForeignMoney minor={p.c.costAed}
            ccy="AED" /> : p.c.headcount}</td></tr>
      </tbody>
    </table>
  );
}
