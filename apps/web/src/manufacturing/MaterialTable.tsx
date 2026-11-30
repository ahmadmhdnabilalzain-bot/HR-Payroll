import { useState } from "react";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import type { Order } from "./model";
import { tryNum, acct } from "./ops-util";
import { FINISHED, RAW, WIP } from "./postings";
import type { Mfg } from "./useMfg";
import { freeQty, issuedQty, onHand, partOf, reservedQty } from "./world";
import o from "./mfg-ops.module.css";
import s from "./mfg.module.css";

/** Most units of a part this order may take now: what is on hand, less
 * what other orders have held (the reducer's own rule). */
export function maxIssue(st: Mfg, ord: Order, partId: string): number {
  const need = ord.reserved.find((r) => r.partId === partId);
  if (need === undefined) return 0;
  const mine = Math.max(0, need.qty - issuedQty(st.m, ord.id, partId));
  return Math.max(0, onHand(st.m, partId) -
    (reservedQty(st.m, partId) - mine));
}

function Row(p: { st: Mfg; ord: Order; partId: string; day: string;
  dayOk: boolean }) {
  const { st, ord, partId } = p;
  const { say, m } = st;
  const toast = useToast();
  const part = partOf(m, partId);
  const need = ord.reserved.find((r) => r.partId === partId)?.qty ?? 0;
  const out = issuedQty(m, ord.id, partId);
  const left = Math.max(0, need - out);
  const [qty, setQty] = useState("");
  const n = tryNum(qty);
  const canIssue = p.dayOk && n !== null && n >= 1 &&
    n <= maxIssue(st, ord, partId);
  const canReturn = p.dayOk && n !== null && n >= 1 && n <= out;
  const go = (kind: "mfg-issue" | "mfg-return"): void => {
    if (n === null) return;
    st.act({ type: kind, id: ord.id, partId, qty: n, date: p.day,
      by: st.me });
    toast.show(say(kind === "mfg-issue" ? "ord.mat.issued"
      : "ord.mat.returned"));
    setQty("");
  };
  const from = part?.kind === "raw" ? RAW : FINISHED;
  return (
    <tr>
      <td>{part?.code} {part === undefined ? "" : st.nameOf(part)}
        <span className={o.books}>{say("ord.books", {
          dr: acct(st, WIP), cr: acct(st, from) })}</span></td>
      <td className={s.num}>{st.num(need)}</td>
      <td className={s.num}>{st.num(out)}</td>
      <td className={s.num}>{st.num(left)}</td>
      <td className={s.num}>{st.num(onHand(m, partId))}</td>
      <td className={s.num}>{st.num(freeQty(m, partId))}</td>
      <td>{st.canWork && <div className={o.inline}>
        <label className={s.field}>
          <span className={s.muted}>{say("ord.mat.qty")}</span>
          <input value={qty} inputMode="numeric" dir="ltr"
            aria-label={say("ord.mat.qtyFor", { part: part?.code ?? "" })}
            onChange={(e) => setQty(e.target.value)} /></label>
        <button type="button" className={`${b.btn} ${b.primary}`}
          disabled={!canIssue} onClick={() => go("mfg-issue")}>
          {say("ord.mat.issue")}</button>
        <button type="button" className={`${b.btn} ${b.quiet}`}
          disabled={!canReturn} onClick={() => go("mfg-return")}>
          {say("ord.mat.return")}</button>
      </div>}</td>
    </tr>
  );
}

/** Material reserved for the order, what is issued and what is left. */
export function MaterialTable(p: { st: Mfg; ord: Order; day: string;
  dayOk: boolean }) {
  const { say } = p.st;
  return (
    <section aria-label={say("ord.mat.title")}>
      <h2 className={s.h2}>{say("ord.mat.title")}</h2>
      <div className={s.scroll}>
        <table className={s.table}>
          <thead><tr><th>{say("ord.c.part")}</th>
            <th className={s.num}>{say("ord.c.reserved")}</th>
            <th className={s.num}>{say("ord.c.issued")}</th>
            <th className={s.num}>{say("ord.c.toIssue")}</th>
            <th className={s.num}>{say("ord.c.onHand")}</th>
            <th className={s.num}>{say("ord.c.free")}</th>
            <th>{say("ord.c.step")}</th></tr></thead>
          <tbody>
            {p.ord.reserved.map((r) => <Row key={r.partId} st={p.st}
              ord={p.ord} partId={r.partId} day={p.day}
              dayOk={p.dayOk} />)}
          </tbody>
        </table>
      </div>
    </section>
  );
}
