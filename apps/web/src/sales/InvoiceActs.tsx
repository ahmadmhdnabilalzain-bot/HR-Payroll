import { useState } from "react";
import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { Err } from "./Bits";
import { maySign, mayWork } from "./access";
import type { InvoiceView, VoidInfo } from "./model";
import { reasonOk, whyNotDoc } from "./rules";
import type { Sales } from "./useSales";
import { duplicatesOf } from "./world";
import s from "./sales.module.css";

/**
 * What can be done to one invoice, by this person, now. Every refusal
 * is said in words before anything is sent (the reducer refuses the
 * same steps): a date in a closed month, a likely duplicate with no
 * reason, the preparer signing their own, an over-credit, a VAT that
 * cannot be worked out. A credit note on an issued invoice is raised
 * here and signed off (or declined) by a second person; until then the
 * invoice stands as it is.
 */
export function InvoiceActs(p: { sal: Sales; inv: InvoiceView }) {
  const { sal, inv } = p;
  const { say, w } = sal;
  const toast = useToast();
  const [reason, setReason] = useState("");
  const [voidDate, setVoidDate] = useState(sal.today);
  const [err, setErr] = useState("");
  const mine = sal.state.sales.invoices.some((x) => x.id === inv.id);
  const work = mayWork(sal.seat);
  const dups = duplicatesOf(w, inv);
  const fail = (t: string): boolean => { setErr(t); return t !== ""; };
  const act = (a: Parameters<Sales["act"]>[0], said: string,
    undo?: Parameters<Sales["act"]>[0]): void => {
    setErr("");
    sal.act(a);
    setReason("");
    toast.show(said, undo === undefined ? undefined : () => sal.act(undo));
  };
  const send = (): void => {
    const why = whyNotDoc(w, inv.customerId, inv.date, inv.lines);
    if (why !== null) {
      fail(say(why === "vat" ? "doc.errVat" : "doc.errLine")); return;
    }
    if (fail(sal.lockWhy(inv.date))) return;
    if (dups.length > 0 && !reasonOk(reason)) {
      fail(say("inv.errDup")); return;
    }
    act({ type: "sal-inv-submit", id: inv.id, by: sal.me,
      dupReason: reason }, say("inv.sent"),
    { type: "sal-inv-takeback", id: inv.id, by: sal.me });
  };
  const decide = (verdict: "sign-off" | "decline"): void => {
    if (verdict === "decline" && !reasonOk(reason)) {
      fail(say("inv.errReason")); return;
    }
    if (verdict === "sign-off") {
      const why = whyNotDoc(w, inv.customerId, inv.date, inv.lines);
      if (why === "vat") { fail(say("doc.errVat")); return; }
      if (fail(sal.lockWhy(inv.date))) return;
    }
    act({ type: "sal-inv-decide", id: inv.id, verdict, by: sal.me,
      on: sal.today, reason }, say(verdict === "sign-off" ? "inv.issued"
      : "inv.returned"), verdict === "sign-off" ? { type: "sal-inv-undo",
      id: inv.id, by: sal.me } : undefined);
  };
  const doVoid = (): void => {
    if (!reasonOk(reason)) { fail(say("inv.errReason")); return; }
    if (inv.state === "issued") {
      if (inv.received > 0) { fail(say("inv.errVoidPaid")); return; }
      if (fail(sal.lockWhy(voidDate))) return;
      if (voidDate < inv.date) { fail(say("inv.errVoidDate")); return; }
    }
    act({ type: "sal-inv-void", id: inv.id, reason, date: voidDate,
      by: sal.me, on: sal.today }, say(inv.state === "issued"
      ? "inv.cnRaised" : "inv.voided"),
    { type: "sal-void-undo", id: inv.id, by: sal.me });
  };
  const decideCredit = (verdict: "sign-off" | "decline", v: VoidInfo)
    : void => {
    if (verdict === "decline" && !reasonOk(reason)) {
      fail(say("inv.errReason")); return;
    }
    if (verdict === "sign-off" && fail(sal.lockWhy(v.date))) return;
    act({ type: "sal-cn-decide", id: inv.id, verdict, reason, by: sal.me,
      on: sal.today }, say(verdict === "sign-off" ? "inv.cnSignedOff"
      : "inv.cnDeclinedToast"));
  };
  if (!work) return null;
  const why = (
    <label className={s.field}>{say("inv.reasonLabel")}
      <input value={reason} onChange={(e) => setReason(e.target.value)} />
    </label>);
  const pv = inv.pendingVoid;
  if (inv.shown === "void") {
    // Only a draft set aside can be taken back here: a posted credit note
    // is a correction, not an undo.
    return inv.void !== null && inv.void.creditNo === "" &&
      inv.void.by === sal.me && sal.state.sales.voids[inv.id] !== undefined ? (
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => act({ type: "sal-void-undo", id: inv.id,
              by: sal.me }, say("inv.voidUndone"))}>
            {say("inv.undoVoid")}</button></div>) : null;
  }
  if (inv.state === "draft") {
    if (!mine || inv.by !== sal.me) {
      return <p className={s.muted}>{say("inv.notYours")}</p>;
    }
    return (
      <div className={s.form}>
        {dups.length > 0 && <p className={s.note} role="status">
          {say("inv.dupWarn", { list: dups.map((d) => d.number).join(", ") })}
        </p>}
        {inv.returnReason !== "" && <p className={s.note}>
          {say("inv.returnedWhy", { why: inv.returnReason })}</p>}
        {why}
        <Err text={err} />
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={send}>{say("inv.send")}</button>
          <a className={`${b.btn} ${b.secondary}`} href={hrefOf("sales",
            "invoices", inv.id, "edit")}>{say("act.edit")}</a>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={doVoid}>{say("inv.discard")}</button>
        </div>
      </div>);
  }
  if (inv.state === "waiting") {
    const sign = maySign(sal.seat) && inv.by !== sal.me &&
      inv.submittedBy !== sal.me;
    if (!mine) return null;
    return (
      <div className={s.form}>
        {!sign && <p className={s.muted}>{say("inv.secondPerson")}</p>}
        {sign && why}
        <Err text={err} />
        <div className={s.actions}>
          {sign && <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => decide("sign-off")}>{say("inv.signOff")}</button>}
          {sign && <button type="button"
            className={`${b.btn} ${b.secondary}`}
            onClick={() => decide("decline")}>{say("inv.sendBack")}</button>}
          {inv.submittedBy === sal.me && <button type="button"
            className={`${b.btn} ${b.quiet}`} onClick={() => act({
              type: "sal-inv-takeback", id: inv.id, by: sal.me },
            say("inv.takenBack"))}>{say("act.takeBack")}</button>}
        </div>
      </div>);
  }
  if (pv !== null && pv.state === "waiting") {
    // Raised, not yet signed off: a second person decides it.
    const raiser = pv.by === sal.me;
    const sign = maySign(sal.seat) && !raiser;
    return (
      <div className={s.form}>
        <p className={s.note}>{say("inv.cnWaiting")}</p>
        <p className={s.muted}>{say("inv.cnRaisedBy", { who: sal.who(pv.by),
          day: sal.day(pv.on), why: pv.reason })}</p>
        {!sign && !raiser && <p className={s.muted}>{say("inv.cnSecond")}</p>}
        {sign && why}
        <Err text={err} />
        <div className={s.actions}>
          {sign && <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => decideCredit("sign-off", pv)}>
            {say("inv.cnSignOff")}</button>}
          {sign && <button type="button"
            className={`${b.btn} ${b.secondary}`}
            onClick={() => decideCredit("decline", pv)}>
            {say("inv.cnDecline")}</button>}
          {raiser && <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => act({ type: "sal-void-undo", id: inv.id,
              by: sal.me }, say("inv.cnUndone"))}>
            {say("inv.cnTakeBack")}</button>}
        </div>
      </div>);
  }
  const declined = pv !== null && pv.state === "declined" ? pv : null;
  return (
    <div className={s.form}>
      {declined !== null && <div className={s.note}>
        <p>{say("inv.cnDeclined", { who: sal.who(declined.decidedBy),
          day: sal.day(declined.decidedOn), why: declined.decideReason })}
        </p>
        {declined.by === sal.me && <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => act({ type: "sal-void-undo", id: inv.id,
              by: sal.me }, say("inv.cnUndone"))}>
            {say("inv.cnTakeBack")}</button></div>}
      </div>}
      {inv.owed > 0 && <div className={s.actions}>
        <a className={`${b.btn} ${b.primary}`} href={hrefOf("sales",
          "receipts", "new", inv.customerId)}>{say("rc.add")}</a></div>}
      <h2 className={s.h2}>{say("inv.voidTitle")}</h2>
      <p className={s.muted}>{say(inv.received > 0 ? "inv.voidPaidNote"
        : "inv.voidNote")}</p>
      {inv.received === 0 && <>
        {why}
        <label className={s.field}>{say("inv.voidDate")}
          <input type="date" value={voidDate}
            onChange={(e) => setVoidDate(e.target.value)} /></label>
        <Err text={err} />
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={doVoid}>{say("inv.void")}</button></div>
      </>}
    </div>);
}
