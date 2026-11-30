import { useState } from "react";
import { ExplainLink } from "../components/explain";
import b from "../ui/button.module.css";
import { Empty, Field, Pill, mktHref } from "./bits";
import {
  attributionExplain, campaignName, capturesOf,
} from "./form-util";
import type { MktForm, MktSubmission } from "./model";
import { emailOk, phoneOk } from "./util";
import type { Mkt } from "./useMarketing";
import type { WordKey } from "./words";
import s from "./marketing.module.css";
import a from "./marketing-audiences.module.css";

/** Where a capture went in CRM, in words (a link only with CRM). */
export function CrmStatus(p: { mkt: Mkt; sub: MktSubmission }) {
  const { say } = p.mkt;
  const x = p.sub;
  if (x.crm === "own") return <>{say("frm.crm.own")}</>;
  if (x.crm === "pending") return <>{say("frm.crm.pending")}</>;
  if (!p.mkt.crmOn || x.leadId === "") {
    return <>{say("frm.crm.linkedOff")}</>;
  }
  return <a href={`#/crm/leads/${x.leadId}`}>{say("frm.crm.linked")}</a>;
}

function Result(p: { mkt: Mkt; form: MktForm; sub: MktSubmission }) {
  const { mkt, sub } = p;
  const { say } = mkt;
  const camp = campaignName(mkt, sub.campaignId);
  return (
    <div className={a.result} role="status">
      <strong>{say("frm.res.h")}</strong>
      <p>{say("frm.res.kept", { name: sub.name })}</p>
      <p>{camp === "" ? say("frm.res.noCampaign")
        : say("frm.res.campaign", { name: camp })}{" "}
      <ExplainLink explanation={attributionExplain(mkt, sub, p.form)}>
        {say("frm.res.why")}</ExplainLink></p>
      <p>
        {sub.crm === "linked" && mkt.crmOn && sub.leadId !== "" ? <>
          {say("frm.res.crmLinked")}{" "}
          <a href={`#/crm/leads/${sub.leadId}`}>
            {say("frm.res.crmLead")}</a></>
          : sub.crm === "own" ? say("frm.res.crmOwn")
            : sub.crm === "pending" ? say("frm.res.crmPending")
              : say("frm.res.crmLinkedOff")}
      </p>
      <p>{say(sub.consent ? "frm.res.consentYes" : "frm.res.consentNo")}</p>
    </div>
  );
}

/** Staff simulate a visitor: the form's fields, an unticked consent box
 * and the UTM values, then the result in words. */
