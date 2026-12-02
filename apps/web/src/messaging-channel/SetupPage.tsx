import {
  MESSAGE_CHANNEL_IDS,
  NOTICE_KINDS,
  messageReference,
  type MessageChannelId,
  type MessageKind,
  type NoticeKind,
} from "@payroll/engine";
import { useState } from "react";
import { hrefOf } from "../demo/route";
import { Outside } from "../shell/Outside";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { Empty, PageFoot, PageHead } from "../ui/templates";
import { noticeOn, optedIn, type MsgStep } from "./model";
import { RUN } from "../ledger/sources";
import { SAMPLE_KINDS, whyNot, type Why } from "./rules";
import { paramsOf, useMsg } from "./useMsg";
import type { WordKey } from "./words";
import x from "./messaging.module.css";

const whyWord = (w: Why): WordKey => `why.${w}` as WordKey;

/**
 * `#/messaging/setup`: choose the channel (the Demo channel is the one
 * that works), switch notice types on or off, and send a test notice
 * to someone who turned notices on. HR cannot turn a phone on for
 * anyone: that is each person's own step.
 */
export function SetupPage() {
  const o = useMsg();
  const { say, setting, log } = o;
  const toast = useToast();
  const [id, setId] = useState<MessageChannelId>(setting.id);
  const [notices, setNotices] = useState(setting.notices);
  const people = optedIn(log);
  const [to, setTo] = useState("");
  const [kind, setKind] = useState<MessageKind>("test-notice");
  const [error, setError] = useState<Why | null>(null);
  if (!o.work) return <Outside />;
  const who = people.find((c) => c.employee === to) ?? people[0];
  const step = (s: MsgStep): boolean => {
    const draft = { ...s, by: o.me, on: "" } as Parameters<typeof whyNot>[1];
    const why = whyNot(log, draft, o.state.nextMsg);
    setError(why);
    if (why === null) o.add(s);
    return why === null;
  };
  const save = (): void => {
    if (step({ kind: "setting", setting: { ...setting, id, notices } })) {
      toast.show(say("s.saved"));
    }
  };
  const send = (c: { employee: string; phone: string }, k: MessageKind)
    : boolean => step({ kind: "send", employee: c.employee, mkind: k,
    ref: "", to: c.phone, asked: false,
    params: paramsOf(k, o.who(c.employee)) });
  const sendTest = (): void => {
    if (who !== undefined && send(who, kind)) toast.show(say("s.sent", {
      ref: messageReference(o.state.nextMsg), name: o.who(who.employee) }));
  };
  const payslips = (): void => {
    let n = 0;
    for (const c of people) if (send(c, "payslip-ready")) n += 1;
    toast.show(say("s.payslipsDone", { n }));
  };
  return (
    <div className={x.page}>
      <PageHead title={say("s.title")} lede={say("s.lede")} />
      <Card as="section" ariaLabel={say("s.channel")} container>
        <div className={x.body}>
          <fieldset className={x.fieldset}>
            <legend className={x.legend}>{say("s.channel")}</legend>
            {MESSAGE_CHANNEL_IDS.map((c) => (
              <label key={c} className={x.choice}>
                <input type="radio" name="channel" checked={id === c}
                  onChange={() => setId(c)} />
                <span className={x.choiceText}>
                  <span>{say(c === "demo" ? "c.demo" : "c.app")}</span>
                  <span className={x.note}>{say(c === "demo" ? "c.demoHelp"
                    : "c.appHelp")}</span>
                </span>
              </label>))}
          </fieldset>
          <fieldset className={x.fieldset}>
            <legend className={x.legend}>{say("s.notices")}</legend>
            <p className={x.note}>{say("s.noticesHelp")}</p>
            {NOTICE_KINDS.map((k: NoticeKind) => (
              <label key={k} className={x.choice}>
                <input type="checkbox" checked={noticeOn({ ...setting,
                  notices }, k)}
                  onChange={(e) => setNotices({ ...notices,
                    [k]: e.target.checked })} />
                <span>{say(`k.${k}` as WordKey)}</span>
              </label>))}
          </fieldset>
          <div className={x.acts}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={save}>{say("s.save")}</button>
          </div>
          <p className={x.note}>{say("s.hrCannot")}</p>
        </div>
      </Card>
      <Card as="section" ariaLabel={say("s.sample")} container>
        <div className={x.body}>
          <SectionHeader level={2} title={say("s.sample")} />
          <p className={x.note}>{say("s.sampleHelp")}</p>
          {people.length === 0 ? <Empty compact title={say("s.nobody")} />
            : (
              <>
                <div className={x.row}>
                  <div className={x.field}>
                    <label htmlFor="ms-to">{say("s.to")}</label>
                    <select id="ms-to" className={x.select}
                      value={who?.employee ?? ""}
                      onChange={(e) => setTo(e.target.value)}>
                      {people.map((c) => <option key={c.employee}
                        value={c.employee}>{o.who(c.employee)}</option>)}
                    </select>
                  </div>
                  <div className={x.field}>
                    <label htmlFor="ms-kind">{say("s.kind")}</label>
                    <select id="ms-kind" className={x.select} value={kind}
                      onChange={(e) => setKind(e.target.value as
                        MessageKind)}>
                      {SAMPLE_KINDS.map((k) => <option key={k} value={k}>
                        {say(`k.${k}` as WordKey)}</option>)}
                    </select>
                  </div>
                </div>
                <div className={x.acts}>
                  <button type="button" className={`${b.btn} ${b.primary}`}
                    onClick={sendTest}>{say("s.send")}</button>
                  <button type="button" className={`${b.btn} ${b.secondary}`}
                    disabled={!noticeOn(setting, "payslip-ready")}
                    onClick={payslips}>{say("s.payslips",
                      { month: RUN })}</button>
                </div>
                {!noticeOn(setting, "payslip-ready") && <p className={x.note}>
                  {say("s.payslipsOff")}</p>}
              </>)}
          {error !== null && <p className={x.alert} role="alert">
            {say(whyWord(error))}</p>}
          <div className={x.acts}>
            <a className={`${b.btn} ${b.secondary}`}
              href={hrefOf("messaging", "log")}>{say("s.openLog")}</a>
          </div>
        </div>
      </Card>
      <PageFoot />
    </div>
  );
}
