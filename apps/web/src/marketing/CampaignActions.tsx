import { useState, type ReactNode } from "react";
import b from "../ui/button.module.css";
import { isDay } from "./util";
import { mktHref } from "./bits";
import type { MktCampaign } from "./model";
import type { Mkt } from "./useMarketing";
import type { WordKey } from "./words";
import s from "./marketing.module.css";
import c from "./marketing-campaigns.module.css";

/** The actions of one campaign, by state and by seat. Every refusal is
 * said in words; a button shows only when the seat may press it. */
export function CampaignActions(p: { mkt: Mkt; x: MktCampaign;
  ready: boolean; mine: boolean; status: string;
  setStatus: (t: string) => void }) {
  const { mkt: m, x, mine } = p;
  const { say } = m;
  const [reason, setReason] = useState("");
  const [day, setDay] = useState(x.scheduledOn !== "" ? x.scheduledOn
    : m.today);
  const [err, setErr] = useState("");
  const base = { by: m.me, on: m.today };
  const done = (k: WordKey, v: Record<string, string> = {}): void => {
    setErr("");
    p.setStatus(say(k, v));
  };
  const owner = x.owner === m.me;
  // The reducer also refuses anyone who wrote, edited or submitted it.
  const touched = owner || m.w.history.some((h) => h.recordKind ===
    "campaign" && h.recordId === x.id && h.by === m.me &&
    (h.kind === "created" || h.kind === "edited" ||
    h.kind === "submitted"));
  const btn = (k: WordKey, f: () => void, kind = b.secondary) => (
    <button type="button" className={`${b.btn} ${kind}`} onClick={f}>
      {say(k)}</button>);
  const cancel = btn("cmp.a.cancel", () => {
    m.act({ type: "mkt-campaign-cancel", id: x.id, ...base });
    done("cmp.done.cancelled");
  }, b.quiet);
  const runNow = (
    <>
      {btn("cmp.a.runNow", () => {
        m.act({ type: "mkt-campaign-send", id: x.id, ...base });
        done("cmp.done.sent");
      }, b.primary)}
      <span className={s.muted}>{say("cmp.a.runWhat")}</span>
    </>);
  const schedule = (key: WordKey) => (
    <div className={c.inline}>
      <label className={s.field}>{say("cmp.a.day")}
        <input type="date" value={day} min={m.today}
          onChange={(e) => setDay(e.target.value)} /></label>
      {btn(key, () => {
        if (!isDay(day) || day < m.today) {
          setErr(say("cmp.a.dayErr"));
          return;
        }
        m.act({ type: "mkt-campaign-schedule", id: x.id,
          scheduledOn: day, ...base });
        done("cmp.done.scheduled", { day: m.day(day) });
      })}
    </div>);
  let body: ReactNode = null;
  if (!m.canWork) body = <p className={s.muted}>{say("cmp.a.readOnly")}</p>;
  else if (x.state === "draft") {
    body = !mine ? <p className={s.muted}>{say("cmp.a.notYours")}</p> : (
      <>
        <div className={s.actions}>
          <a className={`${b.btn} ${b.secondary}`}
            href={mktHref("campaigns", x.id, "edit")}>
            {say("cmp.a.edit")}</a>
          {p.ready && btn("cmp.a.submit", () => {
            m.act({ type: "mkt-campaign-submit", id: x.id, ...base });
            done("cmp.done.submitted");
          }, b.primary)}
          {cancel}
        </div>
        {!p.ready && <p className={s.muted}>{say("cmp.a.fixFirst")}</p>}
      </>);
  } else if (x.state === "waiting") {
    body = (
      <>
        <div className={s.actions}>
          {mine && btn("cmp.a.takeBack", () => {
            m.act({ type: "mkt-campaign-takeback", id: x.id, ...base });
            done("cmp.done.takenBack");
          })}
          {mine && cancel}
        </div>
        {m.canManage && !touched ? (
          <div className={s.form}>
            <label className={s.field}>{say("cmp.a.reason")}
              <textarea value={reason}
                onChange={(e) => setReason(e.target.value)} /></label>
            <div className={s.actions}>
              {btn("cmp.a.signOff", () => {
                m.act({ type: "mkt-campaign-signoff", id: x.id, ...base });
                done("cmp.done.signed");
              }, b.primary)}
              {btn("cmp.a.decline", () => {
                if (reason.trim() === "") {
                  setErr(say("cmp.a.reasonErr"));
                  return;
                }
                m.act({ type: "mkt-campaign-decline", id: x.id,
                  note: reason.trim(), ...base });
                setReason("");
                done("cmp.done.declined");
              })}
            </div>
          </div>)
          : <p className={s.muted}>{say(m.canManage ? "cmp.a.ownSignOff"
            : "cmp.a.execSignOff")}</p>}
        <p className={s.muted}>{say("cmp.a.waitingFor")}</p>
      </>);
  } else if (x.state === "signed-off" || x.state === "scheduled") {
    body = (
      <>
        {schedule(x.state === "scheduled" ? "cmp.a.reschedule"
          : "cmp.a.schedule")}
        <div className={s.actions}>{runNow}</div>
        {mine ? <div className={s.actions}>{cancel}</div>
          : <p className={s.muted}>{say("cmp.a.noRun")}</p>}
      </>);
  } else {
    body = <p className={s.muted}>{say(x.state === "sent" ? "cmp.a.sent"
      : "cmp.a.cancelled")}</p>;
  }
  return (
    <section className={s.panel} aria-label={say("cmp.a.title")}>
      <h2 className={s.h2}>{say("cmp.a.title")}</h2>
      {body}
      {err !== "" && <p className={s.error} role="alert">{err}</p>}
      {p.status !== "" && <p className={c.status} role="status">
        {p.status}</p>}
    </section>
  );
}