export function FormTest(p: { mkt: Mkt; form: MktForm }) {
  const { mkt, form } = p;
  const { say } = mkt;
  const camp = mkt.w.campaigns.find((c) => c.id === form.campaignId);
  const blank = { name: "", email: "", phone: "", company: "",
    message: "", consent: false };
  const [f, setF] = useState(blank);
  const [utm, setUtm] = useState({ source: camp?.utmSource ?? "",
    medium: camp?.utmMedium ?? "", campaign: camp?.utmCampaign ?? "" });
  const [tried, setTried] = useState(false);
  const [before, setBefore] = useState<number | null>(null);
  const mine = capturesOf(mkt, form.id);
  const made = before !== null && mine.length > before
    ? mine[mine.length - 1] : undefined;
  const email = f.email.trim();
  const phone = form.askPhone ? f.phone.trim() : "";
  const problems: string[] = [];
  if (f.name.trim() === "") problems.push(say("frm.test.errName"));
  if (email === "" && phone === "") {
    problems.push(say("frm.test.errContact"));
  }
  if (!emailOk(email)) problems.push(say("frm.test.errEmail"));
  if (!phoneOk(phone)) problems.push(say("frm.test.errPhone"));
  const text = mkt.lang === "ar" && form.consentTextAr !== ""
    ? form.consentTextAr : form.consentText;
  const set = (k: keyof typeof blank, v: string | boolean): void =>
    setF({ ...f, [k]: v });
  const submit = (): void => {
    setTried(true);
    if (problems.length > 0 || form.state !== "live") return;
    setBefore(mine.length);
    mkt.act({ type: "mkt-form-submit", submission: { formId: form.id,
      name: f.name.trim(), email, phone, company: f.company.trim(),
      message: f.message.trim(), consent: f.consent,
      utmSource: utm.source, utmMedium: utm.medium,
      utmCampaign: utm.campaign }, by: mkt.me, on: mkt.today });
    setF(blank);
    setTried(false);
  };
  return (
    <section className={a.section} aria-labelledby="frm-test-h">
      <h2 className={s.h2} id="frm-test-h">{say("frm.test.h")}</h2>
      <p className={s.honest}>{say("frm.test.note")}</p>
      {!mkt.canWork ? <p className={s.honest}>
        {say("frm.test.readonly")}</p>
        : form.state !== "live" ? <p className={s.honest}>
          {say("frm.test.paused")}</p> : (
          <form className={s.form} noValidate onSubmit={(e) => {
            e.preventDefault(); submit(); }}>
            <div className={s.grid2}>
              <Field label={`${say("frm.test.name")} *`}>
                <input value={f.name} aria-required
                  onChange={(e) => set("name", e.target.value)} /></Field>
              <Field label={say("frm.test.email")}>
                <input value={f.email} type="email" dir="ltr"
                  onChange={(e) => set("email", e.target.value)} /></Field>
              {form.askPhone && <Field label={say("frm.test.phone")}>
                <input value={f.phone} type="tel" dir="ltr"
                  onChange={(e) => set("phone", e.target.value)} />
              </Field>}
              {form.askCompany && <Field label={say("frm.test.company")}>
                <input value={f.company}
                  onChange={(e) => set("company", e.target.value)} />
              </Field>}
            </div>
            {form.askMessage && <Field label={say("frm.test.message")}>
              <textarea value={f.message}
                onChange={(e) => set("message", e.target.value)} />
            </Field>}
            <label className={a.check}>
              <input type="checkbox" checked={f.consent}
                onChange={(e) => set("consent", e.target.checked)} />
              {text}</label>
            <fieldset className={s.form}>
              <legend className={s.muted}>{say("frm.test.utm")}</legend>
              <div className={s.grid2}>
                <Field label={say("frm.test.utmSource")}>
                  <input value={utm.source} dir="ltr" onChange={(e) =>
                    setUtm({ ...utm, source: e.target.value })} /></Field>
                <Field label={say("frm.test.utmMedium")}>
                  <input value={utm.medium} dir="ltr" onChange={(e) =>
                    setUtm({ ...utm, medium: e.target.value })} /></Field>
              </div>
              <Field label={say("frm.test.utmCampaign")}>
                <input value={utm.campaign} dir="ltr" onChange={(e) =>
                  setUtm({ ...utm, campaign: e.target.value })} /></Field>
            </fieldset>
            {tried && problems.map((x) => (
              <p key={x} className={s.error} role="alert">{x}</p>))}
            <div className={s.actions}>
              <button type="submit" className={`${b.btn} ${b.primary}`}>
                {say("frm.test.submit")}</button>
            </div>
          </form>)}
      {made !== undefined && <Result mkt={mkt} form={form} sub={made} />}
    </section>
  );
}

/** What this form has captured so far. */
export function FormCaptures(p: { mkt: Mkt; form: MktForm }) {
  const { mkt } = p;
  const { say } = mkt;
  const rows = [...capturesOf(mkt, p.form.id)].reverse();
  return (
    <section className={a.section} aria-labelledby="frm-cap-h">
      <h2 className={s.h2} id="frm-cap-h">{say("frm.cap.h")}</h2>
      {rows.length === 0 ? <Empty text={say("frm.cap.empty")} /> : (
        <div className={s.scroll}>
          <table className={s.table}>
            <thead><tr>
              <th scope="col">{say("frm.cap.name")}</th>
              <th scope="col">{say("frm.cap.company")}</th>
              <th scope="col">{say("frm.cap.campaign")}</th>
              <th scope="col">{say("frm.cap.utm")}</th>
              <th scope="col">{say("frm.cap.consent")}</th>
              <th scope="col">{say("frm.cap.crm")}</th>
            </tr></thead>
            <tbody>
              {rows.map((x) => {
                const camp = campaignName(mkt, x.campaignId);
                const utm = [x.utmSource, x.utmMedium, x.utmCampaign]
                  .filter((v) => v !== "").join(" / ");
                return (
                  <tr key={x.id}>
                    <td>{x.name}<br /><span className={s.when}>
                      {say("frm.cap.on", { day: mkt.day(x.on) })}</span>
                    </td>
                    <td>{x.company}</td>
                    <td>{x.campaignId === "" ? say("frm.none")
                      : <a href={mktHref("campaigns", x.campaignId)}>
                        {camp}</a>}</td>
                    <td dir="ltr">{utm}</td>
                    <td><Pill kind={x.consent ? "won" : "lost"}>
                      {say((x.consent ? "frm.cap.yes" : "frm.cap.no") as
                        WordKey)}</Pill></td>
                    <td><CrmStatus mkt={mkt} sub={x} /></td>
                  </tr>);
              })}
            </tbody>
          </table>
        </div>)}
    </section>
  );
}
