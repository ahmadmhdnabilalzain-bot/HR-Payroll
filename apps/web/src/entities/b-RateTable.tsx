import { useState } from "react";
import b from "../ui/button.module.css";
import { rateStatus, type RateStatus } from "./b-fx";
import type { Fx } from "./b-use";
import { rateText } from "./money";
import type { RateRow } from "./types";
import { Card, StatusChip, type KitTone } from "../ui/kit";
import s from "./fx.module.css";

/** The tone of each rate status: the word says it, the tone helps. */
const TONE: Record<RateStatus, KitTone> = {
  force: "positive", later: "info", superseded: "neutral",
  voided: "neutral",
};

/** One row's actions: Void with a reason (money seats), or the reason
 * the row was voided (everyone else reads it). */
function VoidCell(p: { fx: Fx; row: RateRow }) {
  const { say, access } = p.fx;
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [err, setErr] = useState(false);
  const v = p.row.voided;
  if (v !== null) {
    return <span>{say("b.rate.voidedWhy", { reason: v.reason })}</span>;
  }
  if (!access.money) return null;
  if (!open) {
    return <button type="button" className={`${b.btn} ${b.secondary}`}
      onClick={() => setOpen(true)}>{say("b.rate.void")}</button>;
  }
  const go = (): void => {
    if (reason.trim().length < 3) { setErr(true); return; }
    p.fx.act({ type: "ent-rate-void", id: p.row.id, reason, by: p.fx.me,
      on: p.fx.stamp() });
  };
  return (
    <div className={s.form}>
      <label className={s.field}>{say("b.rate.reason")}
        <input value={reason}
          onChange={(e) => { setReason(e.target.value); setErr(false); }} />
      </label>
      {err && <p role="alert" className={s.alert}>
        {say("b.rate.reasonErr")}</p>}
      <span>
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={go}>{say("b.rate.voidGo")}</button>{" "}
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={() => setOpen(false)}>{say("b.cancel")}</button>
      </span>
    </div>
  );
}

/** The rates, newest first, with status, who typed them and Void. */
export function RateTable(p: { fx: Fx; rows: RateRow[];
  all: RateRow[] }) {
  const { say, day, name, today } = p.fx;
  return (
    <Card as="div" container pad="sm">
      <div className={s.scroll}>
        <table className={s.table}>
          <caption className="visually-hidden">{say("b.rate.table")}</caption>
          <thead><tr>
            <th scope="col">{say("b.rate.ccy")}</th>
            <th scope="col">{say("b.rate.date")}</th>
            <th scope="col">{say("b.rate.valueCol")}</th>
            <th scope="col">{say("b.rate.source")}</th>
            <th scope="col">{say("b.rate.by")}</th>
            <th scope="col">{say("b.rate.status")}</th>
            <th scope="col">{say("b.rate.action")}</th>
          </tr></thead>
          <tbody>
            {p.rows.map((r) => {
              const st = rateStatus(p.all, r, today);
              return (
                <tr key={r.id} data-rate={r.id}>
                  <td>{r.ccy}<span className={s.sub}>{r.id}</span></td>
                  <td>{day(r.date)}</td>
                  <td dir="ltr" className={st === "voided" ? s.void : ""}>
                    {rateText(r.rateMicro)}</td>
                  <td>{r.source}</td>
                  <td>{r.sample ? say("b.rate.sample") : say("b.rate.byOn",
                    { who: name(r.by), on: day(r.on) })}</td>
                  <td><StatusChip tone={TONE[st]} quiet>
                    {say(`b.rate.st.${st}`)}</StatusChip></td>
                  <td><VoidCell fx={p.fx} row={r} /></td>
                </tr>);
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
