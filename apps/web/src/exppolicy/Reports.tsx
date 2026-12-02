import { useMemo, useState } from "react";
import { fils } from "@payroll/engine";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { ReportPage } from "../ui/templates";
import type { Cell } from "../ui/templates";
import { totalExplanation } from "./explain";
import { categoryLabel, claimsOf, foundOf } from "./model";
import { groupClaims, monthsOf, sumOf, type GroupBy } from "./report";
import { useSay, type WordKey } from "./words";
import s from "./exppolicy.module.css";

const BY: readonly GroupBy[] = ["person", "category", "centre"];

/**
 * `#/exppolicy/reports/<person|category|centre>`: the claims added up
 * by person, category or cost centre for a month. Every total opens its
 * working; amounts follow Hide amounts; the CSV is the report's own.
 */
export function Reports(p: { by: GroupBy }) {
  const say = useSay();
  const { lang } = useLocale();
  const { data, state } = useDemo();
  const claims = useMemo(() => claimsOf(data, state), [data, state]);
  const found = useMemo(() => foundOf(data, state), [data, state]);
  const months = monthsOf(claims, data.people.asOf);
  const [month, setMonth] = useState<string>(months[0] ?? "");
  const m = month === "" ? null : month;
  const rows = groupClaims(claims, p.by, m,
    (id) => found.filter((f) => f.claim.id === id).length,
    (code, fb) => categoryLabel(code, lang, fb));
  const total = sumOf(rows);
  const col = `rp.col.${p.by}` as WordKey;
  const period = say("rp.period", { month: m ?? say("rp.allMonths"),
    on: data.people.asOf });
  const cells: Cell[][] = rows.map((r) => [r.name, r.claims.length,
    { fils: r.total }, r.breaches]);
  const totalCells: Cell[] = [say("rp.total"),
    rows.reduce((n, r) => n + r.claims.length, 0), { fils: total },
    rows.reduce((n, r) => n + r.breaches, 0)];
  const scope = `${p.by}:${m ?? "all"}`;
  return (
    <ReportPage title={say("rp.title")} period={period} framed
      figure={{ label: say("rp.figure"),
        value: <Money value={fils(total)} size="lg" tween={false} />,
        explanation: rows.length === 0 ? undefined
          : totalExplanation(rows, say("rp.total"), say("rp.title"),
            scope, say), swap: m ?? "all" }}
      columns={[{ label: say(col) },
        { label: say("rp.col.claims"), end: true },
        { label: say("rp.col.amount"), end: true, money: true },
        { label: say("rp.col.breaches"), end: true }]}
      rows={cells} total={totalCells}
      explain={(row, c) => c !== 2 ? undefined : row === rows.length
        ? (rows.length === 0 ? undefined : totalExplanation(rows,
          say("rp.total"), say("rp.title"), `${scope}:sum`, say))
        : totalExplanation([rows[row]!], say("rp.col.amount"),
          rows[row]!.name, `${scope}:${rows[row]!.key}`, say)}
      note={say("rp.note")} csvName={say("rp.csv")}
      meta={(
        <div className={s.tabs}>
          <nav className={`${b.seg} ${b.segWrap}`}>
          {BY.map((k) => (
            <a key={k} className={b.segItem}
            aria-current={k === p.by ? "page" : undefined}
            href={hrefOf("exppolicy", "reports", k)}>
              {say(`rp.${k}` as WordKey)}</a>))}
          </nav>
          <label className={s.field}>{say("rp.month")}
            <select value={month} onChange={(e) =>
              setMonth(e.target.value)}>
              {months.map((x) => <option key={x} value={x}>{x}</option>)}
              <option value="">{say("rp.allMonths")}</option>
            </select></label>
        </div>)} />
  );
}
