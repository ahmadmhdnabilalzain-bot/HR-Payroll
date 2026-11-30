import { fils } from "@payroll/engine";
import { useState } from "react";
import { Explainable } from "../components/explain";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { dayText } from "../people/words";
import { meOf } from "../signoff/helpers";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { useToast } from "../ui/Toast";
import { Facts } from "./Bits";
import { invoiceToken, portalHash, type CaseView } from "./model";
import m from "./money.module.css";
import s from "./pro.module.css";
import { payPort } from "./payport";
import { diffExplanation, quoteExplanation }
  from "./proExplain";
import { useProWords, type WordKey } from "./words";

/** The seven dated steps and the promised duration (Case tab). */
export function MoneyTrack(p: { c: CaseView }) {
  const say = useProWords();
  const { lang } = useLocale();
  const { c } = p;
  const mo = c.money;
  return (
    <div className={s.block}>
      <h3>{say("trk.title")}</h3>
      <ol className={m.track} aria-label={say("trk.title")}>
        {c.milestones.map((x) => (
          <li key={x.key} data-done={x.on !== null}>
            <strong>{x.label}</strong>
            <span>{x.on === null ? say("trk.notYet")
              : say("trk.by", { day: dayText(x.on, lang),
                who: x.who ?? "" })}</span>
          </li>
        ))}
      </ol>
      <p className={s.meta}>
        <strong>{say("dur.title")}: </strong>
        {mo.days === null ? say("dur.none")
          : mo.promisedBy === null ? say("dur.days", { n: mo.days })
            : say("dur.by", { day: dayText(mo.promisedBy, lang) })}
        {mo.days !== null && ` · ${say("dur.remind")}`}
      </p>
    </div>
  );
}

/** Finance's own acceptance, by a different person from HR's. */
export function FinancePanel(p: { c: CaseView }) {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const say = useProWords();
  const { lang } = useLocale();
  const [reason, setReason] = useState("");
  const { c } = p;
  const mo = c.money;
  if (!c.quotes.some((q) => q.kind === "quotation")) return null;
  const me = meOf(data, state);
  const name = (id: string): string => data.employee(id).name[lang];
  const q = mo.accepted;
  const fin = q === null ? undefined : state.proFinance[q.id];
  const may = payPort().mayFinance(state) && state.role !== "hr";
  const decide = (outcome: "signed-off" | "declined"): void => {
    if (q === null) return;
    dispatch({ type: "pro-fin-decide", decision: { quoteId: q.id, outcome,
      by: me, role: state.role, on: data.expiry.asOf,
      reason: reason.trim() } });
    toast.show(say(outcome === "signed-off" ? "fin.toast" : "fin.toastNo"),
      () => dispatch({ type: "pro-fin-undecide", quoteId: q.id }));
  };
  const day = (iso: string): string => dayText(iso, lang);
  return (
    <div className={s.block}>
      <h3>{say("fin.title")}</h3>
      {mo.hr !== null && <p className={s.meta}>{say("fin.hrDone",
        { who: name(mo.hr.by), day: day(mo.hr.on) })}</p>}
      {mo.hr === null && <p className={s.meta}>{say("fin.waitingHr")}</p>}
      {fin !== undefined && (
        <>
          <p className={s.line}>{say(fin.outcome === "signed-off"
            ? "fin.done" : "fin.declined", { who: name(fin.by),
            day: day(fin.on) })}</p>
          {may && mo.handoff === null && (
            <span className={s.row}>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => q !== null && dispatch({
                  type: "pro-fin-undecide", quoteId: q.id })}>
                {say("fin.undo")}</button>
            </span>
          )}
        </>
      )}
      {q !== null && fin === undefined && (!may
        ? <p className={s.meta}>{say("fin.notYou")}</p>
        : mo.hr?.by === me ? <p className={s.meta}>{say("fin.sameHr")}</p>
          : (
            <>
              <div className={s.field}>
                <label htmlFor="fin-why">{say("fin.reason")}</label>
                <input id="fin-why" value={reason}
                  onChange={(e) => setReason(e.target.value)} />
              </div>
              <span className={s.row}>
                <button type="button" className={`${b.btn} ${b.primary}`}
                  onClick={() => decide("signed-off")}>
                  {say("fin.accept")}</button>
                <button type="button" className={`${b.btn} ${b.quiet}`}
                  onClick={() => decide("declined")}>
                  {say("fin.decline")}</button>
              </span>
            </>
          ))}
    </div>
  );
}

/** The second link, the invoice, and how it sits against the rest. */
export function InvoicePanel(p: { c: CaseView; hr: boolean }) {
  const { data } = useDemo();
  const say = useProWords();
  const { lang } = useLocale();
  const { c } = p;
  const mo = c.money;
  if (!mo.invoiceReady && mo.invoice === null) return null;
  const link = portalHash(invoiceToken(c.case.token));
  const base = location.href.split("#")[0] ?? "";
  const paid = mo.payable?.state === "paid" ? mo.payable.total : null;
  return (
    <div className={s.block}>
      <h3>{say("inv.title")}</h3>
      <Facts items={[[say("inv.link"), `${base}${link}`]]} />
      <p className={s.meta}>{say("inv.linkNote")}</p>
      {mo.invoiceReady && p.hr && (
        <span className={s.row}>
          <a className={`${b.btn} ${b.secondary}`} href={link}>
            {say("inv.open")}</a>
        </span>
      )}
      {mo.invoice === null ? <p className={s.meta}>{say("inv.none")}</p> : (
        <>
          <div className={m.figures}>
            {mo.accepted !== null && (
              <div><span>{say("inv.quoted")}</span>
                <Explainable explanation={quoteExplanation(data,
                  mo.accepted, c.case.ref, lang)}>
                  <Money value={mo.accepted.total} /></Explainable></div>
            )}
            {paid !== null && (
              <div><span>{say("inv.paid")}</span>
                <Money value={fils(BigInt(paid))} /></div>
            )}
            <div><span>{say("inv.invoiced")}</span>
              <Money value={mo.invoice.total} /></div>
          </div>
          {mo.match !== null && (mo.match.flags.length === 0
            ? <p className={s.line}>{say("inv.matches")}</p>
            : mo.match.flags.map((f) => (
              <p key={f} className={s.flag}>
                {say(`inv.f.${f}` as WordKey)}</p>)))}
          {mo.match !== null && mo.accepted !== null && (
            <p className={s.line}>{say("inv.diff")}:{" "}
              <Explainable explanation={diffExplanation(mo.invoice.total,
                mo.accepted.total, c.case.ref, lang)}>
                <Money value={fils(mo.match.diffQuote)} signed />
              </Explainable></p>
          )}
        </>
      )}
    </div>
  );
}
