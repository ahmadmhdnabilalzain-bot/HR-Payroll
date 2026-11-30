import { useState } from "react";
import { signOffCheck } from "@payroll/engine/crm";
import type { CrmQuote } from "../api/contract";
import b from "../ui/button.module.css";
import type { Crm } from "./useCrm";
import s from "./crm-quotes.module.css";

/** Attachment kinds the template wants before the quote is sent. */
export function missingKinds(crm: Crm, q: CrmQuote): string[] {
  const have = new Set(crm.w.attachments.filter((a) =>
    a.recordKind === "quote" && a.recordId === q.id).map((a) => a.kind));
  return crm.tpl.quote.sendRequires.filter((k) => !have.has(k));
}

/** The result of one click of "Convert": ids, and which path made them. */
export function ConvertResult(p: { crm: Crm; q: CrmQuote }) {
  const { crm, q } = p;
  const { say } = crm;
  if (q.customerId === null) return null;
  const fallback = crm.state.crm.invoiceDrafts.some((d) =>
    d.id === q.invoiceDraftId);
  return (
    <div className={s.result} role="status">
      <strong>{say("quo.convDone")}</strong>
      <span className={s.mono}>
        {say("quo.customerIs", { id: q.customerId })}</span>
      <span className={s.mono}>
        {say("quo.draftIs", { id: q.invoiceDraftId ?? "-" })}</span>
      <p className={s.honest}>{say("quo.honest")}</p>
      <p className={s.muted}>
        {say(fallback ? "quo.viaFallback" : "quo.viaSales")}</p>
    </div>
  );
}

/** What the viewer's seat may do with this quotation, as buttons. */
export function QuoteActions(p: { crm: Crm; q: CrmQuote;
  onEdit: () => void }) {
  const { crm, q } = p;
  const { say, tpl } = crm;
  const [reason, setReason] = useState("");
  const [said, setSaid] = useState("");
  const [err, setErr] = useState("");
  if (!crm.canWork) return <p className={s.muted}>{say("quo.readOnly")}</p>;
  const base = { by: crm.me, on: crm.today };
  const go = (a: Parameters<Crm["act"]>[0], done: Parameters<typeof say>[0],
  ): void => {
    crm.act(a);
    setSaid(say(done));
    setErr("");
  };
  const mine = q.by === crm.me || q.submittedBy === crm.me;
  const check = signOffCheck({ needs: q.needs, maker: q.by, signer: crm.me,
    signerRole: crm.access, signerIsGm: crm.seat.role === "gm" });
  const missing = missingKinds(crm, q);
  const kindName = (k: string): string => {
    const x = tpl.attachmentKinds.find((a) => a.id === k);
    return x === undefined ? k : crm.label(x.label);
  };
  const btn = (key: Parameters<typeof say>[0], on: () => void,
    cls: string = b.secondary ?? "", disabled = false) => (
    <button type="button" className={`${b.btn} ${cls}`} disabled={disabled}
      onClick={on}>{say(key)}</button>);
  const revisable = ["declined", "signed-off", "sent", "rejected",
    "expired"].includes(q.state);
  return (
    <div className={s.stack}>
      <div className={s.bar}>
        {q.state === "draft" && (<>
          {btn("quo.edit", p.onEdit)}
          {btn("quo.submit", () => go({ type: "crm-quote-submit", id: q.id,
            ...base }, "quo.done.submit"), b.primary)}</>)}
        {q.state === "waiting" && q.submittedBy === crm.me &&
          btn("quo.takeBack", () => go({ type: "crm-quote-takeback",
            id: q.id, ...base }, "quo.done.takeBack"))}
        {q.state === "signed-off" && btn("quo.send", () => go({
          type: "crm-quote-send", id: q.id, ...base }, "quo.done.send"),
        b.primary, missing.length > 0)}
        {q.state === "sent" && (<>
          {btn("quo.accepted", () => go({ type: "crm-quote-answer",
            id: q.id, verdict: "accepted", ...base }, "quo.done.answer"),
          b.primary)}
          {btn("quo.rejected", () => go({ type: "crm-quote-answer",
            id: q.id, verdict: "rejected", ...base }, "quo.done.answer"))}
        </>)}
        {q.state === "accepted" && btn("quo.convert", () => go({
          type: "crm-quote-convert", id: q.id, ...base },
        "quo.done.convert"), b.primary)}
        {revisable && btn("quo.revise", () => go({ type: "crm-quote-revise",
          id: q.id, ...base }, "quo.done.revise"))}
      </div>
      {q.state === "signed-off" && missing.length > 0 && (
        <p className={s.error} role="alert">{say("quo.sendBlocked",
          { kinds: missing.map(kindName).join(", ") })}</p>)}
      {q.state === "signed-off" && <p className={s.honest}>
        {say("quo.demoSend")}</p>}
      {q.state === "waiting" && (mine || !check.ok) && (
        <p className={s.banner} role="status">{mine ? say("quo.own")
          : say("quo.cannot", { role: say(q.needs === "gm" ? "quo.role.gm"
            : "quo.role.sales_manager") })}</p>)}
      {q.state === "waiting" && !mine && check.ok && (
        <div className={s.form}>
          <label className={s.field}>{say("quo.reason")}
            <textarea value={reason} maxLength={400}
              onChange={(e) => setReason(e.target.value)} /></label>
          <div className={s.bar}>
            {btn("quo.signOff", () => go({ type: "crm-quote-decide",
              id: q.id, verdict: "sign-off", reason: "", ...base },
            "quo.done.signOff"), b.primary)}
            {btn("quo.decline", () => {
              if (reason.trim() === "") { setErr(say("quo.reasonNeeded"));
                return; }
              go({ type: "crm-quote-decide", id: q.id, verdict: "decline",
                reason: reason.trim(), ...base }, "quo.done.decline");
            })}
          </div>
        </div>)}
      {err !== "" && <p className={s.error} role="alert">{err}</p>}
      {said !== "" && <p className={s.muted} role="status">{said}</p>}
    </div>
  );
}
