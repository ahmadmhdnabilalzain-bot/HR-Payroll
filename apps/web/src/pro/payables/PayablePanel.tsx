import { fils } from "@payroll/engine";
import { useState } from "react";
import { Explainable } from "../../components/explain";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { dayText } from "../../people/words";
import { sayIn as sayPay, type WordKey as PayKey }
  from "../../payables/words";
import { meOf } from "../../signoff/helpers";
import b from "../../ui/button.module.css";
import { Money } from "../../ui/Money";
import { useToast } from "../../ui/Toast";
import { Facts } from "../Bits";
import type { CaseView } from "../model";
import m from "../money.module.css";
import s from "../pro.module.css";
import { paidExplanation } from "../proExplain";
import { useProWords, type WordKey } from "../words";
import { handoffOf } from "./handoff";

/** How a cheque's copy is kept: a name and a size only. */
type Copy = { name: string; size: string };

function PayForm(p: { c: CaseView }) {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const say = useProWords();
  const [method, setMethod] = useState<"transfer" | "cheque">("transfer");
  const [no, setNo] = useState("");
  const [file, setFile] = useState<Copy | null>(null);
  const [err, setErr] = useState("");
  const cheque = method === "cheque";
  const save = (): void => {
    if (cheque && (no.trim().length < 4 || file === null)) {
      setErr(say("pay.err.cheque"));
      return;
    }
    setErr("");
    dispatch({ type: "pro-pay", payment: { caseId: p.c.case.id, method,
      chequeNo: cheque ? no.trim() : "", chequeFile: cheque ? file : null,
      by: meOf(data, state), role: state.role,
      on: p.c.money.payable?.batch?.paidOn ?? data.expiry.asOf } });
    toast.show(say("pay.recorded"), () => dispatch({ type: "pro-unpay",
      caseId: p.c.case.id }));
  };
  return (
    <div className={s.block}>
      <fieldset className={`${s.field} ${m.choice}`}>
        <legend>{say("pay.how")}</legend>
        <label><input type="radio" name="pay-method" checked={!cheque}
          onChange={() => setMethod("transfer")} />
          {say("pay.transfer")}</label>
        <label><input type="radio" name="pay-method" checked={cheque}
          onChange={() => setMethod("cheque")} />
          {say("pay.cheque")}</label>
      </fieldset>
      {cheque && (
        <>
          <div className={s.field}>
            <label htmlFor="chq-no">{say("pay.chequeNo")}</label>
            <input id="chq-no" value={no}
              onChange={(e) => setNo(e.target.value)} />
          </div>
          <div className={s.field}>
            <label htmlFor="chq-file">{say("pay.chequeCopy")}</label>
            <input id="chq-file" type="file" onChange={(e) => {
              const f = e.target.files?.[0];
              if (f !== undefined) setFile({ name: f.name, size:
                `${Math.max(1, Math.round(f.size / 1024))} kB` });
            }} />
            <span className={s.row}>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => setFile({ name:
                  `cheque-${p.c.case.ref}.pdf`, size: "180 kB" })}>
                {say("pay.chequeSample")}</button>
              {file !== null && <span className={s.chip}>{file.name}
                {" "}({file.size})</span>}
            </span>
            <span className={s.meta}>{say("pay.chequeNote")}</span>
          </div>
        </>
      )}
      {err !== "" && <p role="alert" className={s.flag}>{err}</p>}
      <span className={s.row}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={save}>{say("pay.record")}</button>
      </span>
    </div>
  );
}

/** Hand-off to payables, the payable, and how it was paid. */
export function PayablePanel(p: { c: CaseView }) {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const say = useProWords();
  const { lang } = useLocale();
  const { c } = p;
  const mo = c.money;
  if (mo.accepted === null || mo.finance === null) return null;
  const pay = mo.payable;
  const hand = mo.handoff === null ? handoffOf(data, state, c) : null;
  const send = (): void => {
    if (hand === null) return;
    for (const a of hand.actions) dispatch(a);
    toast.show(say("pay.sent"));
  };
  const again = (): void => {
    dispatch({ type: "pro-unhandoff", caseId: c.case.id });
    toast.show(say("pay.again"));
  };
  const word = sayPay(lang);
  const day = (iso: string): string => dayText(iso, lang);
  const paid = mo.payment;
  const how = paid === null ? "" : paid.method === "cheque"
    ? say("pay.byCheque", { no: paid.chequeNo }) : say("pay.byTransfer");
  return (
    <div className={s.block}>
      <h3>{say("pay.title")}</h3>
      {mo.handoff === null && (
        <>
          <p className={s.meta}>{say("pay.sendNote",
            { ref: c.case.ref })}</p>
          {hand !== null ? (
            <span className={s.row}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={send}>{say("pay.send")}</button>
            </span>
          ) : <p className={s.meta}>{say("pay.cantSend")}</p>}
        </>
      )}
      {pay !== null && (
        <>
          <Facts items={[
            [say("pay.bill", { ref: pay.number }), (
              <a key="b" className={m.link} href={pay.billHref}>
                {say("pay.openBill")}</a>)],
            [say("pay.supplier"), (
              <a key="s" className={m.link} href={pay.supplierHref}>
                {pay.supplierName}</a>)],
            [say("pay.state"), word(`bs.${pay.state}` as PayKey)],
            [say("pay.title"), pay.batch === null ? say("pay.noBatch") : (
              <a key="t" className={m.link} href={pay.batch.href}>
                {say("pay.batch", { ref: pay.batch.ref })}</a>)]]} />
          <p className={s.meta}>{say(`pay.acct.${pay.account}` as WordKey)}
          </p>
          {pay.state === "declined" && (
            <>
              <p className={s.line}>{say("pay.billNo")}</p>
              <span className={s.row}>
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={again}>{say("pay.resend")}</button>
              </span>
            </>
          )}
          {pay.state !== "paid" && pay.state !== "declined" && (
            <p className={s.line}>{say("pay.notPaid")}</p>
          )}
          {pay.state === "paid" && (
            <p className={s.line}>
              <Explainable explanation={paidExplanation(
                fils(BigInt(pay.total)), c.case.ref, lang)}>
                <Money value={fils(BigInt(pay.total))} />
              </Explainable>
            </p>
          )}
        </>
      )}
      {pay?.state === "paid" && paid === null && <PayForm c={c} />}
      {paid !== null && (
        <>
          <p className={s.line}>{say("pay.paidBy",
            { how, day: day(paid.on) })}
          {paid.chequeFile !== null && (
            <span className={s.chip}>{paid.chequeFile.name}
              {" "}({paid.chequeFile.size})</span>)}</p>
          {paid.method === "cheque" && <p className={s.meta}>
            {say("pay.bank.cheque")}</p>}
        </>
      )}
      {mo.bank === "waiting" && (
        <p className={s.meta}>{say("pay.bank.waiting")}{" "}
          <a href={hrefOf("payables", "statement")}>
            {say("pay.bank.openCheck")}</a></p>
      )}
      {mo.bank === "matched" && mo.bankOn !== null && (
        <p className={s.meta}>{say("pay.bank.matched",
          { day: day(mo.bankOn) })}</p>
      )}
    </div>
  );
}
