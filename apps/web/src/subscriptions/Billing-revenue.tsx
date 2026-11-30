import { Explainable } from "../components/explain/Explain";
import b from "../ui/button.module.css";
import { Amt } from "./Bits";
import { revExplain } from "./explain-bill";
import { billRows } from "./statement";
import { dueRecs, eligible } from "./state";
import type { Subs } from "./useSubs";
import s from "./subscriptions.module.css";

const LOCKS = ["closed-month", "soft-closed-month", "bad-date"] as const;

/** Revenue spread over the term: the deferred balance, what a run would
 * book, and the runs made (the latest may be taken back). */
export function Revenue(p: { subs: Subs }) {
  const { subs } = p;
  const { say, state, today, me } = subs;
  const pr = subs.p;
  const host = state;
  const rows = billRows(state).filter((r) => eligible(host, r.bill));
  const booked = (id: string): number => pr.recs.filter((x) =>
    x.billId === id).reduce((a, x) => a + x.amount, 0);
  const preview = dueRecs(host, today, "preview", me);
  const lock = preview.map((r) => subs.lockWhy(r.date)).find((x) => x !== "")
    ?? "";
  const lockKey = lock === "" ? "" : (LOCKS as readonly string[])
    .includes(lock) ? lock : "no-open-month";
  const last = pr.runs.at(-1);
  const bill = (id: string) => pr.bills.find((x) => x.id === id);
  const contract = (id: string) => pr.contracts.find((x) => x.id === id);
  return (
    <>
      <h2 className={s.h2}>{say("bl.revTitle")}</h2>
      <p className={s.muted}>{say("bl.revIntro")}</p>
      {rows.length === 0 && <p className={s.muted}>{say("bl.revNone")}</p>}
      {rows.length > 0 && <div className={s.scroll}>
        <table className={s.table}>
          <thead><tr><th>{say("bl.bill")}</th><th>{say("bl.contract")}</th>
            <th className={s.num}>{say("bl.net")}</th>
            <th className={s.num}>{say("bl.revBooked")}</th>
            <th className={s.num}>{say("bl.deferred")}</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.bill.id}><td>{r.bill.id}</td>
                <td>{r.contract.ref} {r.contract.party.name}</td>
                <td className={s.num}><Amt n={r.bill.net} /></td>
                <td className={s.num}><Amt n={booked(r.bill.id)} /></td>
                <td className={s.num}><Amt n={r.bill.net -
                  booked(r.bill.id)} /></td></tr>))}
          </tbody>
        </table></div>}
      <h3 className={s.h2}>{say("bl.revPreview", { day: subs.day(today) })}
      </h3>
      {preview.length === 0 && <p className={s.muted}>
        {say("bl.revPreviewNone")}</p>}
      {preview.length > 0 && <ul className={s.checks}>
        {preview.map((r) => {
          const bl = bill(r.billId);
          return (
            <li key={r.id}>{r.billId}, {r.month}:{" "}
              <Explainable explanation={bl === undefined ? undefined
                : revExplain(bl, r, contract(bl.contractId), say)}>
                <Amt n={r.amount} /></Explainable></li>);
        })}
      </ul>}
      {lockKey !== "" && <p className={s.error} role="alert">
        {say(`bl.lock.${lockKey}` as "bl.lock.closed-month")}</p>}
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          disabled={preview.length === 0 || lockKey !== ""}
          onClick={() => subs.act({ type: "subs-recognise", through: today,
            by: me, on: today })}>{say("bl.revRun")}</button>
      </div>
      <h3 className={s.h2}>{say("bl.runs")}</h3>
      {pr.runs.length === 0 && <p className={s.muted}>{say("bl.runsNone")}
      </p>}
      <ul className={s.rows}>
        {pr.runs.map((r) => (
          <li key={r.id} className={s.row}>
            <div className={s.rowMain}>
              <strong>{r.id}</strong>
              <span className={s.muted}>{say("bl.runLine", {
                day: subs.day(r.through), n: r.count })}</span>
              <ul>{pr.recs.filter((x) => x.run === r.id).map((x) => {
                const bl = bill(x.billId);
                return (
                  <li key={x.id}>{x.billId}, {x.month}:{" "}
                    <Explainable explanation={bl === undefined ? undefined
                      : revExplain(bl, x, contract(bl.contractId), say)}>
                      <Amt n={x.amount} /></Explainable></li>);
              })}</ul>
            </div>
            <div className={s.rowSide}>
              {last?.id === r.id && <button type="button"
                className={`${b.btn} ${b.quiet}`}
                onClick={() => subs.act({ type: "subs-recognise-undo",
                  run: r.id, by: me })}>{say("bl.takeBack")}</button>}
            </div>
          </li>))}
      </ul>
    </>
  );
}
