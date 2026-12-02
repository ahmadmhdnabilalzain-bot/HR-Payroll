import { matchWithTolerance, type MatchLineIn } from "@payroll/engine";
import { Explainable } from "../components/explain/Explain";
import { Amt, Status } from "./Bits";
import { Card } from "../ui/kit";
import { matchInputs } from "./derive";
import { matchExplain } from "./match-explain";
import type { Invoice } from "./model";
import { qtyText } from "./receipt-qty";
import type { Pur } from "./usePur";
import g from "./purchase-gr.module.css";
import s from "../payables/payables.module.css";

const STATE = { matched: "signed-off", "within-tolerance": "waiting",
  mismatch: "declined" } as const;

/**
 * The three-way table of one bill: per line what was ordered, received
 * and billed before, what this bill says, the prices, the difference,
 * the flags and the line's status in plain words. Each status opens
 * its working. Works on a bill being typed (not yet saved) too.
 */
export function MatchTable(p: { pur: Pur; inv: Invoice }) {
  const { pur, inv } = p;
  const { say } = pur;
  const o = pur.p.orders.find((x) => x.id === inv.orderId);
  if (o === undefined) return null;
  const ins: MatchLineIn[] = matchInputs(pur.p, inv, pur.pay);
  const t = pur.p.settings.tolerances;
  const out = matchWithTolerance(ins, t);
  return (
    <>
      <Card variant="tinted" tone="info"><p>{say("inv.overall", {
        st: say(`inv.st.${out.status}`) })} {say(`inv.stw.${out.status}`)}
      </p></Card>
      <div className={s.scroll}>
        <table className={s.table}>
          <thead><tr><th>{say("inv.line")}</th>
            <th className={s.num}>{say("inv.ordered")}</th>
            <th className={s.num}>{say("inv.received")}</th>
            <th className={s.num}>{say("inv.before")}</th>
            <th className={s.num}>{say("inv.now")}</th>
            <th className={s.num}>{say("inv.orderPrice")}</th>
            <th className={s.num}>{say("inv.billPrice")}</th>
            <th className={s.num}>{say("inv.variance")}</th>
            <th>{say("inv.flags")}</th>
            <th>{say("inv.status")}</th></tr></thead>
          <tbody>
            {ins.map((x, k) => {
              const l = o.lines.find((y) => y.id === x.orderLineId);
              const r = out.lines[k];
              if (l === undefined || r === undefined) return null;
              return (
                <tr key={x.orderLineId}><td>{l.description}</td>
                  <td className={s.num}>{qtyText(l.qtyMilli)}</td>
                  <td className={s.num}>{qtyText(x.receivedMilli)}</td>
                  <td className={s.num}>{qtyText(x.billedBeforeMilli)}</td>
                  <td className={s.num}>{qtyText(x.billedMilli)}</td>
                  <td className={s.num}><Amt n={x.orderUnit} /></td>
                  <td className={s.num}><Amt n={x.billedUnit} /></td>
                  <td className={s.num}><Amt n={r.netVarianceFils} /></td>
                  <td><ul className={g.flags}>{r.flags.map((f) =>
                    <li key={f}>{say(`inv.fl.${f}`)}</li>)}
                    {r.flags.length === 0 && <li>-</li>}</ul></td>
                  <td><Explainable explanation={matchExplain(inv,
                    l.description, x, r, t, say)}>
                    <Status state={STATE[r.status]}
                      word={say(`inv.st.${r.status}`)} /></Explainable>
                  </td></tr>);
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

/** The overall status of a bill, for lists. */
export const matchStatusOf = (pur: Pur, inv: Invoice) =>
  matchWithTolerance(matchInputs(pur.p, inv, pur.pay),
    pur.p.settings.tolerances).status;
