import { Explainable } from "../components/explain";
import { rowsOfCc, sumRow } from "./calc";
import { isPayAccount } from "./chart";
import { Amt } from "./Bits";
import { working } from "./explain";
import type { Row } from "./model";
import type { Bud } from "./useBud";
import { MONTH_KEYS } from "./words";
import s from "./budgets.module.css";

/** A signed-off or waiting budget's lines for one cost centre, read only:
 * a row per account, twelve months, the year's total with its working. */
export function PlanTable(p: { bud: Bud; id: string; cc: string;
  cells: Record<string, Row> }) {
  const { bud, cc } = p;
  const { say } = bud;
  const rows = rowsOfCc(p.cells, cc).filter(([a]) =>
    bud.payOk || !isPayAccount(a));
  if (rows.length === 0) {
    return <p className={s.muted}>{say("grid.noRows")}</p>;
  }
  return (
    <div className={s.scroll} role="region" tabIndex={0}
      aria-label={bud.ccName(cc)}>
      <table className={s.table}>
        <thead>
          <tr><th scope="col">{say("grid.account")}</th>
            {MONTH_KEYS.map((k) => <th key={k} scope="col"
              className={s.num}>{say(k)}</th>)}
            <th scope="col" className={s.num}>{say("grid.rowTotal")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([a, r]) => (
            <tr key={a}>
              <td>{bud.acctName(a)}</td>
              {r.map((n, i) => <td key={i} className={s.num}>
                <Amt n={n} /></td>)}
              <td className={s.num}>
                <Explainable explanation={working({
                  id: `bud:${p.id}:${cc}:${a}`, title: say("ex.rowTitle"),
                  subject: `${bud.ccName(cc)}, ${bud.acctName(a)}`,
                  summary: say("ex.rowSummary"), result: say("ex.rowTotal"),
                  parts: r.map((n, k) => ({ text: say(MONTH_KEYS[k]!),
                    fils: n, op: "add" as const })),
                  rule: say("ex.ruleTotal"), scope: say("ex.scope"),
                  from: say("ex.fromBudget") })}>
                  <Amt n={sumRow(r)} /></Explainable></td>
            </tr>))}
        </tbody>
      </table>
    </div>
  );
}
