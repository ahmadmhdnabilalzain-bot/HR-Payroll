import { useState } from "react";
import { Explainable } from "../components/explain";
import { accountsFor } from "../ledger/accounts";
import { modeOf } from "../ledger/sources";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { Amt, AmountInput } from "./Bits";
import { rowsOfCc, splitEvenly, sumRow } from "./calc";
import { isPayAccount } from "./chart";
import { working } from "./explain";
import { isRow, type Row } from "./model";
import type { Bud } from "./useBud";
import { plainAmt, tryAmt } from "./util";
import { MONTH_KEYS } from "./words";
import s from "./budgets.module.css";

/** A budget with lines: a version, or any copy of one. */
interface Cells { id: string; cells: Record<string, Row> }

interface Edit { account: string; m: string[]; annual: string }

const toEdit = ([account, r]: [string, Row]): Edit => ({ account,
  m: r.map(plainAmt), annual: "" });

/** The twelve months of a row as fils; null if one is not an amount. */
function parsed(e: Edit): number[] | null {
  const v = e.m.map((t) => t.trim() === "" ? 0 : tryAmt(t));
  return v.every((x) => x !== null) ? v as number[] : null;
}

/** The rows of one cost centre, as the budget has them. */
export const rowsFor = (b: Cells, cc: string, payOk: boolean): Edit[] =>
  rowsOfCc(b.cells, cc).filter(([a]) => payOk || !isPayAccount(a))
    .map(toEdit);

/**
 * The editor of one cost centre: a row per account with twelve month
 * amounts, "Fill the year evenly" from a year total, and "Copy from last
 * year" when last year's budget has lines for this cost centre. Every
 * amount box is a masked, read-only box while Hide amounts is on.
 */
export function CcEditor(p: { bud: Bud; b: Cells; cc: string;
  last: Record<string, Row> | null }) {
  const { bud, b: budget, cc } = p;
  const { say } = bud;
  const toast = useToast();
  const [rows, setRows] = useState<Edit[]>(() =>
    rowsFor(budget, cc, bud.payOk));
  const [bad, setBad] = useState(false);
  const [add, setAdd] = useState("");
  const choices = accountsFor(modeOf()).filter((a) =>
    (a.type === "expense" || a.type === "income") &&
    (bud.payOk || !isPayAccount(a.code)) &&
    !rows.some((r) => r.account === a.code));
  const change = (i: number, f: (e: Edit) => Edit): void =>
    setRows(rows.map((r, k) => k === i ? f(r) : r));
  const prior = p.last === null ? [] : rowsOfCc(p.last, cc)
    .filter(([a]) => bud.payOk || !isPayAccount(a));
  const save = (): void => {
    const out = rows.map((r) => ({ account: r.account, months: parsed(r) }));
    if (out.some((r) => r.months === null)) { setBad(true); return; }
    setBad(false);
    bud.act({ type: "bud-cc-save", id: budget.id, cc, by: bud.me,
      rows: out.map((r) => ({ account: r.account,
        months: r.months as number[] })) });
    toast.show(say("grid.saved"));
  };
  return (
    <div className={s.form}>
      {rows.length === 0 && <p className={s.muted}>{say("grid.noRows")}</p>}
      {rows.map((r, i) => {
        const v = parsed(r);
        const row: Row | null = v !== null && isRow(v) ? v : null;
        return (
          <div key={r.account} className={s.lineBox}>
            <strong>{bud.acctName(r.account)}</strong>
            <div className={s.months}>
              {r.m.map((t, j) => (
                <AmountInput key={j} compact label={say(MONTH_KEYS[j]!)}
                  value={t} invalid={bad && tryAmt(t) === null && t !== ""}
                  onChange={(x) => change(i, (e) => ({ ...e, m:
                    e.m.map((y, k) => k === j ? x : y) }))} />))}
            </div>
            <div className={s.rowTotal}>
              <span>{say("grid.rowTotal")}</span>
              {row === null ? <span>{say("grid.err")}</span> : (
                <Explainable explanation={working({
                  id: `bud:${budget.id}:${cc}:${r.account}`,
                  title: say("ex.rowTitle"),
                  subject: `${bud.ccName(cc)}, ${bud.acctName(r.account)}`,
                  summary: say("ex.rowSummary"), result: say("ex.rowTotal"),
                  parts: row.map((n, k) => ({ text: say(MONTH_KEYS[k]!),
                    fils: n, op: "add" as const })),
                  rule: say("ex.ruleTotal"), scope: say("ex.scope"),
                  from: say("ex.fromBudget") })}>
                  <Amt n={sumRow(row)} /></Explainable>)}
            </div>
            <div className={s.grid2}>
              <AmountInput label={say("grid.annual")} value={r.annual}
                onChange={(x) => change(i, (e) => ({ ...e, annual: x }))} />
              <div className={s.actions}>
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => { const n = tryAmt(r.annual);
                    if (n === null) { setBad(true); return; }
                    setBad(false);
                    change(i, (e) => ({ ...e, m:
                      splitEvenly(n).map(plainAmt) })); }}>
                  {say("grid.fill")}</button>
                <button type="button" className={`${b.btn} ${b.quiet}`}
                  onClick={() => setRows(rows.filter((_, k) => k !== i))}>
                  {say("grid.remove")}</button>
              </div>
            </div>
          </div>);
      })}
      <div className={s.grid2}>
        <label className={s.field}>{say("grid.account")}
          <select value={add} onChange={(e) => setAdd(e.target.value)}>
            <option value="">{say("grid.pick")}</option>
            {choices.map((a) => <option key={a.code} value={a.code}>
              {bud.acctName(a.code)}</option>)}
          </select></label>
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={add === ""} onClick={() => { setRows([...rows, {
              account: add, annual: "", m: splitEvenly(0).map(plainAmt) }]);
            setAdd(""); }}>{say("grid.add")}</button>
          {prior.length > 0 && (
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => setRows(prior.map(toEdit))}>
              {say("grid.copyLast")}</button>)}
        </div>
      </div>
      {bad && <p className={s.error} role="alert">{say("grid.err")}</p>}
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={save}>{say("grid.save")}</button>
      </div>
    </div>
  );
}
