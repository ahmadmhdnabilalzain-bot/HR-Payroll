import { useState } from "react";
import b from "../ui/button.module.css";
import { Empty, Pill } from "./bits";
import { eventCounts, regStateFor } from "./calc";
import { regWord } from "./event-bits";
import type { MktEvent, MktRegistration } from "./model";
import type { Mkt } from "./useMarketing";
import { emailKey, emailOk, phoneOk } from "./util";
import type { WordKey } from "./words";
import s from "./marketing.module.css";
import e from "./marketing-events.module.css";

function Register(p: { mkt: Mkt; ev: MktEvent }) {
  const m = p.mkt;
  const { say } = m;
  const [f, setF] = useState({ name: "", email: "", phone: "",
    company: "", utm: "" });
  const [consent, setConsent] = useState(false);
  const [err, setErr] = useState<WordKey | "">("");
  const [done, setDone] = useState("");
  const full = eventCounts(p.ev, m.w.registrations).seatsLeft === 0;
  const set = (k: keyof typeof f) => (x: { target: { value: string } }):
    void => setF({ ...f, [k]: x.target.value });
  const go = (): void => {
    setDone("");
    const bad: WordKey | "" = f.name.trim() === "" ? "evt.r.err.name"
      : f.email.trim() === "" || !emailOk(f.email.trim())
        ? "evt.r.err.email" : !phoneOk(f.phone) ? "evt.r.err.phone"
          : m.w.registrations.some((r) => r.eventId === p.ev.id &&
            r.state !== "cancelled" && emailKey(r.email) ===
            emailKey(f.email)) ? "evt.r.err.dup"
          : m.today > p.ev.date ? "evt.r.err.late" : "";
    setErr(bad);
    if (bad !== "") return;
    const state = regStateFor(p.ev, m.w.registrations);
    m.act({ type: "mkt-register", registration: { eventId: p.ev.id,
      name: f.name, email: f.email, phone: f.phone, company: f.company,
      consent, utmCampaign: f.utm }, by: m.me, on: m.today });
    setDone(say(`evt.r.did.${state}` as WordKey, { name: f.name.trim() }));
    setF({ name: "", email: "", phone: "", company: "", utm: "" });
    setConsent(false);
  };
  return (
    <form className={s.form} noValidate onSubmit={(x) => {
      x.preventDefault();
      go();
    }}>
      <p className={s.muted}>{say("evt.r.intro")}</p>
      <div className={s.grid2}>
        <label className={s.field}>{say("evt.r.name")}
          <input value={f.name} onChange={set("name")} /></label>
        <label className={s.field}>{say("evt.r.email")}
          <input value={f.email} dir="ltr" onChange={set("email")} />
        </label>
        <label className={s.field}>{say("evt.r.phone")}
          <input value={f.phone} dir="ltr" onChange={set("phone")} />
        </label>
        <label className={s.field}>{say("evt.r.company")}
          <input value={f.company} onChange={set("company")} /></label>
        <label className={s.field}>{say("evt.r.utm")}
          <input value={f.utm} dir="ltr" onChange={set("utm")} /></label>
      </div>
      <label className={e.check}>
        <input type="checkbox" checked={consent} onChange={(x) =>
          setConsent(x.target.checked)} />{say("evt.r.consent")}</label>
      <p className={s.muted}>{say(full ? "evt.r.willWait"
        : "evt.r.willReg")}</p>
      {err === "" ? null : <p className={s.error} role="alert">
        {say(err)}</p>}
      {done === "" ? null : <p className={e.status} role="status">
        {done}</p>}
      <div className={s.actions}>
        <button type="submit" className={`${b.btn} ${b.primary}`}>
          {say("evt.r.go")}</button></div>
    </form>
  );
}

function crmOf(m: Mkt, r: MktRegistration) {
  const { say } = m;
  if (m.crmOn && r.leadId !== "") {
    return <a className={e.link} href={`#/crm/leads/${r.leadId}`}>
      {say("evt.crm.open")}</a>;
  }
  return say(r.crm === "own" ? "evt.crm.kept" : r.crm === "pending"
    ? "evt.crm.pending" : "evt.crm.in");
}

/** The registration panel and the registrations of one event. */
export function EventRegs(p: { mkt: Mkt; ev: MktEvent }) {
  const m = p.mkt;
  const { say } = m;
  const held = p.ev.state === "held";
  const list = m.w.registrations.filter((r) => r.eventId === p.ev.id);
  const mark = (r: MktRegistration, state: MktRegistration["state"]):
    void => m.act({ type: "mkt-register-state", id: r.id, state,
    by: m.me, on: m.today });
  return (
    <>
      <h2 className={s.h2}>{say("evt.r.title")}</h2>
      {!m.canWork ? <p className={s.muted}>{say("evt.r.readOnly")}</p>
        : p.ev.state !== "open" ? <p className={s.muted}>
          {say("evt.r.closed")}</p> : <Register mkt={m} ev={p.ev} />}
      <h2 className={s.h2}>{say("evt.rt.title")}</h2>
      {m.canWork ? <p className={s.muted}>{say(held ? "evt.rt.cancelOver"
        : "evt.rt.cancelNote")}</p> : null}
      {m.canWork && !held ? <p className={s.muted}>
        {say("evt.rt.marking")}</p> : null}
      {list.length === 0 ? <Empty text={say("evt.rt.empty")} /> : (
        <div className={s.scroll}>
          <table className={s.table}>
            <caption className="visually-hidden">{say("evt.rt.title")}
            </caption>
            <thead><tr>
              {(["name", "company", "state", "consent", "crm"] as const)
                .map((k) => <th key={k} scope="col">
                  {say(`evt.rt.${k}` as WordKey)}</th>)}
              {m.canWork ? <th scope="col">{say("evt.rt.actions")}</th>
                : null}
            </tr></thead>
            <tbody>
              {list.map((r) => {
                const live = r.state === "registered" ||
                  r.state === "waitlist";
                return (
                  <tr key={r.id}>
                    <td>{r.name}<span className={e.sub}>{r.email}</span>
                    </td>
                    <td>{r.company}</td>
                    <td><Pill>{regWord(say, r.state)}</Pill></td>
                    <td>{say(r.consent ? "evt.yes" : "evt.no")}</td>
                    <td>{crmOf(m, r)}</td>
                    {m.canWork ? <td><div className={e.btnRow}>
                      {live && !held ? <button type="button"
                        className={`${b.btn} ${b.secondary}`}
                        onClick={() => mark(r, "cancelled")}>
                        {say("evt.rt.cancel")}</button> : null}
                      {held && r.state !== "cancelled" &&
                        r.state !== "waitlist" ? <>
                        <button type="button" disabled={
                          r.state === "attended"}
                        className={`${b.btn} ${b.secondary}`}
                        onClick={() => mark(r, "attended")}>
                          {say("evt.rt.attended")}</button>
                        <button type="button" disabled={
                          r.state === "no-show"}
                        className={`${b.btn} ${b.secondary}`}
                        onClick={() => mark(r, "no-show")}>
                          {say("evt.rt.noShow")}</button></> : null}
                    </div></td> : null}
                  </tr>);
              })}
            </tbody>
          </table>
        </div>)}
    </>
  );
}
