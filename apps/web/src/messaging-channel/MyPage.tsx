import { phoneLast4 } from "@payroll/engine";
import { useState } from "react";
import { Outside } from "../shell/Outside";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { PageFoot, PageHead } from "../ui/templates";
import { Page } from "../ledger/bits";
import { Bot } from "./Bot";
import { CONSENT_VERSION, deliveries, type MsgStep } from "./model";
import { lastFourMatches, whyNot, type Why } from "./rules";
import { paramsOf, useMsg } from "./useMsg";
import type { WordKey } from "./words";
import l from "../ledger/ledger.module.css";
import x from "./messaging.module.css";

/** A demo number to show the bot with before anyone turns it on. */
const SAMPLE_PHONE = "+971 50 000 0001";

const whyWord = (w: Why): WordKey => `why.${w}` as WordKey;

/**
 * `#/messaging`: the person's own switch. Only they can turn notices on
 * for their phone (HR cannot), after a confirmation step, and they can
 * turn it off at any time. Below it, the payslip bot as it would look.
 */
export function MyPage() {
  const o = useMsg();
  const { say, mine, log } = o;
  const toast = useToast();
  const [phone, setPhone] = useState("");
  const [agree, setAgree] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<Why | null>(null);
  if (!o.own) return <Outside />;
  const room = (s: MsgStep): boolean => {
    const draft = { ...s, by: o.me, on: "" } as Parameters<typeof whyNot>[1];
    const why = whyNot(log, draft, o.state.nextMsg);
    setError(why);
    if (why === null) o.add(s);
    return why === null;
  };
  const turnOn = (): void => {
    if (room({ kind: "optin", employee: o.me, phone })) setTyped("");
  };
  const confirm = (): void => {
    if (!lastFourMatches(mine.phone, typed)) {
      setError("MSG_CONFIRM_MISMATCH");
      return;
    }
    if (room({ kind: "confirm", employee: o.me, version: CONSENT_VERSION })) {
      toast.show(say("m.done", { last4: phoneLast4(mine.phone) }));
    }
  };
  const turnOff = (): void => {
    if (room({ kind: "optout", employee: o.me })) toast.show(say("m.off"));
  };
  const ask = (): void => {
    const step: MsgStep = { kind: "send", employee: o.me,
      mkind: "payslip-ready", ref: "", to: mine.phone, asked: true,
      params: paramsOf("payslip-ready", o.who(o.me)) };
    if (room(step)) toast.show(say("b.queued", { ref: `MSG-${String(
      o.state.nextMsg).padStart(4, "0")}` }));
  };
  const on = mine.state === "on";
  const latest = deliveries(log).filter((d) => d.sent.employee === o.me &&
    d.sent.mkind === "payslip-ready").at(-1);
  const prepared = o.preview("payslip-ready", o.me,
    on ? mine.phone : SAMPLE_PHONE);
  return (
    <Page>
      <PageHead title={say("m.title")} lede={say("m.lede")} />
      <section className={l.card} aria-label={say("m.status")}>
        <h2 className={l.h2}>{say("m.status")}</h2>
        <p role="status" data-testid="msg-status">
          <span className={x.state}>{say(`m.st.${mine.state}` as WordKey)}
          </span></p>
        <p className={l.note}>{say("c.demo")}</p>
        <p className={l.note}>{say("m.onlyYou")}</p>
        {o.setting.id !== "demo" && <p className={l.alert} role="alert">
          {say("m.channelOff")}</p>}
        {(mine.state === "none" || mine.state === "off") && (
          <>
            <div className={l.field}>
              <label htmlFor="mc-phone">{say("m.phone")}</label>
              <input id="mc-phone" className={l.input} inputMode="tel"
                autoComplete="off" value={phone}
                onChange={(e) => setPhone(e.target.value)} />
              <span className={l.note}>{say("m.phoneHelp")}</span>
            </div>
            <label className={x.choice}>
              <input type="checkbox" checked={agree}
                onChange={(e) => setAgree(e.target.checked)} />
              <span>{say("m.consent")}</span>
            </label>
            <div className={l.acts}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                disabled={!agree || phone.trim() === ""} onClick={turnOn}>
                {say("m.turnOn")}</button>
            </div>
          </>)}
        {mine.state === "pending" && (
          <>
            <h3 className={x.h3}>{say("m.confirmTitle")}</h3>
            <p className={l.note}>{say("m.confirmHelp")}</p>
            <div className={l.field}>
              <label htmlFor="mc-last4">{say("m.last4")}</label>
              <input id="mc-last4" className={l.input} inputMode="numeric"
                autoComplete="off" maxLength={4} value={typed}
                onChange={(e) => setTyped(e.target.value)} />
            </div>
            <div className={l.acts}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                disabled={typed.trim().length !== 4} onClick={confirm}>
                {say("m.confirm")}</button>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                onClick={turnOff}>{say("m.turnOff")}</button>
            </div>
          </>)}
        {on && (
          <div className={l.acts}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={turnOff}>{say("m.turnOff")}</button>
          </div>)}
        {error !== null && <p className={l.alert} role="alert">
          {say(whyWord(error))}</p>}
        {mine.state !== "none" && (
          <p className={l.note} data-testid="msg-consent">
            {say("m.recordText", { version: mine.version === ""
              ? CONSENT_VERSION : mine.version,
            state: say(`m.st.${mine.state}` as WordKey),
            when: o.day(mine.since) })}</p>)}
      </section>
      <section className={l.card} aria-label={say("b.title")}>
        <p className={l.note}>{say("b.lede")}</p>
        <div className={l.acts}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={!on} onClick={ask}>{say("b.ask")}</button>
        </div>
        {!on && <p className={l.note}>{say("b.askNeedsOn")}</p>}
      </section>
      {prepared !== null && (
        <Bot o={o} prepared={prepared} asked={latest !== undefined} />)}
      <PageFoot />
    </Page>
  );
}
