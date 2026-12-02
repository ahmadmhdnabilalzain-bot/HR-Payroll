import { Card } from "../../ui/kit";
import { Skeleton, SkeletonGroup } from "../../ui/Skeleton";
import { Suspense, useState } from "react";
import {
  fils,
  type ContribLine,
  type ContribScheme,
  type ContribValue,
} from "@payroll/engine";
import { ExplainLink } from "../../components/explain/Explain";
import { hrefOf } from "../../demo/route";
import { Money } from "../../ui/Money";
import { pensionSettingsOf } from "../../pension/state";
import { Amt, Page } from "./bits";
import {
  contribExplanation,
  contribRows,
  reasonOf,
  SCHEMES,
  tryRow,
  valueLabel,
  valueText,
  type ContribRow,
} from "./contrib";
import { useElPeople } from "./load";
import { settingOf } from "./model";
import { Switch } from "./Switch";
import type { El } from "./useEl";
import s from "./elements.module.css";

/** One line: the figure, or "Not computed" with each reason. */
function Line(p: { o: El; row: ContribRow; line: ContribLine;
  month: string }) {
  const { o, row, line } = p;
  const x = contribExplanation(o.say, row, line, o.name(row.person.id),
    p.month);
  return (
    <div className={s.line}>
      <span className={s.total}>
        <span>{o.say(`c.side.${line.side}`)}</span>
        {line.computed && line.amount !== null
          ? <Amt value={line.amount} x={x} />
          : <strong>{o.say("c.nc")}</strong>}
      </span>
      {line.values.filter((v) => v.value === null).map((v) => (
        <p key={v.key} className={s.reason}>{reasonOf(o.say, v)}</p>))}
      <span><ExplainLink explanation={x}>{o.say("act.why")}
      </ExplainLink></span>
    </div>
  );
}

function RowView(p: { o: El; row: ContribRow; month: string }) {
  const { o, row } = p;
  return (
    <li className={s.row}>
      <span className={s.rowMain}>
        <span>{o.name(row.person.id)}</span>
        <span className={s.muted}>{o.say("c.days", {
          n: row.days.daysWorked, d: row.days.daysInMonth })}. {
          o.say(`c.partial.${row.days.partial}`)}</span>
        {row.lines.map((l) => <Line key={l.side} o={o} row={row} line={l}
          month={p.month} />)}
      </span>
    </li>
  );
}

/** The values the lines read, each with its status and source. */
function Values(p: { o: El; values: readonly ContribValue[] }) {
  const { o } = p;
  return (
    <Card pad="none" container className={s.tableWrap}>
      <table className={s.table}>
        <thead><tr>
          <th scope="col">{o.say("c.col.value")}</th>
          <th scope="col">{o.say("c.col.status")}</th>
          <th scope="col">{o.say("c.col.source")}</th>
        </tr></thead>
        <tbody>
          {p.values.map((v) => (
            <tr key={v.key}>
              <td>{valueLabel(o.say, v)}: {v.value === null
                ? o.say("c.nc") : v.key.endsWith("Fils")
                ? <Money value={fils(BigInt(v.value))} size="sm"
                  tween={false} /> : valueText(v)}</td>
              <td>{o.say(`c.status.${v.status}`)}</td>
              <td>{v.source === null ? o.say("c.noSource")
                : v.source.note}</td>
            </tr>))}
        </tbody>
      </table>
    </Card>
  );
}

const unique = (rows: readonly (ContribRow | null)[]): ContribValue[] => {
  const seen = new Map<string, ContribValue>();
  for (const r of rows) {
    for (const l of r?.lines ?? []) {
      for (const v of l.values) if (!seen.has(v.key)) seen.set(v.key, v);
    }
  }
  return [...seen.values()];
};

