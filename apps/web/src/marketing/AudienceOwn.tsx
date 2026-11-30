import { useState } from "react";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { Empty, Field } from "./bits";
import { consentOf, keyOf } from "./calc";
import type { MktPerson } from "./model";
import { emailKey, emailOk, phoneOk } from "./util";
import type { Mkt } from "./useMarketing";
import type { WordKey } from "./words";
import s from "./marketing.module.css";
import a from "./marketing-audiences.module.css";

/** One channel's consent for a person, in words. */
export function consentWord(m: Mkt, p: { email: string; phone: string },
  ch: "email" | "message"): string {
  const key = keyOf(p, ch);
  if (key === "") return m.say("aud.own.noAddress");
  return m.say(`core.consent.${consentOf(m.w.consents, key, ch)}` as
    WordKey);
}

const BLANK = { name: "", email: "", phone: "", company: "",
  consentEmail: false, consentMessage: false };

function AddPerson(p: { mkt: Mkt }) {
  const { mkt } = p;
  const { say } = mkt;
  const toast = useToast();
  const [f, setF] = useState(BLANK);
  const [tried, setTried] = useState(false);
  const email = f.email.trim();
  const phone = f.phone.trim();
  const dup = email !== "" && mkt.w.people.some((x) =>
    emailKey(x.email) === emailKey(email));
  const problems: string[] = [];
  if (f.name.trim() === "") problems.push(say("aud.add.errName"));
  if (email === "" && phone === "") problems.push(say("aud.add.errContact"));
  if (!emailOk(email)) problems.push(say("aud.add.errEmail"));
  if (!phoneOk(phone)) problems.push(say("aud.add.errPhone"));
  if (dup) problems.push(say("aud.add.errDup"));
  const save = (): void => {
    setTried(true);
    if (problems.length > 0) return;
    mkt.act({ type: "mkt-person-add", person: { name: f.name.trim(),
      email, phone, company: f.company.trim(),
      consentEmail: f.consentEmail && email !== "",
      consentMessage: f.consentMessage && phone !== "" },
    by: mkt.me, on: mkt.today });
    toast.show(say("aud.add.saved"));
    setF(BLANK);
    setTried(false);
  };
  const set = (k: keyof typeof BLANK, v: string | boolean): void =>
    setF({ ...f, [k]: v });
  return (
    <>
      <h3 className={s.h2}>{say("aud.add.h2")}</h3>
      <form className={s.form} noValidate onSubmit={(e) => {
        e.preventDefault(); save(); }}>
        <div className={s.grid2}>
          <Field label={`${say("aud.add.name")} *`}>
            <input value={f.name} aria-required
              onChange={(e) => set("name", e.target.value)} /></Field>
          <Field label={say("aud.add.company")}>
            <input value={f.company}
              onChange={(e) => set("company", e.target.value)} /></Field>
          <Field label={say("aud.add.email")}>
            <input value={f.email} type="email" dir="ltr"
              onChange={(e) => set("email", e.target.value)} /></Field>
          <Field label={say("aud.add.phone")}>
            <input value={f.phone} type="tel" dir="ltr"
              onChange={(e) => set("phone", e.target.value)} /></Field>
        </div>
        <div className={a.checks}>
          <label className={a.check}>
            <input type="checkbox" checked={f.consentEmail}
              onChange={(e) => set("consentEmail", e.target.checked)} />
            {say("aud.add.consentEmail")}</label>
          <label className={a.check}>
            <input type="checkbox" checked={f.consentMessage}
              onChange={(e) => set("consentMessage", e.target.checked)} />
            {say("aud.add.consentMessage")}</label>
          <span className={s.muted}>{say("aud.add.hint")}</span>
        </div>
        {tried && problems.map((x) => (
          <p key={x} className={s.error} role="alert">{x}</p>))}
        <div className={s.actions}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {say("aud.add.save")}</button>
        </div>
      </form>
    </>
  );
}

const originWord = (o: MktPerson["origin"]): WordKey =>
  `aud.origin.${o}` as WordKey;

/** Section 2: the people Marketing keeps, and a form to add one. */
export function AudienceOwn(p: { mkt: Mkt }) {
  const { mkt } = p;
  const { say, w } = mkt;
  return (
    <section className={a.section} id="aud-own"
      aria-labelledby="aud-own-h">
      <h2 className={s.h2} id="aud-own-h">{say("aud.own.h2")}</h2>
      <p className={s.muted}>{say("aud.own.intro")}</p>
      {w.people.length === 0 ? <Empty text={say("aud.own.empty")} /> : (
        <div className={s.scroll}>
          <table className={s.table}>
            <thead><tr>
              <th scope="col">{say("aud.page.col.name")}</th>
              <th scope="col">{say("aud.own.origin")}</th>
              <th scope="col">{say("aud.own.company")}</th>
              <th scope="col">{say("aud.own.email")}</th>
              <th scope="col">{say("aud.own.message")}</th>
            </tr></thead>
            <tbody>
              {w.people.map((x) => (
                <tr key={x.id}>
                  <td>{x.name}</td>
                  <td>{say(originWord(x.origin))}</td>
                  <td>{x.company}</td>
                  <td>{consentWord(mkt, x, "email")}</td>
                  <td>{consentWord(mkt, x, "message")}</td>
                </tr>))}
            </tbody>
          </table>
        </div>)}
      {mkt.canWork ? <AddPerson mkt={mkt} />
        : <p className={s.honest}>{say("aud.readonly")}</p>}
    </section>
  );
}
