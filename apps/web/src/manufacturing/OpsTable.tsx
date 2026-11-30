import { useState } from "react";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { opMinutes } from "./math/routing";
import type { Order, Op } from "./model";
import { acct, plainAmt, tryAmt, tryNum } from "./ops-util";
import { ABSORBED, ACCRUED, WIP } from "./postings";
import type { Mfg } from "./useMfg";
import { centreOf, routingFor } from "./world";
import { AmountInput } from "./Bits";
import o from "./mfg-ops.module.css";
import s from "./mfg.module.css";

function Step(p: { st: Mfg; ord: Order; op: Op; day: string;
  dayOk: boolean; ready: boolean }) {
  const { st, ord, op } = p;
  const { say, m } = st;
  const toast = useToast();
  const run = ord.ops.find((x) => x.seq === op.seq);
  const sub = op.supplier !== "";
  const plan = opMinutes(op, ord.qty);
  const [mins, setMins] = useState(String(plan));
  const [fee, setFee] = useState(plainAmt(op.feePerUnit * ord.qty));
  const n = tryNum(mins);
  const f = tryAmt(fee);
  const c = centreOf(m, op.wcId);
  const act = p.dayOk && p.ready && st.canWork;
  const done = (): void => {
    if (n === null) return;
    st.act({ type: "mfg-op-done", id: ord.id, seq: op.seq, minutes: n,
      date: p.day, by: st.me });
    toast.show(say("ord.op.doneToast"));
  };
  const send = (): void => {
    st.act({ type: "mfg-op-send", id: ord.id, seq: op.seq, date: p.day,
      by: st.me });
    toast.show(say("ord.op.sentToast"));
  };
  const back = (): void => {
    if (f === null) return;
    st.act({ type: "mfg-op-back", id: ord.id, seq: op.seq, fee: f,
      date: p.day, by: st.me });
    toast.show(say("ord.op.backToast"));
  };
  return (
    <tr>
      <td className={s.num}>{op.seq}</td>
      <td>{op.name}
        <span className={s.muted}>{sub ? say("ord.op.at", {
          who: op.supplier }) : say("ord.op.in", { wc: c?.code ?? "" })}
        </span>
        <span className={o.books}>{sub ? say("ord.books", {
          dr: acct(st, WIP), cr: acct(st, ACCRUED) })
          : say("ord.books", { dr: acct(st, WIP),
            cr: acct(st, ABSORBED) })}</span></td>
      <td className={s.num}>{sub ? "" : st.num(plan)}</td>
      <td>{say(`ord.op.s.${run?.state ?? "todo"}` as
        "ord.op.s.todo")}</td>
      <td>
        {act && run?.state === "todo" && !sub && <div className={o.inline}>
          <label className={s.field}>
            <span className={s.muted}>{say("ord.op.minutes")}</span>
            <input value={mins} inputMode="numeric" dir="ltr"
              aria-label={say("ord.op.minutesFor", { n: op.seq })}
              onChange={(e) => setMins(e.target.value)} /></label>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={n === null || n < 1} onClick={done}>
            {say("ord.op.finish")}</button></div>}
        {act && run?.state === "todo" && sub && <button type="button"
          className={`${b.btn} ${b.primary}`} onClick={send}>
          {say("ord.op.send")}</button>}
        {act && run?.state === "sent" && <div className={o.inline}>
          <AmountInput label={say("ord.op.fee")} value={fee}
            onChange={setFee} />
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={f === null || run.sentOn > p.day} onClick={back}>
            {say("ord.op.back")}</button></div>}
        {run?.state === "done" && <span className={s.muted}>
          {sub ? say("ord.op.backOn", { day: st.day(run.backOn) })
            : say("ord.op.took", { n: st.num(run.minutes) })}</span>}
      </td>
    </tr>
  );
}

/** The routing steps of a released order, in sequence. */
export function OpsTable(p: { st: Mfg; ord: Order; day: string;
  dayOk: boolean }) {
  const { st, ord } = p;
  const { say, m } = st;
  const ops = routingFor(m, ord.partId)?.ops ?? [];
  const live = ord.routingId === "" ? [] : ops;
  return (
    <section aria-label={say("ord.op.title")}>
      <h2 className={s.h2}>{say("ord.op.title")}</h2>
      {live.length === 0 && <p className={s.muted}>{say("ord.op.none")}</p>}
      {live.length > 0 && <div className={s.scroll}>
        <table className={s.table}>
          <thead><tr><th className={s.num}>{say("ord.c.seq")}</th>
            <th>{say("ord.c.step")}</th>
            <th className={s.num}>{say("ord.c.plan")}</th>
            <th>{say("ord.c.status")}</th>
            <th>{say("ord.c.do")}</th></tr></thead>
          <tbody>
            {live.map((op) => <Step key={op.seq} st={st} ord={ord} op={op}
              day={p.day} dayOk={p.dayOk} ready={ord.ops.filter(
                (x) => x.seq < op.seq).every((x) => x.state === "done")} />)}
          </tbody>
        </table></div>}
    </section>
  );
}
