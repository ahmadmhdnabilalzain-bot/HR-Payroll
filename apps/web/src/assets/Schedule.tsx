import { Amt } from "./Bits";
import { REGISTER_START, type Asset } from "./model";
import { scheduleOf } from "./schedule";
import type { Assets } from "./useAssets";
import { postedRuns } from "./world";
import s from "./assets.module.css";

/** The asset's whole schedule: each month's charge, the accumulated
 * depreciation and the net book value at its end. Months before the
 * register's start are one "opening balance" row for a brought-forward
 * asset (the ledger never saw them). */
export function Schedule(p: { a: Assets; asset: Asset }) {
  const { a, asset } = p;
  const { say, w } = a;
  const rows = scheduleOf(asset);
  const done = new Map(postedRuns(w).map((r) => [r.month, r]));
  const waiting = new Set(w.runs.filter((r) => r.state === "waiting")
    .map((r) => r.month));
  const early = rows.filter((r) => asset.seeded && r.month < REGISTER_START);
  const rest = rows.filter((r) => !early.includes(r));
  const stateOf = (m: string): string => done.has(m) ? say("sch.run")
    : waiting.has(m) ? say("sch.waiting")
      : m < REGISTER_START ? say("sch.before") : say("sch.notRun");
  return (
    <div className={s.scroll}>
      <table className={s.table}>
        <thead><tr><th>{say("sch.month")}</th>
          <th className={s.num}>{say("sch.charge")}</th>
          <th className={s.num}>{say("sch.acc")}</th>
          <th className={s.num}>{say("sch.nbv")}</th>
          <th>{say("sch.state")}</th></tr></thead>
        <tbody>
          {early.length > 0 && (
            <tr>
              <td>{say("sch.opening", { to: a.month(early[early.length - 1]!
                .month), from: a.month(early[0]!.month) })}</td>
              <td className={s.num}><Amt n={asset.opening} /></td>
              <td className={s.num}><Amt n={asset.opening} /></td>
              <td className={s.num}><Amt n={asset.cost - asset.opening} />
              </td>
              <td>{say("sch.broughtForward")}</td></tr>)}
          {rest.map((r) => (
            <tr key={r.month}>
              <td>{a.month(r.month)}</td>
              <td className={s.num}><Amt n={r.amount} /></td>
              <td className={s.num}><Amt n={r.accumulated} /></td>
              <td className={s.num}><Amt n={r.nbv} /></td>
              <td>{stateOf(r.month)}</td></tr>))}
        </tbody>
      </table>
    </div>
  );
}
