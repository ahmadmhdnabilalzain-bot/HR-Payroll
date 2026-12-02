import { useState } from "react";
import b from "../../ui/button.module.css";
import { Card } from "../../ui/kit";
import { Problems } from "../parts";
import s from "../engage.module.css";
import { REPORT_MIN } from "./state";
import { usePoints } from "./usePoints";

/**
 * "Report this post": any signed-in seat may tell HR that a praise post
 * is misused. The reason is checked before it is sent; one open report
 * per person per post (the reducer refuses a second one). A read-only
 * seat sees the words and no button.
 */
export function ReportPost(p: { kudoId: string }) {
  const e = usePoints();
  const { say, pts, me, today, act, canAct } = e;
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [bad, setBad] = useState<string[]>([]);
  const dup = pts.reports.some((x) => x.by === me &&
    x.kudoId === p.kudoId && x.status === "open");
  if (!canAct) return <p className={s.meta}>{say("rep.readOnly")}</p>;
  if (dup) return <p className={s.meta} role="status">
    {say("rep.already")}</p>;
  const send = (): void => {
    if (reason.trim().length < REPORT_MIN) {
      setBad([say("rep.short", { n: REPORT_MIN })]);
      return;
    }
    act({ type: "points-report", by: me, kudoId: p.kudoId,
      reason: reason.trim(), today }, "toast.reportSent");
    setOpen(false);
    setReason("");
    setBad([]);
  };
  if (!open) return (
    <div className={s.actions}>
      <button type="button" className={`${b.btn} ${b.secondary}`}
        aria-expanded={false} onClick={() => setOpen(true)}>
        {say("rep.toggle")}</button>
    </div>);
  return (
    <Card variant="flat" pad="md" container>
      <div className={s.form}>
        <label className={s.field}><span>{say("rep.reason")}</span>
          <textarea className={s.input} rows={3} value={reason}
            onChange={(x) => setReason(x.target.value)} /></label>
        <Problems list={bad} />
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={send}>{say("rep.send")}</button>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => { setOpen(false); setBad([]); }}>
            {say("rep.cancel")}</button>
        </div>
      </div>
    </Card>
  );
}
