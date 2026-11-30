import { useState } from "react";
import { Page } from "./bits";
import { nudgeRows, recordHref, type NudgeRow } from "./renewal-view";
import type { Crm } from "./useCrm";
import s from "./crm-renewals.module.css";

/** Nudges: the rule, the queue of unanswered quotes, tasks and log. */
export function NudgeView(p: { crm: Crm }) {
  const { crm } = p;
  const { say } = crm;
  const rule = crm.tpl.nudge;
  const rows = nudgeRows(crm);
  const [pick, setPick] = useState<string | null>(null);
  const tasks = crm.w.activities.filter((a) => a.origin === "nudge");
  const log = [...crm.state.crm.messages].reverse();
  const picked = rows.find((r) => r.q.id === pick);
  return (
    <Page title={say("nud.title")}>
      <p className={s.muted}>{say("nud.sub")}</p>
      <section className={s.box} aria-label={say("nud.rule.title")}>
        <h2 className={s.boxTitle}>{say("nud.rule.title")}</h2>
        <p>{rule.enabled ? say("nud.rule.text", { after: rule.afterDays,
          every: rule.everyDays, max: rule.max }) : say("nud.rule.off")}</p>
        {crm.canManage
          ? <a className={s.link} href="#/crm/templates">
            {say("nud.rule.edit")}</a>
          : <p className={s.muted}>{say("nud.rule.fixed")}</p>}
      </section>
      {!crm.canWork && <p className={s.muted}>{say("nud.read")}</p>}
      <h2 className={s.boxTitle}>{say("nud.queue")}</h2>
      {rows.length === 0 ? <p className={s.muted}>{say("nud.empty")}</p>
        : <ul className={s.list}>{rows.map((r) => (
          <Item key={r.q.id} crm={crm} r={r}
            onSend={() => setPick(r.q.id)} />))}</ul>}
      {picked !== undefined && crm.canWork && (
        <Preview crm={crm} r={picked} onClose={() => setPick(null)} />)}
      <h2 className={s.boxTitle}>{say("nud.tasks")}</h2>
      {tasks.length === 0 ? <p className={s.muted}>
        {say("nud.tasks.none")}</p>
        : <ul className={s.tasks}>{tasks.map((a) => (
          <li key={a.id}>
            <a className={s.link} href={recordHref(a)}>{a.subject}</a>
            <span>{a.due === null ? say("nud.tasks.nodue")
              : say("nud.tasks.due", { day: crm.day(a.due) })}</span>
            <span>{a.doneOn === null ? say("nud.tasks.open")
              : say("nud.tasks.done", { day: crm.day(a.doneOn) })}</span>
          </li>))}</ul>}
      <h2 className={s.boxTitle}>{say("nud.log")}</h2>
      <p className={s.muted}>{say("nud.demo")}</p>
      {log.length === 0 ? <p className={s.muted}>{say("nud.log.none")}</p>
        : <ul className={s.tasks}>{log.map((m) => (
          <li key={m.id}>
            <span>{say("nud.log.line", { day: crm.day(m.on), ref:
              crm.w.quotes.find((q) => q.id === m.quoteId)?.ref
              ?? m.quoteId, who: crm.who(m.by) })}</span>
            <span>{m.text}</span></li>))}</ul>}
    </Page>
  );
}

function statusWord(r: NudgeRow): "nud.st.waiting" | "nud.st.due"
  | "nud.st.max" | "nud.st.disabled" | "nud.st.other" {
  if (r.due || r.why === "due") return "nud.st.due";
  if (r.why === "waiting") return "nud.st.waiting";
  if (r.why === "max") return "nud.st.max";
  if (r.why === "disabled") return "nud.st.disabled";
  return "nud.st.other";
}

function Item(p: { crm: Crm; r: NudgeRow; onSend: () => void }) {
  const { crm, r } = p;
  const { say } = crm;
  const st = statusWord(r);
  return (
    <li className={s.row}>
      <div className={s.head}>
        <a className={s.name} href={`#/crm/quotes/${r.q.id}`}>
          {r.q.ref}</a>
        <span className={s.pill} data-st={r.due ? "due" : "not-due"}>
          {say(st)}</span>
      </div>
      <dl className={s.facts}>
        <div><dt>{say("nud.col.company")}</dt><dd>{r.company}</dd></div>
        <div><dt>{say("nud.col.sent")}</dt>
          <dd>{r.q.sentOn === null ? "" : crm.day(r.q.sentOn)}</dd></div>
        <div><dt>{say("nud.col.n")}</dt><dd>{r.n}</dd></div>
        <div><dt>{say("nud.col.next")}</dt>
          <dd>{r.nextOn === null ? say("nud.next.none")
            : crm.day(r.nextOn)}</dd></div>
      </dl>
      {crm.canWork && r.due && (
        <div className={s.acts}>
          <button type="button" className={s.btn} data-primary=""
            onClick={p.onSend}>{say("nud.send")}</button></div>)}
    </li>
  );
}

/** The message, shown first, labelled Demo channel; then the send. */
function Preview(p: { crm: Crm; r: NudgeRow; onClose: () => void }) {
  const { crm, r } = p;
  const { say } = crm;
  const text = say("nud.msg.text", { name: r.contact || r.company,
    ref: r.q.ref, sent: r.q.sentOn === null ? "" : crm.day(r.q.sentOn) });
  return (
    <section className={s.demo} role="group"
      aria-label={say("nud.msg.title", { ref: r.q.ref })}>
      <p><strong>{say("nud.demo")}</strong></p>
      <p className={s.muted}>{say("nud.demo.sub")}</p>
      <h3 className={s.boxTitle}>{say("nud.msg.title",
        { ref: r.q.ref })}</h3>
      <p className={s.msg}>{text}</p>
      <div className={s.acts}>
        <button type="button" className={s.btn} data-primary=""
          onClick={() => {
            crm.act({ type: "crm-nudge-send", quoteId: r.q.id,
              by: crm.me, on: crm.today });
            p.onClose();
          }}>{say("nud.msg.confirm")}</button>
        <button type="button" className={s.btn}
          onClick={p.onClose}>{say("nud.msg.cancel")}</button>
      </div>
    </section>
  );
}