function TryIt(p: { o: El; scheme: ContribScheme; ids: string[] }) {
  const { o } = p;
  const people = useElPeople();
  const [id, setId] = useState(p.ids[0] ?? "");
  const [date, setDate] = useState(`${people.run.key}-19`);
  const [which, setWhich] = useState<"joining" | "leaving">("joining");
  const person = people.person(id);
  const row = person === undefined ? null
    : tryRow(person, p.scheme, date, which,
      pensionSettingsOf(o.state).computePension);
  return (
    <Card variant="flat" as="section" pad="md" container
      ariaLabel={o.say("c.try")}>
      <h2 className={s.h2}>{o.say("c.try")}</h2>
      <p className={s.muted}>{o.say("c.tryNote")}</p>
      <div className={s.actions}>
        <label className={s.field}>{o.say("form.person")}
          <select value={id} onChange={(e) => setId(e.target.value)}>
            {p.ids.map((x) => <option key={x} value={x}>{o.name(x)}
            </option>)}
          </select></label>
        <label className={s.field}>{o.say("c.tryDate")}
          <input type="date" value={date} dir="ltr"
            onChange={(e) => setDate(e.target.value)} /></label>
        <label className={s.field}>{o.say("c.tryCase")}
          <select value={which} onChange={(e) => setWhich(
            e.target.value as "joining" | "leaving")}>
            <option value="joining">{o.say("c.partial.joining")}</option>
            <option value="leaving">{o.say("c.partial.leaving")}</option>
          </select></label>
      </div>
      {row !== null && (
        <Card variant="flat" pad="none" container>
          <ul className={s.rows}>
            <RowView o={o} row={row} month={date.slice(0, 7)} />
          </ul>
        </Card>)}
    </Card>
  );
}

function Body(p: { o: El }) {
  const { o } = p;
  const people = useElPeople();
  const [scheme, setScheme] = useState<ContribScheme>("gpssa-dl57");
  const on = settingOf(o.state).showContrib;
  const { year, month, key } = people.run;
  const pension = pensionSettingsOf(o.state).computePension;
  const rows = contribRows(people.nationals(), scheme, year, month,
    pension);
  const first = people.nationals()[0];
  const sample = first === undefined ? [] : [
    tryRow(first, scheme, `${key}-15`, "joining", pension),
    tryRow(first, scheme, `${key}-15`, "leaving", pension)];
  return (
    <>
      <Switch o={o} which="showContrib" label="c.show"
        offText={o.say("c.showOff")}
        onText={o.say("c.showOn", { month: o.month(key) })} />
      <label className={s.field}>{o.say("c.regime")}
        <select value={scheme}
          onChange={(e) => setScheme(e.target.value as ContribScheme)}>
          {SCHEMES.map((x) => <option key={x} value={x}>
            {o.say(`c.scheme.${x}`)}</option>)}
        </select></label>
      <p className={s.muted}>{o.say("c.regimeNote")}</p>
      <h2 className={s.h2}>{o.say("c.values")}</h2>
      <Values o={o} values={unique(sample)} />
      {on && (
        <>
          <h2 className={s.h2}>{o.say("c.people", {
            month: o.month(key) })}</h2>
          <Card variant="flat" pad="none" container>
            <ul className={s.rows}>
              {rows.map((r) => <RowView key={r.person.id} o={o} row={r}
                month={key} />)}
            </ul>
          </Card>
          <TryIt o={o} scheme={scheme}
            ids={people.nationals().map((x) => x.id)} />
        </>)}
    </>
  );
}

/** `#/payelements/contributions`. */
export function ContribPage(p: { o: El }) {
  const { o } = p;
  return (
    <Page title={o.say("c.title")}>
      <p><a href={hrefOf("payelements")}>{o.say("act.back")}</a></p>
      <p className={s.honest}>{o.say("c.lede")}</p>
      <Suspense fallback={<SkeletonGroup><Skeleton /></SkeletonGroup>}>
        <Body o={o} />
      </Suspense>
    </Page>
  );
}
