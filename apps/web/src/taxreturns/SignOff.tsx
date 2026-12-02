import { useState } from "react";
import { ChainList, type ChainRow } from "../payrun/flow/ChainList";
import b from "../ui/button.module.css";
import { SectionHeader } from "../ui/kit";
import { useToast } from "../ui/Toast";
import {
  STEPS,
  whyNotDecline,
  whyNotStep,
  whyNotUndo,
} from "./chain";
import type { RetKind, RetSign } from "./model";
import tp from "./tax-pages.module.css";
import type { Tax } from "./useTax";

/**
 * The sign-off of one return: the preparer sends it, a second person
 * reviews it, the General manager gives the final sign-off. The
 * preparer never reviews or signs off their own. None of this is a
 * decision in the approvals inbox, so "Waiting for a decision" never
 * moves. The final step makes the return "prepared for filing"; it is
 * not filed, sent or accepted by anyone here.
 */
function rowsOf(t: Tax, r: RetSign): ChainRow[] {
  const { say } = t;
  const next = r.signs.findIndex((x) => x === null);
  return STEPS.map((step, i) => {
    const sg = r.signs[i] ?? null;
    return { key: step, state: sg !== null ? "done" : i === next
      ? "now" : "later",
    label: say(`chain.${step}.${sg !== null ? "done" : "wait"}`),
    who: sg === null ? "" : t.who(sg.by),
    role: sg === null ? "" : t.role(sg.by),
    when: sg === null ? "" : t.day(sg.on) };
  });
}

export function SignOff(p: { t: Tax; ret: RetKind; sign: RetSign;
  ready: boolean }) {
  const { t, ret, sign: r } = p;
  const { say } = t;
  const toast = useToast();
  const [reason, setReason] = useState("");
  const n = r.signs.findIndex((x) => x === null);
  const why = whyNotStep(r.signs, t.me, t.seat, p.ready);
  const mayDecline = whyNotDecline(r.signs, t.me, t.seat) === null;
  const mayUndo = whyNotUndo(r.signs, t.me) === null;
  const step = n < 0 ? null : STEPS[n]!;
  return (
    <section aria-labelledby={`${ret}-chain`} className={tp.form}>
      <SectionHeader level={2} id={`${ret}-chain`}
        title={say("chain.title")} />
      <p className={tp.muted}>{say("chain.lede")}</p>
      {r.declined !== null && (
        <p className={tp.note} role="status">{say("chain.declined", {
          name: t.who(r.declined.by), date: t.day(r.declined.on),
          reason: r.declined.reason })}</p>)}
      <ChainList label={say("chain.title")} rows={rowsOf(t, r)} />
      <div className={tp.actions}>
        {step !== null && why === null && (
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => {
              t.act({ type: "tax-step", ret });
              toast.show(say(`toast.${step}`));
            }}>{say(`act.${step}`)}</button>)}
        {mayUndo && (
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => {
              t.act({ type: "tax-undo", ret });
              toast.show(say("toast.undo"));
            }}>{say("act.undo")}</button>)}
      </div>
      {step !== null && why !== null && why !== "done" && (
        <p className={tp.muted} data-why={why}>{say(`why.${why}`, {
          step: say(`chain.${step}.who`) })}</p>)}
      {mayDecline && (
        <div className={tp.form}>
          <label className={tp.field}>{say("act.declineWhy")}
            <input value={reason} maxLength={300}
              onChange={(e) => setReason(e.target.value)} /></label>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            disabled={reason.trim().length < 3} onClick={() => {
              t.act({ type: "tax-decline", ret, reason });
              setReason("");
              toast.show(say("toast.declined"));
            }}>{say("act.decline")}</button>
        </div>)}
    </section>
  );
}
